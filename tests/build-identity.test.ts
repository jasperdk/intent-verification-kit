// The build identity of a kit: the pack command stamps it, `ivk --version` answers it,
// the clone records it at build time, and nothing else reads it (build-identity).
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, vi } from 'vitest';

// Each test copies the source, builds or packs it, and starts the CLI: minutes on a busy machine.
vi.setConfig({ testTimeout: 300_000 });

const REPO = join(import.meta.dirname, '..');
const PKG = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as {
  version: string;
  files: string[];
  dependencies: Record<string, string>;
  buildIdentity?: unknown;
};
const PLAIN = PKG.version;
const WINDOWS = process.platform === 'win32';
// npm (11.20 and later) turns on Node's compile cache in the temporary folder; tests keep it off.
const ENV = { ...process.env, NODE_DISABLE_COMPILE_CACHE: '1' };

const temp = (prefix: string) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

const run = (command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = ENV) => {
  const r = spawnSync(command, args, { cwd, encoding: 'utf8', env, shell: WINDOWS && command === 'npm' });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
};

const git = (cwd: string, ...args: string[]) => {
  const r = run('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', ...args], cwd);
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};

/** A copy of the source as a clone holds it, this checkout's node_modules linked in; with `commit`, a git checkout of one commit. */
function sourceCopy(options: { commit?: boolean; into?: string } = {}): string {
  const dir = options.into ?? temp('ivk-identity-');
  mkdirSync(dir, { recursive: true });
  for (const entry of ['package.json', 'tsconfig.json', 'README.md', 'LICENSE', 'src', 'bin', 'adapters', 'schemas', 'scripts']) {
    cpSync(join(REPO, entry), join(dir, entry), { recursive: true });
  }
  writeFileSync(join(dir, '.gitignore'), 'node_modules\ndist\n*.log\n');
  symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'), 'junction');
  if (options.commit !== false) {
    git(dir, 'init', '-q');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', 'source');
  }
  return dir;
}

const head = (dir: string) => git(dir, 'rev-parse', 'HEAD');

/** `npm run pack -- <args>` in `dir`. */
const pack = (dir: string, ...args: string[]) => run('npm', ['run', '--silent', 'pack', '--', ...args], dir);

/** The packed files in `folder`. */
const tarballs = (folder: string) => (existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.tgz')) : []);

/** The package.json and file list of a packed kit. */
function packed(file: string): { pkg: { version: string; buildIdentity?: { commit: string | null; modified: boolean | null } }; files: string[] } {
  const pkg = JSON.parse(run('tar', ['-xzOf', file, 'package/package.json'], REPO).stdout);
  const files = run('tar', ['-tzf', file], REPO).stdout.split('\n').filter(Boolean);
  return { pkg, files };
}

/** A packed kit unpacked, with this checkout's dependencies linked in: the folder holding its bin/ivk.js. */
function unpack(file: string): string {
  const dir = temp('ivk-unpacked-');
  const r = run('tar', ['-xzf', file, '-C', dir], REPO);
  if (r.status !== 0) throw new Error(r.stderr);
  const kit = join(dir, 'package');
  symlinkSync(join(REPO, 'node_modules'), join(kit, 'node_modules'), 'junction');
  return kit;
}

const ivk = (kit: string, args: string[], cwd = kit, env: NodeJS.ProcessEnv = ENV) =>
  run(process.execPath, [join(kit, 'bin', 'ivk.js'), ...args], cwd, env);

function versionJson(kit: string, env?: NodeJS.ProcessEnv) {
  const r = ivk(kit, ['--version', '--json'], kit, env);
  expect(r.status, r.stderr).toBe(0);
  return JSON.parse(r.stdout) as { version: string; commit: string | null; modified: boolean | null };
}

/** Pack `dir` into a new folder: the one packed file. */
function packOne(dir: string): string {
  const out = temp('ivk-vendor-');
  const r = pack(dir, out);
  expect(r.status, `${r.stdout}${r.stderr}`).toBe(0);
  const files = tarballs(out);
  expect(files).toHaveLength(1);
  return join(out, files[0]);
}

const short = (commit: string) => commit.slice(0, 12);

/** The scripts' own identity reader, imported at run time (it does not exist before this change). */
async function scripts(): Promise<{
  treeIdentity: (root: string) => { commit: string | null; modified: boolean | null };
  stampVersion: (version: string, identity: { commit: string | null; modified: boolean | null }) => string;
}> {
  return import(pathToFileURL(join(REPO, 'scripts', 'build-identity.mjs')).href);
}

/** Every file of `dir` but .git and node_modules, with its content hash: what a pack must not change. */
function snapshot(dir: string): string {
  const lines: string[] = [];
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder).sort()) {
      const path = join(folder, entry);
      const rel = relative(dir, path);
      if (rel === '.git' || rel === 'node_modules') continue;
      const stat = lstatSync(path);
      if (stat.isDirectory()) walk(path);
      else lines.push(`${rel} ${stat.mtimeMs} ${createHash('sha256').update(readFileSync(path)).digest('hex')}`);
    }
  };
  walk(dir);
  return `${run('git', ['status', '--porcelain', '--ignored', '--untracked-files=all'], dir).stdout}\n${lines.join('\n')}`;
}

