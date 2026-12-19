import { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changesDir, loadChange } from '../change/load.js';
import { MOVED_CODE } from '../change/moved-items.js';
import { projectIntentFiles, validateFiles } from '../commands/validate.js';
import { PROJECT_FOLDER } from '../project.js';
import { publishOnBench } from './approved.js';

/**
 * The notices of archive-keeps-main-green for a pull request that queues archives: each queued
 * change is archived on a copy of the pull request's project (its `ivk/` folder) and `validate`
 * runs there; each error, or `delta-item-moved` warning, in another open change that `validate`
 * does not report on the pull request's own project is a notice naming that change, the issue and
 * whether the archive job goes ahead past it (a moved named item) or waits for it. A notice fails
 * nothing: the job handles both kinds. No test is run.
 */
export function queuedBreakNotices(head: string, queued: string[]): string[] {
  if (queued.length === 0 || !existsSync(join(head, PROJECT_FOLDER))) return [];
  const notices: string[] = [];
  for (const id of queued) {
    const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-queued-')));
    try {
      cpSync(join(head, PROJECT_FOLDER), join(copy, PROJECT_FOLDER), { recursive: true });
      const before = issuesOf(copy, id);
      const change = loadChange(copy, id);
      const today = new Date().toISOString().slice(0, 10);
      publishOnBench(change, today);
      // Filed under the archive as `ivk archive` files it, so that validate sees which archive moved an item.
      const archive = join(changesDir(copy), 'archive');
      mkdirSync(archive, { recursive: true });
      renameSync(change.dir, join(archive, `${today}-${id}`));
      for (const after of issuesOf(copy, id).values()) {
        if (before.has(after.key)) continue;
        const kind = after.code === MOVED_CODE ? 'the archive goes ahead past it (a moved named item; the change is corrected after the archive)' : 'the archive job waits for it until its owner corrects it';
        notices.push(`queued ${id}: its archive makes ${after.where} report ${after.code} ${after.message}; ${kind}`);
      }
    } catch {
      // The notice is advice: what cannot be worked out here is the job's to find.
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  }
  return notices;
}

interface Found {
  key: string;
  where: string;
  code: string;
  message: string;
}

/** The errors and `delta-item-moved` warnings of the open changes other than `id`, by file, code and message. */
function issuesOf(root: string, id: string): Map<string, Found> {
  const found = new Map<string, Found>();
  const own = `${PROJECT_FOLDER}/changes/${id}/`;
  for (const report of validateFiles(root, projectIntentFiles(root)).reports) {
    if (!report.path.startsWith(`${PROJECT_FOLDER}/changes/`) || report.path.startsWith(own) || report.path.startsWith(`${PROJECT_FOLDER}/changes/archive/`)) continue;
    for (const issue of report.issues) {
      if (issue.level !== 'error' && issue.code !== MOVED_CODE) continue;
      const key = `${report.path}\u0000${issue.code}\u0000${issue.message}`;
      found.set(key, { key, where: issue.line === undefined ? report.path : `${report.path}:${issue.line}`, code: issue.code, message: issue.message });
    }
  }
  return found;
}
