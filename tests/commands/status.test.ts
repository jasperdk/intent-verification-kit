import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runStatus } from '../../src/commands/status.js';
import { approveAs, cli } from '../helpers/cli.js';
import { changeFiles, project, snapshot, STANDARD_OK, write } from '../helpers/project.js';
import { makeReady, reviewAs } from '../helpers/workflow.js';

/** Run `status` and check it wrote nothing. */
function status(root: string, change?: string, json = false) {
  const before = snapshot(root);
  const result = runStatus({ cwd: root, change, json });
  expect(snapshot(root)).toEqual(before);
  return result;
}

const nextOf = (root: string, id = 'x') => JSON.parse(status(root, id, true).stdout).next;

test('no approvals: the owner approves the plan', () => {
  const root = project(changeFiles('x'));
  const r = status(root, 'x');
  expect(r.exitCode).toBe(0);
  expect(nextOf(root)).toEqual({ command: 'openintend approve x', who: 'owner' });
  expect(r.stdout).toContain('Next (owner): openintend approve x');
  expect(r.stdout).toContain('  intent: closed (no approval)');
});

test('plan approved, no report: the implementer implements and runs fidelity', () => {
  const root = project(changeFiles('x'));
  approveAs(root, 'x', ['intent', 'design', 'tasks']);
  const next = nextOf(root);
  expect(next).toMatchObject({ command: 'openintend fidelity x', who: 'implementer' });
  expect(next.note).toBe('implement the tasks, then fill the report');
  expect(status(root, 'x').stdout).toContain('  intent: open');
});

test('work accepted: the owner approves the archive, then the implementer archives', () => {
  const root = project(changeFiles('x'));
  makeReady(root, 'x', 'fidelity');
  expect(nextOf(root)).toEqual({ command: 'openintend approve x', who: 'owner' });
  approveAs(root, 'x', ['archive']);
  expect(nextOf(root)).toEqual({ command: 'openintend archive x', who: 'implementer' });
});

test('intent reopened: shows the reason, revise the intent, then the owner approves again', () => {
  const root = project(changeFiles('x'));
  makeReady(root, 'x', 'fidelity');
  reviewAs(root, 'x', 'reopen', 'wrong goal');
  const r = status(root, 'x');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('wrong goal');
  expect(r.stdout).toContain('Next (implementer): revise the intent');
  expect(r.stdout).toContain('Then (owner): openintend approve x');
});

test('an intent with validation errors: fix them first', () => {
  const root = project(changeFiles('x', { intent: '# T\n## Intent\nwhy\n' }));
  const r = status(root, 'x');
  expect(r.exitCode).toBe(0);
  expect(nextOf(root)).toEqual({ command: 'openintend validate', who: 'implementer' });
});

test('a delta that does not fit: fix it first', () => {
  const root = project({
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/changes/x/change.yaml': 'id: x\nrisk: standard\nimplementer: agent:test\n',
    'openintend/changes/x/intents/cap/delta.md':
      '# Delta: cap\n\n## MODIFIED Criteria\n\n### Criterion: Missing\nThe system SHALL x.\n',
    'openintend/changes/x/design.md': '# Design\nd\n',
    'openintend/changes/x/tasks.md': '# Tasks\n1. do it\n',
  });
  const r = status(root, 'x');
  expect(r.exitCode).toBe(0);
  expect(nextOf(root)).toEqual({ command: 'openintend validate', who: 'implementer' });
});

test('the list form with no open changes', () => {
  const r = status(project());
  expect(r).toEqual({ exitCode: 0, stdout: 'No open changes.', stderr: '' });
  expect(JSON.parse(status(project(), undefined, true).stdout)).toEqual({ changes: [] });
});

test('the list form with one open change', () => {
  const root = project(changeFiles('x', { risk: 'high', intent: `${STANDARD_OK}## Ethical Considerations\nn\n` }));
  expect(status(root).stdout).toBe('x  high  owner: openintend approve x');
});