test('build-identity: a clean commit packs stamped with the commit', () => {
  const dir = sourceCopy();
  const commit = head(dir);
  const outside = temp('ivk-vendor-');
  const r = pack(dir, join(outside, 'vendor'));
  expect(r.status, `${r.stdout}${r.stderr}`).toBe(0);
  const name = `ivk-${PLAIN}+${short(commit)}.tgz`;
  expect(tarballs(join(outside, 'vendor'))).toEqual([name]);
  // A folder outside the one the command was typed in is named in full.
  expect(r.stdout).toContain(join(outside, 'vendor', name));
  const { pkg, files } = packed(join(outside, 'vendor', name));
  expect(pkg.version).toBe(`${PLAIN}+${short(commit)}`);
  expect(pkg.buildIdentity).toEqual({ commit, modified: false });
  expect(files).toContain('package/dist/cli.js');
  expect(files).not.toContain('package/dist/build.json');
});

test('build-identity: a modified tree packs stamped modified', () => {
  const dir = sourceCopy();
  const commit = head(dir);
  writeFileSync(join(dir, 'README.md'), `${readFileSync(join(dir, 'README.md'), 'utf8')}\nA local note.\n`);
  const file = packOne(dir);
  expect(file.endsWith(`ivk-${PLAIN}+${short(commit)}.modified.tgz`)).toBe(true);
  const { pkg } = packed(file);
  expect(pkg.version).toBe(`${PLAIN}+${short(commit)}.modified`);
  expect(pkg.buildIdentity).toEqual({ commit, modified: true });
});

test('build-identity: a change counts when it reaches the pack', async () => {
  const { treeIdentity } = await scripts();
  const dir = sourceCopy();
  const commit = head(dir);
  expect(treeIdentity(dir)).toEqual({ commit, modified: false });

  // A staged change of a tracked file.
  writeFileSync(join(dir, 'LICENSE'), 'changed\n');
  git(dir, 'add', 'LICENSE');
  expect(treeIdentity(dir)).toEqual({ commit, modified: true });
  git(dir, 'reset', '-q', '--hard');

  // An untracked source file, which the build compiles into the pack.
  writeFileSync(join(dir, 'src', 'extra.ts'), 'export const extra = 1;\n');
  expect(treeIdentity(dir)).toEqual({ commit, modified: true });
  rmSync(join(dir, 'src', 'extra.ts'));

  // An ignored file under a packed folder: npm packs it all the same.
  writeFileSync(join(dir, 'adapters', 'debug.log'), 'x\n');
  expect(treeIdentity(dir)).toEqual({ commit, modified: true });
  rmSync(join(dir, 'adapters', 'debug.log'));

  // Neither an untracked note outside the pack nor an ignored file at the root is packed.
  mkdirSync(join(dir, 'docs'));
  writeFileSync(join(dir, 'docs', 'note.md'), 'a note\n');
  writeFileSync(join(dir, 'debug.log'), 'x\n');
  expect(treeIdentity(dir)).toEqual({ commit, modified: false });
});

