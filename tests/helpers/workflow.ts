import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadChange, type Decision } from '../../src/change/load.js';
import { runFidelity } from '../../src/commands/fidelity.js';
import { recordReview } from '../../src/fidelity/review.js';
import { approveAs } from './cli.js';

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
