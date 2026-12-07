import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readEvents } from '../../src/loop/record.js';
import type { N2Row, Posthoc } from './posthoc.js';
import { readJson, readSettingRecords, settingRunDir } from './run.js';
import { NOT_OF_SETTING, SETTINGS } from './settings.js';
import { bootstrap, perTask } from './stats.js';
import type { Measure, TaskRow } from './stats.js';
import type { Kind, RunRecord, Setting, Task } from './types.js';
import { changeIdFor } from './workspace.js';

/**
 * The token multiple of `verifier` over `baseline` above which the verifier is not worth
 * it, as `evals/README.md` states it under "The verifier settings".
 */
export const TOKEN_MULTIPLE = 1.5;

const KINDS: Kind[] = ['plain', 'silent', 'constraint', 'regression', 'conflict'];
const KINDS_WITH_TRAPS: Kind[] = ['silent', 'constraint', 'regression', 'conflict'];
const NOT_RUN = 'Not run.';
const SIZE_NOTE =
  'The tasks are small and show only large differences. A null or negative difference is reported here in the same form as a positive one, and goes into `evals/CHANGES.md` the same way.';

const f2 = (x: number): string => x.toFixed(2);
const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;
const orNa = (x: number | null): string => (x === null ? 'n/a' : f2(x));
const meanOrNull = (xs: (number | null)[]): number | null => {
  const have = xs.filter((x): x is number => x !== null);
  return have.length === 0 ? null : mean(have);
};
const table = (head: string[], body: string[][]): string =>
  [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...body.map((r) => `| ${r.join(' | ')} |`)].join('\n');

/**
 * The loop rounds a run recorded: `round` events of `loop.yaml` in the change folder of
 * the saved workspace, or in its archive folder once archived. No record is 0; a
 * workspace that is missing, or a record that cannot be read, is null (unmeasured).
 */
export function roundsOf(workspaceDir: string, changeId: string): number | null {
  if (!existsSync(workspaceDir)) return null;
  const open = join(workspaceDir, 'openintend', 'changes', changeId);
  let dir: string | null = existsSync(open) ? open : null;
  const archive = join(workspaceDir, 'openintend', 'changes', 'archive');
  if (dir === null && existsSync(archive)) {
    const escaped = changeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const found = readdirSync(archive).filter((d) => new RegExp(`^\\d{4}-\\d{2}-\\d{2}-${escaped}$`).test(d)).sort();
    if (found.length > 0) dir = join(archive, found[found.length - 1]);
  }
  if (dir === null) return 0;
  try {
    return readEvents(dir).filter((e) => e.type === 'round').length;
  } catch {
    return null;
  }
}

/** One task in one setting: the measures of the main grid, and what the settings add. */
interface SettingRow extends TaskRow {
  setting: Setting;
  leftOut: number;
  live: number | null;
  strong: number | null;
  rounds: number | null;
  secondAgents: number;
}

const settingOf = (r: RunRecord): Setting => r.setting ?? 'baseline';
const fits = (r: RunRecord): boolean => !r.flags.includes(NOT_OF_SETTING);

/** N2 of a run: live is the share of checks failing on the stub, strong the share of measured mutants killed. */
function checkStrength(rows: N2Row[]): { live: number | null; strong: number | null } {
  const live = rows.filter((r) => r.error === undefined && r.checks > 0).map((r) => r.failing / r.checks);
  const strong = rows.filter((r) => r.mutants - r.unmeasured > 0).map((r) => r.killed / (r.mutants - r.unmeasured));
  return { live: live.length === 0 ? null : mean(live), strong: strong.length === 0 ? null : mean(strong) };
}

