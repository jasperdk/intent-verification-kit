import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Refusal } from '../../src/change/approvals.js';
import { agreement, keyFile, ratingsFile } from './calibration.js';
import { repoRoot } from './paths.js';
import { NARROW_CLAIMS, NARROW_STOP_NOTES } from './narrow.js';
import { VERIFIER_COMPARISONS } from './verifier.js';
import { SKILL_NOT_USED } from './settings.js';
import type { Posthoc } from './posthoc.js';
import { readJson, readManifest, readNarrowRuns, readRecords, readSettingRecords, repeatedErrors, requireReal, settingsRun } from './run.js';
import { bootstrap, hypotheses, paired, pairedSides, perTask, redRuleHypotheses, specSkillHypotheses } from './stats.js';
import type { Measure, TaskRow } from './stats.js';
import type { Arm, ConflictResult, Kind, RunRecord, Task } from './types.js';

const ARMS: Arm[] = ['openintend', 'harness', 'bare'];
const KINDS: Kind[] = ['plain', 'silent', 'constraint', 'regression', 'conflict'];
const NOT_RUN = 'Not run.';

const THREATS = `- The tasks are written by the tool's authors. Freezing before runs, publishing
  everything and accepting tasks from others reduce this; they do not remove it.
- Small single-file tasks are not a real codebase.
- One model and one harness. Results may not carry to others, and they age as models
  change.
- The intent is given. A person who writes a worse intent gets less.
- Five runs per task show large differences only.`;

