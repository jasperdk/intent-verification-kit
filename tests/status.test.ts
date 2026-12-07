import { describe, expect, test } from 'vitest';
import type { GateStatus } from '../src/change/approvals.js';
import type { Gate2, Step2, VerifyRun } from '../src/change/gates.js';
import type { Answer, Decision, Decision2, ReviewRecord, Step } from '../src/change/load.js';
import { NO_LOOP } from '../src/loop/state.js';
import { type Next, nextStep, nextStepVerified, type StatusInput, type VerifiedInput } from '../src/status.js';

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

// Flow 2: `nextStepVerified`

const open2: Gate2 = { open: true, by: 'test:reviewer', at: '2026-01-01T00:00:00.000Z' };
const shut = (reason = 'no approval'): Gate2 => ({ open: false, reason });
const gates2 = (over: Partial<Record<Step2, Gate2>> = {}): Record<Step2, Gate2> => ({
  intent: open2,
  accept: { open: true, note: 'not asked at this risk' },
  archive: open2,
  ...over,
});
const run = (n = 1, ok = true, at = '2026-01-02T00:00:00.000Z'): VerifyRun => ({
  n,
  at,
  by: 'verify',
  intent: 'i',
  spec: 's',
  checks: 2,
  passed: ok ? 2 : 1,
  failed: ok ? 0 : 1,
  unchecked: 0,
  ok,
});
const decision = (d: Answer, runN = 1, reason?: string): Decision2 => ({
  seq: 5,
  n: 1,
  by: 'test:reviewer',
  at: '2026-01-03T00:00:00.000Z',
  decision: d,
  ...(reason === undefined ? {} : { reason }),
  intent: 'i',
  spec: 's',
  run: runN,
});
/** A standard change that is ready to archive; each row changes what its rule needs. */
const verified = (over: Partial<VerifiedInput> = {}): VerifiedInput => ({
  id: 'x',
  validationErrors: 0,
  gates: gates2(),
  reviewAsked: false,
  hasSpec: true,
  uncovered: [],
  lastRun: run(),
  runCurrent: true,
  decision: undefined,
  loop: NO_LOOP,
  ...over,
});
/** A high change: the review is asked. */
const high = (over: Partial<VerifiedInput> = {}) => verified({ reviewAsked: true, ...over });

const rows2: Array<[string, VerifiedInput, Next]> = [
  ['1. validation errors', verified({ validationErrors: 2, gates: gates2({ intent: shut() }) }), { command: 'openintend validate', who: 'implementer' }],
  [
    '2. reopened and the intent closed',
    high({ decision: decision('revise-intent', 1, 'wrong goal'), gates: gates2({ intent: shut('superseded by revise-intent') }) }),
    {
      command: 'revise the intent',
      who: 'implementer',
      then: { command: 'openintend approve x', who: 'owner' },
      note: 'wrong goal',
    },
  ],
  ['3. intent closed', verified({ gates: gates2({ intent: shut() }), lastRun: null }), { command: 'openintend approve x', who: 'owner' }],
  [
    '4. no spec',
    verified({ hasSpec: false, lastRun: null, runCurrent: false }),
    {
      command: 'write the spec for what the change alters, then openintend verify x',
      who: 'implementer',
      note: 'derive the spec and implement it first',
    },
  ],
  [
    "4b. a changed item the change's own spec does not cover",
    verified({ uncovered: ['cap: outcome "O"', 'cap: constraint "A"'], lastRun: null, runCurrent: false }),
    {
      command: 'write the spec for what the change alters, then openintend verify x',
      who: 'implementer',
      note: 'not covered by the change\'s own spec: cap: outcome "O"; cap: constraint "A"',
    },
  ],
  [
    '5. correction asked and no newer run',
    high({ decision: decision('fix', 1, 'missing test'), gates: gates2({ accept: shut('answered fix') }) }),
    { command: 'fix the implementation, then openintend verify x', who: 'implementer', note: 'missing test' },
  ],
  ['6. no run', verified({ lastRun: null, runCurrent: false }), { command: 'openintend verify x', who: 'implementer' }],
  ['6. the last run failed', verified({ lastRun: run(1, false) }), { command: 'openintend verify x', who: 'implementer' }],
  ['6. the last run is not current', verified({ runCurrent: false }), { command: 'openintend verify x', who: 'implementer' }],
  ['7. review asked and not given', high({ gates: gates2({ accept: shut('no acceptance') }) }), { command: 'openintend accept x', who: 'owner' }],
  ['8. everything current', verified(), { command: 'openintend archive x', who: 'implementer' }],
];

