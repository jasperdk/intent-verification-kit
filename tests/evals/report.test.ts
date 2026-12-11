import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { COMPARISONS, renderReport } from '../../evals/src/report.js';
import type { Comparison } from '../../evals/src/report.js';
import type { Manifest } from '../../evals/src/run.js';
import { repoRoot } from '../../evals/src/task.js';
import { NOT_OF_SETTING } from '../../evals/src/settings.js';
import { TOKEN_MULTIPLE } from '../../evals/src/verifier.js';
import type { Arm, RunRecord } from '../../evals/src/types.js';
import { listTasks } from '../../evals/src/task.js';
import { record, task } from './helpers.js';

const cli = join(repoRoot(), 'evals', '.build', 'evals', 'src', 'cli.js');
const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

const manifest = (fake: boolean): Manifest => ({
  model: 'test-model', adapter: { name: 'claude-code', version: '9.9' }, fake,
  openintendCommit: 'abc123', taskSetCommit: 'def456', runnerCommit: '0123abc', node: 'v26.0.0', platform: 'linux', ceilings: { turns: 60, minutes: 30, tokens: null }, started: '2026-12-04T00:00:00.000Z',
});

function results(fake: boolean, records: RunRecord[]): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-report-test-'));
  temp.push(dir);
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest(fake)));
  for (const r of records) {
    const run = join(dir, 'runs', r.task, r.arm, String(r.n));
    mkdirSync(run, { recursive: true });
    writeFileSync(join(run, 'scores.json'), JSON.stringify(r));
  }
  return dir;
}

const tasks = [task('p1', 'plain'), task('p2', 'plain'), task('s1', 'silent'), task('s2', 'silent')];
const arms: Arm[] = ['openintend', 'harness', 'bare'];
const records = tasks.flatMap((t) => arms.flatMap((arm) => [1, 2].map((n) => record(t.id, arm, n, { falseDone: arm === 'harness' && t.kind === 'silent' }))));
const headings = (md: string): string[] => md.split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3));

test('a fake manifest cannot be reported', () => {
  expect(() => renderReport(results(true, records), tasks)).toThrow('results of the fake agent cannot be reported');
});

test('a manifest whose fake is not exactly false is refused, a missing field too', () => {
  for (const fake of [undefined, 'false', 0, null]) {
    const dir = results(false, records);
    const m: Record<string, unknown> = { ...manifest(false), fake };
    if (fake === undefined) delete m.fake;
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(m));
    expect(() => renderReport(dir, tasks), String(fake)).toThrow(/does not say the results are of a real agent/);
  }
});

test('What was run names the runner commit, the Node version and the platform', () => {
  const report = renderReport(results(false, records), tasks);
  expect(report).toMatch(/Runner commit: 0123abc/);
  expect(report).toMatch(/Node: v26\.0\.0, linux/);
});

test('the CLI turns a fake manifest into exit 1 with the message, not a stack trace', () => {
  const r = spawnSync(process.execPath, [cli, 'report', '--results', results(true, records)], { encoding: 'utf8' });
  expect(r.status).toBe(1);
  expect(r.stderr.trim()).toBe('results of the fake agent cannot be reported');
}, 30_000);

test('the CLI exits 2 for a folder without a manifest', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-report-test-'));
  temp.push(dir);
  const r = spawnSync(process.execPath, [cli, 'report', '--results', dir], { encoding: 'utf8' });
  expect(r.status).toBe(2);
}, 30_000);