test('the list form with two open changes, sorted by ID', () => {
  const root = project({ ...changeFiles('zeta'), ...changeFiles('alpha', { risk: 'low', intent: '# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n' }) });
  approveAs(root, 'zeta', ['intent', 'design', 'tasks']);
  expect(status(root).stdout).toBe(
    ['alpha  low  owner: openintend approve alpha', 'zeta  standard  implementer: openintend fidelity zeta'].join(
      '\n',
    ),
  );
  const json = JSON.parse(status(root, undefined, true).stdout);
  expect(json.changes.map((c: { change: string }) => c.change)).toEqual(['alpha', 'zeta']);
  expect(Object.keys(json.changes[0])).toEqual(['change', 'risk', 'next']);
});

test('an archived ID says when it was archived and exits 0', () => {
  const event = { v: 2, id: 'old', date: '2026-01-02', risk: 'standard' };
  const root = project({ 'openintend/ledger.jsonl': `${JSON.stringify(event)}\n` });
  expect(status(root, 'old')).toEqual({ exitCode: 0, stdout: 'old: archived on 2026-01-02', stderr: '' });
  expect(JSON.parse(status(root, 'old', true).stdout)).toEqual({ change: 'old', archived: true, date: '2026-01-02' });
});

test('an unknown ID and a folder outside a project exit 2', () => {
  expect(status(project(), 'nope').exitCode).toBe(2);
  const outside = realpathSync(mkdtempSync(join(tmpdir(), 'not-a-project-')));
  expect(runStatus({ cwd: outside, change: 'x' }).exitCode).toBe(2);
  expect(runStatus({ cwd: outside }).exitCode).toBe(2);
});

test('--json has gates, review, report, progress and next in a stable order', () => {
  const root = project(changeFiles('x'));
  write(root, { 'openintend/changes/x/progress.md': '# Progress\n\n- 1. do it\n- 2. and this\nnot a task\n' });
  makeReady(root, 'x', 'fidelity');
  const out = JSON.parse(status(root, 'x', true).stdout);
  expect(Object.keys(out)).toEqual(['change', 'risk', 'gates', 'review', 'report', 'progress', 'next']);
  expect(Object.keys(out.gates)).toEqual(['intent', 'design', 'tasks', 'fidelity', 'archive']);
  expect(out.gates.intent).toEqual({ open: true });
  expect(out.gates.archive).toEqual({ open: false, reason: 'no approval' });
  expect(out.review).toMatchObject({ n: 1, decision: 'accept', by: 'test:reviewer', overall: expect.any(Number) });
  expect(Object.keys(out.review)).toEqual(['n', 'decision', 'by', 'at', 'overall']);
  expect(out.report).toEqual({
    implementation: 'commit 1',
    rows: 3,
    notAddressed: 0,
    completeness: 100,
    correctness: 100,
  });
  expect(out.progress).toEqual(['1. do it', '2. and this']);
  expect(typeof out.next.command).toBe('string');
  expect(typeof out.next.who).toBe('string');
});

test('human output shows gates, review, scores and tasks done', () => {
  const root = project(changeFiles('x'));
  write(root, { 'openintend/changes/x/progress.md': '- 1. do it\n' });
  makeReady(root, 'x', 'fidelity');
  const lines = status(root, 'x').stdout.split('\n');
  expect(lines[0]).toBe('x (risk standard)');
  expect(lines.slice(1, 6)).toEqual([
    '  intent: open',
    '  design: open',
    '  tasks: open',
    '  fidelity: open',
    '  archive: closed (no approval)',
  ]);
  expect(lines).toContain('Tasks done: 1');
  expect(lines.some((l) => /^Review 1: accept by test:reviewer at .+ \(overall \d+\)$/.test(l))).toBe(true);
  expect(lines).toContain('Report: 3 row(s), 0 not addressed; completeness 100, correctness 100');
  expect(lines.at(-1)).toBe('Next (owner): openintend approve x');
});

test('the built binary prints status as JSON', () => {
  const root = project(changeFiles('x'));
  const r = cli(root, ['status', 'x', '--json']);
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).next).toEqual({ command: 'openintend approve x', who: 'owner' });
});
