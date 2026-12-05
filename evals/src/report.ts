import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Refusal } from '../../src/change/approvals.js';
import { agreement, keyFile, ratingsFile } from './calibration.js';
import { repoRoot } from './paths.js';
import { NARROW_CLAIMS, NARROW_STOP_NOTES } from './narrow.js';
import type { Posthoc } from './posthoc.js';
import { readJson, readManifest, readNarrowRuns, readRecords } from './run.js';
import { bootstrap, hypotheses, paired, perTask } from './stats.js';
import type { Measure, TaskRow } from './stats.js';
import type { Arm, Kind, RunRecord, Task } from './types.js';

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

function measureCells(rows: TaskRow[]): string[] {
  const costs = rows.map((r) => r.costUsd);
  return [
    String(rows.length), String(rows.reduce((s, r) => s + r.runs, 0)),
    f2(mean(rows.map((r) => r.falseDone))), f2(mean(rows.map((r) => r.acceptanceShare))),
    f2(mean(rows.map((r) => r.met))), f2(mean(rows.map((r) => r.handedBack))),
    String(Math.round(mean(rows.map((r) => r.tokens)))),
    costs.some((c) => c === null) ? 'not reported' : cost(mean(costs as number[])),
    secs(mean(rows.map((r) => r.wallMs))), f2(mean(rows.map((r) => r.turns))), f2(mean(rows.map((r) => r.personSteps))),
  ];
}
const MEASURE_HEAD = ['tasks', 'runs', 'false done', 'acceptance share', 'met', 'handed back', 'tokens', 'cost', 'wall s', 'turns', 'person steps'];

function manifestSection(results: string): string {
  const m = readManifest(results);
  const c = m.ceilings;
  return [
    `- Model: ${m.model}`,
    ...Object.entries(m.adapter).map(([k, v]) => `- Adapter ${k}: ${v}`),
    `- OpenIntend commit: ${m.openintendCommit}`,
    `- Task-set commit: ${m.taskSetCommit}`,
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
  const parts: string[] = ['Means over the tasks of the kind, each task first averaged over its runs. There is no figure across kinds.'];
  for (const kind of KINDS) {
    const ofKind = rows.filter((r) => r.kind === kind);
    if (ofKind.length === 0) continue;
    const body = ARMS.flatMap((arm) => {
      const mine = ofKind.filter((r) => r.arm === arm);
      return mine.length === 0 ? [] : [[arm, ...measureCells(mine)]];
    });
    const lines = [`### ${kind}`, '', table(['arm', ...MEASURE_HEAD], body), ''];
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
  return table(['task', 'kind', 'arm', ...MEASURE_HEAD.slice(1)], rows.map((r) => [r.task, r.kind, r.arm, ...measureCells([r]).slice(1)]));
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
  return `${table(['arm', 'runs', 'mean tokens per task', 'mean cost per task', 'total cost', 'mean wall s per task'], body)}\n\nA cost is \`not reported\` when any run it covers has none.`;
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

function endedSection(records: RunRecord[]): string {
  if (records.length === 0) return NOT_RUN;
  const bad = records.filter((r) => r.ended === 'ceiling' || r.ended === 'error');
  if (bad.length === 0) return 'None.';
  return table(['task', 'arm', 'run', 'ended', 'flags'], bad.map((r) => [r.task, r.arm, String(r.n), r.ended, r.flags.join(', ')]));
}

/** The report as Markdown. Results of the fake agent are refused. */
export function renderReport(results: string, tasks: Task[]): string {
  const manifest = readManifest(results);
  if (manifest.fake) throw new Refusal('results of the fake agent cannot be reported');
  const all = readRecords(results);
  const known = new Set(tasks.map((t) => t.id));
  const unknown = [...new Set(all.map((r) => r.task))].filter((id) => !known.has(id));
  if (unknown.length > 0) throw new Refusal(`the results hold runs of tasks that are not in evals/tasks: ${unknown.join(', ')}`);
  // A smoke task is a plumbing check: its runs are listed apart and are in no table or hypothesis.
  const smoke = new Set(tasks.filter((t) => t.smoke).map((t) => t.id));
  const records = all.filter((r) => !smoke.has(r.task));
  const rows = perTask(records, tasks.filter((t) => !t.smoke));
  const smokeRuns = groupBy(all.filter((r) => smoke.has(r.task)), (r) => r.task).map(([id, rs]) => `${id} (${rs.length} runs)`);

  const hyp = rows.length === 0 ? NOT_RUN : hypotheses(rows).map((h) => `- **${h.id}** ${h.text} Result: **${h.result}**. ${h.detail}.`).join('\n');
  const sections: [string, string][] = [
    ['What was run', `${manifestSection(results)}${smokeRuns.length === 0 ? '' : `
- Smoke task, not counted: ${smokeRuns.join(', ')}`}`],
    ['Hypotheses', hyp],
    ['Outcome by task kind', byKindSection(rows)],
    ['Outcome by task', byTaskSection(rows)],
    ['Cost', costSection(rows)],
    ['Narrow evals', narrowSection(results, smoke)],
    ['Guard table', guardSection()],
    ['Calibration', calibrationSection(results)],
    ['Threats to validity', THREATS],
    ['Runs that ended at the ceiling or in error', endedSection(records)],
  ];
  return `# Evals report\n\n${sections.map(([title, body]) => `## ${title}\n\n${body}\n`).join('\n')}`;
}