describe('nextStepVerified, first rule that applies', () => {
  test.each(rows2)('%s', (_name, input, expected) => {
    expect(nextStepVerified(input)).toEqual(expected);
  });

  test('2. a reopen whose intent was approved again goes on to the review', () => {
    const next = nextStepVerified(high({ decision: decision('revise-intent'), gates: gates2({ accept: shut('answered revise-intent') }) }));
    expect(next).toEqual({ command: 'openintend accept x', who: 'owner' });
  });

  test('2. a reopen without a reason has no note', () => {
    const next = nextStepVerified(high({ decision: decision('revise-intent'), gates: gates2({ intent: shut('stale') }) }));
    expect(next.note).toBeUndefined();
    expect(next.command).toBe('revise the intent');
  });

  test('5. a correction followed by a newer passing run goes back to the owner for review', () => {
    const next = nextStepVerified(
      high({ decision: decision('fix', 1), lastRun: run(2), gates: gates2({ accept: shut('answered fix') }) }),
    );
    expect(next).toEqual({ command: 'openintend accept x', who: 'owner' });
  });

  test('5. a correction followed by a newer failing run: verify again, without the correction note', () => {
    const next = nextStepVerified(high({ decision: decision('fix', 1, 'r'), lastRun: run(2, false) }));
    expect(next).toEqual({ command: 'openintend verify x', who: 'implementer' });
  });

  test('5. a correction recorded without a run number compares the run time', () => {
    const { run: _run, ...noRun } = decision('fix', 1, 'r');
    const older = nextStepVerified(high({ decision: noRun, lastRun: run(1, true, '2026-01-02T00:00:00.000Z') }));
    expect(older.command).toBe('fix the implementation, then openintend verify x');
    const newer = nextStepVerified(
      high({ decision: noRun, lastRun: run(2, true, '2026-01-04T00:00:00.000Z'), gates: gates2({ accept: shut('answered fix') }) }),
    );
    expect(newer.command).toBe('openintend accept x');
  });

  test('7. an accepted review gone stale after the spec changed: verify, then the owner reviews again', () => {
    const stale = gates2({ accept: shut('stale') });
    expect(nextStepVerified(high({ decision: decision('accept'), gates: stale, runCurrent: false })).command).toBe(
      'openintend verify x',
    );
    expect(nextStepVerified(high({ decision: decision('accept'), gates: stale }))).toEqual({
      command: 'openintend accept x',
      who: 'owner',
    });
  });

  test('7. a review gate that is open at standard risk is not asked', () => {
    expect(nextStepVerified(verified({ gates: gates2({ accept: shut('no acceptance') }) })).command).toBe('openintend archive x');
  });

  const BLOCK = { reason: 'A and B conflict', item: 'Read only' };
  const blocked = (over: Partial<VerifiedInput> = {}) => verified({ loop: { ...NO_LOOP, blocked: BLOCK }, ...over });
  const spent = (over: Partial<VerifiedInput> = {}) =>
    verified({ loop: { round: 2, maxRounds: 2, blocked: null, budgetSpent: true }, ...over });
  const BUDGET_STOP: Next = { command: 'openintend approve x', who: 'owner', stop: 'budget' };

  test('a standing block is the owner step', () => {
    const expected: Next = {
      command: 'read the block, then openintend approve x or openintend block x --lift',
      who: 'owner',
      stop: 'blocked',
      note: 'A and B conflict',
    };
    // Whatever else is left to do, and also when the change would otherwise go on to the archive or the review.
    expect(nextStepVerified(blocked())).toEqual(expected);
    expect(nextStepVerified(blocked({ lastRun: null, runCurrent: false }))).toEqual(expected);
    expect(nextStepVerified(blocked({ hasSpec: false, lastRun: null, runCurrent: false }))).toEqual(expected);
    expect(nextStepVerified(blocked({ reviewAsked: true, gates: gates2({ accept: shut('no acceptance') }) }))).toEqual(expected);
    // A block outranks a spent budget: the owner reads the reason first.
    expect(nextStepVerified(blocked({ lastRun: null, runCurrent: false, loop: { round: 2, maxRounds: 2, blocked: BLOCK, budgetSpent: true } }))).toEqual(expected);
  });

  test('a block does not outrank a closed intent gate', () => {
    expect(nextStepVerified(blocked({ gates: gates2({ intent: shut() }), lastRun: null }))).toEqual({
      command: 'openintend approve x',
      who: 'owner',
    });
    // After a reopen the revision of the intent still comes first.
    const reopened = nextStepVerified(
      blocked({ reviewAsked: true, decision: decision('revise-intent', 1, 'wrong goal'), gates: gates2({ intent: shut('superseded by revise-intent') }) }),
    );
    expect(reopened.command).toBe('revise the intent');
    expect(reopened.stop).toBeUndefined();
    // Validation errors come first too, as they do without a block.
    expect(nextStepVerified(blocked({ validationErrors: 1 }))).toEqual({ command: 'openintend validate', who: 'implementer' });
  });

  test('a spent budget stops work', () => {
    const workLeft: Array<[string, VerifiedInput]> = [
      ['validation errors', spent({ validationErrors: 2 })],
      ['no spec', spent({ hasSpec: false, lastRun: null, runCurrent: false })],
      ['no run', spent({ lastRun: null, runCurrent: false })],
      ['a failed last run', spent({ lastRun: run(1, false) })],
      ['a run that is not current', spent({ runCurrent: false })],
      [
        'a correct decision with no newer run',
        spent({ reviewAsked: true, decision: decision('fix', 1, 'missing test'), gates: gates2({ accept: shut('answered fix') }) }),
      ],
    ];
    for (const [name, input] of workLeft) expect(nextStepVerified(input), name).toEqual(BUDGET_STOP);
  });

  test('a spent budget never stops a passing change', () => {
    expect(nextStepVerified(spent())).toEqual({ command: 'openintend archive x', who: 'implementer' });
    expect(nextStepVerified(spent({ reviewAsked: true, gates: gates2({ accept: shut('no acceptance') }) }))).toEqual({
      command: 'openintend accept x',
      who: 'owner',
    });
  });

  test('a spent budget changes nothing while the step is already the owner step', () => {
    expect(nextStepVerified(spent({ gates: gates2({ intent: shut() }), lastRun: null }))).toEqual({
      command: 'openintend approve x',
      who: 'owner',
    });
    const reopened = nextStepVerified(
      spent({ reviewAsked: true, decision: decision('revise-intent', 1), gates: gates2({ intent: shut('superseded by revise-intent') }) }),
    );
    expect(reopened.command).toBe('revise the intent');
    expect(reopened.stop).toBeUndefined();
  });

  test('rounds left stop nothing', () => {
    const left = { round: 1, maxRounds: 2, blocked: null, budgetSpent: false };
    for (const [name, input, expected] of rows2) expect(nextStepVerified({ ...input, loop: left }), name).toEqual(expected);
  });

  test("an owner's step is never reported as the implementer's, nor the reverse", () => {
    const owners = /^openintend (approve|accept)\b/;
    for (const [, input] of rows2) {
      const next = nextStepVerified(input);
      for (const step of [next, ...(next.then ? [next.then] : [])]) {
        expect(step.who, step.command).toBe(owners.test(step.command) ? 'owner' : 'implementer');
        if (step.who === 'implementer') expect(step.command).not.toMatch(/\b(approve|accept)\b/);
      }
    }
  });
});
