import { expect, test } from 'vitest';
import type { Approval, Change } from '../../src/change/load.js';
import { failingOf, noProgress, roundFacts } from '../../src/loop/progress.js';
import type { LoopEvent } from '../../src/loop/record.js';
import type { CheckRecord } from '../../src/verify/evidence.js';
import type { VerifyRun } from '../../src/verify/record.js';

/** Instants in order: `T(1)` is before `T(2)`. */
const T = (n: number) => `2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`;

const approval = (at: string, seq = 1): Approval => ({ seq, step: 'intent', by: 'test:reviewer', at, digest: 'd' });
const change = (approvals: Approval[] = [approval(T(0))]): Change =>
  ({ id: 'x', flow: 2, approvals, decisions: [], maxRounds: null }) as unknown as Change;

const check = (command: string, status: CheckRecord['status'] = 'failed'): CheckRecord => ({
  command,
  status,
  exit_code: status === 'passed' ? 0 : 1,
  duration_ms: 1,
  tests: null,
});

/** A run failing the commands given on spec `spec`; with none failing it passed. */
function run(n: number, failing: string[], spec = 's1'): VerifyRun {
  const results = [check('check-ok', 'passed'), ...failing.map((c) => check(c))];
  return {
    n,
    at: T(n),
    by: 'verify',
    intent: 'i',
    spec,
    checks: results.length,
    passed: 1,
    failed: failing.length,
    unchecked: 0,
    ok: failing.length === 0,
    results,
  };
}

let seq = 0;
/** A round as `loop` records it for the run given, or for no run. */
const round = (at: string, r: VerifyRun | null): LoopEvent => ({ n: ++seq, at, type: 'round', run: r?.n ?? null, ...roundFacts(r) });

test('failing checks are those that did not pass, once each', () => {
  const r: VerifyRun = {
    ...run(1, []),
    ok: false,
    results: [
      check('a', 'passed'),
      check('b', 'failed'),
      check('c', 'timed out'),
      check('b', 'failed'),
      check('d', 'no tests'),
    ],
  };
  expect(failingOf(r)).toEqual(['b', 'c', 'd']);
  const { results: _, ...old } = r;
  expect(failingOf(old)).toBeNull();
  expect(roundFacts(old)).toEqual({});
  expect(roundFacts(null)).toEqual({});
  expect(roundFacts(run(2, ['b']))).toEqual({ failing: ['b'], spec: 's1' });
  expect(roundFacts(run(3, []))).toEqual({ failing: [], spec: 's1' });
});

test('three rounds failing the same checks are no progress', () => {
  const r1 = run(1, ['a', 'b']);
  const r2 = run(2, ['b', 'a']);
  const events = [round(T(1), r1), round(T(2), r2), round(T(3), r2)];
  expect(noProgress(change(), events, r2, 3)).toEqual({ rounds: 3, from: 1, to: 3, checks: ['b', 'a'] });
});

test('two rounds failing the same checks are not yet', () => {
  const r1 = run(1, ['a']);
  const events = [round(T(1), r1), round(T(2), r1)];
  expect(noProgress(change(), events, r1, 3)).toBeNull();
  expect(noProgress(change(), events, r1, 2)).toEqual({ rounds: 2, from: 1, to: 2, checks: ['a'] });
});

test('a round without a run does not count', () => {
  const r1 = run(1, ['a']);
  const events = [round(T(1), null), round(T(2), null), round(T(3), r1), round(T(4), r1)];
  expect(noProgress(change(), events, r1, 3)).toBeNull();
  expect(noProgress(change(), events, r1, 2)).toEqual({ rounds: 2, from: 3, to: 4, checks: ['a'] });
});

test('a passing run is never no progress', () => {
  const r1 = run(1, []);
  const events = [round(T(1), r1), round(T(2), r1), round(T(3), r1)];
  expect(noProgress(change(), events, r1, 3)).toBeNull();
  expect(noProgress(change(), events, r1, 1)).toBeNull();
});