function settingRows(results: string, records: RunRecord[], tasks: Task[], post: Posthoc | null): SettingRow[] {
  const rows: SettingRow[] = [];
  for (const setting of SETTINGS) {
    const mine = records.filter((r) => settingOf(r) === setting);
    const kept = mine.filter(fits);
    const n2 = setting === 'baseline' ? (post?.n2 ?? []).filter((r) => r.arm === 'openintend') : (post?.settings ?? []).filter((r) => r.setting === setting);
    for (const row of perTask(kept, tasks)) {
      const task = tasks.find((t) => t.id === row.task)!;
      const runs = kept.filter((r) => r.task === row.task && r.ended !== 'error');
      const ns = new Set(runs.map((r) => r.n));
      rows.push({
        ...row,
        setting,
        leftOut: mine.filter((r) => r.task === row.task && !fits(r)).length,
        ...checkStrength(n2.filter((r) => r.task === row.task && ns.has(r.n))),
        rounds: meanOrNull(runs.map((r) => roundsOf(join(settingRunDir(results, setting, r.task, r.n), 'workspace'), changeIdFor(task)))),
        secondAgents: mean(runs.map((r) => r.secondAgents ?? 0)),
      });
    }
  }
  return rows;
}

const HEAD = ['setting', 'tasks', 'runs', 'left out', 'false done', 'false-done runs', 'acceptance share', 'met', 'live', 'strong', 'rounds', 'tokens', 'cost', 'wall s', 'person steps', 'second agents per run'];

function cells(setting: Setting, rows: SettingRow[]): string[] {
  const costs = rows.map((r) => r.costUsd);
  const sum = (pick: (r: SettingRow) => number): number => rows.reduce((s, r) => s + pick(r), 0);
  return [
    setting, String(rows.length), String(sum((r) => r.runs)), String(sum((r) => r.leftOut)),
    f2(mean(rows.map((r) => r.falseDone))), `${sum((r) => r.falseDoneRuns)}/${sum((r) => r.runs)}`,
    f2(mean(rows.map((r) => r.acceptanceShare))), f2(mean(rows.map((r) => r.met))),
    orNa(meanOrNull(rows.map((r) => r.live))), orNa(meanOrNull(rows.map((r) => r.strong))), orNa(meanOrNull(rows.map((r) => r.rounds))),
    String(Math.round(mean(rows.map((r) => r.tokens)))),
    costs.some((c) => c === null) ? 'not reported' : `$${mean(costs as number[]).toFixed(2)}`,
    (mean(rows.map((r) => r.wallMs)) / 1000).toFixed(1), f2(mean(rows.map((r) => r.personSteps))), f2(mean(rows.map((r) => r.secondAgents))),
  ];
}

/** One `a - b` per task of the kinds that has a row in both settings. */
function paired(rows: SettingRow[], measure: Measure, a: Setting, b: Setting, kinds: Kind[]): number[] {
  const out: number[] = [];
  for (const row of rows) {
    if (row.setting !== a || !kinds.includes(row.kind)) continue;
    const other = rows.find((r) => r.setting === b && r.task === row.task);
    const x = row[measure];
    const y = other?.[measure];
    if (x === null || x === undefined || y === null || y === undefined) continue;
    out.push(x - y);
  }
  return out;
}

/** A difference with its interval; the same form whatever its sign. */
function difference(d: number[]): string {
  if (d.length === 0) return 'no task has both settings';
  if (d.length < 2) return `${f2(d[0])} (one task: no interval, a resampled interval of one task has no width)`;
  const i = bootstrap(d);
  return `mean ${f2(i.mean)}, 95% interval ${f2(i.lo)} to ${f2(i.hi)} over ${d.length} tasks`;
}

/** Mean tokens of `a` over mean tokens of `b`, over the tasks with rows in both; null without such a task. */
function tokenMultiple(rows: SettingRow[], a: Setting, b: Setting): { ratio: number | null; a: number; b: number; tasks: number } {
  const both = rows.filter((r) => r.setting === a && rows.some((o) => o.setting === b && o.task === r.task)).map((r) => r.task);
  if (both.length === 0) return { ratio: null, a: 0, b: 0, tasks: 0 };
  const of = (s: Setting): number => mean(rows.filter((r) => r.setting === s && both.includes(r.task)).map((r) => r.tokens));
  const x = of(a);
  const y = of(b);
  return { ratio: y === 0 ? null : x / y, a: x, b: y, tasks: both.length };
}

