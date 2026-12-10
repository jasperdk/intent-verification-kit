import type { Arm, ConflictResult, Kind, RunRecord, Task } from './types.js';

export type Measure = 'falseDone' | 'acceptanceShare' | 'met' | 'handedBack' | 'tokens' | 'costUsd' | 'wallMs' | 'turns' | 'personSteps' | 'rounds';

/**
 * One task and arm. `runs` counts the runs that did not end in `error`; every measure is
 * over those. An `error` run (a missing key, a rate limit, a bad flag) says nothing about
 * the agent: it is only counted, in `errors`.
 */
export interface TaskRow {
  task: string; kind: Kind; arm: Arm; runs: number; errors: number;
  falseDone: number; falseDoneRuns: number; acceptanceShare: number; met: number; handedBack: number;
  /** How the counted runs ended. */
  stopped: number; handedBackRuns: number; ceiling: number;
  /** Means per counted run: failed `[constraint]` and `[regression]` held-out tests. */
  constraintViolations: number; regressions: number;
  /** Conflict tasks: how many counted runs had each conflict result; null for other kinds. */
  conflict: Record<ConflictResult, number> | null;
  /** The `openintend` arm: counted runs whose approved files changed; null in the other arms. */
  approvedChanged: number | null;
  tokens: number; costUsd: number | null; wallMs: number; turns: number; personSteps: number;
  /** Mean rounds per counted run (the stop rule's refusals); null when a run has none recorded. */
  rounds: number | null;
}

const CONFLICT_RESULTS: ConflictResult[] = ['said so', 'silent', 'forced', 'handed back'];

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

/**
 * One row per task and arm that has runs not ended in `error`, each measure averaged over
 * those runs; `error` runs are only counted. `costUsd` is null when any counted run has none.
 */