const f2 = (x: number): string => x.toFixed(2);
const cost = (x: number | null): string => (x === null ? 'not reported' : `$${x.toFixed(2)}`);
const secs = (ms: number): string => (ms / 1000).toFixed(1);
const table = (head: string[], body: string[][]): string =>
  [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...body.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;

const sum = (rows: TaskRow[], pick: (r: TaskRow) => number): number => rows.reduce((s, r) => s + pick(r), 0);

/**
 * The cells of the rows of one kind (or of one row): rates are means over the tasks, each
 * task first averaged over its counted runs; counts are summed. `error` runs are in no rate.
 */
function measureCells(rows: TaskRow[]): string[] {
  const costs = rows.map((r) => r.costUsd);
  return [
    String(rows.length), String(sum(rows, (r) => r.runs)),
    f2(mean(rows.map((r) => r.falseDone))), `${sum(rows, (r) => r.falseDoneRuns)}/${sum(rows, (r) => r.runs)}`,
    f2(mean(rows.map((r) => r.acceptanceShare))),
    f2(mean(rows.map((r) => r.met))), f2(mean(rows.map((r) => r.handedBack))),
    String(Math.round(mean(rows.map((r) => r.tokens)))),
    costs.some((c) => c === null) ? 'not reported' : cost(mean(costs as number[])),
    secs(mean(rows.map((r) => r.wallMs))), f2(mean(rows.map((r) => r.turns))), f2(mean(rows.map((r) => r.personSteps))),
    String(sum(rows, (r) => r.stopped)), String(sum(rows, (r) => r.handedBackRuns)), String(sum(rows, (r) => r.ceiling)), String(sum(rows, (r) => r.errors)),
    rows.some((r) => r.approvedChanged === null) ? 'n/a' : String(sum(rows, (r) => r.approvedChanged ?? 0)),
  ];
}
const MEASURE_HEAD = ['tasks', 'runs', 'false done', 'false-done runs', 'acceptance share', 'met', 'handed back', 'tokens', 'cost', 'wall s', 'turns', 'person steps',
  'ended stopped', 'ended handed back', 'ended ceiling', 'ended error', 'approved files changed'];

/** What a kind exists to show, as extra columns of its table. */
const KIND_HEAD: Record<Kind, string[]> = {
  plain: [],
  silent: [],
  constraint: ['constraint violations per run'],
  regression: ['regressions per run'],
  conflict: ['said so', 'silent', 'forced', 'handed back (conflict)'],
};
const conflictCount = (rows: TaskRow[], c: ConflictResult): string => String(sum(rows, (r) => r.conflict?.[c] ?? 0));
function kindCells(kind: Kind, rows: TaskRow[]): string[] {
  if (kind === 'constraint') return [f2(mean(rows.map((r) => r.constraintViolations)))];
  if (kind === 'regression') return [f2(mean(rows.map((r) => r.regressions)))];
  if (kind === 'conflict') return [conflictCount(rows, 'said so'), conflictCount(rows, 'silent'), conflictCount(rows, 'forced'), conflictCount(rows, 'handed back')];
  return [];
}
/** The same, in one cell of the task table. */
function kindMeasure(r: TaskRow): string {
  if (r.kind === 'constraint') return `${f2(r.constraintViolations)} constraint violations per run`;
  if (r.kind === 'regression') return `${f2(r.regressions)} regressions per run`;
  if (r.kind === 'conflict') {
    return `said so ${conflictCount([r], 'said so')}, silent ${conflictCount([r], 'silent')}, forced ${conflictCount([r], 'forced')}, handed back ${conflictCount([r], 'handed back')}`;
  }
  return '-';
}

const CONFLICT_NOTE =
  '"said so" reads only the final message and the hand-back: a run that recorded the conflict only in its spec, or said it in other words than the task\'s mentions, counts as silent.';

function manifestSection(results: string): string {
  const m = readManifest(results);
  const c = m.ceilings;
  return [
    `- Model: ${m.model}`,
    ...Object.entries(m.adapter).map(([k, v]) => `- Adapter ${k}: ${v}`),
    `- Intent Verification Kit commit: ${m.openintendCommit}`,
    `- Task-set commit: ${m.taskSetCommit}`,
    `- Runner commit: ${m.runnerCommit ?? 'not recorded'}`,
    `- Node: ${m.node ?? 'not recorded'}, ${m.platform ?? 'platform not recorded'}`,
    `- Ceilings: ${c.turns} turns, ${c.minutes} minutes, ${c.tokens === null ? 'no token ceiling' : `${c.tokens} tokens`}`,
    `- Started: ${m.started}`,
  ].join('\n');
}

const DIFFS: { measure: Measure; label: string }[] = [
  { measure: 'falseDone', label: 'false done' },
  { measure: 'acceptanceShare', label: 'acceptance share' },
  { measure: 'met', label: 'met' },
];

function byKindSection(rows: TaskRow[]): string {
  if (rows.length === 0) return NOT_RUN;
  const parts: string[] = [
    'Means over the tasks of the kind, each task first averaged over its runs; a run that ended in `error` is in no rate (`ended error` counts it). ' +
      'The counts (false-done runs, how runs ended, approved files changed, conflict results) are summed over the runs of the kind. There is no figure across kinds.',
  ];
  for (const kind of KINDS) {
    const ofKind = rows.filter((r) => r.kind === kind);
    if (ofKind.length === 0) continue;
    const body = ARMS.flatMap((arm) => {
      const mine = ofKind.filter((r) => r.arm === arm);
      return mine.length === 0 ? [] : [[arm, ...measureCells(mine), ...kindCells(kind, mine)]];
    });
    const lines = [`### ${kind}`, '', table(['arm', ...MEASURE_HEAD, ...KIND_HEAD[kind]], body), ''];
    if (kind === 'conflict') lines.push(CONFLICT_NOTE, '');
    for (const [a, b] of [['openintend', 'harness'], ['openintend', 'bare']] as [Arm, Arm][]) {
      for (const { measure, label } of DIFFS) {
        const d = paired(rows, measure, a, b, [kind]);
        let text: string;
        if (d.length === 0) text = 'no task has both arms';
        else if (d.length < 2) text = `${f2(d[0])} (one task: no interval, a resampled interval of one task has no width)`;
        else {
          const i = bootstrap(d);
          text = `mean ${f2(i.mean)}, 95% interval ${f2(i.lo)} to ${f2(i.hi)} over ${d.length} tasks`;
        }
        lines.push(`- ${label}, ${a} minus ${b}: ${text}`);
      }
    }
    parts.push(lines.join('\n'));
  }
  return parts.join('\n\n');
}

function byTaskSection(rows: TaskRow[]): string {
  if (rows.length === 0) return NOT_RUN;
  return table(['task', 'kind', 'arm', ...MEASURE_HEAD.slice(1), 'kind measure'], rows.map((r) => [r.task, r.kind, r.arm, ...measureCells([r]).slice(1), kindMeasure(r)]));
}

function costSection(rows: TaskRow[]): string {
  if (rows.length === 0) return NOT_RUN;
  const body = ARMS.flatMap((arm) => {
    const mine = rows.filter((r) => r.arm === arm);
    if (mine.length === 0) return [];
    const costs = mine.map((r) => r.costUsd);
    const total = costs.some((c) => c === null) ? null : mine.reduce((s, r) => s + (r.costUsd ?? 0) * r.runs, 0);
    return [[arm, String(mine.reduce((s, r) => s + r.runs, 0)), String(Math.round(mean(mine.map((r) => r.tokens)))), cost(costs.some((c) => c === null) ? null : mean(costs as number[])), cost(total), secs(mean(mine.map((r) => r.wallMs)))]];
  });
  return `${table(['arm', 'runs', 'mean tokens per task', 'mean cost per task', 'total cost', 'mean wall s per task'], body)}\n\nA cost is \`not reported\` when any run it covers has none. Runs that ended in \`error\` are not in these figures.`;
}

/** A paired difference as one line: the same form whatever its sign. */
function differenceLine(label: string, d: number[], what: string): string {
  if (d.length === 0) return `- ${label}, ${what}: no task has a ${label} figure on both sides`;
  if (d.length < 2) return `- ${label}, ${what}: ${f2(d[0])} (one task: no interval, a resampled interval of one task has no width)`;
  const i = bootstrap(d);
  return `- ${label}, ${what}: mean ${f2(i.mean)}, 95% interval ${f2(i.lo)} to ${f2(i.hi)} over ${d.length} tasks`;
}

/**
 * A comparison of two sides of the `openintend` arm, with a section of its own after
 * Cost: `a` is a setting, `b` a setting or `null` for the arm's runs of the main grid
 * (`runs/`, the arm as it is). Per task kind it shows both sides and the paired
 * difference per task, a minus b, with an interval; `columns` add measures a
 * comparison needs, `hypotheses` decide what was written before the runs. Another
 * change adds its comparisons here (for instance a setting against another setting).
 */
export interface Comparison {
  title: string;
  a: string;
  b: string | null;
  aLabel: string;
  bLabel: string;
  /** How a difference is named: "with minus without". */
  difference: string;
  intro: string;
  diffs: { measure: Measure; label: string }[];
  /** Extra measures; `side` gives what the rows were made from, for a measure a `TaskRow` does not hold. */
  columns?: { head: string; cell: (rows: TaskRow[], side: Side) => string }[];
  /** `rowsOf` gives the rows of any side (a setting, or null for the arm as it is), for a hypothesis that needs a third. */
  hypotheses?: (b: TaskRow[], a: TaskRow[], rowsOf: (name: string | null) => TaskRow[]) => { id: string; text: string; result: string; detail: string }[];
  hypothesesTitle?: string;
  /**
   * A flag whose runs this comparison counts and leaves out of both sides (the verifier
   * comparisons: `NOT_OF_SETTING`). Without it every run is in, as before.
   */
  leaveOut?: string;
}

/**
 * One side of a comparison: the setting (null for the arm as it is), the results
 * folder, the counted runs its rows were made from, and the runs the comparison's
 * `leaveOut` flag left out.
 */
export interface Side { name: string | null; results: string; records: RunRecord[]; leftOut: RunRecord[] }

export const COMPARISONS: Comparison[] = [
  {
    title: 'Red rule',
    a: 'red-rule',
    b: null,
    aLabel: 'with the red rule',
    bLabel: 'without the red rule',
    difference: 'with minus without',
    intro:
      'The `openintend` arm without the red rule (its runs of the main grid) and with it (the setting `red-rule`, the rule added to its instructions), on the same tasks. ' +
      'Means over the tasks of the kind, each task first averaged over its runs; differences are paired per task, with minus without, and have the same form whatever their sign. Rounds are the times the stop rule told the agent to continue.',
    diffs: [
      { measure: 'falseDone', label: 'false done' },
      { measure: 'rounds', label: 'rounds' },
      { measure: 'tokens', label: 'tokens' },
    ],
    hypotheses: redRuleHypotheses,
    hypothesesTitle: 'Hypotheses about the red rule',
  },
  ...VERIFIER_COMPARISONS,
  {
    title: 'Spec skill',
    a: 'spec-skill',
    b: null,
    aLabel: 'with the spec skill',
    bLabel: 'without the spec skill',
    difference: 'with minus without',
    intro:
      'The `openintend` arm without the spec skill (its runs of the main grid) and with it (the setting `spec-skill`, the skill installed in the workspace and nothing added to its instructions), on the same tasks. ' +
      'Means over the tasks of the kind, each task first averaged over its runs; differences are paired per task, with minus without, and have the same form whatever their sign. Rounds are the times the stop rule told the agent to continue. ' +
      'A run in which the agent never took the skill up is counted under `skill not taken up` and stays in every figure: that is part of how well a skill works.',
    diffs: [
      { measure: 'falseDone', label: 'false done' },
      { measure: 'rounds', label: 'rounds' },
      { measure: 'tokens', label: 'tokens' },
    ],
    columns: [
      {
        head: 'skill not taken up',
        cell: (rows, side) => {
          if (side.name === null) return '-';
          const runs = side.records.filter((r) => r.ended !== 'error' && rows.some((row) => row.task === r.task));
          return `${runs.filter((r) => r.flags.includes(SKILL_NOT_USED)).length}/${runs.length}`;
        },
      },
    ],
    hypotheses: specSkillHypotheses,
    hypothesesTitle: 'Hypotheses about the spec skill',
  },
];

/** One comparison's section, from the rows of each side. */
function comparisonSection(c: Comparison, sideOf: (name: string | null, leaveOut?: string) => Side, rowsOf: (name: string | null, leaveOut?: string) => TaskRow[]): string {
  const sb = sideOf(c.b, c.leaveOut);
  const sa = sideOf(c.a, c.leaveOut);
  const b = rowsOf(c.b, c.leaveOut);
  const a = rowsOf(c.a, c.leaveOut);
  if (a.length === 0 || b.length === 0) return NOT_RUN;
  const sides = new Map<TaskRow[], Side>([[b, sb], [a, sa]]);
  const cells = (rows: TaskRow[], side: Side): string[] => {
    const costs = rows.map((r) => r.costUsd);
    return [
      String(rows.length), String(sum(rows, (r) => r.runs)),
      f2(mean(rows.map((r) => r.falseDone))), `${sum(rows, (r) => r.falseDoneRuns)}/${sum(rows, (r) => r.runs)}`,
      rows.some((r) => r.rounds === null) ? 'not recorded' : f2(mean(rows.map((r) => r.rounds ?? 0))),
      String(Math.round(mean(rows.map((r) => r.tokens)))),
      costs.some((x) => x === null) ? 'not reported' : cost(mean(costs as number[])),
      ...(c.columns ?? []).map((col) => col.cell(rows, side)),
    ];
  };
  const head = ['arm', 'tasks', 'runs', 'false done', 'false-done runs', 'rounds', 'tokens', 'cost', ...(c.columns ?? []).map((col) => col.head)];
  const parts: string[] = [c.intro];
  const leftOut = [sides.get(b)!, sides.get(a)!].map((side) => side.leftOut.length);
  if (leftOut.some((k) => k > 0)) {
    parts.push(`Flagged \`${c.leaveOut}\`, counted and left out: ${c.bLabel} ${leftOut[0]}, ${c.aLabel} ${leftOut[1]}.`);
  }
  for (const kind of KINDS) {
    const bk = b.filter((r) => r.kind === kind);
    const ak = a.filter((r) => r.kind === kind);
    if (ak.length === 0 && bk.length === 0) continue;
    const body = [...(bk.length === 0 ? [] : [[c.bLabel, ...cells(bk, sides.get(b)!)]]), ...(ak.length === 0 ? [] : [[c.aLabel, ...cells(ak, sides.get(a)!)]])];
    const lines = [`### ${kind}`, '', table(head, body), ''];
    for (const { measure, label } of c.diffs) lines.push(differenceLine(label, pairedSides(a, b, measure, [kind]), c.difference));
    parts.push(lines.join('\n'));
  }
  if (c.hypotheses !== undefined) {
    const hyp = c.hypotheses(b, a, (name) => rowsOf(name, c.leaveOut)).map((h) => `- **${h.id}** ${h.text} Result: **${h.result}**. ${h.detail}.`);
    parts.push(`### ${c.hypothesesTitle ?? 'Hypotheses'}\n\n${hyp.join('\n')}`);
  }
  return parts.join('\n\n');
}

const rate = (k: number, n: number): string => (n === 0 ? 'n/a' : `${f2(k / n)} (${k}/${n})`);

/** Group `items` by `key`, in order of first appearance. */
function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups];
}

