import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';

// Each test copies the package, builds it and packs it: more than the default 5 s on a busy machine.
vi.setConfig({ testTimeout: 60_000 });

const REPO = join(import.meta.dirname, '..');
const PKG = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { version: string; scripts: Record<string, string> };

/** A committed clone-like copy of what a publish reads, with this checkout's node_modules linked in. */
function releaseCopy(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-prepublish-')));
  for (const entry of ['package.json', 'tsconfig.json', 'README.md', 'LICENSE', 'src', 'bin', 'adapters', 'schemas', 'scripts']) {
    cpSync(join(REPO, entry), join(dir, entry), { recursive: true });
  }
  writeFileSync(join(dir, '.gitignore'), 'node_modules\ndist\n');
  symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'), 'junction');
  const git = (...args: string[]) => spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  git('init', '-q');
  git('add', '-A');
  git('-c', 'user.name=test', '-c', 'user.email=test@example.invalid', 'commit', '-q', '-m', 'release');
  return dir;
}

const prepublish = (dir: string, env: Record<string, string> = {}) => {
  const r = spawnSync('node', ['scripts/prepublish.mjs'], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } });
  return { exitCode: r.status, out: `${r.stdout}${r.stderr}` };
};

test('prepublish: npm publish runs the release check first', () => {
  expect(PKG.scripts.prepublishOnly).toBe('node scripts/prepublish.mjs');
});

test('prepublish: from an unbuilt clone it builds dist from scratch and checks the packed CLI in a new project', () => {
  const dir = releaseCopy();
  expect(existsSync(join(dir, 'dist'))).toBe(false);
  const r = prepublish(dir);
  expect(r.out).toContain(`ivk ${PKG.version}`);
  expect(r.exitCode).toBe(0);
  expect(existsSync(join(dir, 'dist', 'cli.js'))).toBe(true);
});

test('prepublish: npm publish --dry-run, whose config reaches the script as npm_config_dry_run, still passes', () => {
  const dir = releaseCopy();
  const r = prepublish(dir, { npm_config_dry_run: 'true' });
  expect(r.out).toContain(`ivk ${PKG.version}`);
  expect(r.exitCode).toBe(0);
});

test('prepublish: a stale file in dist is removed before the build', () => {
  const dir = releaseCopy();
  expect(prepublish(dir).exitCode).toBe(0);
  writeFileSync(join(dir, 'dist', 'stale.js'), 'export const stale = 1;\n');
  expect(prepublish(dir).exitCode).toBe(0);
  expect(existsSync(join(dir, 'dist', 'stale.js'))).toBe(false);
});

test('prepublish: an uncommitted change refuses the publish', () => {
  const dir = releaseCopy();
  writeFileSync(join(dir, 'src', 'extra.ts'), 'export const extra = 1;\n');
  const r = prepublish(dir);
  expect(r.exitCode).toBe(1);
  expect(r.out).toMatch(/uncommitted/);
  expect(r.out).toContain('src/extra.ts');
});

test('prepublish: a packed file list without the built CLI refuses the publish', () => {
  const dir = releaseCopy();
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { files: string[] };
  pkg.files = pkg.files.filter((f) => f !== 'dist');
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
  spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', 'commit', '-q', '-am', 'no dist'], { cwd: dir });
  const r = prepublish(dir);
  expect(r.exitCode).toBe(1);
  expect(r.out).toContain('dist/cli.js');
});
