#!/usr/bin/env node
// The build identity of a source tree: the commit it was built from, and whether the tree
// had changes that reach the pack. `npm run build` runs this file after tsc, which writes
// the clone's record, dist/build.json; scripts/pack.mjs imports it to stamp a pack.
// `ivk --version` reads the record (src/build-identity.ts) and runs no git.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Characters of the commit in a stamped version. */
export const SHORT = 12;

/** An identity git cannot give: the pack is unstamped and `--version` says unknown. */
export const UNKNOWN = Object.freeze({ commit: null, modified: null });

function gitOut(root, args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return r.error || r.status !== 0 ? null : r.stdout;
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
 * ignored or not, lies under what the pack holds or is built from.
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
  return { commit, modified: false };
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