test('build-identity: a tree git status does not show in full is modified', async () => {
  const { treeIdentity } = await scripts();
  // A sparse checkout leaves a packed folder out of the tree: git status lists nothing.
  const sparse = sourceCopy();
  git(sparse, 'sparse-checkout', 'set', '--no-cone', '/*', '!/schemas/');
  expect(existsSync(join(sparse, 'schemas'))).toBe(false);
  expect(run('git', ['status', '--porcelain'], sparse).stdout).toBe('');
  expect(treeIdentity(sparse)).toEqual({ commit: head(sparse), modified: true });
  // A source file edited after its index entry was told to be left alone: git status lists nothing.
  const hidden = sourceCopy();
  git(hidden, 'update-index', '--assume-unchanged', 'src/cli.ts');
  writeFileSync(join(hidden, 'src', 'cli.ts'), `${readFileSync(join(hidden, 'src', 'cli.ts'), 'utf8')}\n// changed\n`);
  expect(run('git', ['status', '--porcelain'], hidden).stdout).toBe('');
  expect(treeIdentity(hidden)).toEqual({ commit: head(hidden), modified: true });
});

test('build-identity: a git environment from outside is not the kit\'s', () => {
  const other = temp('ivk-other-');
  git(other, 'init', '-q');
  git(other, 'commit', '-q', '--allow-empty', '-m', 'another repository');
  const copy = sourceCopy({ commit: false });
  const env = { ...ENV, GIT_DIR: join(other, '.git'), GIT_WORK_TREE: copy };
  const script = `import(${JSON.stringify(pathToFileURL(join(copy, 'scripts', 'build-identity.mjs')).href)}).then((m) => process.stdout.write(JSON.stringify(m.treeIdentity(${JSON.stringify(copy)}))))`;
  const read = run(process.execPath, ['--input-type=module', '-e', script], copy, env);
  expect(read.status, read.stderr).toBe(0);
  expect(JSON.parse(read.stdout)).toEqual({ commit: null, modified: null });
  const out = temp('ivk-vendor-');
  const r = run('npm', ['run', '--silent', 'pack', '--', out], copy, env);
  expect(r.status, `${r.stdout}${r.stderr}`).toBe(0);
  expect(tarballs(out)).toEqual([`ivk-${PLAIN}.tgz`]);
});

test('build-identity: two commits and a change give three names', async () => {
  const { treeIdentity, stampVersion } = await scripts();
  const dir = sourceCopy();
  const first = stampVersion(PLAIN, treeIdentity(dir));
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'second');
  const second = stampVersion(PLAIN, treeIdentity(dir));
  writeFileSync(join(dir, 'README.md'), 'changed\n');
  const changed = stampVersion(PLAIN, treeIdentity(dir));
  expect(new Set([first, second, changed]).size).toBe(3);
  expect(second).toBe(`${PLAIN}+${short(head(dir))}`);
  expect(changed).toBe(`${PLAIN}+${short(head(dir))}.modified`);
  expect(stampVersion(PLAIN, { commit: null, modified: null })).toBe(PLAIN);
});

test('build-identity: outside its own git checkout the pack is unstamped', () => {
  const loose = sourceCopy({ commit: false });
  const outer = temp('ivk-outer-');
  git(outer, 'init', '-q');
  const nested = sourceCopy({ commit: false, into: join(outer, 'kit') });
  git(outer, 'add', '-A');
  git(outer, 'commit', '-q', '-m', 'another project');
  for (const dir of [loose, nested]) {
    const out = temp('ivk-vendor-');
    const r = pack(dir, out);
    expect(r.status, `${r.stdout}${r.stderr}`).toBe(0);
    expect(tarballs(out)).toEqual([`ivk-${PLAIN}.tgz`]);
    expect(r.stdout).toMatch(/unstamped/);
    const { pkg } = packed(join(out, `ivk-${PLAIN}.tgz`));
    expect(pkg.version).toBe(PLAIN);
    expect(pkg.buildIdentity).toBeUndefined();
  }
});

