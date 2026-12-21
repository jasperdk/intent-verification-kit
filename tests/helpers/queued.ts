// A change queued with `ivk archive <change> --queue` in a temporary git project, and the
// archive job's refusal of it, for the loop and approve tests (loop-queued). The approval is
// made by the test helper, as a labelled test reviewer.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import { REFUSAL_FILE } from '../../src/archive/queue.js';
import { changeFiles, commitAll, git, queue, verifyPassing } from '../archive-after-merge/fixture.js';
import { approveIntentAs } from './cli.js';
import { project } from './project.js';

/** A git project with an approved `flow: 2` change `id` whose checks are test selections; `maxRounds` sets its budget. */
export function gitChange(id: string, approvedAt: Date, maxRounds?: number): string {
  const files = changeFiles(id);
  const yaml = `ivk/changes/${id}/change.yaml`;
  if (maxRounds !== undefined) files[yaml] += `loop:\n  max_rounds: ${maxRounds}\n`;
  const root = project(files);
  git(root, 'init', '-q', '-b', 'main');
  commitAll(root, 'start');
  approveIntentAs(root, id, 'test:reviewer', approvedAt);
  commitAll(root, `change: approve ${id}`);
  return root;
}

/** Verify the change with passing reports, queue it and commit: the queuing commit. */
export function queueAndCommit(root: string, id: string): string {
  verifyPassing(root, id);
  queue(root, id);
  return commitAll(root, `archive: queue ${id}`);
}

/** The archive job's refusal of a queued change, for the queuing commit `queuedAt`, committed as the job does. */
export function refuse(root: string, id: string, queuedAt: string, reason = 'intent: stale'): void {
  writeFileSync(join(root, `ivk/changes/${id}`, REFUSAL_FILE), `queued_at: ${queuedAt}\nreason: ${JSON.stringify(reason)}\n`);
  commitAll(root, `archive: refused ${id}`);
  expect(git(root, 'status', '--porcelain')).toBe('');
}

/** The step `status` names for a change after a refusal of the current queuing. */
export const FIX = (id: string) =>
  `correct what the refusal names in a new pull request, run ivk verify ${id} until it passes, then ivk archive ${id} --queue ` +
  'there and merge it with a merge commit: the queuing moves the tool the job uses, and the refusal no longer applies';

/** The step `status` names for a queued change with nothing left. */
export const QUEUED = (id: string) => `nothing: the archive job archives ${id} after the merge that queued it`;
