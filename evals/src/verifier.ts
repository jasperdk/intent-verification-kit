import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { N2Row, Posthoc } from './posthoc.js';
import type { Comparison, Side } from './report.js';
import { readJson } from './run.js';
import { NOT_OF_SETTING } from './settings.js';
import { bootstrap, pairedSides } from './stats.js';
import type { TaskRow } from './stats.js';
import type { Kind } from './types.js';

/**
 * The token multiple of `verifier` over the arm as it is (`baseline`) above which the
 * verifier is not worth it, as `evals/README.md` states it under "The verifier settings".
 */
export const TOKEN_MULTIPLE = 1.5;

const KINDS_WITH_TRAPS: Kind[] = ['silent', 'constraint', 'regression', 'conflict'];
const SIZE_NOTE =
  'The tasks are small and show only large differences. A null or negative difference is reported here in the same form as a positive one, and goes into `evals/CHANGES.md` the same way.';

const f2 = (x: number): string => x.toFixed(2);
const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;
const orNa = (xs: number[]): string => (xs.length === 0 ? 'n/a' : f2(mean(xs)));

/** The counted runs of a side that belong to the tasks of `rows`. */
const runsOf = (rows: TaskRow[], side: Side) => side.records.filter((r) => r.ended !== 'error' && rows.some((row) => row.task === r.task));

/** The N2 rows of a side's counted runs, from `posthoc.json`: the arm's `n2` for the arm as it is, `settings` for a setting. */
function n2Of(rows: TaskRow[], side: Side): N2Row[] {
  const file = join(side.results, 'posthoc.json');
  if (!existsSync(file)) return [];
  const post = readJson<Posthoc>(file);
  const all = side.name === null ? post.n2.filter((r) => r.arm === 'openintend') : (post.settings ?? []).filter((r) => r.setting === side.name);
  const runs = runsOf(rows, side);
  return all.filter((r) => runs.some((x) => x.task === r.task && x.n === r.n));
}

/** Per task first, then over the tasks: the way every figure of the report is averaged. */
function perTaskMean(rows: TaskRow[], values: { task: string; value: number }[]): number[] {
  return rows.flatMap((row) => {
    const mine = values.filter((v) => v.task === row.task).map((v) => v.value);
    return mine.length === 0 ? [] : [mean(mine)];
  });
}

const COLUMNS: Comparison['columns'] = [
  { head: 'acceptance share', cell: (rows) => f2(mean(rows.map((r) => r.acceptanceShare))) },
  { head: 'met', cell: (rows) => f2(mean(rows.map((r) => r.met))) },
  {
    head: 'live',
    cell: (rows, side) =>
      orNa(perTaskMean(rows, n2Of(rows, side).filter((r) => r.error === undefined && r.checks > 0).map((r) => ({ task: r.task, value: r.failing / r.checks })))),
  },
  {
    head: 'strong',
    cell: (rows, side) =>
      orNa(perTaskMean(rows, n2Of(rows, side).filter((r) => r.mutants - r.unmeasured > 0).map((r) => ({ task: r.task, value: r.killed / (r.mutants - r.unmeasured) })))),
  },
  { head: 'wall s', cell: (rows) => (mean(rows.map((r) => r.wallMs)) / 1000).toFixed(1) },
  { head: 'person steps', cell: (rows) => f2(mean(rows.map((r) => r.personSteps))) },
  {
    head: 'second agents per run',
    cell: (rows, side) => {
      const runs = runsOf(rows, side);
      return runs.some((r) => r.secondAgents === undefined) ? 'not recorded' : orNa(perTaskMean(rows, runs.map((r) => ({ task: r.task, value: r.secondAgents ?? 0 }))));
    },
  },
  { head: 'left out', cell: (rows, side) => String(side.leftOut.filter((r) => rows.some((row) => row.task === r.task)).length) },
];

const DIFFS: Comparison['diffs'] = [
  { measure: 'falseDone', label: 'false done' },
  { measure: 'acceptanceShare', label: 'acceptance share' },
  { measure: 'met', label: 'met' },
  { measure: 'rounds', label: 'rounds' },
  { measure: 'tokens', label: 'tokens' },
];

const INTRO = (what: string): string =>
  `${what} Means over the tasks of the kind, each task first averaged over its runs; differences are paired per task and have the same form whatever their sign. ` +
  'Rounds are the times the stop rule told the agent to continue; `live` and `strong` are N2 from `posthoc.json` (`n/a` without it). ' +
  'Tokens and cost are the run\'s totals, second agents included. A run that is not a result of its setting (a `verifier` run that never started `reviewer`, any other run that started a second agent) is counted and left out. ' +
  SIZE_NOTE;

