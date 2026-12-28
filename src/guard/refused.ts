import { readdirSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { REFUSAL_FILE } from '../archive/queue.js';
import { agentNext } from '../hints.js';
import { PROJECT_FOLDER } from '../project.js';
import { fold } from './doubles.js';
import { fingerprint } from './fingerprint.js';

/**
 * Rule U of the guard (refused-record-bound): a change's `refused.yaml` is written only by the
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

/** The names in a folder, following a link to it; none when it is no folder. */
function namesIn(root: string, rel: string): string[] {
  try {
    return readdirSync(join(root, rel));
  } catch {
    return [];
  }
}

/** Whether a path leads to a folder, following links. */
function isFolder(abs: string): boolean {
  try {
    return statSync(abs).isDirectory();
  } catch {
    return false;
  }
}

/**
 * The record paths directly in a folder (a change folder, or its archive), the folder read through
 * a link as the CLI reads it: each entry whose name folds to the record's, and for a folder under
 * that name every file in it (an empty one counts by itself). Each change is read by its own path,
 * so no other path under `ivk/changes` that leads to the same folder changes what is read; only a
 * cycle on the current path ends the walk.
 */
function recordsUnder(root: string, folder: string): string[] {
  const out: string[] = [];
  const walk = (rel: string, within: readonly string[]) => {
    let real: string;
    try {
      real = realpathSync(join(root, rel));
    } catch {
      out.push(rel); // A link that leads nowhere: compared as a link.
      return;
    }
    const names = isFolder(join(root, rel)) && !within.includes(real) ? namesIn(root, rel) : [];
    if (names.length === 0) out.push(rel);
    for (const name of names) walk(`${rel}/${name}`, [...within, real]);
  };
  for (const name of namesIn(root, folder)) if (fold(name) === NAME) walk(`${folder}/${name}`, []);
  return out;
}

/** The record paths of every open change: each name directly under `ivk/changes` but the archive. */
const openRecords = (root: string): string[] =>
  namesIn(root, CHANGES)
    .filter((name) => fold(name) !== 'archive')
    .flatMap((name) => recordsUnder(root, `${CHANGES}/${name}`));

/** What a record path holds, for comparison: its bytes or link, a folder as such; null when absent. */
const print = (root: string, path: string): string | null => fingerprint(root, path) ?? (isFolder(join(root, path)) ? 'folder' : null);

const JOB_ONLY =
  "is the archive job's refusal record: only the archive job writes it, on the default branch, and the label owner-step does not cover it";

export function refusalFindings({ base, head, archived }: { base: string; head: string; archived: ReadonlyMap<string, string> }): string[] {
  const found: string[] = [];
  const differs = (path: string, from = path) => print(base, from) !== print(head, path);

  // Open changes: a record added, altered or removed.
  const baseRecords = openRecords(base);
  const headRecords = openRecords(head);
  const archivedFrom = new Set([...archived.keys()].map((id) => `${CHANGES}/${id}`));
  for (const path of [...new Set([...baseRecords, ...headRecords])].sort()) {
    if (!differs(path)) continue;
    const folder = path.split('/').slice(0, 3).join('/');
    // The archive moved it: judged below, in the archive folder.
    if (archivedFrom.has(folder) && !headRecords.includes(path)) continue;
    // The change folder was dropped as a whole: the other rules judge that.
    if (namesIn(head, folder).length === 0) continue;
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
    const moved = new Map(recordsUnder(base, from).map((path) => [`${folder}${path.slice(from.length)}`, path]));
    const inArchive = recordsUnder(head, folder);
    for (const path of [...new Set([...moved.keys(), ...inArchive])].sort()) {
      const was = moved.get(path);
      if (was !== undefined && inArchive.includes(path) && !differs(path, was)) continue;
      found.push(
        `${path}: the archive does not hold the refusal record of "${id}" as the base branch has it. It ${JOB_ONLY}, ` +
          'and "ivk archive" moves it as it is. ' +
          agentNext(`take the archive back with ivk archive ${id} --undo, put ${from}/${REFUSAL_FILE} back as it is on the base branch, and archive again`),
      );
    }
  }
  return found;
}
