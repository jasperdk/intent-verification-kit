import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { recordDecision, reviewNeeded, reviewRows } from '../../src/change/gates.js';
import { type Answer, loadChange, type Decision } from '../../src/change/load.js';
import { runFidelity } from '../../src/commands/fidelity.js';
import { runVerify } from '../../src/commands/verify.js';
import { recordReview } from '../../src/fidelity/review.js';
import type { Runner } from '../../src/verify/run.js';
import { approveAs, approveIntentAs } from './cli.js';

/** Test-only: fill every report row as met and set an implementation reference. */
export function fillReport(root: string, id: string, implementation = 'commit 1'): void {
  runFidelity({ cwd: root, change: id });
  const file = join(root, 'openintend/changes', id, 'fidelity.md');
  writeFileSync(
    file,
    readFileSync(file, 'utf8')
      .replace(/^Implementation:.*$/m, `Implementation: ${implementation}`)
      .replaceAll('| not addressed |  |', '| met | test |'),
  );
}

/** Test-only: record a review as a labelled test reviewer. */
export function reviewAs(root: string, id: string, decision: Decision = 'accept', reason?: string) {
  return recordReview(
    loadChange(root, id),
    {
      by: 'test:reviewer',
      consistency: 90,
      consistencyNote: 'fits',
      alignment: 95,
      alignmentNote: 'serves the goal',
      decision,
      reason: reason ?? (decision === 'accept' ? undefined : 'because'),
    },
    new Date(),
  );
}

/**
 * Test-only: take an open change to "ready to archive". The accepting review
 * opens the fidelity gate, so only the plan and the archive are approved.
 */
export function makeReady(root: string, id: string, upTo: 'fidelity' | 'archive' = 'archive'): void {
  approveAs(root, id, ['intent', 'design', 'tasks']);
  fillReport(root, id);
  reviewAs(root, id);
  if (upTo === 'archive') approveAs(root, id, ['archive']);
}

/** Test-only: a runner under which every check passes, without running anything. */
export const passingRunner: Runner = (command) => ({ command, status: 'passed', exitCode: 0, durationMs: 1, tail: '' });

/** Test-only: record a `flow: 2` review decision as a labelled test reviewer. */
export function decideAs(root: string, id: string, decision: Answer = 'accept', reason?: string, now: Date = new Date()) {
  return recordDecision(
    loadChange(root, id),
    { by: 'test:reviewer', decision, reason: reason ?? (decision === 'accept' ? undefined : 'because') },
    now,
  );
}

/**
 * Test-only: take an open `flow: 2` change to "ready to archive": approve the intent,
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
