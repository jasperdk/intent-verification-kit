import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { project } from './helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const REPO = join(import.meta.dirname, '..');
const HOOK = join(REPO, 'scripts', 'claude-hook.mjs');

function run(script: string, args: string[], input: string, cwd: string) {
  const r = spawnSync('node', [script, ...args], {
    cwd,
    input,
    env: { ...process.env, CLAUDE_PROJECT_DIR: cwd },
    encoding: 'utf8',
  });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

const bash = (command: string) => JSON.stringify({ tool_name: 'Bash', tool_input: { command } });

test('wrapper: the hook script answers as the CLI does, with and without arguments', () => {
  const root = project();
  for (const args of [[], ['hook', 'claude-code', 'pre-tool-use']]) {
    const refused = run(HOOK, args, bash('openintend approve demo'), root);
    expect(refused.exitCode).toBe(2);
    expect(refused.stderr).toMatch(/Rule 1/);
    expect(run(HOOK, args, bash('openintend verify demo'), root).exitCode).toBe(0);
  }
});

test('wrapper: the guard script exports the guard and needs a base', async () => {
  const mod = await import('../scripts/ci-guard.mjs');
  expect(typeof mod.guard).toBe('function');
  const r = run(join(REPO, 'scripts', 'ci-guard.mjs'), [], '', REPO);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toMatch(/[Uu]sage/);
});

test('not built: the hook script refuses what it would check and names the build', () => {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-unbuilt-')));
  mkdirSync(join(copy, 'scripts'));
  copyFileSync(HOOK, join(copy, 'scripts', 'claude-hook.mjs'));
  const script = join(copy, 'scripts', 'claude-hook.mjs');

  const approve = run(script, [], bash('node bin/openintend.js approve demo'), copy);
  expect(approve.exitCode).toBe(2);
  expect(approve.stderr).toMatch(/npm run build/);

  const edit = JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: join(copy, 'openintend/ledger.jsonl') } });
  expect(run(script, [], edit, copy).exitCode).toBe(2);

  const settings = JSON.stringify({ tool_name: 'Write', tool_input: { file_path: join(copy, '.claude/settings.json'), content: '{}' } });
  expect(run(script, [], settings, copy).exitCode).toBe(2);

  expect(run(script, [], bash('npm ci && npm run build'), copy).exitCode).toBe(0);
  const src = JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: join(copy, 'src/x.ts') } });
  expect(run(script, [], src, copy).exitCode).toBe(0);
});

test('dependencies: the runtime dependencies are commander and yaml only', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
});