test('build-identity: npm ls and the lockfile show the stamp', () => {
  const dir = sourceCopy();
  const stamped = `${PLAIN}+${short(head(dir))}`;
  const project = temp('ivk-project-');
  writeFileSync(join(project, 'package.json'), JSON.stringify({ name: 'app', version: '1.0.0', private: true }));
  const vendor = join(project, 'vendor');
  const r = pack(dir, vendor);
  expect(r.status, `${r.stdout}${r.stderr}`).toBe(0);
  const install = run(
    'npm',
    ['install', '--save-dev', `./vendor/ivk-${stamped}.tgz`, '--prefer-offline', '--no-audit', '--no-fund', '--ignore-scripts'],
    project,
  );
  expect(install.status, install.stderr).toBe(0);
  expect(run('npm', ['ls', 'ivk'], project).stdout).toContain(`ivk@${stamped}`);
  const lock = JSON.parse(readFileSync(join(project, 'package-lock.json'), 'utf8'));
  expect(lock.packages['node_modules/ivk'].version).toBe(stamped);
});

test('build-identity: pack without one folder is wrong usage', () => {
  const dir = sourceCopy();
  const before = snapshot(dir);
  for (const args of [[], ['a', 'b']]) {
    const r = pack(dir, ...args);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/npm run pack -- <folder>/);
  }
  expect(snapshot(dir)).toBe(before);
});

test('build-identity: a stamped kit answers with its stamp', () => {
  const clean = sourceCopy();
  const modified = sourceCopy();
  writeFileSync(join(modified, 'README.md'), 'changed\n');
  for (const [dir, isModified] of [
    [clean, false],
    [modified, true],
  ] as const) {
    const commit = head(dir);
    const kit = unpack(packOne(dir));
    const version = `${PLAIN}+${short(commit)}${isModified ? '.modified' : ''}`;
    const plain = ivk(kit, ['--version']);
    expect(plain.status).toBe(0);
    expect(plain.stdout.trim()).toBe(version);
    expect(versionJson(kit)).toEqual({ version, commit, modified: isModified });
  }
});

test('build-identity: a kit without a stamp answers plain and unknown', () => {
  // Plain npm pack of a built clone: the clone's record stays behind.
  const clone = sourceCopy();
  expect(run('npm', ['run', 'build'], clone).status).toBe(0);
  const out = temp('ivk-vendor-');
  expect(run('npm', ['pack', '--ignore-scripts', '--pack-destination', out], clone).status).toBe(0);
  const plainPack = unpack(join(out, `ivk-${PLAIN}.tgz`));
  // The pack command outside git.
  const outsideGit = unpack(packOne(sourceCopy({ commit: false })));
  for (const kit of [plainPack, outsideGit]) {
    expect(ivk(kit, ['--version']).stdout.trim()).toBe(PLAIN);
    expect(versionJson(kit)).toEqual({ version: PLAIN, commit: null, modified: null });
  }
});

test('build-identity: a clone answers from its last build', () => {
  const dir = sourceCopy();
  const first = head(dir);
  expect(run('npm', ['run', 'build'], dir).status).toBe(0);
  expect(versionJson(dir)).toEqual({ version: `${PLAIN}+${short(first)}`, commit: first, modified: false });
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'second');
  const second = head(dir);
  expect(versionJson(dir).commit).toBe(first);
  expect(ivk(dir, ['--version']).stdout.trim()).toBe(`${PLAIN}+${short(first)}`);
  expect(run('npm', ['run', 'build'], dir).status).toBe(0);
  expect(versionJson(dir)).toEqual({ version: `${PLAIN}+${short(second)}`, commit: second, modified: false });
});

