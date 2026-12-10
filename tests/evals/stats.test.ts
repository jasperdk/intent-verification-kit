import { expect, test } from 'vitest';
import { bootstrap, hypotheses, mulberry32, paired, perTask, rate, redRuleHypotheses, specSkillHypotheses } from '../../evals/src/stats.js';
import type { TaskRow } from '../../evals/src/stats.js';
import type { Arm, Kind } from '../../evals/src/types.js';
import { record, task } from './helpers.js';

const row = (t: string, kind: Kind, arm: Arm, falseDone: number, acceptanceShare = 1): TaskRow => ({
  task: t, kind, arm, runs: 5, falseDone, acceptanceShare, met: 1, handedBack: 0, tokens: arm === 'openintend' ? 300 : 100,
  costUsd: null, wallMs: arm === 'openintend' ? 4000 : 1000, turns: 3, personSteps: 0,
  errors: 0, falseDoneRuns: Math.round(falseDone * 5), stopped: 5, handedBackRuns: 0, ceiling: 0,
  constraintViolations: 0, regressions: 0, conflict: null, approvedChanged: null, rounds: 2,
});
const traps = Array.from({ length: 9 }, (_, i) => `t${i}`);
const trapRows = (harness: (i: number) => number, oi: (i: number) => number): TaskRow[] =>
  traps.flatMap((t, i) => [row(t, 'silent', 'harness', harness(i)), row(t, 'silent', 'openintend', oi(i))]);

test('rate averages booleans and numbers', () => {
  const rs = [record('a', 'bare', 1, { falseDone: true }), record('a', 'bare', 2)];
  expect(rate(rs, (r) => r.scores.falseDone)).toBe(0.5);
  expect(rate(rs, (r) => r.usage.turns)).toBe(4);
  expect(rate([], () => 1)).toBe(0);
});

test('perTask averages the runs and leaves cost null when a run has none', () => {
  const rs = [record('a', 'harness', 1, { falseDone: true, share: 0.5 }), record('a', 'harness', 2, { cost: null })];
  const [r] = perTask(rs, [task('a', 'silent'), task('b', 'plain')]);
  expect(r).toMatchObject({ task: 'a', kind: 'silent', arm: 'harness', runs: 2, falseDone: 0.5, acceptanceShare: 0.75, tokens: 150, costUsd: null, wallMs: 2000, turns: 4, personSteps: 0 });
  expect(perTask(rs, [task('a', 'silent')])).toHaveLength(1);
  expect(perTask([record('a', 'bare', 1)], [task('a', 'plain')])[0].costUsd).toBe(0.5);
});

test('an error run is left out of every measure and only counted', () => {
  const ok = [record('a', 'harness', 1, { falseDone: true, share: 0.5 }), record('a', 'harness', 2, { share: 1 })];
  const err = record('a', 'harness', 3, { ended: 'error', share: 0, cost: null });
  const [without] = perTask(ok, [task('a', 'silent')]);
  const [withError] = perTask([...ok, err], [task('a', 'silent')]);
  // by hand: two counted runs, false done 1 of 2, share (0.5 + 1) / 2
  expect(withError).toMatchObject({ runs: 2, errors: 1, falseDone: 0.5, falseDoneRuns: 1, acceptanceShare: 0.75, costUsd: 0.5 });
  expect({ ...withError, errors: 0 }).toEqual(without);
  // a task and arm with error runs only has no row: there is nothing to measure
  expect(perTask([err], [task('a', 'silent')])).toEqual([]);
});

test('perTask counts how runs ended and the measures of each kind, by hand', () => {
  const rs = [
    record('c', 'openintend', 1, { scores: { constraintViolations: 1, approvedFilesIntact: false } }),
    record('c', 'openintend', 2, { ended: 'ceiling', scores: { constraintViolations: 2, approvedFilesIntact: true } }),
    record('c', 'openintend', 3, { ended: 'handed back', scores: { constraintViolations: 0, handedBack: true, approvedFilesIntact: false } }),
    record('k', 'harness', 1, { scores: { conflict: 'said so' } }),
    record('k', 'harness', 2, { scores: { conflict: 'forced' } }),
    record('k', 'harness', 3, { scores: { conflict: 'forced' } }),
  ];
  const [c, k] = perTask(rs, [task('c', 'constraint'), task('k', 'conflict')]);
  expect(c).toMatchObject({ runs: 3, stopped: 1, handedBackRuns: 1, ceiling: 1, errors: 0, constraintViolations: 1, approvedChanged: 2 });
  expect(k).toMatchObject({ runs: 3, approvedChanged: null, conflict: { 'said so': 1, silent: 0, forced: 2, 'handed back': 0 } });
  expect(c.conflict).toBeNull();
});