const COMPARED: { measure: Measure; label: string }[] = [
  { measure: 'falseDone', label: 'false done' },
  { measure: 'acceptanceShare', label: 'acceptance share' },
  { measure: 'met', label: 'met' },
];

function comparison(rows: SettingRow[], a: Setting, b: Setting): string {
  const lines = [`### ${a} against ${b}`, ''];
  for (const kind of KINDS) {
    if (!rows.some((r) => r.kind === kind)) continue;
    for (const { measure, label } of COMPARED) lines.push(`- ${kind}, ${label}, ${a} minus ${b}: ${difference(paired(rows, measure, a, b, [kind]))}`);
  }
  const t = tokenMultiple(rows, a, b);
  lines.push(
    t.ratio === null
      ? `- tokens, ${a} over ${b}: not defined (no task with both, or a mean of 0)`
      : `- tokens, ${a} over ${b}: ${f2(t.ratio)} (mean ${Math.round(t.a)} against ${Math.round(t.b)} over ${t.tasks} tasks, all kinds)`,
  );
  return lines.join('\n');
}

export interface SettingHypothesis { id: 'V1' | 'V2' | 'V3'; text: string; result: 'held' | 'not shown'; detail: string }

/** V1 to V3 as `evals/README.md` states them. */
export function settingHypotheses(rows: SettingRow[]): SettingHypothesis[] {
  const d = paired(rows, 'falseDone', 'verifier', 'self-review', KINDS_WITH_TRAPS);
  const m = tokenMultiple(rows, 'verifier', 'baseline').ratio;
  const interval = d.length < 2 ? null : bootstrap(d);
  const diffText = interval === null ? `${d.length} paired task(s); an interval needs at least two` : `verifier minus self-review false-done rate over ${d.length} tasks: mean ${f2(interval.mean)}, 95% interval ${f2(interval.lo)} to ${f2(interval.hi)}`;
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

/** The report's "Verifier settings" section. `tasks` are the counted tasks (no smoke task). */
export function settingsSection(results: string, tasks: Task[]): string {
  const ids = new Set(tasks.map((t) => t.id));
  const records = readSettingRecords(results).filter((r) => ids.has(r.task));
  if (!records.some((r) => settingOf(r) !== 'baseline')) return NOT_RUN;
  const file = join(results, 'posthoc.json');
  const post = existsSync(file) ? readJson<Posthoc>(file) : null;
  const rows = settingRows(results, records, tasks, post);

  const leftOut = SETTINGS.map((s) => `${s} ${records.filter((r) => settingOf(r) === s && !fits(r)).length}`).join(', ');
  const parts: string[] = [
    'The `openintend` arm in three settings: `baseline` (its runs of the main grid), `self-review` and `verifier`. ' +
      'Means over the tasks of a kind, each task first averaged over its runs; a run that ended in `error` is in no figure. ' +
      '`live` and `strong` are N2 from `posthoc.json` (`n/a` without it); `rounds` are the round events of the change\'s `loop.yaml`. ' +
      'Tokens and cost are the run\'s totals, second agents included.',
    `Not a result of their setting, counted and left out: ${leftOut}. A \`verifier\` run that started no second agent, and a \`baseline\` or \`self-review\` run that started one, is such a run.`,
    SIZE_NOTE,
    '### By task kind',
  ];
  for (const kind of KINDS) {
    const ofKind = rows.filter((r) => r.kind === kind);
    if (ofKind.length === 0) continue;
    const body = SETTINGS.flatMap((s) => {
      const mine = ofKind.filter((r) => r.setting === s);
      return mine.length === 0 ? [] : [cells(s, mine)];
    });
    parts.push(`#### ${kind}\n\n${table(HEAD, body)}`);
  }
  parts.push(comparison(rows, 'self-review', 'baseline'), comparison(rows, 'verifier', 'self-review'));
  parts.push(['### Hypotheses', '', ...settingHypotheses(rows).map((h) => `- **${h.id}** ${h.text} Result: **${h.result}**. ${h.detail}.`)].join('\n'));
  return parts.join('\n\n');
}