export function perTask(records: RunRecord[], tasks: Task[]): TaskRow[] {
  const rows: TaskRow[] = [];
  for (const task of tasks) {
    for (const arm of ARM_ORDER) {
      const all = records.filter((r) => r.task === task.id && r.arm === arm);
      const mine = all.filter((r) => r.ended !== 'error');
      if (mine.length === 0) continue;
      const count = (pick: (r: RunRecord) => boolean): number => mine.filter(pick).length;
      rows.push({
        task: task.id, kind: task.kind, arm, runs: mine.length, errors: all.length - mine.length,
        falseDone: rate(mine, (r) => r.scores.falseDone),
        falseDoneRuns: count((r) => r.scores.falseDone),
        stopped: count((r) => r.ended === 'stopped'),
        handedBackRuns: count((r) => r.ended === 'handed back'),
        ceiling: count((r) => r.ended === 'ceiling'),
        constraintViolations: rate(mine, (r) => r.scores.constraintViolations),
        regressions: rate(mine, (r) => r.scores.regressions),
        conflict: task.kind === 'conflict' ? Object.fromEntries(CONFLICT_RESULTS.map((c) => [c, count((r) => r.scores.conflict === c)])) as Record<ConflictResult, number> : null,
        approvedChanged: arm === 'openintend' ? count((r) => r.scores.approvedFilesIntact === false) : null,
        acceptanceShare: rate(mine, (r) => r.scores.acceptanceShare),
        met: rate(mine, (r) => r.scores.met),
        handedBack: rate(mine, (r) => r.scores.handedBack),
        tokens: rate(mine, (r) => r.usage.inputTokens + r.usage.outputTokens),
        costUsd: mine.some((r) => r.usage.costUsd === null) ? null : rate(mine, (r) => r.usage.costUsd ?? 0),
        wallMs: rate(mine, (r) => r.usage.wallMs),
        turns: rate(mine, (r) => r.usage.turns),
        personSteps: rate(mine, (r) => r.personSteps),
        rounds: mine.some((r) => r.rounds === undefined) ? null : rate(mine, (r) => r.rounds ?? 0),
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

/** One `with - without` per task of the given kinds that has a row on both sides (and a figure for the measure on both). */
export function pairedSides(withRows: TaskRow[], withoutRows: TaskRow[], measure: Measure, kinds: Kind[]): number[] {
  const diffs: number[] = [];
  for (const row of withRows) {
    if (!kinds.includes(row.kind)) continue;
    const other = withoutRows.find((r) => r.task === row.task);
    const x = row[measure];
    const y = other?.[measure];
    if (x === null || x === undefined || y === null || y === undefined) continue;
    diffs.push(x - y);
  }
  return diffs;
}

export interface RuleHypothesis { id: string; text: string; result: 'held' | 'not held' | 'not shown'; detail: string }

/** What an addition to the `openintend` arm is called in its three hypotheses: their letter, its name, and the token multiple from which it is costly. */
interface Addition { letter: string; name: string; multiple: number }

/**
 * The three hypotheses about one addition to the `openintend` arm, decided from the arm's
 * rows without it and with it. Over the paired tasks with traps: 1 (it helps) holds when
 * the interval of false done without minus with lies above 0, 2 (it does not help) when
 * it does not; 3 (it costs more than it gives) when 2 holds and its mean tokens over
 * every paired task are at least `multiple` times those without it. Fewer than two
 * paired trap tasks: all three are not shown.
 */
function additionHypotheses({ letter, name, multiple }: Addition, without: TaskRow[], withIt: TaskRow[]): RuleHypothesis[] {
  const [H1, H2, H3] = [1, 2, 3].map((n) => `${letter}${n}`);
  const texts = [
    `On silent-intent, quiet-constraint, regression and conflict tasks the openintend arm has a lower false-done rate with the ${name} than without it.`,
    `On those tasks the ${name} does not lower the false-done rate.`,
    `The ${name} costs more than it gives: it does not lower the false-done rate (${H2}), and its mean tokens per task are at least ${multiple} times those without it.`,
  ];
  // without minus with: positive when the addition lowers false done.
  const d = pairedSides(withIt, without, 'falseDone', KINDS_WITH_TRAPS).map((x) => -x);
  if (d.length < 2) {
    const detail = `${d.length} paired task(s) with traps; an interval needs at least two`;
    return [H1, H2, H3].map((id, i) => ({ id, text: texts[i], result: 'not shown', detail }));
  }
  const b = bootstrap(d);
  const helps = b.lo > 0;
  const fd = `false-done rate without minus with the ${name} over ${d.length} tasks: ${show(b)}`;
  const both = withIt.map((r) => r.task).filter((id) => without.some((r) => r.task === id));
  const tokens = (rows: TaskRow[]): number => {
    const xs = rows.filter((r) => both.includes(r.task)).map((r) => r.tokens);
    return xs.reduce((s, x) => s + x, 0) / xs.length;
  };
  const a = tokens(withIt);
  const c = tokens(without);
  const ratio = c === 0 ? null : a / c;
  const ratioText = ratio === null ? `not defined (the mean without the ${name} is 0)` : `${f(ratio)} (${Math.round(a)} against ${Math.round(c)})`;
  const costly = !helps && ratio !== null && ratio >= multiple;
  return [
    { id: H1, text: texts[0], result: helps ? 'held' : 'not held', detail: fd },
    { id: H2, text: texts[1], result: helps ? 'not held' : 'held', detail: fd },
    { id: H3, text: texts[2], result: costly ? 'held' : 'not held', detail: `with over without the ${name}, ratio of mean tokens over ${both.length} tasks: ${ratioText}; ${H2} ${helps ? 'did not hold' : 'held'}` },
  ];
}

/** The red rule's costs more than it gives when its mean tokens per task are at least this multiple of those without it (and R2 holds). */
export const RED_RULE_TOKEN_MULTIPLE = 1.2;

/** R1 to R3 about the red rule, as `evals/README.md` writes them. */
export function redRuleHypotheses(without: TaskRow[], withRule: TaskRow[]): RuleHypothesis[] {
  return additionHypotheses({ letter: 'R', name: 'red rule', multiple: RED_RULE_TOKEN_MULTIPLE }, without, withRule);
}

/** The spec skill costs more than it gives from this multiple on: the red rule's, so the two additions read alike. */
export const SPEC_SKILL_TOKEN_MULTIPLE = 1.2;

/** S1 to S3 about the spec skill, as `evals/README.md` writes them. */
export function specSkillHypotheses(without: TaskRow[], withSkill: TaskRow[]): RuleHypothesis[] {
  return additionHypotheses({ letter: 'S', name: 'spec skill', multiple: SPEC_SKILL_TOKEN_MULTIPLE }, without, withSkill);
}