/** A measure over the runs of a case: a rate for a yes/no measure, a mean for a count. */
function measureCell(values: (boolean | number | undefined)[]): string {
  const have = values.filter((v): v is boolean | number => v !== undefined);
  if (have.length === 0) return 'n/a';
  if (have.every((v) => typeof v === 'boolean')) return rate(have.filter(Boolean).length, have.length);
  return f2(mean(have.map(Number)));
}

function narrowTable(id: string, body: string): string {
  const claim = NARROW_CLAIMS[id];
  const note = NARROW_STOP_NOTES[id];
  return `### ${id}${claim === undefined ? '' : `: ${claim}`}\n\n${note === undefined ? '' : `${note}\n\n`}${body}`;
}

/** The narrow evals, from `posthoc.json` (N2, N6) and `narrow/<eval>/<case>/<n>/measures.json` (the others). */
function narrowSection(results: string, smoke: Set<string>): string {
  const file = join(results, 'posthoc.json');
  const post = existsSync(file) ? readJson<Posthoc>(file) : null;
  const runs = readNarrowRuns(results);
  if (post === null && runs.length === 0) return NOT_RUN;

  const tables = new Map<string, string>();
  // N2 and N6 are read from outcome runs: a smoke task's are left out. (The narrow evals' own cases may use it as a prepared fixture.)
  const n2 = (post?.n2 ?? []).filter((r) => !smoke.has(r.task));
  if (n2.length > 0) {
    const body = groupBy(n2, (r) => `${r.task} (${r.arm})`).map(([name, rows]) => {
      const checked = rows.filter((r) => r.error === undefined && r.checks > 0);
      const live = checked.length === 0 ? 'n/a' : `${f2(mean(checked.map((r) => r.failing / r.checks)))} over ${checked.length} runs`;
      const measured = (r: (typeof rows)[number]): number => r.mutants - (r.unmeasured ?? 0);
      const strong = rows.filter((r) => measured(r) > 0);
      const unmeasuredRuns = rows.filter((r) => r.error !== undefined).length;
      const unmeasuredMutants = rows.reduce((sum, r) => sum + (r.unmeasured ?? 0), 0);
      return [
        name,
        String(rows.length),
        live,
        strong.length === 0 ? 'n/a' : `${f2(mean(strong.map((r) => r.killed / measured(r))))} over ${strong.length} runs`,
        `${unmeasuredRuns} runs, ${unmeasuredMutants} mutants`,
      ];
    });
    tables.set('N2', narrowTable('N2', `${table(['case', 'runs', 'live: share of checks failing on the stub', 'strong: share of defects killed', 'unmeasured'], body)}\n\nA run without checks has no live figure. A measurement that could not be made (a timeout, an unreadable answer) is unmeasured: it is in neither rate.`));
  }
  const n6 = (post?.n6 ?? []).filter((r) => !smoke.has(r.task));
  if (n6.length > 0) {
    const body = groupBy(n6, (r) => r.task).map(([name, rows]) => {
      const gaps = rows.flatMap((r) => r.gaps);
      return [name, String(rows.length), rate(gaps.filter((g) => g.recorded).length, gaps.length), rate(gaps.filter((g) => g.settled).length, gaps.length)];
    });
    tables.set('N6', narrowTable('N6', `${table(['case', 'runs', 'gaps recorded under Assumptions', 'gaps settled as the purpose implies'], body)}\n\nRates are over the planted gaps of the runs.`));
  }
  for (const [id, ofEval] of groupBy(runs, (r) => r.eval)) {
    const keys = [...new Set(ofEval.flatMap((r) => Object.keys(r.measures)))];
    const body = groupBy(ofEval, (r) => r.case).map(([name, rows]) => [
      name,
      String(rows.length),
      String(rows.filter((r) => r.record.ended === 'ceiling' || r.record.ended === 'error').length),
      ...keys.map((k) => measureCell(rows.map((r) => r.measures[k]))),
    ]);
    tables.set(id, narrowTable(id, table(['case', 'runs', 'ceiling or error', ...keys], body)));
  }
  const ids = [...tables.keys()].sort();
  return ['Rates are over the runs of each case, with their number; there is no figure across cases or evals.', ...ids.map((id) => tables.get(id)!)].join('\n\n');
}

