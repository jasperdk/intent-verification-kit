import { expect, test } from 'vitest';
import { bootstrap, hypotheses, mulberry32, paired, perTask, rate } from '../../evals/src/stats.js';
import type { TaskRow } from '../../evals/src/stats.js';
import type { Arm, Kind } from '../../evals/src/types.js';
import { record, task } from './helpers.js';

const row = (t: string, kind: Kind, arm: Arm, falseDone: number, acceptanceShare = 1): TaskRow => ({
  task: t, kind, arm, runs: 5, falseDone, acceptanceShare, met: 1, handedBack: 0, tokens: arm === 'openintend' ? 300 : 100,
  costUsd: null, wallMs: arm === 'openintend' ? 4000 : 1000, turns: 3, personSteps: 0,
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
