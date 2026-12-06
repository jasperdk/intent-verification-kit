import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';

/** Folders and files that are never part of the checked state, wherever they are. */
const SKIPPED = new Set(['.git', 'node_modules']);

/**
 * What the workflow itself writes in the folder of the change being verified: a run,
 * its report, an approval or a review must not make the run they belong to stale. The
 * intent and the spec of the change are compared by their own hashes; `change.yaml`
 * is covered by the approval.
 */
const OWN_RECORDS = new Set(['change.yaml', 'verify.yaml', 'fidelity.md', 'loop.yaml', 'reviews']);

/**
 * One hash of everything a check command could read: every file under the project
 * root, by path and content, except `.git` and `node_modules` at any depth and the
 * workflow's own records of the change `id`. A link is hashed as where it points, not
 * followed. `null` when a file cannot be read: an unknown state is never reused.
 */
export function checkedState(root: string, id: string): string | null {
  const hash = createHash('sha256');
  const own = `openintend/changes/${id}`;
  const walk = (rel: string): void => {
    const names = readdirSync(rel === '' ? root : join(root, rel)).sort();
    for (const name of names) {
      if (SKIPPED.has(name)) continue;
      if (rel === own && OWN_RECORDS.has(name)) continue;
      const path = rel === '' ? name : `${rel}/${name}`;
      const stat = lstatSync(join(root, path));
      if (stat.isDirectory()) {
        walk(path);
        continue;
      }
      const content = stat.isSymbolicLink()
        ? `link:${readlinkSync(join(root, path))}`
        : stat.isFile()
          ? createHash('sha256').update(readFileSync(join(root, path))).digest('hex')
          : 'other';
      hash.update(`${path}\0${content}\0`);
    }
  };
  try {
    walk('');
  } catch {
    return null;
  }
  return hash.digest('hex');
}