test('build-identity: a broken record answers unknown', () => {
  const dir = sourceCopy();
  expect(run('npm', ['run', 'build'], dir).status).toBe(0);
  for (const record of ['{ not json', JSON.stringify({ commit: 'abc123', modified: false }), JSON.stringify({ commit: 'a'.repeat(40), modified: 'no' })]) {
    writeFileSync(join(dir, 'dist', 'build.json'), record);
    expect(versionJson(dir)).toEqual({ version: PLAIN, commit: null, modified: null });
    expect(ivk(dir, ['--version']).stdout.trim()).toBe(PLAIN);
  }
});

test('build-identity: the README and the hooks page show it', () => {
  for (const page of ['README.md', 'docs/hooks.md']) {
    const text = readFileSync(join(REPO, page), 'utf8');
    expect(text, page).toContain('npm run pack -- ');
    expect(text, page).toMatch(/ivk-0\.1\.0\+<commit>\.tgz/);
    expect(text, page).toContain('ivk --version');
    expect(text, page).toMatch(/remove the old (packed )?file from `vendor\/`/i);
    expect(text, page).toMatch(/commit it was last built from, not the one checked out/);
    expect(text, page).toMatch(/pull-request run of CI stamps a merge commit that exists nowhere else/);
    expect(text, page).toMatch(/a claim by whoever packed[^.]*, not a proof/);
  }
});

test('build-identity: a pack that passes, fails or is stopped leaves the clone as it was', async () => {
  const dir = sourceCopy();
  expect(run('npm', ['run', 'build'], dir).status).toBe(0);
  writeFileSync(join(dir, 'blocker'), 'a file where the folder would go\n');
  const tmp = temp('ivk-pack-tmp-');
  const env = { ...ENV, TMPDIR: tmp, TMP: tmp, TEMP: tmp };
  const staged = () => readdirSync(tmp).filter((f) => f.startsWith('ivk-pack-'));
  const before = snapshot(dir);

  const passed = run('npm', ['run', '--silent', 'pack', '--', temp('ivk-vendor-')], dir, env);
  expect(passed.status, `${passed.stdout}${passed.stderr}`).toBe(0);
  expect(snapshot(dir)).toBe(before);
  expect(staged()).toEqual([]);

  const failed = run('npm', ['run', '--silent', 'pack', '--', join(dir, 'blocker', 'vendor')], dir, env);
  expect(failed.status).toBe(1);
  expect(snapshot(dir)).toBe(before);
  expect(staged()).toEqual([]);

  // Stopped while it builds: the script itself, so the signal reaches it and not npm.
  const stoppedOut = temp('ivk-vendor-');
  const child = spawn(process.execPath, [join(dir, 'scripts', 'pack.mjs'), stoppedOut], { cwd: dir, env });
  let stderr = '';
  const ended = new Promise<number | null>((resolve) => child.on('close', (code) => resolve(code)));
  await new Promise<void>((resolve, reject) => {
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
      if (/Building/.test(stderr)) resolve();
    });
    child.on('close', () => reject(new Error(`pack ended before it built: ${stderr}`)));
  });
  child.kill('SIGTERM');
  const code = await ended;
  // Stopped means stopped: no kit is written, and the exit is not a success.
  expect(code).not.toBe(0);
  expect(tarballs(stoppedOut)).toEqual([]);
  expect(stderr).toMatch(/Pack stopped by SIGTERM/);
  expect(snapshot(dir)).toBe(before);
  // The staged copy is removed however the pack ends; give a slow machine a moment.
  for (let i = 0; i < 50 && staged().length > 0; i++) await new Promise((r) => setTimeout(r, 200));
  expect(staged()).toEqual([]);
});

test('build-identity: the repository carries no build identity', () => {
  expect(PKG.version).not.toContain('+');
  expect(PKG.buildIdentity).toBeUndefined();
  expect(PKG.files).toContain('!dist/build.json');
  expect(run('git', ['check-ignore', '-q', 'dist/build.json'], REPO).status).toBe(0);
});