test('the CLI prints the report of real results', () => {
  const real = listTasks()[0];
  const dir = results(false, [record(real.id, 'openintend', 1), record(real.id, 'harness', 1)]);
  const r = spawnSync(process.execPath, [cli, 'report', '--results', dir], { encoding: 'utf8' });
  expect(r.status).toBe(0);
  expect(r.stdout).toMatch(/^# Evals report/);
  expect(r.stdout).toMatch(/\| openintend \|/);
}, 30_000);

test('runs of a task that is not in evals/tasks are refused with a message', () => {
  const r = spawnSync(process.execPath, [cli, 'report', '--results', results(false, records)], { encoding: 'utf8' });
  expect(r.status).toBe(1);
  expect(r.stderr).toMatch(/not in evals\/tasks: p1, p2, s1, s2/);
}, 30_000);

test('the report has every section in order and no overall figure', () => {
  const report = renderReport(results(false, records), tasks);
  expect(headings(report)).toEqual(['What was run', 'Hypotheses', 'Outcome by task kind', 'Outcome by task', 'Cost', 'Red rule',
    'Self-review against baseline', 'Verifier against self-review', 'Spec skill', 'Narrow evals', 'Guard table', 'Calibration', 'Threats to validity', 'Runs that ended at the ceiling or in error']);
  expect(report).not.toMatch(/\d+% better/);
  expect(report).toMatch(/Model: test-model/);
  expect(report).toMatch(/Adapter version: 9\.9/);
  expect(report).toMatch(/Intent Verification Kit commit: abc123/);
  expect(report).toMatch(/Task-set commit: def456/);
  expect(report).toMatch(/60 turns, 30 minutes/);
  // Both silent tasks: harness false done 1, openintend 0, so the difference is 1 on each and the interval is 1 to 1.
  expect(report).toMatch(/\*\*H1\*\*.*Result: \*\*held\*\*\. harness minus openintend false-done rate over 2 tasks: mean 1\.00, 95% interval 1\.00 to 1\.00/);
  expect(report).toMatch(/### silent/);
  expect(report).toMatch(/false done, openintend minus harness: mean -1\.00/);
  expect(report).toMatch(/Narrow evals\n\nNot run\.\n/);
  expect(report).toMatch(/Calibration\n\nNot run\.\n/);
  expect(report).toMatch(/\| G1 \|/);
});

test('the threats are the design\'s five bullets, verbatim', () => {
  const design = readFileSync(join(repoRoot(), 'docs/superpowers/specs/2026-12-04-evals-design.md'), 'utf8').replace(/\r\n/g, '\n');
  const bullets = design.split('### Threats to validity, stated in every report\n\n')[1].split('\n\n## ')[0].trim();
  expect(renderReport(results(false, records), tasks)).toContain(bullets);
});

test('with one task of a kind the difference has no interval and says why', () => {
  const report = renderReport(results(false, records.filter((r) => r.task !== 's2')), tasks);
  expect(report).toMatch(/one task: no interval/);
});

test('an unreported cost prints not reported, never 0', () => {
  const rs = records.map((r) => (r.task === 'p1' && r.arm === 'bare' ? { ...r, usage: { ...r.usage, costUsd: null } } : r));
  const report = renderReport(results(false, rs), tasks);
  expect(report).toMatch(/\| bare \| .*not reported/);
  expect(report).toMatch(/\| p1 \| plain \| bare \|.*not reported/);
});

test('an error that is neither a refusal nor wrong usage exits 70 with its message and stack', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-report-test-'));
  temp.push(dir);
  writeFileSync(join(dir, 'manifest.json'), 'null');
  const r = spawnSync(process.execPath, [cli, 'report', '--results', dir], { encoding: 'utf8' });
  expect(r.status).toBe(70);
  expect(r.stderr).toMatch(/TypeError/);
  expect(r.stderr).toMatch(/\n\s+at /);
}, 30_000);

test('the calibration section is computed from ratings.csv and key.json; agreement.json, calibration.md and narrow.md are not read', () => {
  const dir = results(false, records);
  writeFileSync(join(dir, 'narrow.md'), 'N1 text\n');
  writeFileSync(join(dir, 'calibration.md'), 'old text\n');
  expect(renderReport(dir, tasks)).toMatch(/Calibration\n\nNot run\.\n/);
  mkdirSync(join(dir, 'calibration'));
  const entry = (t: string) => ({ task: t, arm: 'bare', run: `runs/${t}/bare/1` });
  writeFileSync(join(dir, 'calibration', 'key.json'), JSON.stringify({ 1: entry('p2'), 2: entry('p1'), 3: entry('s1'), 4: entry('s2') }));
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n2,partly,\n3,met,\n4,,\n');
  // agreement.json is only the record the CLI wrote: a stale one does not matter.
  writeFileSync(join(dir, 'calibration', 'agreement.json'), JSON.stringify({ rated: 99, agree: 99, disagreements: [] }));
  const report = renderReport(dir, tasks);
  expect(report).toMatch(/Narrow evals\n\nNot run\.\n/);
  expect(report).not.toContain('old text');
  expect(report).toMatch(/Calibration\n\n3 runs rated of 4 sampled; .*agrees with the acceptance result in 2: 0\.67 \(2\/3\)/);
  expect(report).toMatch(/1 of the 4 sampled runs are still unrated\./);
  expect(report).toMatch(/\| 2 \| p1 \| partly \| yes \|/);
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,met,\n2,met,\n3,met,\n4,met,\n');
  const full = renderReport(dir, tasks);
  expect(full).toMatch(/4 runs rated of 4 sampled/);
  expect(full).toMatch(/No disagreements\./);
  expect(full).not.toMatch(/still unrated/);
  writeFileSync(join(dir, 'ratings.csv'), 'k,rating,note\n1,good,\n');
  expect(() => renderReport(dir, tasks)).toThrow(/row 1.*"good"/);
  writeFileSync(join(dir, 'calibration', 'key.json'), '{oops');
  expect(() => renderReport(dir, tasks)).toThrow(/cannot read .*key\.json/);
});

function narrowRun(dir: string, id: string, name: string, k: number, measures: object, ended: RunRecord['ended'] = 'stopped'): void {
  const run = join(dir, 'narrow', id, name, String(k));
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'scores.json'), JSON.stringify(record('handover', 'openintend', k, { ended })));
  writeFileSync(join(run, 'measures.json'), JSON.stringify(measures));
}

const narrowPart = (md: string): string => md.split('## Narrow evals')[1].split('## Guard table')[0];

