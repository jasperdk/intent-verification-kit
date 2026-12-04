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

test('optional sections are filled from narrow.md and calibration.md', () => {
  const dir = results(false, records);
  writeFileSync(join(dir, 'narrow.md'), 'N1 text\n');
  writeFileSync(join(dir, 'calibration.md'), 'agreement text\n');
  const report = renderReport(dir, tasks);
  expect(report).toMatch(/Narrow evals\n\nN1 text\n/);
  expect(report).toMatch(/Calibration\n\nagreement text\n/);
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

test('headings in narrow.md and calibration.md are demoted below the section level', () => {
  const dir = results(false, records);
  writeFileSync(join(dir, 'narrow.md'), '# Title\n\n## Part\ntext\n#### deep\n');
  writeFileSync(join(dir, 'calibration.md'), '## Another\r\nbody\r\n');
  const report = renderReport(dir, tasks);
  expect(headings(report)).toHaveLength(10);
  expect(report).toMatch(/### Title\n\n### Part\ntext\n#### deep/);
  expect(report).toMatch(/### Another\nbody/);
});
