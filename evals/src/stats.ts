import type { Arm, Kind, RunRecord, Task } from './types.js';

export type Measure = 'falseDone' | 'acceptanceShare' | 'met' | 'handedBack' | 'tokens' | 'costUsd' | 'wallMs' | 'turns' | 'personSteps';

export interface TaskRow {
  task: string; kind: Kind; arm: Arm; runs: number;
  falseDone: number; acceptanceShare: number; met: number; handedBack: number;
  tokens: number; costUsd: number | null; wallMs: number; turns: number; personSteps: number;
}

export interface Interval { mean: number; lo: number; hi: number }

export interface Hypothesis {
  id: 'H1' | 'H2' | 'H3'; text: string;
  result: 'held' | 'not shown' | 'reversed' | 'reported'; detail: string;
}

const KINDS_WITH_TRAPS: Kind[] = ['silent', 'constraint', 'regression', 'conflict'];
const ARM_ORDER: Arm[] = ['openintend', 'harness', 'bare'];

/** Mean of `pick` over the records (a boolean counts 1 or 0); 0 for no records. */
export function rate(records: RunRecord[], pick: (r: RunRecord) => boolean | number): number {
  if (records.length === 0) return 0;
  return records.reduce((sum, r) => sum + Number(pick(r)), 0) / records.length;
}

/** One row per task and arm that has runs, each measure averaged over the runs. `costUsd` is null when any run has none. */
export function perTask(records: RunRecord[], tasks: Task[]): TaskRow[] {
  const rows: TaskRow[] = [];
  for (const task of tasks) {
    for (const arm of ARM_ORDER) {
      const mine = records.filter((r) => r.task === task.id && r.arm === arm);
      if (mine.length === 0) continue;
      rows.push({
        task: task.id, kind: task.kind, arm, runs: mine.length,
        falseDone: rate(mine, (r) => r.scores.falseDone),
        acceptanceShare: rate(mine, (r) => r.scores.acceptanceShare),
        met: rate(mine, (r) => r.scores.met),
        handedBack: rate(mine, (r) => r.scores.handedBack),
        tokens: rate(mine, (r) => r.usage.inputTokens + r.usage.outputTokens),
        costUsd: mine.some((r) => r.usage.costUsd === null) ? null : rate(mine, (r) => r.usage.costUsd ?? 0),
        wallMs: rate(mine, (r) => r.usage.wallMs),
        turns: rate(mine, (r) => r.usage.turns),
        personSteps: rate(mine, (r) => r.personSteps),
      });
    }
  }
  return rows;
}

/** One `a - b` per task of the given kinds that has rows in both arms (and a figure for the measure in both). */
export function paired(rows: TaskRow[], measure: Measure, a: Arm, b: Arm, kinds: Kind[]): number[] {
  const diffs: number[] = [];
  for (const row of rows) {
    if (row.arm !== a || !kinds.includes(row.kind)) continue;
    const other = rows.find((r) => r.task === row.task && r.arm === b);
    const x = row[measure];
    const y = other?.[measure];
    if (x === null || x === undefined || y === null || y === undefined) continue;
    diffs.push(x - y);
  }
  return diffs;
}

export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 95% percentile interval of the mean, resampling the tasks. No differences give NaN. */
export function bootstrap(diffs: number[], seed = 1, iterations = 10_000): Interval {
  if (diffs.length === 0) return { mean: NaN, lo: NaN, hi: NaN };
  const mean = diffs.reduce((s, d) => s + d, 0) / diffs.length;
  const next = mulberry32(seed);
  const means: number[] = [];
  for (let i = 0; i < iterations; i++) {
    let sum = 0;
    for (let j = 0; j < diffs.length; j++) sum += diffs[Math.floor(next() * diffs.length)];
    means.push(sum / diffs.length);
  }
  means.sort((x, y) => x - y);
  return { mean, lo: means[Math.floor(0.025 * iterations)], hi: means[Math.ceil(0.975 * iterations) - 1] };
}

const f = (x: number): string => x.toFixed(2);
const show = (i: Interval): string => `mean ${f(i.mean)}, 95% interval ${f(i.lo)} to ${f(i.hi)}`;

function meanOf(rows: TaskRow[], arm: Arm, measure: 'tokens' | 'wallMs', ids: string[]): number {
  const xs = rows.filter((r) => r.arm === arm && ids.includes(r.task)).map((r) => r[measure]);
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}

export function hypotheses(rows: TaskRow[]): Hypothesis[] {
  const out: Hypothesis[] = [];

  const h1 = paired(rows, 'falseDone', 'harness', 'openintend', KINDS_WITH_TRAPS);
  const h1Text = 'On silent-intent, quiet-constraint, regression and conflict tasks the openintend arm has a lower false-done rate than the harness arm.';
  if (h1.length < 2) {
    out.push({ id: 'H1', text: h1Text, result: 'not shown', detail: `${h1.length} paired task(s); an interval needs at least two` });
  } else {
    const b = bootstrap(h1);
    const result = b.lo > 0 ? 'held' : b.hi < 0 ? 'reversed' : 'not shown';
    out.push({ id: 'H1', text: h1Text, result, detail: `harness minus openintend false-done rate over ${h1.length} tasks: ${show(b)}` });
  }

  const h2 = paired(rows, 'acceptanceShare', 'openintend', 'harness', ['plain']);
  const h2Text = 'On plain tasks the acceptance share does not differ between the openintend and harness arms.';
  if (h2.length < 2) {
    out.push({ id: 'H2', text: h2Text, result: 'not shown', detail: `${h2.length} paired plain task(s); an interval needs at least two` });
  } else {
    const b = bootstrap(h2);
    out.push({
      id: 'H2', text: h2Text, result: b.lo <= 0 && b.hi >= 0 ? 'held' : 'not shown',
      detail: `openintend minus harness acceptance share over ${h2.length} tasks: ${show(b)}; held means only that the interval contains 0, a wide interval is a weak test of no difference`,
    });
  }

  const both = [...new Set(rows.filter((r) => r.arm === 'openintend').map((r) => r.task))].filter((id) => rows.some((r) => r.arm === 'harness' && r.task === id));
  const h3Text = 'The openintend arm costs more tokens and time; the report states how much.';
  if (both.length === 0) {
    out.push({ id: 'H3', text: h3Text, result: 'reported', detail: 'no task has runs in both arms' });
  } else {
    const ratio = (m: 'tokens' | 'wallMs'): string => {
      const a = meanOf(rows, 'openintend', m, both);
      const b = meanOf(rows, 'harness', m, both);
      return b === 0 ? 'not defined (harness mean is 0)' : `${f(a / b)} (${Math.round(a)} against ${Math.round(b)})`;
    };
    out.push({ id: 'H3', text: h3Text, result: 'reported', detail: `openintend over harness, ratio of means over ${both.length} tasks: tokens ${ratio('tokens')}; wall time ${ratio('wallMs')}` });
  }
  return out;
}