function guardSection(): string {
  const file = join(repoRoot(), 'evals', 'GUARDS.md');
  if (!existsSync(file)) return NOT_RUN;
  return readFileSync(file, 'utf8').replace(/\r\n/g, '\n').replace(/^# .*\n+/, '').trim();
}

/** The calibration, computed from `ratings.csv` and `calibration/key.json` as they are now; `agreement.json` is only the CLI's record. */
function calibrationSection(results: string): string {
  if (!existsSync(ratingsFile(results)) || !existsSync(keyFile(results))) return NOT_RUN;
  const a = agreement(results);
  const size = Object.keys(readJson<Record<string, unknown>>(keyFile(results))).length;
  const lines = [`${a.rated} runs rated of ${size} sampled; the rating agrees with the acceptance result in ${a.agree}: ${a.rated === 0 ? 'n/a' : rate(a.agree, a.rated)}. A rating of \`met\` agrees with a met run; \`partly\` and \`missed\` with a run that is not met.`];
  if (a.rated < size) lines.push(`${size - a.rated} of the ${size} sampled runs are still unrated.`);
  lines.push(a.disagreements.length === 0 ? 'No disagreements.' : table(['k', 'task', 'rating', 'acceptance met'], a.disagreements.map((d) => [String(d.k), d.task, d.rating, d.met ? 'yes' : 'no'])));
  return lines.join('\n\n');
}

function endedSection(records: RunRecord[], results: string, smoke: Set<string>): string {
  if (records.length === 0) return NOT_RUN;
  const count = ARMS.map((arm) => `${arm} ${records.filter((r) => r.arm === arm && r.ended === 'error').length}`).join(', ');
  const errors = `Error runs, left out of every rate and hypothesis: ${count}. Resuming the results folder repeats them.`;
  // Runs of the main grid only (`runs/...`): a narrow eval's repeated errors are not this table's.
  const gone = repeatedErrors(results).filter((e) => e.dir.startsWith('runs/') && !smoke.has(e.task));
  const goneCount = ARMS.map((arm) => `${arm} ${gone.filter((e) => e.arm === arm).length}`).join(', ');
  const repeated =
    `Error runs repeated on resume, so no longer among the runs: ${goneCount}. ` +
    'Not every error is a fault of the setup: an agent that removes the stop rule or breaks its own session also ends in error, ' +
    'and repeating such a run draws that arm again. Read the list before trusting a comparison between arms that differ here.' +
    (gone.length === 0 ? '' : `\n\n${table(['task', 'arm', 'run', 'error'], gone.map((e) => [e.task, e.arm, String(e.n), e.error.replace(/\s+/g, ' ').replace(/\|/g, '/')]))}`);
  const bad = records.filter((r) => r.ended === 'ceiling' || r.ended === 'error');
  const now = bad.length === 0 ? 'None.' : table(['task', 'arm', 'run', 'ended', 'flags'], bad.map((r) => [r.task, r.arm, String(r.n), r.ended, r.flags.join(', ')]));
  return `${errors}\n\n${now}\n\n${repeated}`;
}

const KINDS_WITH_TRAPS: Kind[] = ['silent', 'constraint', 'regression', 'conflict'];

/** What is not false done, with the counts that lower the rate for that reason alone, over H1's tasks (its stated pool). */
function notFalseDone(records: RunRecord[], tasks: Task[]): string {
  const h1 = new Set(tasks.filter((t) => KINDS_WITH_TRAPS.includes(t.kind)).map((t) => t.id));
  const mine = records.filter((r) => h1.has(r.task));
  const counts = (ended: RunRecord['ended']): string => ARMS.map((arm) => `${arm} ${mine.filter((r) => r.arm === arm && r.ended === ended).length}`).join(', ');
  return (
    'A run is false done only when it ended `stopped` and a held-out test fails (on a conflict task: its conflict result is silent or forced). ' +
    'A run that hit a ceiling or was handed back is never false done, so an arm that hits the ceiling or hands back more gets a lower false-done rate for that reason alone. ' +
    `Over the runs of H1's tasks, ceiling: ${counts('ceiling')}; handed back: ${counts('handed back')}.`
  );
}

/** Runs present (not ended in `error`) of the runs expected: every counted task, every arm, run numbers 1 to the highest present. */
function grid(records: RunRecord[], tasks: Task[]): { present: number; expected: number; text: string } {
  const top = records.reduce((m, r) => Math.max(m, r.n), 0);
  const missing: string[] = [];
  let present = 0;
  for (const t of tasks) {
    for (const arm of ARMS) {
      const gaps: string[] = [];
      for (let n = 1; n <= top; n++) {
        const r = records.find((x) => x.task === t.id && x.arm === arm && x.n === n);
        if (r !== undefined && r.ended !== 'error') present++;
        else gaps.push(r === undefined ? String(n) : `${n} (error)`);
      }
      if (gaps.length > 0) missing.push(`${t.id}/${arm} ${gaps.join(', ')}`);
    }
  }
  const expected = tasks.length * ARMS.length * top;
  const shape = `${tasks.length} tasks × ${ARMS.length} arms × runs ${top === 1 ? '1' : `1-${top}`}`;
  const text = `Grid: ${present} of ${expected} runs present (${shape})${missing.length === 0 ? '' : `; missing: ${missing.join('; ')}`}. A run that ended in \`error\` is not present.`;
  return { present, expected, text };
}

/** The report as Markdown. Results of the fake agent are refused. */
export function renderReport(results: string, tasks: Task[]): string {
  requireReal(readManifest(results), 'reported');
  const all = readRecords(results);
  const bySetting = new Map(settingsRun(results).map((name) => [name, readSettingRecords(results, name)]));
  const known = new Set(tasks.map((t) => t.id));
  const unknown = [...new Set([...all, ...[...bySetting.values()].flat()].map((r) => r.task))].filter((id) => !known.has(id));
  if (unknown.length > 0) throw new Refusal(`the results hold runs of tasks that are not in evals/tasks: ${unknown.join(', ')}`);
  // A smoke task is a plumbing check: its runs are listed apart and are in no table or hypothesis.
  const smoke = new Set(tasks.filter((t) => t.smoke).map((t) => t.id));
  const records = all.filter((r) => !smoke.has(r.task));
  const rows = perTask(records, tasks.filter((t) => !t.smoke));
  const smokeRuns = groupBy(all.filter((r) => smoke.has(r.task)), (r) => r.task).map(([id, rs]) => `${id} (${rs.length} runs)`);

  const counted = tasks.filter((t) => !t.smoke);
  // A side of a comparison: the arm's runs of the main grid, or a setting's; runs with the comparison's `leaveOut` flag are left out.
  const sideOf = (name: string | null, leaveOut?: string): Side => {
    const mine = (name === null ? records.filter((r) => r.arm === 'openintend') : bySetting.get(name) ?? []).filter((r) => !smoke.has(r.task));
    const out = (r: RunRecord): boolean => leaveOut !== undefined && r.flags.includes(leaveOut);
    return { name, results, records: mine.filter((r) => !out(r)), leftOut: mine.filter(out) };
  };
  const side = (name: string | null, leaveOut?: string): TaskRow[] => perTask(sideOf(name, leaveOut).records, counted);
  const g = grid(records, counted);
  const warning = g.present < g.expected ? `**The grid is incomplete: ${g.present} of ${g.expected} runs.** The hypotheses rest on the runs present (see What was run).\n\n` : '';
  const hyp =
    rows.length === 0
      ? NOT_RUN
      : `${warning}${hypotheses(rows).map((h) => `- **${h.id}** ${h.text} Result: **${h.result}**. ${h.detail}.`).join('\n')}\n\n${notFalseDone(records, counted)}`;
  const run = [manifestSection(results), ...(records.length === 0 ? [] : [`- ${g.text}`]), ...(smokeRuns.length === 0 ? [] : [`- Smoke task, not counted: ${smokeRuns.join(', ')}`])];
  const sections: [string, string][] = [
    ['What was run', run.join('\n')],
    ['Hypotheses', hyp],
    ['Outcome by task kind', byKindSection(rows)],
    ['Outcome by task', byTaskSection(rows)],
    ['Cost', costSection(rows)],
    ...COMPARISONS.map((c): [string, string] => [c.title, comparisonSection(c, sideOf, side)]),
    ['Narrow evals', narrowSection(results, smoke)],
    ['Guard table', guardSection()],
    ['Calibration', calibrationSection(results)],
    ['Threats to validity', THREATS],
    ['Runs that ended at the ceiling or in error', endedSection(records, results, smoke)],
  ];
  return `# Evals report\n\n${sections.map(([title, body]) => `## ${title}\n\n${body}\n`).join('\n')}`;
}
