#!/usr/bin/env node
// The pack command: `npm run pack -- <folder>`. It packs the kit from the tree as it is,
// with the version stamped by the build identity (scripts/build-identity.mjs):
// `<version>+<short commit>`, `.modified` for a modified tree, unstamped outside the tree's
// own git checkout. It compiles src/ into a staged copy in the temporary folder and packs
// that, so nothing of the clone changes, dist/ included; the staged copy is removed however
// the pack ends. Exit 0 packed, 1 the build or the pack failed, 2 wrong usage.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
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
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.once(signal, () => {
    removeStage();
    process.kill(process.pid, signal);
  });
}

const where = identity.commit === null ? 'a tree outside its own git checkout' : `commit ${identity.commit}${identity.modified ? ' with changes' : ''}`;
process.stderr.write(`Building ivk ${version} from ${where}...\n`);
const tsc = spawnSync('npx', ['tsc', '-p', join(ROOT, 'tsconfig.json'), '--outDir', join(stage, 'dist')], {
  cwd: ROOT,
  encoding: 'utf8',
  env: CHILD_ENV,
  shell: WINDOWS,
});
if (tsc.error || tsc.status !== 0) fail(`the build failed:\n${tsc.stdout ?? ''}${tsc.stderr ?? tsc.error?.message ?? ''}`);

for (const entry of [...pkg.files.filter((f) => !f.startsWith('!') && f !== 'dist'), 'README.md', 'LICENSE']) {
  if (existsSync(join(ROOT, entry))) cpSync(join(ROOT, entry), join(stage, entry), { recursive: true });
}
const staged = { ...pkg, version };
if (identity.commit !== null) staged.buildIdentity = { commit: identity.commit, modified: identity.modified };
writeFileSync(join(stage, 'package.json'), `${JSON.stringify(staged, null, 2)}\n`);

try {
  mkdirSync(destination, { recursive: true });
} catch (error) {
  fail(`the folder ${destination} could not be made: ${error.message}`);
}
const packed = spawnSync('npm', ['pack', '--json', '--ignore-scripts', '--dry-run=false', '--pack-destination', destination], {
  cwd: stage,
  encoding: 'utf8',
  env: CHILD_ENV,
  shell: WINDOWS,
});
if (packed.error || packed.status !== 0) fail(`npm pack failed:\n${packed.stderr ?? packed.error?.message ?? ''}`);
const [{ filename }] = JSON.parse(packed.stdout);
const file = join(destination, filename);
const shown = relative(process.env.INIT_CWD ?? process.cwd(), file) || file;
const stamp = identity.commit === null ? 'unstamped: no commit of its own to name' : `built from ${where}`;
process.stdout.write(`Packed ${shown}: ivk ${version}, ${stamp}.\n`);
