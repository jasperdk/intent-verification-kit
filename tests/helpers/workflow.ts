import { recordDecision, reviewNeeded, reviewRows } from '../../src/change/gates.js';
import { type Answer, loadChange } from '../../src/change/load.js';
import { runVerify } from '../../src/commands/verify.js';
import type { Runner } from '../../src/verify/run.js';
import { approveIntentAs } from './cli.js';

/** Test-only: a runner under which every check passes, without running anything. */
export const passingRunner: Runner = (command) => ({ command, status: 'passed', exitCode: 0, durationMs: 1, tail: '' });

/** Test-only: record an acceptance as a labelled test reviewer. */
export function decideAs(root: string, id: string, decision: Answer = 'accept', reason?: string, now: Date = new Date()) {
  return recordDecision(
    loadChange(root, id),
    { by: 'test:reviewer', decision, reason: reason ?? (decision === 'accept' ? undefined : 'because') },
    now,
  );
}

/**
 * Test-only: take an open change to "ready to archive": approve the intent,
 * verify with a runner under which every check passes, and accept when an acceptance is asked
 * (high effective risk with an unchecked row).
 */
export function makeVerified(root: string, id: string): void {
  approveIntentAs(root, id);
  const verified = runVerify({ cwd: root, change: id, runner: passingRunner });
  if (verified.exitCode !== 0) throw new Error(`makeVerified: verify failed: ${verified.stderr}`);
  const change = loadChange(root, id);
  if (!reviewNeeded(change)) return;
  decideAs(root, id, reviewRows(change).some((row) => row.status === 'unchecked') ? 'accept-with-gaps' : 'accept');
}
