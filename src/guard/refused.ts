import { readdirSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { REFUSAL_FILE } from '../archive/queue.js';
import { agentNext } from '../hints.js';
import { PROJECT_FOLDER } from '../project.js';
import { fold } from './doubles.js';
import { fingerprint } from './fingerprint.js';

/**
 * Rule T of the guard (refused-record-bound): a change's `refused.yaml` is written only by the
 * archive job, on the default branch. A pull request that adds, alters or removes one is a
 * finding, which the label `owner-step` does not cover: no owner step writes the record. The
 * name counts in any letter case or Unicode form (`fold`), also where the base holds no record,
 * since a Mac or Windows checkout reads such a file as the record.
 *
 * `ivk archive` moves the record with its change folder: that passes when the archive holds
 * exactly the records the base holds for the change, and is a finding otherwise (as for
 * `loop.yaml`, rule D). A change folder dropped as a whole is judged by the other rules. A
 * re-queue writes only `queued.yaml` and leaves the record as it is.
 */

const CHANGES = `${PROJECT_FOLDER}/changes`;
const NAME = fold(REFUSAL_FILE);

/**
 * Every file under `ivk/changes` by its path; a folder named like the record counts by the files in it.
 * A folder reached through a link is walked too, as the CLI reads a change through one; each real
 * folder once, so a link back into the walk ends there.
 */
function changeFiles(root: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const walk = (rel: string) => {
    let entries;
    try {
      const real = realpathSync(join(root, rel));
      if (seen.has(real)) return;
      seen.add(real);
      entries = readdirSync(join(root, rel), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = `${rel}/${entry.name}`;
      if (entry.isDirectory() || (entry.isSymbolicLink() && isFolder(join(root, path)))) walk(path);
      else out.push(path);
    }
  };
  walk(CHANGES);
  return out;
}

/** Whether a path leads to a folder, following links. */
function isFolder(abs: string): boolean {
  try {
    return statSync(abs).isDirectory();
  } catch {
    return false;
  }
}

/** Whether a path is a refusal record of an open change, in any case or Unicode form of its name. */
const openRecord = (path: string): boolean => {
  const parts = path.split('/');
  return parts.length >= 4 && fold(parts[2]) !== 'archive' && fold(parts[3]) === NAME;
};

/** The record paths of an archived change's folder (`ivk/changes/archive/<date>-<id>`). */
const recordsIn = (paths: readonly string[], folder: string): string[] =>
  paths.filter((path) => path.startsWith(`${folder}/`) && fold(path.slice(folder.length + 1).split('/')[0]) === NAME);

const JOB_ONLY =
  "is the archive job's refusal record: only the archive job writes it, on the default branch, and the label owner-step does not cover it";

export function refusalFindings({ base, head, archived }: { base: string; head: string; archived: ReadonlyMap<string, string> }): string[] {
  const found: string[] = [];
  const basePaths = changeFiles(base);
  const headPaths = changeFiles(head);
  const differs = (path: string, from = path) => fingerprint(base, from) !== fingerprint(head, path);

  // Open changes: a record added, altered or removed.
  const archivedFrom = new Set([...archived.keys()].map((id) => `${CHANGES}/${id}`));
  for (const path of [...new Set([...basePaths, ...headPaths].filter(openRecord))].sort()) {
    if (!differs(path)) continue;
    const folder = path.split('/').slice(0, 3).join('/');
    // The archive moved it: judged below, in the archive folder.
    if (archivedFrom.has(folder) && !headPaths.includes(path)) continue;
    // The change folder was dropped as a whole: the other rules judge that.
    if (!headPaths.some((p) => p.startsWith(`${folder}/`))) continue;
    const id = path.split('/')[2];
    found.push(
      `${path}: added, altered or removed. It ${JOB_ONLY}. ` +
        agentNext(
          `put ${path} back as it is on the base branch, or leave it out where the base has none; ` +
            `a refused change is corrected and queued again with ivk archive ${id} --queue`,
        ),
    );
  }

  // Archived changes: the archive holds exactly the records the base holds for the change.
  for (const [id, folder] of archived) {
    const from = `${CHANGES}/${id}`;
    const moved = new Map(recordsIn(basePaths, from).map((path) => [`${folder}${path.slice(from.length)}`, path]));
    for (const path of [...new Set([...moved.keys(), ...recordsIn(headPaths, folder)])].sort()) {
      const was = moved.get(path);
      if (was !== undefined && headPaths.includes(path) && !differs(path, was)) continue;
      found.push(
        `${path}: the archive does not hold the refusal record of "${id}" as the base branch has it. It ${JOB_ONLY}, ` +
          'and "ivk archive" moves it as it is. ' +
          agentNext(`take the archive back with ivk archive ${id} --undo, put ${from}/${REFUSAL_FILE} back as it is on the base branch, and archive again`),
      );
    }
  }
  return found;
}
