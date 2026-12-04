import fc from 'fast-check';
import { afterEach, expect, test, vi } from 'vitest';
import { countingClock } from './support/clock.js';
import { checkInvariant, InvariantFailure, judge } from './support/run.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/** Run a toy invariant and return the failure it throws, or null. */
function failureOf(run: () => void): InvariantFailure | null {
  try {
    run();
    return null;
  } catch (error) {
    if (error instanceof InvariantFailure) return error;
    throw error;
  }
}

const quiet = () => vi.spyOn(console, 'log').mockImplementation(() => {});

/** A toy rule that is broken for every number from 1000 up; its smallest failing case is 1000. */
const below1000 = () => fc.property(fc.integer({ min: 0, max: 1_000_000 }), (n) => n < 1000);

test('a failure reports its seed, its smallest case and the command that replays it', () => {
  quiet();
  const failure = failureOf(() => checkInvariant('toy-below-1000', below1000()));
  expect(failure).not.toBeNull();
  expect(failure!.seed).toBeTypeOf('number');
  expect(failure!.message).toContain('invariant toy-below-1000 broken');
  expect(failure!.message).toContain(`seed=${failure!.seed}`);
  expect(failure!.message).toContain('smallest failing case:\n  1000');
  expect(failure!.message).toContain(
    `INVARIANT_SEED=${failure!.seed} npx vitest run tests/invariants/harness.test.ts`,
  );
});

test('the seed of a failure reproduces the same smallest case', () => {
  quiet();
  const first = failureOf(() => checkInvariant('toy-below-1000', below1000()))!;
  vi.stubEnv('INVARIANT_SEED', String(first.seed));
  const again = failureOf(() => checkInvariant('toy-below-1000', below1000()))!;
  expect(again.seed).toBe(first.seed);
  expect(again.message).toBe(first.message);
});

test('a failing case is printed by the test when it says how', () => {
  quiet();
  const failure = failureOf(() =>
    checkInvariant('toy-below-1000', below1000(), { show: ([n]) => `the number ${n}` }),
  )!;
  expect(failure.message).toContain('smallest failing case:\n  the number 1000');
});

test('a run whose cases are mostly skipped fails and says how many were skipped', () => {
  quiet();
  const mostlySkipped = fc.property(fc.integer({ min: 0, max: 1_000_000 }), (n) => {
    fc.pre(n % 10 === 0);
    return true;
  });
  const failure = failureOf(() => checkInvariant('toy-skips', mostlySkipped))!;
  expect(failure).not.toBeNull();
  expect(failure.message).toMatch(/invariant toy-skips not exercised: \d+ cases skipped, \d+ run/);
});

test('a run whose precondition rejects every case fails and says so', () => {
  quiet();
  const neverRuns = fc.property(fc.integer(), () => {
    fc.pre(false);
    return true;
  });
  const failure = failureOf(() => checkInvariant('toy-never', neverRuns))!;
  expect(failure).not.toBeNull();
  expect(failure.message).toMatch(/invariant toy-never not exercised: \d+ cases skipped, 0 run/);
});

test('a run that never reaches a required outcome fails and names the outcome', () => {
  quiet();
  const reach = { approved: 0, archived: 0 };
  const neverArchives = fc.property(fc.boolean(), () => {
    reach.approved += 1;
    return true;
  });
  const failure = failureOf(() => checkInvariant('toy-reach', neverArchives, { reach }))!;
  expect(failure).not.toBeNull();
  expect(failure.message).toContain('invariant toy-reach not exercised: never reached archived');
  expect(failure.message).not.toContain('approved,');
});

test('a passing run prints one line with its seed and what it exercised', () => {
  vi.stubEnv('INVARIANT_RUNS', '');
  const log = quiet();
  const steps = { edit: 0, approve: 0 };
  const passes = fc.property(fc.boolean(), (b) => {
    steps[b ? 'edit' : 'approve'] += 1;
    return true;
  });
  const report = checkInvariant('toy-passes', passes, { runs: 40, steps });
  expect(report.cases).toBe(40);
  expect(log).toHaveBeenCalledTimes(1);
  expect(log.mock.calls[0][0]).toMatch(
    /^invariant toy-passes seed=-?\d+ cases=40 skipped=0 steps=approve:\d+,edit:\d+$/,
  );
});

test('INVARIANT_RUNS sets the number of cases', () => {
  quiet();
  vi.stubEnv('INVARIANT_RUNS', '7');
  expect(checkInvariant('toy-runs', fc.property(fc.boolean(), () => true), { runs: 40 }).cases).toBe(7);
});

test('an INVARIANT_SEED or INVARIANT_RUNS that is not a whole number is refused', () => {
  quiet();
  const run = () => checkInvariant('toy-env', fc.property(fc.boolean(), () => true));
  vi.stubEnv('INVARIANT_SEED', 'abc');
  expect(run).toThrow('INVARIANT_SEED must be a whole number');
  vi.stubEnv('INVARIANT_SEED', '1');
  vi.stubEnv('INVARIANT_RUNS', '0');
  expect(run).toThrow('INVARIANT_RUNS must be a whole number above zero');
});

test('without INVARIANT_SEED every invariant of a process uses the same drawn seed', () => {
  quiet();
  const a = checkInvariant('toy-a', fc.property(fc.boolean(), () => true));
  const b = checkInvariant('toy-b', fc.property(fc.boolean(), () => true));
  expect(a.seed).toBe(b.seed);
});

test('judge: fewer cases than asked for is too little', () => {
  expect(judge({ asked: 100, cases: 60, skipped: 0 })).toBe('60 of 100 cases ran');
  expect(judge({ asked: 100, cases: 100, skipped: 0 })).toBeNull();
});

test('judge: skipped cases may not outnumber the cases run', () => {
  expect(judge({ asked: 100, cases: 100, skipped: 101 })).toBe('101 cases skipped, 100 run');
  expect(judge({ asked: 100, cases: 100, skipped: 100 })).toBeNull();
});

test('judge: every required outcome and every kind of step must have been reached', () => {
  expect(judge({ asked: 10, cases: 10, skipped: 0, reach: { archived: 0, refused: 2, reopened: 0 } })).toBe(
    'never reached archived, reopened',
  );
  expect(judge({ asked: 10, cases: 10, skipped: 0, steps: { edit: 3, approve: 0 } })).toBe('never ran a step of kind approve');
});

test('the counting clock gives the same strictly increasing times on every run', () => {
  const a = countingClock();
  const b = countingClock();
  const first = [a(), a(), a()].map((d) => d.toISOString());
  expect([b(), b(), b()].map((d) => d.toISOString())).toEqual(first);
  expect(first[0] < first[1] && first[1] < first[2]).toBe(true);
  expect(countingClock(new Date('2030-01-01T00:00:00Z'))().toISOString()).toBe('2030-01-01T00:00:00.000Z');
});
