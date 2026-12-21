#!/usr/bin/env node
// The release check: `npm publish` runs it first (`prepublishOnly` in package.json),
// so a publish from an unbuilt or changed clone cannot ship an empty, stale or wrong
// package. It refuses uncommitted changes, builds dist/ from scratch, packs the
// package and runs the packed CLI in a new project, away from this repository.
// Exit 0: ready to publish. Exit 1: npm publish stops; the message says why.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const WINDOWS = process.platform === 'win32';

/** Files the package cannot work without. */
const REQUIRED = [
  'package.json',
  'README.md',
  'LICENSE',
  'bin/ivk.js',
  'dist/cli.js',
  'dist/index.js',
  'dist/index.d.ts',
  'adapters/claude-code/index.mjs',
  'schemas/change.schema.json',
];
/** Folders of the repository that never belong in the package. */
const NEVER = ['src/', 'tests/', 'ivk/', 'evals/', 'docs/', 'site/', 'examples/', 'scripts/', 'node_modules/', '.github/', '.claude/'];

function refuse(reason) {
  process.stderr.write(`Release check failed: ${reason}\nNothing was published.\n`);
  process.exit(1);
}

// npm (11.20 and later) turns on Node's compile cache, which writes node-compile-cache in the
// temporary folder: a program this check starts for its own work leaves nothing there.
const CHILD_ENV = { ...process.env, NODE_DISABLE_COMPILE_CACHE: '1' };

function run(command, args, cwd, shell = false) {
  const r = spawnSync(command, args, { cwd, encoding: 'utf8', shell, env: CHILD_ENV });
  if (r.error) refuse(`"${command} ${args.join(' ')}" could not start: ${r.error.message}`);
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

// 1. The package is built from committed files only.
const status = run('git', ['status', '--porcelain'], ROOT);
if (status.status !== 0) refuse('this is not a git clone; publish from a fresh clone of the repository.');
if (status.stdout.trim() !== '') {
  refuse(`the clone has uncommitted changes, which would be published:\n${status.stdout.trimEnd()}\nPublish from a fresh clone of main.`);
}

// 2. dist/ from scratch: no empty dist, and no file left over from an earlier build.
rmSync(join(ROOT, 'dist'), { recursive: true, force: true });
const build = run('npm', ['run', 'build'], ROOT, WINDOWS);
if (build.status !== 0) refuse(`npm run build failed:\n${build.stdout}${build.stderr}`);

// 3. What npm would publish. The folder is made as ivk makes its own (dist/temp.js, just built):
// after a sweep of ivk's old leftovers, in a root a watcher removes if this script is killed.
const { makeTemporaryFolder, removeTemporaryFolder } = await import(pathToFileURL(join(ROOT, 'dist', 'temp.js')).href);
const work = makeTemporaryFolder('ivk-release-');
// Removed however the check ends: passed, refused, an error, or stopped by a signal.
const removeWork = () => removeTemporaryFolder(work);
process.on('exit', removeWork);
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.once(signal, () => {
    removeWork();
    process.kill(process.pid, signal);
  });
}
{
  // npm publish passes its config on as npm_config_*: --dry-run=false keeps a rehearsal's dry run from this pack.
  const pack = run('npm', ['pack', '--json', '--ignore-scripts', '--dry-run=false', '--pack-destination', work], ROOT, WINDOWS);
  if (pack.status !== 0) refuse(`npm pack failed:\n${pack.stderr}`);
  const [packed] = JSON.parse(pack.stdout);
  const files = packed.files.map((f) => f.path);
  const missing = REQUIRED.filter((f) => !files.includes(f));
  if (missing.length > 0) refuse(`the package would lack ${missing.join(', ')}; check "files" in package.json.`);
  const extra = files.filter((f) => NEVER.some((folder) => f.startsWith(folder)));
  if (extra.length > 0) refuse(`the package would hold files that do not belong in it: ${extra.join(', ')}.`);

  // 4. The packed CLI works in a new project, with nothing from this repository but its dependencies.
  const unpacked = join(work, 'unpacked');
  mkdirSync(unpacked);
  const untar = run('tar', ['-xzf', join(work, packed.filename), '-C', unpacked], ROOT);
  if (untar.status !== 0) refuse(`the packed file could not be unpacked:\n${untar.stderr}`);
  const pkg = join(unpacked, 'package');
  symlinkSync(join(ROOT, 'node_modules'), join(pkg, 'node_modules'), 'junction');
  const project = join(work, 'project');
  mkdirSync(project);
  run('git', ['init', '-q'], project);
  const ivk = (...args) => {
    const r = run('node', [join(pkg, 'bin', 'ivk.js'), ...args], project);
    if (r.status !== 0) refuse(`the packed "ivk ${args.join(' ')}" exited ${r.status} in a new project:\n${r.stdout}${r.stderr}`);
    return r.stdout.trim();
  };
  const shown = ivk('--version');
  if (shown !== version) refuse(`the packed "ivk --version" prints ${shown}, package.json says ${version}.`);
  ivk('init');
  ivk('validate');
  // With a capability, as init suggests: a change without one changes nothing and fails validate.
  // Its unfilled intent template fails validate too, so status reads it instead.
  ivk('new', 'release-check', '--capability', 'release-check');
  ivk('status', 'release-check');

  process.stdout.write(`Release check passed: ivk ${version}, ${files.length} files; init, validate, new and status work in a new project.\n`);
}
