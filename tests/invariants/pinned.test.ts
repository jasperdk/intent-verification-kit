import { expect, test } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeOf } from './support/records.js';

/**
 * Cases that matter enough to keep by name: every case a generated test has found to
 * fail goes here as an ordinary example before anything is fixed, named after its
 * invariant, with the seed that found it. A defect that is not fixed yet is marked
 * `test.fails` with the issue that tracks it.
 *
 * The first case was found by reading, not by a generated test: the gate code treats
 * a tie on purpose, and nothing else in the suite builds one.
 */

const H = { approval: 'h1', base: 'h1', intent: 'h1', spec: 'h1' };
const approval = (seq: number) => ({ seq, step: 'intent' as const, by: 'test:reviewer', at: '2026-01-01T00:00:00.000Z', digest: 'h1', base: 'h1' });
const reopen = (seq: number) => ({
  seq,
  n: 1,
  by: 'test:reviewer',
  at: '2026-01-01T00:00:01.000Z',
  decision: 'reopen' as const,
  reason: 'because',
  intent: 'h1',
  spec: 'h1',
});

test('intent-gate-covers: an approval whose sequence number ties with a reopen leaves the intent gate closed', () => {
  const tied = changeOf({ risk: 'high', approvals: [approval(2)], decisions: [reopen(2)] });
  expect(flowGates(tied, H, [], 'high').intent.open).toBe(false);
});

test('intent-gate-covers: an approval after the reopen opens the intent gate again', () => {
  const later = changeOf({ risk: 'high', approvals: [approval(3)], decisions: [reopen(2)] });
  expect(flowGates(later, H, [], 'high').intent.open).toBe(true);
});