test('another set of failing checks starts the count afresh', () => {
  const ra = run(1, ['a']);
  const rb = run(2, ['a', 'b']);
  const events = [round(T(1), ra), round(T(2), ra), round(T(3), rb), round(T(4), rb)];
  expect(noProgress(change(), events, rb, 3)).toBeNull();
  expect(noProgress(change(), [...events, round(T(5), rb)], rb, 3)).toEqual({ rounds: 3, from: 3, to: 5, checks: ['a', 'b'] });
});

test('another spec starts the count afresh', () => {
  const r1 = run(1, ['a'], 's1');
  const r2 = run(2, ['a'], 's2');
  const events = [round(T(1), r1), round(T(2), r1), round(T(3), r2)];
  expect(noProgress(change(), events, r2, 3)).toBeNull();
  expect(noProgress(change(), events, r2, 1)).toEqual({ rounds: 1, from: 3, to: 3, checks: ['a'] });
});

test("rounds before the owner's latest record do not count", () => {
  const r1 = run(1, ['a']);
  const events = [round(T(1), r1), round(T(2), r1), round(T(3), r1), round(T(5), r1)];
  expect(noProgress(change(), events, r1, 3)).toEqual({ rounds: 4, from: 1, to: 4, checks: ['a'] });
  // Approved again at T(4): only the round at T(5) is after it, and it is round 1.
  const again = change([approval(T(0)), approval(T(4), 2)]);
  expect(noProgress(again, events, r1, 3)).toBeNull();
  expect(noProgress(again, events, r1, 1)).toEqual({ rounds: 1, from: 1, to: 1, checks: ['a'] });
});

test('the latest run must still fail the same checks', () => {
  const r1 = run(1, ['a']);
  const events = [round(T(1), r1), round(T(2), r1), round(T(3), r1)];
  expect(noProgress(change(), events, run(2, ['a']), 3)).toEqual({ rounds: 3, from: 1, to: 3, checks: ['a'] });
  expect(noProgress(change(), events, run(2, ['b']), 3)).toBeNull();
  expect(noProgress(change(), events, run(2, []), 3)).toBeNull();
  expect(noProgress(change(), events, run(2, ['a'], 's2'), 3)).toBeNull();
  expect(noProgress(change(), events, null, 3)).toBeNull();
  const { results: _, ...old } = run(2, ['a']);
  expect(noProgress(change(), events, old, 3)).toBeNull();
});

test('rounds recorded before failing was recorded never count', () => {
  const r1 = run(1, ['a']);
  // Rounds as written before rounds held what was failing: the run alone.
  const earlier: LoopEvent[] = [1, 2, 3, 4].map((m) => ({ n: ++seq, at: T(m), type: 'round', run: 1 }));
  expect(noProgress(change(), earlier, r1, 3)).toBeNull();
  expect(noProgress(change(), earlier, r1, 1)).toBeNull();
  expect(noProgress(change(), [...earlier, round(T(5), r1)], r1, 1)).toEqual({ rounds: 1, from: 5, to: 5, checks: ['a'] });
});

test('only the recorded rounds and the latest run decide', () => {
  const r1 = run(1, ['a']);
  const rounds = [round(T(1), r1), round(T(2), r1), round(T(3), r1)];
  const expected = { rounds: 3, from: 1, to: 3, checks: ['a'] };
  expect(noProgress(change(), rounds, r1, 3)).toEqual(expected);
  // What the agent says (a block and its lift) and the stops answered are not progress.
  const said: LoopEvent[] = [
    rounds[0],
    { n: ++seq, at: T(4), type: 'block', reason: 'I made a lot of progress' },
    rounds[1],
    { n: ++seq, at: T(5), type: 'lift' },
    { n: ++seq, at: T(6), type: 'stop', reason: 'owner' },
    rounds[2],
  ];
  expect(noProgress(change(), said, r1, 3)).toEqual(expected);
});