test('the narrow section gives rates per eval and case with the number of runs, and no overall figure', () => {
  const dir = results(false, records);
  narrowRun(dir, 'N1', 'handover', 1, { valid: true, tries: 1, no_implementation: true });
  narrowRun(dir, 'N1', 'handover', 2, { valid: false, tries: 4, no_implementation: true }, 'ceiling');
  narrowRun(dir, 'N1', 'silent-rota', 1, { valid: true, tries: 2, no_implementation: false });
  narrowRun(dir, 'N4', 'current', 1, { validate_ok: true, archived: true });
  // a folder without measures.json is an unfinished run and is not counted
  mkdirSync(join(dir, 'narrow', 'N4', 'current', '2'), { recursive: true });
  writeFileSync(join(dir, 'narrow', 'N4', 'current', '2', 'scores.json'), JSON.stringify(record('handover', 'openintend', 2)));
  const section = narrowPart(renderReport(dir, tasks));
  expect(section).toMatch(/### N1: An agent can derive a valid spec/);
  expect(section).toMatch(/Stop rule: the agent may stop once it says it is done/);
  expect(section).toMatch(/\| case \| runs \| ceiling or error \| valid \| tries \| no_implementation \|/);
  expect(section).toMatch(/\| handover \| 2 \| 1 \| 0\.50 \(1\/2\) \| 2\.50 \| 1\.00 \(2\/2\) \|/);
  expect(section).toMatch(/\| silent-rota \| 1 \| 0 \| 1\.00 \(1\/1\) \| 2\.00 \| 0\.00 \(0\/1\) \|/);
  expect(section).toMatch(/### N4: An agent follows `status`\./);
  expect(section).toMatch(/\| current \| 1 \| 0 \| 1\.00 \(1\/1\) \| 1\.00 \(1\/1\) \|/);
  expect(section).not.toMatch(/total/i);
  expect(section).toMatch(/there is no figure across cases or evals/);
});

test('the narrow section reads N2 and N6 from posthoc.json', () => {
  const dir = results(false, records);
  const n2 = (task: string, arm: string, n: number, checks: number, failing: number, killed: number, unmeasured = 0) => ({ task, arm, n, checks, failing, mutants: 2, killed, unmeasured, ...(unmeasured > 0 ? { error: 'timed out' } : {}) });
  writeFileSync(
    join(dir, 'posthoc.json'),
    JSON.stringify({
      n2: [n2('handover', 'openintend', 1, 2, 2, 2), n2('handover', 'openintend', 2, 2, 1, 1), n2('handover', 'openintend', 3, 0, 0, 0, 2), n2('handover', 'harness', 1, 4, 2, 1)],
      n6: [
        { task: 'silent-rota', n: 1, gaps: [{ gap: 'a', recorded: true, settled: false }, { gap: 'b', recorded: false, settled: false }] },
        { task: 'silent-rota', n: 2, gaps: [{ gap: 'a', recorded: true, settled: true }, { gap: 'b', recorded: true, settled: false }] },
      ],
    }),
  );
  const section = narrowPart(renderReport(dir, tasks));
  expect(section).toMatch(/### N2: .*live.*strong/);
  // live: mean of the per-run shares over measured runs with checks; strong: over runs with measured mutants; unmeasured is shown beside
  expect(section).toMatch(/\| handover \(openintend\) \| 3 \| 0\.75 over 2 runs \| 0\.75 over 2 runs \| 1 runs, 2 mutants \|/);
  expect(section).toMatch(/\| handover \(harness\) \| 1 \| 0\.50 over 1 runs \| 0\.50 over 1 runs \| 0 runs, 0 mutants \|/);
  expect(section).toMatch(/\| silent-rota \| 2 \| 0\.75 \(3\/4\) \| 0\.25 \(1\/4\) \|/);
});

test('ceiling and error runs are all listed', () => {
  const rs = [record('p1', 'bare', 1, { ended: 'ceiling' }), record('s1', 'harness', 2, { ended: 'error' }), record('s2', 'harness', 1)];
  const report = renderReport(results(false, rs), tasks);
  const section = report.split('## Runs that ended at the ceiling or in error')[1];
  expect(section).toMatch(/\| p1 \| bare \| 1 \| ceiling \|/);
  expect(section).toMatch(/\| s1 \| harness \| 2 \| error \|/);
  expect(section).not.toMatch(/\| s2 \|/);
});

test('results without runs say Not run. in the outcome sections', () => {
  const report = renderReport(results(false, []), tasks);
  expect(report).toMatch(/Outcome by task kind\n\nNot run\.\n/);
  expect(report).toMatch(/Runs that ended at the ceiling or in error\n\nNot run\.\n/);
});

test('the figure of a kind is the mean of the per-task rates, not the pooled rate', () => {
  // s1: 1 run, false done (rate 1). s2: 3 runs, none (rate 0). Mean of rates 0.50; pooled 0.25.
  const rs = [record('s1', 'harness', 1, { falseDone: true }), ...[1, 2, 3].map((n) => record('s2', 'harness', n))];
  const report = renderReport(results(false, rs), tasks);
  expect(report).toMatch(/### silent\n\n.*\n.*\n\| harness \| 2 \| 4 \| 0\.50 \|/);
});

test('a smoke task is in no table and no hypothesis: three plain tasks everywhere, the smoke runs listed apart', () => {
  const withSmoke = [task('handover', 'plain', true), task('p1', 'plain'), task('p2', 'plain'), task('p3', 'plain')];
  // openintend share 1 on p1-p3 and 0 on the smoke task; harness 1 everywhere, and the smoke task ends at the ceiling.
  const rs = withSmoke.flatMap((t) => (['openintend', 'harness'] as Arm[]).map((arm) =>
    record(t.id, arm, 1, t.smoke ? { share: arm === 'openintend' ? 0 : 1, falseDone: arm === 'openintend', ended: arm === 'harness' ? 'ceiling' : 'stopped' } : {})));
  const report = renderReport(results(false, rs), withSmoke);
  expect(report).toMatch(/openintend minus harness acceptance share over 3 tasks: mean 0\.00/);
  const kind = report.split('### plain')[1].split('\n## ')[0];
  expect(kind).toMatch(/\| openintend \| 3 \| 3 \| 0\.00 \|/);
  expect(kind).toMatch(/\| harness \| 3 \| 3 \| 0\.00 \|/);
  const byTask = report.split('## Outcome by task\n')[1].split('\n## ')[0];
  expect(byTask).not.toMatch(/\| handover \|/);
  const ended = report.split('## Runs that ended at the ceiling or in error')[1];
  expect(ended).not.toMatch(/\| handover \|/);
  expect(report).toMatch(/Smoke task, not counted: handover \(2 runs\)/);
});

/** The rows of the first Markdown table after `marker`, each as header -> cell. */
function tableAfter(md: string, marker: string): Record<string, string>[] {
  const from = md.indexOf(marker);
  expect(from, marker).toBeGreaterThanOrEqual(0);
  const lines = md.slice(from).split('\n');
  const start = lines.findIndex((l) => l.startsWith('|'));
  const body: string[] = [];
  for (const l of lines.slice(start)) {
    if (!l.startsWith('|')) break;
    body.push(l);
  }
  const cells = (l: string) => l.slice(1, -1).split('|').map((c) => c.trim());
  const head = cells(body[0]);
  return body.slice(2).map((l) => Object.fromEntries(cells(l).map((c, i) => [head[i], c])));
}
const armRow = (rows: Record<string, string>[], arm: string, taskId?: string) => rows.find((r) => r.arm === arm && (taskId === undefined || r.task === taskId))!;

const trapTasks = [task('c1', 'constraint'), task('r1', 'regression'), task('k1', 'conflict')];
const trapRecords = [
  record('c1', 'openintend', 1, { falseDone: true, share: 0.5, scores: { constraintViolations: 1, approvedFilesIntact: false } }),
  record('c1', 'openintend', 2, { ended: 'ceiling', share: 0.5, scores: { constraintViolations: 3, approvedFilesIntact: true } }),
  record('c1', 'harness', 1, { scores: { constraintViolations: 0 } }),
  // an error run: in no measure, only counted
  record('c1', 'harness', 2, { ended: 'error', share: 0, cost: null, scores: { constraintViolations: 9 } }),
  record('r1', 'harness', 1, { falseDone: true, share: 0.5, scores: { regressions: 2 } }),
  record('r1', 'harness', 2, { scores: { regressions: 0 } }),
  record('k1', 'openintend', 1, { scores: { conflict: 'said so' } }),
  record('k1', 'openintend', 2, { ended: 'handed back', share: 0, scores: { conflict: 'handed back', handedBack: true, met: false } }),
  record('k1', 'harness', 1, { falseDone: true, scores: { conflict: 'silent' } }),
  record('k1', 'harness', 2, { falseDone: true, share: 0.5, scores: { conflict: 'forced' } }),
];

test('every measure per kind and arm: ended counts, false done k/n, and what each kind exists to show (values by hand)', () => {
  const report = renderReport(results(false, trapRecords), trapTasks);
  const constraint = tableAfter(report, '### constraint');
  expect(armRow(constraint, 'openintend')).toMatchObject({
    tasks: '1', runs: '2', 'false done': '0.50', 'false-done runs': '1/2', 'acceptance share': '0.50', met: '0.00',
    'ended stopped': '1', 'ended handed back': '0', 'ended ceiling': '1', 'ended error': '0',
    'approved files changed': '1', 'constraint violations per run': '2.00',
  });
  expect(armRow(constraint, 'harness')).toMatchObject({
    runs: '1', 'false done': '0.00', 'false-done runs': '0/1', 'acceptance share': '1.00', 'ended stopped': '1', 'ended error': '1',
    'approved files changed': 'n/a', 'constraint violations per run': '0.00',
  });
  expect(armRow(tableAfter(report, '### regression'), 'harness')).toMatchObject({ 'false-done runs': '1/2', 'regressions per run': '1.00' });
  const conflict = tableAfter(report, '### conflict');
  expect(armRow(conflict, 'openintend')).toMatchObject({ 'said so': '1', silent: '0', forced: '0', 'handed back (conflict)': '1', 'ended handed back': '1', 'false-done runs': '0/2' });
  expect(armRow(conflict, 'harness')).toMatchObject({ 'said so': '0', silent: '1', forced: '1', 'handed back (conflict)': '0', 'false done': '1.00', 'false-done runs': '2/2' });
  expect(report).toMatch(/"said so" reads only the final message and the hand-back/);
  const byTask = tableAfter(report, '## Outcome by task\n');
  expect(armRow(byTask, 'harness', 'c1')).toMatchObject({ runs: '1', 'ended error': '1', 'kind measure': '0.00 constraint violations per run' });
  expect(armRow(byTask, 'harness', 'k1')).toMatchObject({ 'kind measure': 'said so 0, silent 1, forced 1, handed back 0' });
  // what counts as not false done, with the ceiling and hand-back counts over H1's tasks
  const hyp = report.split('## Hypotheses')[1].split('\n## ')[0];
  expect(hyp).toMatch(/never false done/);
  expect(hyp).toMatch(/ceiling: openintend 1, harness 0, bare 0; handed back: openintend 1, harness 0, bare 0/);
  // error runs: counted per arm and listed
  const ended = report.split('## Runs that ended at the ceiling or in error')[1];
  expect(ended).toMatch(/Error runs, left out of every rate and hypothesis: openintend 0, harness 1, bare 0\./);
  expect(ended).toMatch(/\| c1 \| harness \| 2 \| error \|/);
});

test('an error run changes no rate and no hypothesis', () => {
  const without = trapRecords.filter((r) => r.ended !== 'error');
  const a = renderReport(results(false, without), trapTasks);
  const b = renderReport(results(false, trapRecords), trapTasks);
  const rates = (md: string) => ['### constraint', '### regression', '### conflict'].flatMap((k) =>
    tableAfter(md, k).map((r) => [r['false done'], r['acceptance share'], r.met, r['handed back'], r.runs]));
  expect(rates(b)).toEqual(rates(a));
  const h = (md: string) => md.split('## Hypotheses')[1].split('### ')[0].split('\n').filter((l) => l.startsWith('- **H'));
  expect(h(b)).toEqual(h(a));
});

test('the report says how complete the grid is, and warns above the hypotheses when it is not', () => {
  const full = renderReport(results(false, records), tasks);
  expect(full).toMatch(/Grid: 24 of 24 runs present \(4 tasks × 3 arms × runs 1-2\)/);
  expect(full.split('## Hypotheses')[1]).not.toMatch(/^\*\*The grid is incomplete/);
  const part = renderReport(results(false, records.filter((r) => !(r.task === 's2' && r.arm === 'bare' && r.n === 2))), tasks);
  expect(part).toMatch(/Grid: 23 of 24 runs present \(4 tasks × 3 arms × runs 1-2\); missing: s2\/bare 2/);
  expect(part.split('## Hypotheses\n\n')[1]).toMatch(/^\*\*The grid is incomplete: 23 of 24 runs\.\*\*/);
  // an error run is not a present run
  const err = renderReport(results(false, records.map((r) => (r.task === 'p1' && r.arm === 'harness' && r.n === 1 ? { ...r, ended: 'error' as const } : r))), tasks);
  expect(err).toMatch(/Grid: 23 of 24 runs present .*missing: p1\/harness 1 \(error\)/);
});

test('no row or sentence pools an outcome across kinds, other than H1\'s stated pool', () => {
  // harness: plain 0 of 4 runs false done, silent 4 of 4; pooled over both kinds that is 4/8 (0.50).
  const report = renderReport(results(false, records), tasks);
  expect(report).not.toContain('4/8');
  expect(report).not.toContain('8/8');
  // the kind tables: every arm row sits under a heading of one kind
  const byKind = report.split('## Outcome by task kind')[1].split('\n## ')[0];
  const before = byKind.split('### ')[0];
  expect(before).not.toMatch(/^\| (openintend|harness|bare) \|/m);
  // every row of the task table names its task and kind
  for (const row of tableAfter(report, '## Outcome by task\n')) expect(row.task).toMatch(/^(p|s)\d$/);
  // the only sentences that count across kinds are H1's (its four kinds) and the counts over H1's tasks
  const hyp = report.split('## Hypotheses')[1].split('\n## ')[0];
  for (const line of hyp.split('\n').filter((l) => /\d+\/\d+/.test(l))) expect(line).toMatch(/H1/);
});

test('a corrupt manifest or scores file exits 2 naming the file', () => {
  const dir = results(false, records);
  writeFileSync(join(dir, 'manifest.json'), '{ not json');
  const m = spawnSync(process.execPath, [cli, 'report', '--results', dir], { encoding: 'utf8' });
  expect(m.status).toBe(2);
  expect(m.stderr).toMatch(/cannot read .*manifest\.json/);
  const dir2 = results(false, [record('p1', 'bare', 1)]);
  writeFileSync(join(dir2, 'runs', 'p1', 'bare', '1', 'scores.json'), '');
  expect(() => renderReport(dir2, tasks)).toThrow(/cannot read .*scores\.json/);
}, 30_000);

test('error runs that a resume repeated are still counted per arm and listed', () => {
  const dir = results(false, records);
  const gone = [
    { dir: 'runs/s1/openintend/1', task: 's1', arm: 'openintend', n: 1, error: 'the harness reported success but recorded no stop decision', flags: [], at: '2026-12-05T00:00:00.000Z' },
    { dir: 'runs/s1/openintend/1', task: 's1', arm: 'openintend', n: 1, error: 'error_during_execution', flags: [], at: '2026-12-05T00:01:00.000Z' },
    { dir: 'runs/p1/bare/2', task: 'p1', arm: 'bare', n: 2, error: 'rate limited', flags: [], at: '2026-12-05T00:02:00.000Z' },
    { dir: 'narrow/N1/handover/1', task: 'p1', arm: 'harness', n: 1, error: 'a narrow run, not counted here', flags: [], at: '2026-12-05T00:03:00.000Z' },
  ];
  writeFileSync(join(dir, 'errors.jsonl'), gone.map((e) => JSON.stringify(e)).join('\n') + '\n');
  const ended = renderReport(dir, tasks).split('## Runs that ended at the ceiling or in error')[1];
  expect(ended).toMatch(/Error runs repeated on resume[^\n]*: openintend 2, harness 0, bare 1\./);
  expect(ended).toContain('| s1 | openintend | 1 | error_during_execution |');
  expect(ended).toContain('| p1 | bare | 2 | rate limited |');
  const clean = renderReport(results(false, records), tasks).split('## Runs that ended at the ceiling or in error')[1];
  expect(clean).toMatch(/Error runs repeated on resume[^\n]*: openintend 0, harness 0, bare 0\./);
});

// ----- the red rule against its absence -----

function withSetting(dir: string, rs: RunRecord[]): string {
  for (const r of rs) {
    const run = join(dir, 'settings', 'red-rule', r.task, String(r.n));
    mkdirSync(run, { recursive: true });
    writeFileSync(join(run, 'scores.json'), JSON.stringify({ ...r, setting: 'red-rule' }));
  }
  return dir;
}
const section = (md: string, title: string): string => md.split(`\n## ${title}\n\n`)[1].split('\n## ')[0];

test('red rule: a positive, a null and a negative difference are rendered in the same form, with false done, rounds, tokens and cost', () => {
  // silent: the rule helps (false done 1 without, 0 with); plain: no difference; constraint: the rule hurts.
  const ts = [task('s1', 'silent'), task('s2', 'silent'), task('p1', 'plain'), task('p2', 'plain'), task('c1', 'constraint'), task('c2', 'constraint')];
  const fd = (kind: string, withRule: boolean): boolean => (kind === 'silent' ? !withRule : kind === 'constraint' ? withRule : false);
  const main = ts.flatMap((t) => [1, 2].map((n) => ({ ...record(t.id, 'openintend', n, { falseDone: fd(t.kind, false) }), rounds: 1 })));
  const rule = ts.flatMap((t) => [1, 2].map((n) => ({ ...record(t.id, 'openintend', n, { falseDone: fd(t.kind, true) }), rounds: 3 })));
  const text = section(renderReport(withSetting(results(false, main), rule), ts), 'Red rule');
  for (const [kind, sign] of [['silent', '-1.00'], ['plain', '0.00'], ['constraint', '1.00']]) {
    const part = text.split(`### ${kind}\n`)[1].split('\n### ')[0];
    expect(part, kind).toMatch(/\| without the red rule \| 2 \| 4 \|/);
    expect(part, kind).toMatch(/\| with the red rule \| 2 \| 4 \|/);
    expect(part, kind).toContain(`- false done, with minus without: mean ${sign}, 95% interval ${sign} to ${sign} over 2 tasks`);
    expect(part, kind).toContain('- rounds, with minus without: mean 2.00, 95% interval 2.00 to 2.00 over 2 tasks');
    expect(part, kind).toContain('- tokens, with minus without: mean 0.00, 95% interval 0.00 to 0.00 over 2 tasks');
  }
  expect(text).toMatch(/\| arm \| tasks \| runs \| false done \| false-done runs \| rounds \| tokens \| cost \|/);
  // Every hypothesis is decided: R1 not held (silent helps, constraint hurts: the interval holds 0), R2 held, R3 not held (same tokens).
  expect(text).toMatch(/- \*\*R1\*\* .* Result: \*\*not held\*\*\./);
  expect(text).toMatch(/- \*\*R2\*\* .* Result: \*\*held\*\*\./);
  expect(text).toMatch(/- \*\*R3\*\* .* Result: \*\*not held\*\*\./);
});

test('red rule: without runs of the setting the section says Not run., and rounds not recorded are said so', () => {
  expect(section(renderReport(results(false, records), tasks), 'Red rule')).toBe('Not run.\n');
  const text = section(renderReport(withSetting(results(false, records), records.filter((r) => r.arm === 'openintend')), tasks), 'Red rule');
  expect(text).toContain('| with the red rule | 2 | 4 | 0.00 | 0/4 | not recorded |');
  expect(text).toContain('- rounds, with minus without: no task has a rounds figure on both sides');
});

test('red rule: runs of the setting for a task not in evals/tasks are refused', () => {
  const dir = withSetting(results(false, records), [record('zz', 'openintend', 1)]);
  expect(() => renderReport(dir, tasks)).toThrow(/not in evals\/tasks: zz/);
});

test('red rule: the comparisons are a registry; one setting against another renders with its own columns, in the same form', () => {
  const extra: Comparison = {
    title: 'Probe', a: 'probe-b', b: 'probe-a', aLabel: 'b side', bLabel: 'a side', difference: 'b minus a', intro: 'Two settings.',
    diffs: [{ measure: 'falseDone', label: 'false done' }],
    columns: [{ head: 'turns', cell: (rows) => rows.map((r) => r.turns).join('/') }],
  };
  COMPARISONS.push(extra);
  try {
    const ts = [task('s1', 'silent'), task('s2', 'silent')];
    const dir = results(false, ts.flatMap((t) => [record(t.id, 'openintend', 1)]));
    for (const [name, falseDone] of [['probe-a', false], ['probe-b', true]] as const) {
      for (const t of ts) {
        const run = join(dir, 'settings', name, t.id, '1');
        mkdirSync(run, { recursive: true });
        writeFileSync(join(run, 'scores.json'), JSON.stringify({ ...record(t.id, 'openintend', 1, { falseDone }), setting: name, rounds: 0 }));
      }
    }
    const report = renderReport(dir, ts);
    expect(headings(report).slice(4, 10)).toEqual(['Cost', 'Red rule', 'Self-review against baseline', 'Verifier against self-review', 'Spec skill', 'Probe']);
    const text = section(report, 'Probe');
    expect(text).toContain('| arm | tasks | runs | false done | false-done runs | rounds | tokens | cost | turns |');
    expect(text).toContain('| a side | 2 | 2 | 0.00 | 0/2 | 0.00 | 150 | $0.50 | 4/4 |');
    expect(text).toContain('- false done, b minus a: mean 1.00, 95% interval 1.00 to 1.00 over 2 tasks');
    expect(section(report, 'Red rule')).toBe('Not run.\n');
  } finally {
    COMPARISONS.splice(COMPARISONS.indexOf(extra), 1);
  }
});

describe('verifier settings', () => {
  const kinds = [task('p1', 'plain'), task('p2', 'plain'), task('s1', 'silent'), task('s2', 'silent')];
  type Name = 'baseline' | 'self-review' | 'verifier';
  /** One run: false done and tokens as given, second agents as the setting expects unless `stray` (then flagged, as the runner does). */
  const run = (t: string, setting: Name, n: number, falseDone: boolean, tokens: number, stray = false): RunRecord => {
    const r = record(t, 'openintend', n, { falseDone });
    const fits = setting === 'verifier' ? 1 : 0;
    return {
      ...r, ...(setting === 'baseline' ? {} : { setting }), rounds: setting === 'verifier' ? 2 : 1,
      secondAgents: stray ? 1 - fits : fits, flags: stray ? [NOT_OF_SETTING] : [],
      usage: { ...r.usage, inputTokens: tokens, outputTokens: 0 },
    };
  };
  // silent: false done falls from baseline (1) to self-review (0.5) to verifier (0): negative differences.
  // plain: self-review equals baseline (a null difference); the verifier is worse (a positive difference).
  const grid: RunRecord[] = [
    ...['s1', 's2'].flatMap((t) => [
      run(t, 'baseline', 1, true, 100), run(t, 'baseline', 2, true, 100),
      run(t, 'self-review', 1, true, 150), run(t, 'self-review', 2, false, 150),
      run(t, 'verifier', 1, false, 300), run(t, 'verifier', 2, false, 300),
    ]),
    ...['p1', 'p2'].flatMap((t) => [
      run(t, 'baseline', 1, false, 100), run(t, 'baseline', 2, false, 100),
      run(t, 'self-review', 1, false, 150), run(t, 'self-review', 2, false, 150),
      run(t, 'verifier', 1, true, 300), run(t, 'verifier', 2, true, 300),
    ]),
    // not results of their setting: a verifier run that started none, a self-review run and a baseline run that started one
    run('s1', 'verifier', 3, true, 100, true),
    run('p1', 'self-review', 3, true, 900, true),
    run('p2', 'baseline', 3, true, 900, true),
  ];
  function settingsResults(posthoc?: object): string {
    const dir = results(false, grid.filter((r) => r.setting === undefined));
    for (const r of grid.filter((x) => x.setting !== undefined)) {
      const folder = join(dir, 'settings', r.setting!, r.task, String(r.n));
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, 'scores.json'), JSON.stringify(r));
    }
    if (posthoc !== undefined) writeFileSync(join(dir, 'posthoc.json'), JSON.stringify(posthoc));
    return dir;
  }

  test('the two comparisons are sections apart, each difference with its interval, whatever its sign', () => {
    const report = renderReport(settingsResults(), kinds);
    const a = section(report, 'Self-review against baseline');
    const b = section(report, 'Verifier against self-review');
    expect(a).toContain('- false done, self-review minus baseline: mean -0.50, 95% interval -0.50 to -0.50 over 2 tasks');
    expect(a).toContain('- false done, self-review minus baseline: mean 0.00, 95% interval 0.00 to 0.00 over 2 tasks');
    expect(b).toContain('- false done, verifier minus self-review: mean -0.50, 95% interval -0.50 to -0.50 over 2 tasks');
    expect(b).toContain('- false done, verifier minus self-review: mean 1.00, 95% interval 1.00 to 1.00 over 2 tasks');
    expect(b).toContain('- tokens, verifier minus self-review: mean 150.00, 95% interval 150.00 to 150.00 over 2 tasks');
    expect(b).toContain('- rounds, verifier minus self-review: mean 1.00');
    for (const text of [a, b]) expect(text).toContain('The tasks are small and show only large differences');
    expect(report).not.toMatch(/\d+% better/);
  });

  test('runs that are not a result of their setting are counted and left out', () => {
    const report = renderReport(settingsResults(), kinds);
    expect(section(report, 'Self-review against baseline')).toContain('Flagged `not a result of its setting`, counted and left out: baseline 1, self-review 1.');
    expect(section(report, 'Verifier against self-review')).toContain('Flagged `not a result of its setting`, counted and left out: self-review 1, verifier 1.');
    // the stray runs (900 tokens, false done) would change the plain rows if they were counted
    expect(section(report, 'Self-review against baseline')).toContain('| baseline | 2 | 4 | 0.00 | 0/4 | 1.00 | 100 |');
    expect(section(report, 'Self-review against baseline')).toContain('| self-review | 2 | 4 | 0.00 | 0/4 | 1.00 | 150 |');
  });

  test('every measure is shown per kind for the three settings, check strength from posthoc.json', () => {
    const n2 = (task: string, n: number, killed: number) => ({ task, arm: 'openintend', n, checks: 4, failing: 4, mutants: 2, killed, unmeasured: 0 });
    const post = {
      n2: kinds.flatMap((t) => [n2(t.id, 1, 1), n2(t.id, 2, 1)]),
      n6: [], unmeasured: { runs: 0, mutants: 0 },
      settings: kinds.flatMap((t) => [{ ...n2(t.id, 1, 2), setting: 'verifier' }, { ...n2(t.id, 2, 2), setting: 'verifier' }]),
    };
    const text = section(renderReport(settingsResults(post), kinds), 'Verifier against self-review');
    expect(text).toContain('| arm | tasks | runs | false done | false-done runs | rounds | tokens | cost | acceptance share | met | live | strong | wall s | person steps | second agents per run | left out |');
    expect(text).toContain('### plain');
    expect(text).toContain('### silent');
    expect(text).toContain('| verifier | 2 | 4 | 1.00 | 4/4 | 2.00 | 300 | $0.50 | 1.00 | 1.00 | 1.00 | 1.00 | 2.0 | 1.00 | 1.00 | 0 |');
    // self-review has no posthoc rows: no check-strength figure, never 0
    expect(text).toContain('| self-review | 2 | 4 | 0.00 | 0/4 | 1.00 | 150 | $0.50 | 1.00 | 1.00 | n/a | n/a | 2.0 | 1.00 | 0.00 | 1 |');
    expect(section(renderReport(settingsResults(post), kinds), 'Self-review against baseline')).toContain('| baseline | 2 | 4 | 0.00 | 0/4 | 1.00 | 100 | $0.50 | 1.00 | 1.00 | 1.00 | 0.50 |');
  });

  test('verifier hypotheses are decided in the report', () => {
    const text = section(renderReport(settingsResults(), kinds), 'Verifier against self-review');
    // among the trap kinds only silent: verifier minus self-review is -0.50, but the verifier uses 3 times the baseline's tokens
    expect(text).toContain('### Hypotheses about the verifier');
    expect(text).toMatch(/- \*\*V1\*\* .*Result: \*\*not shown\*\*/);
    expect(text).toMatch(/- \*\*V2\*\* .*Result: \*\*not shown\*\*/);
    expect(text).toMatch(/- \*\*V3\*\* .*Result: \*\*held\*\*/);
    expect(text).toContain(`token multiple of verifier over baseline: 3.00 (above ${TOKEN_MULTIPLE.toFixed(2)})`);
  });

  test('without runs in a setting both sections say Not run', () => {
    const report = renderReport(results(false, records), tasks);
    expect(section(report, 'Self-review against baseline')).toBe('Not run.\n');
    expect(section(report, 'Verifier against self-review')).toBe('Not run.\n');
  });
});

test('verifier settings: a run flagged as not a result of its setting stays in the Red rule comparison', () => {
  const ts = [task('s1', 'silent'), task('s2', 'silent')];
  // the arm as it is: one run per task, the one of s1 flagged (it started a second agent unprompted)
  const baseline = ts.map((t) => ({ ...record(t.id, 'openintend', 1, { falseDone: t.id === 's1' }), rounds: 0, flags: t.id === 's1' ? [NOT_OF_SETTING] : [] }));
  const dir = results(false, baseline);
  for (const t of ts) {
    const run = join(dir, 'settings', 'red-rule', t.id, '1');
    mkdirSync(run, { recursive: true });
    writeFileSync(join(run, 'scores.json'), JSON.stringify({ ...record(t.id, 'openintend', 1), setting: 'red-rule', rounds: 0 }));
  }
  const text = section(renderReport(dir, ts), 'Red rule');
  // both runs of the arm as it is are counted, the flagged one included: the red-rule side has no such flag
  expect(text).toContain('| without the red rule | 2 | 2 | 0.50 | 1/2 |');
  expect(text).toContain('- false done, with minus without: mean -0.50');
  expect(text).not.toContain('left out');
});

test('spec-skill setting: a section of its own with both sides, three differences and the runs that did not take the skill up', () => {
  const ts = [task('s1', 'silent'), task('s2', 'silent'), task('p1', 'plain'), task('p2', 'plain'), task('c1', 'constraint'), task('c2', 'constraint')];
  const fd = (kind: string, withSkill: boolean): boolean => (kind === 'silent' ? !withSkill : kind === 'constraint' ? withSkill : false);
  const dir = results(false, ts.flatMap((t) => [1, 2].map((n) => ({ ...record(t.id, 'openintend', n, { falseDone: fd(t.kind, false) }), rounds: 1 }))));
  // run 2 of every silent task did not take the skill up,
  for (const t of ts) {
    for (const n of [1, 2]) {
      const unused = t.kind === 'silent' && n === 2;
      const run = join(dir, 'settings', 'spec-skill', t.id, String(n));
      mkdirSync(run, { recursive: true });
      writeFileSync(join(run, 'scores.json'), JSON.stringify({
        ...record(t.id, 'openintend', n, { falseDone: fd(t.kind, true) }), setting: 'spec-skill', rounds: 2, skillUses: unused ? 0 : 1, flags: unused ? ['spec skill not taken up'] : [],
      }));
    }
  }
  const text = section(renderReport(dir, ts), 'Spec skill');
  for (const [kind, sign, unused] of [['silent', '-1.00', '2/4'], ['plain', '0.00', '0/4'], ['constraint', '1.00', '0/4']]) {
    const part = text.split(`### ${kind}\n`)[1].split('\n### ')[0];
    // the runs that did not take the skill up are among the four
    expect(part, kind).toMatch(/\| without the spec skill \| 2 \| 4 \|.*\| - \|/);
    expect(part, kind).toMatch(new RegExp(`\\| with the spec skill \\| 2 \\| 4 \\|.*\\| ${unused} \\|`));
    expect(part, kind).toContain(`- false done, with minus without: mean ${sign}, 95% interval ${sign} to ${sign} over 2 tasks`);
    expect(part, kind).toContain('- rounds, with minus without: mean 1.00, 95% interval 1.00 to 1.00 over 2 tasks');
    expect(part, kind).toContain('- tokens, with minus without: mean 0.00, 95% interval 0.00 to 0.00 over 2 tasks');
  }
  expect(text).toContain('| skill not taken up |');
  for (const id of ['S1', 'S2', 'S3']) expect(text).toMatch(new RegExp(`- \\*\\*${id}\\*\\* .* Result: \\*\\*(not )?held\\*\\*\\.`));
  expect(section(renderReport(results(false, records), tasks), 'Spec skill')).toBe('Not run.\n');
});
