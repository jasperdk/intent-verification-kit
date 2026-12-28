#!/usr/bin/env node
// The pack command: `npm run pack -- <folder>`. It packs the kit from the tree as it is,
// with the version stamped by the build identity (scripts/build-identity.mjs):
// `<version>+<short commit>`, `.modified` for a modified tree, unstamped outside the tree's
// own git checkout. It compiles src/ into a staged copy in the temporary folder and packs
// that, so nothing of the clone changes, dist/ included; the staged copy is removed however
// the pack ends. A pack stopped by a signal stops its build or npm pack, writes no kit and
// ends by that signal. Exit 0 packed, 1 the build or the pack failed, 2 wrong usage.
import { spawn } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampVersion, treeIdentity } from './build-identity.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WINDOWS = process.platform === 'win32';
// npm (11.20 and later) turns on Node's compile cache in the temporary folder: keep it off.
const CHILD_ENV = { ...process.env, NODE_DISABLE_COMPILE_CACHE: '1' };

const args = process.argv.slice(2);
if (args.length !== 1 || args[0] === '') {
  process.stderr.write('Usage: npm run pack -- <folder>\nThe folder is where the packed kit is written, such as vendor/ of your project.\n');
  process.exit(2);
}
// npm run starts a script at the package root; INIT_CWD is where it was typed.
const destination = resolve(process.env.INIT_CWD ?? process.cwd(), args[0]);

function fail(reason) {
  process.stderr.write(`Pack failed: ${reason}\nNothing was packed.\n`);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const identity = treeIdentity(ROOT);
const version = stampVersion(pkg.version, identity);

const stage = mkdtempSync(join(tmpdir(), 'ivk-pack-'));
const removeStage = () => rmSync(stage, { recursive: true, force: true });
process.on('exit', removeStage);

/** The child running now (tsc or npm pack), stopped with the pack. */
let current = null;
let stopping = null;
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.once(signal, () => {
    stopping = signal;
    stopChild(signal);
    removeStage();
    process.stderr.write(`Pack stopped by ${signal}.\nNothing was packed.\n`);
    // The listener is gone, so this ends the process by the signal, which is no success.
    process.kill(process.pid, signal);
  });
}

/** Stop the running child and everything it started: on POSIX each child leads its own process group. */
function stopChild(signal) {
  if (current === null) return;
  try {
    if (WINDOWS) current.kill(signal);
    else process.kill(-current.pid, signal);
  } catch {
    // It has ended already.
  }
}

/** Run `command` and wait for it: `{ status, signal, stdout, stderr }`. Never resolves once the pack is stopping. */
function run(command, commandArgs, cwd) {
  return new Promise((resolveRun) => {
    const child = spawn(command, commandArgs, { cwd, env: CHILD_ENV, shell: WINDOWS, detached: !WINDOWS });
    current = child;
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', (error) => resolveRun({ status: null, signal: null, stdout, stderr: `${stderr}${error.message}` }));
    child.on('close', (status, signal) => {
      current = null;
      if (stopping === null) resolveRun({ status, signal, stdout, stderr });
    });
  });
}

/** Why a child did not succeed, also when a signal ended it and it said nothing. */
const why = (r) => `${r.stdout}${r.stderr}`.trim() || (r.signal ? `it was stopped by ${r.signal}` : `it exited ${r.status}`);

const where = identity.commit === null ? 'a tree outside its own git checkout' : `commit ${identity.commit}${identity.modified ? ' with changes' : ''}`;
process.stderr.write(`Building ivk ${version} from ${where}...\n`);
const tscBin = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
if (!existsSync(tscBin)) fail('TypeScript is not installed in this clone: run npm ci first.');
const tsc = await run(process.execPath, [tscBin, '-p', join(ROOT, 'tsconfig.json'), '--outDir', join(stage, 'dist')], ROOT);
if (tsc.status !== 0) fail(`the build failed: ${why(tsc)}`);

const kit = join(stage, 'kit');
for (const entry of [...pkg.files.filter((f) => !f.startsWith('!') && f !== 'dist'), 'README.md', 'LICENSE']) {
  if (existsSync(join(ROOT, entry))) cpSync(join(ROOT, entry), join(kit, entry), { recursive: true });
}
cpSync(join(stage, 'dist'), join(kit, 'dist'), { recursive: true });
const staged = { ...pkg, version };
if (identity.commit !== null) staged.buildIdentity = { commit: identity.commit, modified: identity.modified };
writeFileSync(join(kit, 'package.json'), `${JSON.stringify(staged, null, 2)}\n`);

// Packed inside the staged copy, and copied out only once npm is done: a stopped pack leaves no kit behind.
const packedInto = join(stage, 'out');
mkdirSync(packedInto);
const packed = await run('npm', ['pack', '--json', '--ignore-scripts', '--dry-run=false', '--pack-destination', packedInto], kit);
if (packed.status !== 0) fail(`npm pack failed: ${why(packed)}`);
const [{ filename }] = JSON.parse(packed.stdout);
try {
  mkdirSync(destination, { recursive: true });
  copyFileSync(join(packedInto, filename), join(destination, filename));
} catch (error) {
  fail(`the kit could not be written to ${destination}: ${error.message}`);
}
const file = join(destination, filename);
// A path inside the folder the command was typed in is shown from there; any other in full.
const fromHere = relative(process.env.INIT_CWD ?? process.cwd(), file);
const shown = fromHere === '' || fromHere.startsWith('..') || isAbsolute(fromHere) ? file : fromHere;
const stamp = identity.commit === null ? 'unstamped: no commit of its own to name' : `built from ${where}`;
process.stdout.write(`Packed ${shown}: ivk ${version}, ${stamp}.\n`);