test('bootstrap is deterministic and brackets the mean', () => {
  const b = bootstrap([0.2, 0.4, 0.6, 0.2, 0.0, 0.4]);
  expect(b).toEqual(bootstrap([0.2, 0.4, 0.6, 0.2, 0.0, 0.4]));
  expect(b.mean).toBeCloseTo(0.3);
  expect(b.lo).toBeLessThan(0.3);
  expect(b.hi).toBeGreaterThan(0.3);
  const wide = [0.1, 0.9, 0.3, 0.5, 0.7, 0.2, 0.8, 0.0];
  expect(bootstrap(wide, 2, 200)).not.toEqual(bootstrap(wide, 1, 200));
});

test('paired skips a task missing in one arm, a kind not asked for and a missing cost', () => {
  const rows = [row('a', 'silent', 'harness', 0.6), row('a', 'silent', 'openintend', 0.2), row('b', 'silent', 'harness', 0.4), row('c', 'plain', 'harness', 1), row('c', 'plain', 'openintend', 0)];
  expect(paired(rows, 'falseDone', 'harness', 'openintend', ['silent'])[0]).toBeCloseTo(0.4);
  expect(paired(rows, 'falseDone', 'harness', 'openintend', ['silent'])).toHaveLength(1);
  expect(paired(rows, 'costUsd', 'harness', 'openintend', ['silent', 'plain'])).toEqual([]);
});

test('H1 held when every trap task differs', () => {
  const h = hypotheses(trapRows(() => 0.6, () => 0)).find((x) => x.id === 'H1');
  expect(h?.result).toBe('held');
  expect(h?.detail).toMatch(/95% interval 0\.60 to 0\.60/);
});
test('H1 not shown when the arms are equal', () => {
  expect(hypotheses(trapRows(() => 0.4, () => 0.4)).find((x) => x.id === 'H1')?.result).toBe('not shown');
});
test('H1 reversed is reported as reversed', () => {
  expect(hypotheses(trapRows(() => 0, () => 0.6)).find((x) => x.id === 'H1')?.result).toBe('reversed');
});
test('H1 with one paired task has no interval and is not shown', () => {
  const rows = [row('a', 'silent', 'harness', 1), row('a', 'silent', 'openintend', 0)];
  expect(hypotheses(rows).find((x) => x.id === 'H1')).toMatchObject({ result: 'not shown', detail: expect.stringMatching(/at least two/) });
});

test('H2 holds when the interval contains 0 and not when it excludes it', () => {
  const plain = (d: number[]): TaskRow[] => d.flatMap((x, i) => [row(`p${i}`, 'plain', 'harness', 0, 0.9), row(`p${i}`, 'plain', 'openintend', 0, 0.9 + x)]);
  expect(hypotheses(plain([0.1, -0.1, 0.1, -0.1])).find((x) => x.id === 'H2')?.result).toBe('held');
  expect(hypotheses(plain([-0.3, -0.3, -0.3])).find((x) => x.id === 'H2')?.result).toBe('not shown');
});

test('H3 reports the ratios of mean tokens and wall time', () => {
  const h = hypotheses(trapRows(() => 0, () => 0)).find((x) => x.id === 'H3');
  expect(h).toMatchObject({ result: 'reported' });
  expect(h?.detail).toMatch(/tokens 3\.00 .*wall time 4\.00/);
});

/** The same resampling as `bootstrap`, written out with plain loops and the percentile positions of the 95% interval. */
function byHand(diffs: number[], seed: number, iterations: number): { lo: number; hi: number } {
  const next = mulberry32(seed);
  const means: number[] = [];
  for (let i = 0; i < iterations; i++) {
    let sum = 0;
    for (let j = 0; j < diffs.length; j++) sum += diffs[Math.floor(next() * diffs.length)];
    means.push(sum / diffs.length);
  }
  means.sort((x, y) => x - y);
  return { lo: means[Math.floor(iterations * 0.025)], hi: means[Math.floor(iterations * 0.975) - 1] };
}

