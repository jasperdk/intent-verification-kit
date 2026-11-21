import { describe, expect, test } from 'vitest';
import type { GateStatus } from '../src/change/approvals.js';
import type { Decision, ReviewRecord, Step } from '../src/change/load.js';
import { type Next, nextStep, type StatusInput } from '../src/status.js';

const open: GateStatus = {
  ok: true,
  approval: { seq: 1, step: 'intent', by: 'test:reviewer', at: '2026-01-01T00:00:00.000Z', digest: 'd' },
};
const closed = (reason: 'no approval' | 'stale' | 'superseded by reopen' = 'no approval'): GateStatus => ({
  ok: false,
  reason,
});

const allOpen = (): Record<Step, GateStatus> => ({
  intent: open,
  design: open,
  tasks: open,
  fidelity: open,
  archive: open,
});

const review = (decision: Decision, implementation = 'commit 1', reason?: string): ReviewRecord => ({
  seq: 9,
  n: 1,
  by: 'test:reviewer',
  at: '2026-01-01T00:00:00.000Z',
  implementation,
  decision,
  ...(reason === undefined ? {} : { reason }),
  completeness: 100,
  correctness: 100,
  consistency: 90,
  alignment: 90,
  overall: 90,
});

const report = (notAddressed = 0) => ({
  implementation: 'commit 1',
  rows: 4,
  notAddressed,
  completeness: notAddressed === 0 ? 100 : 50,
  correctness: 100,
});

/** A change ready to archive; each test spoils one thing. */
const ready = (patch: Partial<StatusInput> = {}): StatusInput => ({
  id: 'x',
  validationErrors: 0,
  gates: allOpen(),
  review: review('accept'),
  report: report(),
  ...patch,
});

const rows: Array<[string, StatusInput, Partial<Next>]> = [
  [
    '1. validation errors',
    ready({ validationErrors: 2, gates: { ...allOpen(), intent: closed() } }),
    { command: 'openintend validate', who: 'implementer' },
  ],
  [
    '2. reopened and plan not re-approved',
    ready({
      review: review('reopen', 'commit 1', 'wrong goal'),
      gates: { ...allOpen(), intent: closed('superseded by reopen'), design: closed('superseded by reopen') },
    }),
    {
      command: 'revise the intent',
      who: 'implementer',
      then: { command: 'openintend approve x', who: 'owner' },
      note: 'wrong goal',
    },
  ],
  [
    '3. plan step not current',
    ready({ review: undefined, report: null, gates: { ...allOpen(), design: closed('stale') } }),
    { command: 'openintend approve x', who: 'owner' },
  ],
  [
    '4. no report',
    ready({ review: undefined, report: null, gates: { ...allOpen(), fidelity: closed(), archive: closed() } }),
    { command: 'openintend fidelity x', who: 'implementer', note: 'implement the tasks, then fill the report' },
  ],
  [
    '4. rows not addressed',
    ready({ review: undefined, report: report(2) }),
    { command: 'openintend fidelity x', who: 'implementer' },
  ],
  [
    '5. correct with the same implementation',
    ready({ review: review('correct', 'commit 1', 'missing test') }),
    {
      command: 'correct the implementation and update the reference in fidelity.md',
      who: 'implementer',
      note: 'missing test',
    },
  ],
  [
    '6. no review',
    ready({ review: undefined, gates: { ...allOpen(), fidelity: closed(), archive: closed() } }),
    { command: 'openintend fidelity x --review', who: 'owner' },
  ],
  [
    '7. fidelity gate closed',
    ready({ gates: { ...allOpen(), fidelity: closed('stale'), archive: closed() } }),
    { command: 'openintend approve x fidelity', who: 'owner' },
  ],
  [
    '8. archive gate closed',
    ready({ gates: { ...allOpen(), archive: closed() } }),
    { command: 'openintend approve x', who: 'owner' },
  ],
  ['9. everything current', ready(), { command: 'openintend archive x', who: 'implementer' }],
];

describe('nextStep, first rule that applies', () => {
  test.each(rows)('%s', (_name, input, expected) => {
    const next = nextStep(input);
    expect(next).toMatchObject(expected);
    if (expected.then === undefined) expect(next.then).toBeUndefined();
  });

  test('5. a correction with a changed implementation falls through to the review', () => {
    const next = nextStep(ready({ review: review('correct', 'commit 0', 'missing test') }));
    expect(next).toMatchObject({ command: 'openintend fidelity x --review', who: 'owner' });
  });

  test('2. a reopen whose plan was approved again does not ask for a revision', () => {
    const next = nextStep(ready({ review: review('reopen', 'commit 1', 'wrong goal'), report: report(1) }));
    expect(next.command).toBe('openintend fidelity x');
  });

  test("an owner's step is never reported as the implementer's", () => {
    const owners = /\bapprove\b|--review/;
    for (const [, input] of rows) {
      const next = nextStep(input);
      for (const step of [next, ...(next.then ? [next.then] : [])]) {
        if (owners.test(step.command)) expect(step.who, step.command).toBe('owner');
        else expect(step.who, step.command).toBe('implementer');
      }
    }
  });
});
