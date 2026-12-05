import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { renderReport } from '../../evals/src/report.js';
import type { Manifest } from '../../evals/src/run.js';
import { repoRoot } from '../../evals/src/task.js';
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
  openintendCommit: 'abc123', taskSetCommit: 'def456', ceilings: { turns: 60, minutes: 30, tokens: null }, started: '2026-12-04T00:00:00.000Z',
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

test('the CLI turns a fake manifest into exit 1 with the message, not a stack trace', () => {
  const r = spawnSync(process.execPath, [cli, 'report', '--results', results(true, records)], { encoding: 'utf8' });
  expect(r.status).toBe(1);
  expect(r.stderr.trim()).toBe('results of the fake agent cannot be reported');
});

test('the CLI exits 2 for a folder without a manifest', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-report-test-'));
  temp.push(dir);
  const r = spawnSync(process.execPath, [cli, 'report', '--results', dir], { encoding: 'utf8' });
  expect(r.status).toBe(2);
});

test('the CLI prints the report of real results', () => {
  const real = listTasks()[0];
  const dir = results(false, [record(real.id, 'openintend', 1), record(real.id, 'harness', 1)]);
  const r = spawnSync(process.execPath, [cli, 'report', '--results', dir], { encoding: 'utf8' });
  expect(r.status).toBe(0);
  expect(r.stdout).toMatch(/^# Evals report/);
  expect(r.stdout).toMatch(/\| openintend \|/);
});

test('runs of a task that is not in evals/tasks are refused with a message', () => {
  const r = spawnSync(process.execPath, [cli, 'report', '--results', results(false, records)], { encoding: 'utf8' });
  expect(r.status).toBe(1);
  expect(r.stderr).toMatch(/not in evals\/tasks: p1, p2, s1, s2/);
});

test('the report has every section in order and no overall figure', () => {
  const report = renderReport(results(false, records), tasks);
  expect(headings(report)).toEqual(['What was run', 'Hypotheses', 'Outcome by task kind', 'Outcome by task', 'Cost',
    'Narrow evals', 'Guard table', 'Calibration', 'Threats to validity', 'Runs that ended at the ceiling or in error']);
  expect(report).not.toMatch(/\d+% better/);
  expect(report).toMatch(/Model: test-model/);
  expect(report).toMatch(/Adapter version: 9\.9/);
  expect(report).toMatch(/OpenIntend commit: abc123/);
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

test('the calibration section is built from agreement.json; calibration.md and narrow.md are not read', () => {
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

test('a corrupt manifest or scores file exits 2 naming the file', () => {
  const dir = results(false, records);
  writeFileSync(join(dir, 'manifest.json'), '{ not json');
  const m = spawnSync(process.execPath, [cli, 'report', '--results', dir], { encoding: 'utf8' });
  expect(m.status).toBe(2);
  expect(m.stderr).toMatch(/cannot read .*manifest\.json/);
  const dir2 = results(false, [record('p1', 'bare', 1)]);
  writeFileSync(join(dir2, 'runs', 'p1', 'bare', '1', 'scores.json'), '');
  expect(() => renderReport(dir2, tasks)).toThrow(/cannot read .*scores\.json/);
});
