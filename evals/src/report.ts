import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Refusal } from '../../src/change/approvals.js';
import { repoRoot } from './paths.js';
import { readManifest, readRecords } from './run.js';
import { bootstrap, hypotheses, paired, perTask } from './stats.js';
import type { Measure, TaskRow } from './stats.js';
import type { Arm, Kind, RunRecord, Task } from './types.js';

const ARMS: Arm[] = ['openintend', 'harness', 'bare'];
const KINDS: Kind[] = ['plain', 'silent', 'constraint', 'regression', 'conflict'];
const NOT_RUN = 'Not run.';

/** Section bodies written by later tasks: a file in the results folder replaces `Not run.` in its section. */
export const OPTIONAL_SECTIONS = { 'Narrow evals': 'narrow.md', Calibration: 'calibration.md' } as const;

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

function optional(results: string, section: keyof typeof OPTIONAL_SECTIONS): string {
  const file = join(results, OPTIONAL_SECTIONS[section]);
  if (!existsSync(file)) return NOT_RUN;
  // Headings of level 1 and 2 become level 3, so the file cannot break the section order.
  return readFileSync(file, 'utf8').replace(/\r\n/g, '\n').replace(/^#{1,2}[ \t]+/gm, '### ').trim();
}

function guardSection(): string {
  const file = join(repoRoot(), 'evals', 'GUARDS.md');
  if (!existsSync(file)) return NOT_RUN;
  return readFileSync(file, 'utf8').replace(/\r\n/g, '\n').replace(/^# .*\n+/, '').trim();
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
  const records = readRecords(results);
  const rows = perTask(records, tasks);
  const known = new Set(tasks.map((t) => t.id));
  const unknown = [...new Set(records.map((r) => r.task))].filter((id) => !known.has(id));
  if (unknown.length > 0) throw new Refusal(`the results hold runs of tasks that are not in evals/tasks: ${unknown.join(', ')}`);

  const hyp = rows.length === 0 ? NOT_RUN : hypotheses(rows).map((h) => `- **${h.id}** ${h.text} Result: **${h.result}**. ${h.detail}.`).join('\n');
  const sections: [string, string][] = [
    ['What was run', manifestSection(results)],
    ['Hypotheses', hyp],
    ['Outcome by task kind', byKindSection(rows)],
    ['Outcome by task', byTaskSection(rows)],
    ['Cost', costSection(rows)],
    ['Narrow evals', optional(results, 'Narrow evals')],
    ['Guard table', guardSection()],
    ['Calibration', optional(results, 'Calibration')],
    ['Threats to validity', THREATS],
    ['Runs that ended at the ceiling or in error', endedSection(records)],
  ];
  return `# Evals report\n\n${sections.map(([title, body]) => `## ${title}\n\n${body}\n`).join('\n')}`;
}