test('build-identity: the plain version drops the build metadata', async () => {
  const { plainVersion } = (await import(pathToFileURL(join(REPO, 'dist', 'build-identity.js')).href)) as {
    plainVersion: (version: string) => string;
  };
  for (const version of ['0.1.0', '0.1.0+abc', '0.1.0+abc.modified']) expect(plainVersion(version)).toBe('0.1.0');
});

test('build-identity: only --version reads the identity', () => {
  expect(existsSync(join(REPO, 'src', 'build-identity.ts'))).toBe(true);
  const readers: string[] = [];
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder)) {
      const path = join(folder, entry);
      if (lstatSync(path).isDirectory()) walk(path);
      else if (path.endsWith('.ts') && /from '(\.\.?\/)+build-identity\.js'/.test(readFileSync(path, 'utf8'))) readers.push(relative(REPO, path));
    }
  };
  walk(join(REPO, 'src'));
  expect(readers).toEqual([join('src', 'cli.ts')]);
  // The hook adapters and the scripts that decide do not read it either.
  for (const file of ['scripts/ci-guard.mjs', 'scripts/claude-hook.mjs', 'scripts/archive-job.mjs', 'scripts/review-check.mjs']) {
    expect(readFileSync(join(REPO, file), 'utf8'), file).not.toMatch(/build-identity|build\.json|buildIdentity/);
  }
});

test('build-identity: a plain pack carries the plain version and no record', () => {
  const dir = sourceCopy();
  expect(run('npm', ['run', 'build'], dir).status).toBe(0);
  expect(existsSync(join(dir, 'dist', 'build.json'))).toBe(true);
  const out = temp('ivk-vendor-');
  expect(run('npm', ['pack', '--ignore-scripts', '--pack-destination', out], dir).status).toBe(0);
  const { pkg, files } = packed(join(out, `ivk-${PLAIN}.tgz`));
  expect(pkg.version).toBe(PLAIN);
  expect(pkg.buildIdentity).toBeUndefined();
  expect(files).toContain('package/dist/cli.js');
  expect(files).not.toContain('package/dist/build.json');
});

test.skipIf(WINDOWS)('build-identity: --version runs no git', () => {
  const dir = sourceCopy();
  const commit = head(dir);
  const kit = unpack(packOne(dir));
  expect(run('npm', ['run', 'build'], dir).status).toBe(0);
  const bin = temp('ivk-fake-git-');
  const marker = join(bin, 'git-ran');
  writeFileSync(join(bin, 'git'), `#!/bin/sh\necho ran >> "${marker}"\nexit 1\n`);
  chmodSync(join(bin, 'git'), 0o755);
  const env = { ...ENV, PATH: [bin, dirname(process.execPath)].join(delimiter) };
  expect(versionJson(kit, env)).toEqual({ version: `${PLAIN}+${short(commit)}`, commit, modified: false });
  expect(versionJson(dir, env)).toEqual({ version: `${PLAIN}+${short(commit)}`, commit, modified: false });
  expect(existsSync(marker)).toBe(false);
});

test('build-identity: a stamp changes no other command', () => {
  const dir = sourceCopy();
  const stamped = unpack(packOne(dir));
  expect(run('npm', ['run', 'build'], dir).status).toBe(0);
  const out = temp('ivk-vendor-');
  expect(run('npm', ['pack', '--ignore-scripts', '--pack-destination', out], dir).status).toBe(0);
  const plain = unpack(join(out, `ivk-${PLAIN}.tgz`));
  const answers = (kit: string) => {
    const project = temp('ivk-project-');
    git(project, 'init', '-q');
    return ['init', 'validate'].map((command) => {
      const r = ivk(kit, [command], project);
      return { status: r.status, out: `${r.stdout}${r.stderr}`.replaceAll(project, '<project>') };
    });
  };
  expect(answers(stamped)).toEqual(answers(plain));
  expect(Object.keys(PKG.dependencies).sort()).toEqual(['commander', 'yaml']);
});