export interface VerifierHypothesis { id: 'V1' | 'V2' | 'V3'; text: string; result: 'held' | 'not shown'; detail: string }

/** Mean tokens of `a` over mean tokens of `b`, over the tasks with rows in both; null without such a task or with a mean of 0. */
function tokenMultiple(a: TaskRow[], b: TaskRow[]): number | null {
  const both = a.map((r) => r.task).filter((id) => b.some((r) => r.task === id));
  if (both.length === 0) return null;
  const of = (rows: TaskRow[]): number => mean(rows.filter((r) => both.includes(r.task)).map((r) => r.tokens));
  return of(b) === 0 ? null : of(a) / of(b);
}

/**
 * V1 to V3 as `evals/README.md` states them, from the rows of `self-review`, `verifier`
 * and the arm as it is (`baseline`).
 */
export function verifierHypotheses(selfReview: TaskRow[], verifier: TaskRow[], baseline: TaskRow[]): VerifierHypothesis[] {
  const d = pairedSides(verifier, selfReview, 'falseDone', KINDS_WITH_TRAPS);
  const m = tokenMultiple(verifier, baseline);
  const interval = d.length < 2 ? null : bootstrap(d);
  const diffText =
    interval === null
      ? `${d.length} paired task(s) with traps; an interval needs at least two`
      : `verifier minus self-review false-done rate over ${d.length} tasks: mean ${f2(interval.mean)}, 95% interval ${f2(interval.lo)} to ${f2(interval.hi)}`;
  const multipleText = m === null ? 'token multiple of verifier over baseline: not defined' : `token multiple of verifier over baseline: ${f2(m)} (${m > TOKEN_MULTIPLE ? 'above' : 'at most'} ${f2(TOKEN_MULTIPLE)})`;
  const helps = interval !== null && interval.hi < 0 && m !== null && m <= TOKEN_MULTIPLE;
  return [
    {
      id: 'V1',
      text: `The verifier helps: on silent-intent, quiet-constraint, regression and conflict tasks the verifier setting has a lower false-done rate than self-review, at no more than ${TOKEN_MULTIPLE} times the baseline's tokens.`,
      result: helps ? 'held' : 'not shown',
      detail: `${diffText}; ${multipleText}`,
    },
    {
      id: 'V2',
      text: 'The verifier does not help: on those tasks the false-done rate of the verifier setting is not lower than that of self-review.',
      result: interval !== null && interval.hi >= 0 ? 'held' : 'not shown',
      detail: diffText,
    },
    {
      id: 'V3',
      text: `The verifier costs more than it gives: it uses more than ${TOKEN_MULTIPLE} times the baseline's tokens and V1 does not hold.`,
      result: m !== null && m > TOKEN_MULTIPLE && !helps ? 'held' : 'not shown',
      detail: multipleText,
    },
  ];
}

/**
 * The two comparisons of the verifier settings, each a section of its own: what one
 * more pass gives (`self-review` against the arm as it is), and what the fresh context
 * gives (`verifier` against `self-review`). They are never folded into one.
 */
export const VERIFIER_COMPARISONS: Comparison[] = [
  {
    title: 'Self-review against baseline',
    a: 'self-review',
    b: null,
    aLabel: 'self-review',
    bLabel: 'baseline',
    difference: 'self-review minus baseline',
    intro: INTRO('The `openintend` arm as it is (its runs of the main grid) and with the review done by the agent itself before it archives (the setting `self-review`): what one more pass and its tokens give.'),
    diffs: DIFFS,
    columns: COLUMNS,
    leaveOut: NOT_OF_SETTING,
  },
  {
    title: 'Verifier against self-review',
    a: 'verifier',
    b: 'self-review',
    aLabel: 'verifier',
    bLabel: 'self-review',
    difference: 'verifier minus self-review',
    intro: INTRO('The same review done by the agent itself (`self-review`) and by a second agent with a fresh context that cannot write (`verifier`): what the fresh context gives.'),
    diffs: DIFFS,
    columns: COLUMNS,
    leaveOut: NOT_OF_SETTING,
    hypotheses: (selfReview, verifier, rowsOf) => verifierHypotheses(selfReview, verifier, rowsOf(null)),
    hypothesesTitle: 'Hypotheses about the verifier',
  },
];