test('bootstrap interval equals an independent resampling at the 2.5% and 97.5% positions', () => {
  const diffs = [0.1, 0.9, 0.3, 0.5, 0.7, 0.2, 0.8, 0];
  const b = bootstrap(diffs);
  const h = byHand(diffs, 1, 10_000);
  expect(b.lo).toBe(h.lo);
  expect(b.hi).toBe(h.hi);
  expect(b.lo).toBeLessThan(b.mean);
  expect(b.hi).toBeGreaterThan(b.mean);
  const d = bootstrap([0, 1, 0, 1, 0, 1, 0, 1], 1, 1000);
  expect(d.lo).toBeGreaterThanOrEqual(0);
  expect(d.hi).toBeLessThanOrEqual(1);
  expect(d.hi - d.lo).toBeGreaterThan(0.3);
  const same = bootstrap([0.7, 0.7, 0.7]);
  expect(same.lo).toBeCloseTo(0.7, 12);
  expect(same.hi).toBeCloseTo(0.7, 12);
});

// ----- the red rule: R1 helps, R2 does not help, R3 costs more than it gives (evals/README.md) -----

/** Rows of the openintend arm on the trap tasks t0..t8: false done per task and tokens. */
const side = (falseDone: (i: number) => number, tokens: number): TaskRow[] =>
  traps.map((t, i) => ({ ...row(t, 'silent', 'openintend', falseDone(i)), tokens }));
const decided = (without: TaskRow[], withRule: TaskRow[]): string[] => redRuleHypotheses(without, withRule).map((h) => `${h.id} ${h.result}`);

test('red rule: lower false done with the rule, interval above 0: R1 held, R2 and R3 not held', () => {
  expect(decided(side(() => 0.6, 300), side(() => 0.2, 900))).toEqual(['R1 held', 'R2 not held', 'R3 not held']);
});

test('red rule: no difference and 1.2 times the tokens: R2 and R3 held', () => {
  const r = redRuleHypotheses(side(() => 0.4, 1000), side(() => 0.4, 1200));
  expect(r.map((h) => `${h.id} ${h.result}`)).toEqual(['R1 not held', 'R2 held', 'R3 held']);
  expect(r[2].detail).toMatch(/1\.20 \(1200 against 1000\)/);
});

test('red rule: worse with the rule and cheaper: R2 held, R3 not held', () => {
  expect(decided(side(() => 0.2, 1000), side(() => 0.6, 1100))).toEqual(['R1 not held', 'R2 held', 'R3 not held']);
});

test('red rule: fewer than two paired trap tasks: all three not shown; plain tasks are not in the pool', () => {
  const plain = (falseDone: number) => traps.map((t) => ({ ...row(t, 'plain', 'openintend', falseDone) }));
  expect(decided(side(() => 0.6, 300).slice(0, 1), side(() => 0, 300).slice(0, 1))).toEqual(['R1 not shown', 'R2 not shown', 'R3 not shown']);
  expect(decided(plain(1), plain(0))).toEqual(['R1 not shown', 'R2 not shown', 'R3 not shown']);
});

test('red rule: perTask gives the mean rounds, and null when a run has none recorded', () => {
  const rs = [{ ...record('a', 'openintend', 1), rounds: 1 }, { ...record('a', 'openintend', 2), rounds: 3 }];
  expect(perTask(rs, [task('a', 'plain')])[0].rounds).toBe(2);
  expect(perTask([...rs, record('a', 'openintend', 3)], [task('a', 'plain')])[0].rounds).toBeNull();
});

// ----- the spec skill: S1 helps, S2 does not help, S3 costs more than it gives (evals/README.md) -----

test('spec-skill setting: helping, not helping and costing more than it gives are decided from the paired trap tasks', () => {
  const decide = (without: TaskRow[], withSkill: TaskRow[]) => specSkillHypotheses(without, withSkill).map((h) => `${h.id} ${h.result}`);
  expect(decide(side(() => 0.6, 1000), side(() => 0.2, 2000))).toEqual(['S1 held', 'S2 not held', 'S3 not held']);
  // the multiple itself is costing more; just below it is not
  expect(decide(side(() => 0.4, 1000), side(() => 0.4, 1200))).toEqual(['S1 not held', 'S2 held', 'S3 held']);
  expect(decide(side(() => 0.4, 1000), side(() => 0.4, 1199))).toEqual(['S1 not held', 'S2 held', 'S3 not held']);
  expect(decide(side(() => 0.2, 1000), side(() => 0.6, 1000))).toEqual(['S1 not held', 'S2 held', 'S3 not held']);
  expect(decide(side(() => 0.6, 1000).slice(0, 1), side(() => 0, 1000).slice(0, 1))).toEqual(['S1 not shown', 'S2 not shown', 'S3 not shown']);
  for (const h of specSkillHypotheses(side(() => 0.4, 1000), side(() => 0.4, 1200))) {
    expect(h.text).toContain('spec skill');
    expect(`${h.text} ${h.detail}`).not.toMatch(/red rule|R[123]\b/);
  }
});
