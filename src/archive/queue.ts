import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';

/**
 * The records of archive-after-merge: `queued.yaml`, written by `ivk archive <change> --queue`
 * in the closing pull request, and `refused.yaml`, written by the archive job on the default
 * branch when it cannot archive a queued change. Neither proves anything: the guard and the
 * job work everything out again from the change folder.
 */

export const QUEUE_FILE = 'queued.yaml';
export const REFUSAL_FILE = 'refused.yaml';

export interface QueueRecord {
  /** The passing run `archive` would publish on. */
  run: number;
  intent: string;
  spec: string;
  /** The commit `--queue` ran at: every queuing changes the file, so it makes a commit of its own. */
  queued_on: string;
}

export interface RefusalRecord {
  /** The queuing commit the job took its tool from. */
  queued_at: string;
  /** The refusal, as `archive`, the guard or the job gave it. */
  reason: string;
  /**
   * The open change the archive waits for (archive-keeps-main-green): the archive would make
   * it report `error`, which its owner can correct first. The next run after the correction
   * archives the change without its being queued again.
   */
  waits_for?: string;
  /** With `waits_for`: the validate error the archive would cause in that change. */
  error?: string;
}

export function writeQueueRecord(dir: string, record: QueueRecord): void {
  writeFileSync(join(dir, QUEUE_FILE), stringify(record));
}

/** Whether a change folder holds a queue record. */
export const isQueued = (dir: string): boolean => existsSync(join(dir, QUEUE_FILE));

/** The refusal the job recorded for a change, or null when there is none or it does not read. */
export function readRefusal(dir: string): RefusalRecord | null {
  try {
    const data = parse(readFileSync(join(dir, REFUSAL_FILE), 'utf8')) as Partial<RefusalRecord> | null;
    if (typeof data?.queued_at !== 'string' || typeof data.reason !== 'string') return null;
    return {
      queued_at: data.queued_at,
      reason: data.reason,
      ...(typeof data.waits_for === 'string' ? { waits_for: data.waits_for } : {}),
      ...(typeof data.error === 'string' ? { error: data.error } : {}),
    };
  } catch {
    return null;
  }
}

/** The commit `HEAD` names in the project's repository, or null outside git. */
export function headCommit(root: string): string | null {
  const r = spawnSync('git', ['rev-parse', '--verify', '-q', 'HEAD'], { cwd: root, encoding: 'utf8' });
  return r.error || r.status !== 0 ? null : r.stdout.trim();
}

/**
 * The queuing commit of a change: the newest commit on the first-parent chain of `HEAD` that
 * added or changed its queue record. Null when there is none or git cannot tell.
 */
export function queuingCommit(root: string, id: string): string | null {
  const r = spawnSync('git', ['log', '--first-parent', '--diff-filter=AM', '-1', '--format=%H', '--', `ivk/changes/${id}/${QUEUE_FILE}`], {
    cwd: root,
    encoding: 'utf8',
  });
  const commit = r.error || r.status !== 0 ? '' : r.stdout.trim();
  return commit === '' ? null : commit;
}
