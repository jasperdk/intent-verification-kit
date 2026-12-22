#!/usr/bin/env node
// The build identity of a source tree: the commit it was built from, and whether the tree
// had changes that reach the pack. `npm run build` runs this file after tsc, which writes
// the clone's record, dist/build.json; scripts/pack.mjs imports it to stamp a pack.
// `ivk --version` reads the record (src/build-identity.ts) and runs no git.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Characters of the commit in a stamped version. */
export const SHORT = 12;

/** An identity git cannot give: the pack is unstamped and `--version` says unknown. */
export const UNKNOWN = Object.freeze({ commit: null, modified: null });

/**
 * The environment git runs in: the caller's without its GIT_* variables, so a variable that
 * points git at another repository (as inside a git hook) cannot lend the kit that one's commit.
 */
function gitEnv() {
  return Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_/i.test(name)));
}

function gitOut(root, args) {
  // fsmonitor off: git status reads the files themselves, not a daemon's account of them.
  const r = spawnSync('git', ['-c', 'core.fsmonitor=false', ...args], { cwd: root, encoding: 'utf8', env: gitEnv(), maxBuffer: 64 * 1024 * 1024 });
  return r.error || r.status !== 0 ? null : r.stdout;
}

/** The id git gives `content` as a blob, in the repository's object format. */
function blobId(format, content) {
  return createHash(format === 'sha256' ? 'sha256' : 'sha1')
    .update(`blob ${content.length}\0`)
    .update(content)
    .digest('hex');
}

/**
 * Whether what the pack is built from, every file under `inputs`, has the bytes and the mode
 * the commit has, and no file more or less. git status alone does not show every way a tree
 * differs from its commit (a sparse checkout, an index entry told to be left alone, a filter),
 * so this reads the files themselves. `null` when git cannot list the commit's tree.
 */
function matchesCommit(root, inputs) {
  const format = (gitOut(root, ['rev-parse', '--show-object-format']) ?? 'sha1').trim();
  const listed = gitOut(root, ['ls-tree', '-r', '-z', '--full-tree', 'HEAD', '--', ...inputs]);
  if (listed === null) return null;
  const tree = new Map();
  for (const entry of listed.split('\0').filter(Boolean)) {
    const tab = entry.indexOf('\t');
    const [mode, , id] = entry.slice(0, tab).split(' ');
    tree.set(entry.slice(tab + 1), { mode, id });
  }
  const seen = new Set();
  const walk = (path) => {
    const full = join(root, path);
    const stat = lstatSync(full);
    if (stat.isDirectory()) {
      for (const name of readdirSync(full)) if (!walk(`${path}/${name}`)) return false;
      return true;
    }
    seen.add(path);
    const committed = tree.get(path);
    if (committed === undefined) return false;
    const link = stat.isSymbolicLink();
    const content = link ? Buffer.from(readlinkSync(full)) : readFileSync(full);
    const mode = link ? '120000' : process.platform !== 'win32' && stat.mode & 0o111 ? '100755' : '100644';
    if (committed.id !== blobId(format, content)) return false;
    // Windows keeps no executable bit: there only the bytes are compared.
    return process.platform === 'win32' && !link ? committed.mode.startsWith('100') : committed.mode === mode;
  };
  for (const input of inputs) if (existsSync(join(root, input)) && !walk(input)) return false;
  return [...tree.keys()].every((path) => seen.has(path));
}

/**
 * What of the tree reaches the pack besides tracked content: the `files` folders of
 * package.json (dist/ is the build's output, not an input), the sources tsc compiles into
 * dist/, and the files npm always packs.
 */
function packedInputs(root) {
  const { files = [] } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const folders = files.filter((f) => !f.startsWith('!') && f !== 'dist').map((f) => f.replace(/\/+$/, ''));
  return [...folders, 'src', 'package.json', 'tsconfig.json', 'README.md', 'LICENSE'];
}

/**
 * The identity of the tree at `root`: `{ commit, modified }`, or both `null` when git cannot
 * answer (no git, no commit, `root` is not the top of its own checkout, git status fails).
 * Modified: a tracked file differs from the commit, staged or not, or an untracked file,
 * ignored or not, lies under what the pack holds or is built from, or a file of that differs
 * from the commit's in bytes, mode or presence however git status reports it.
 */
export function treeIdentity(root) {
  const top = gitOut(root, ['rev-parse', '--show-toplevel']);
  if (top === null) return { ...UNKNOWN };
  let same;
  try {
    same = realpathSync(top.trim()) === realpathSync(root);
  } catch {
    same = false;
  }
  if (!same) return { ...UNKNOWN };
  const head = gitOut(root, ['rev-parse', '--verify', '--quiet', 'HEAD^{commit}']);
  const commit = head?.trim() ?? '';
  if (!/^[0-9a-f]{40}$/.test(commit)) return { ...UNKNOWN };
  const status = gitOut(root, ['status', '--porcelain=v1', '-z', '--ignored=matching', '--untracked-files=all']);
  if (status === null) return { ...UNKNOWN };
  const inputs = packedInputs(root);
  const reaches = (path) => inputs.some((input) => path === input || path.startsWith(`${input}/`));
  for (const entry of status.split('\0').filter(Boolean)) {
    // A tracked change ends the reading, so a rename's second path is never read as an entry.
    const code = entry.slice(0, 2);
    if (code !== '??' && code !== '!!') return { commit, modified: true };
    if (reaches(entry.slice(3))) return { commit, modified: true };
  }
  const matches = matchesCommit(root, inputs);
  if (matches === null) return { ...UNKNOWN };
  return { commit, modified: !matches };
}

/** The version stamped with an identity: `<version>+<short commit>[.modified]`; the plain version when it is unknown. */
export function stampVersion(version, identity) {
  const plain = String(version).split('+')[0];
  if (identity.commit === null) return plain;
  return `${plain}+${identity.commit.slice(0, SHORT)}${identity.modified ? '.modified' : ''}`;
}

/** Write the clone's record, dist/build.json, for the tree at `root`. */
export function writeRecord(root) {
  const identity = treeIdentity(root);
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist', 'build.json'), `${JSON.stringify(identity)}\n`);
  return identity;
}

if (process.argv[1] !== undefined && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  writeRecord(fileURLToPath(new URL('..', import.meta.url)));
}
