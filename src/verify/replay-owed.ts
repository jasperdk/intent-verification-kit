import type { Change } from '../change/load.js';
import type { Hashes } from '../change/hashes.js';
import { readReplays } from './record.js';
import { redStatus } from './red.js';
import { replaySettings } from './replay-config.js';
import { git } from './tree.js';

/**
 * Why `archive` waits for a replay, or null. Only when the project sets
 * `verify.replay_required`, and only where a replay can be made: in a git repository,
 * with a test side named, of a change that has a red to replay.
 */
export function replayOwed(change: Change, hashes: Hashes): string | null {
  const { required, testPaths } = replaySettings(change.root);
  if (change.flow !== 2 || !required || testPaths.length === 0) return null;
  if (git(change.root, ['rev-parse', '--show-toplevel']) === null) return null;
  if (!redStatus(change).items.some((item) => item.at !== undefined)) return null;
  const last = readReplays(change.dir).reduce<ReturnType<typeof readReplays>[number] | undefined>((best, r) => (!best || r.n > best.n ? r : best), undefined);
  if (last === undefined) return 'no replay';
  if (!last.ok) return 'the last replay failed';
  return last.intent === hashes.intent && last.spec === hashes.spec ? null : 'replayed against other files';
}
