import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runStatus } from '../../src/commands/status.js';
import { runArchive } from '../../src/commands/archive.js';
import { runBlock } from '../../src/commands/block.js';
import { runLoop } from '../../src/commands/loop.js';
import { runVerify } from '../../src/commands/verify.js';
import type { Runner } from '../../src/verify/run.js';
import { approveAs, approveIntentAs, cli } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK, STANDARD_OK, write, SPEC_UNCHECKED } from '../helpers/project.js';
import { decideAs, makeReady, passingRunner, reviewAs } from '../helpers/workflow.js';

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
test('without flow 2, a change with no progress.md still shows tasks done', () => {
  const root = project(changeFiles('x'));
  expect(status(root, 'x').stdout.split('\n')).toContain('Tasks done: 0');
  expect(JSON.parse(status(root, 'x', true).stdout).progress).toEqual([]);
});

test('the built binary prints status as JSON', () => {
  const root = project(changeFiles('x'));
  const r = cli(root, ['status', 'x', '--json']);
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).next).toEqual({ command: 'openintend approve x', who: 'owner' });
}, 30_000);

// Flow 2

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const failing: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' });
const verifyX = (root: string, runner: Runner = passingRunner) => runVerify({ cwd: root, change: 'x', runner });
const SPEC_FILE = 'openintend/changes/x/specs/cap/spec.md';
const OWNER = /^openintend (approve|accept)\b/;

/** Archive with every check passing, then `status` reports the change as archived. */
function archiveAndCheck(root: string) {
  expect(runArchive({ cwd: root, change: 'x', runner: passingRunner, now: new Date('2026-12-03T10:00:00Z') }).exitCode).toBe(0);
  expect(status(root, 'x')).toEqual({ exitCode: 0, stdout: 'x: archived on 2026-12-03', stderr: '' });
  expect(status(root).stdout).toBe('No open changes.');
}

/** The next step, checked: an owner's command is the owner's and nothing else is. */
function next2(root: string) {
  const next = nextOf(root);
  for (const step of [next, ...(next.then ? [next.then] : [])]) {
    expect(step.who, step.command).toBe(OWNER.test(step.command) ? 'owner' : 'implementer');
  }
  return next;
}

test('flow 2, standard: walked from approval to archive', () => {
  const root = project(flow2Files('x', { spec: null }));
  expect(next2(root)).toEqual({ command: 'openintend approve x', who: 'owner' });

  approveIntentAs(root, 'x');
  // The intent's scenario "Status after approval".
  expect(next2(root)).toEqual({
    command: 'write the spec for what the change alters, then openintend verify x',
    who: 'implementer',
    note: 'not covered by the change\'s own spec: cap: outcome "O"; cap: constraint "A"',
  });

  write(root, { [SPEC_FILE]: SPEC_OK });
  expect(next2(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });

  expect(verifyX(root, failing).exitCode).toBe(1);
  expect(next2(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });

  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend archive x', who: 'implementer' });

  // An edit to the spec makes the run stale; the intent gate stays open.
  write(root, { [SPEC_FILE]: SPEC_OK.replace('It SHALL work.', 'It SHALL work well.') });
  expect(next2(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });
  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend archive x', who: 'implementer' });

  // An edit to the intent closes its gate: the owner approves again.
  write(root, { 'openintend/changes/x/intents/cap/intent.md': INTENT_OK.replace('why', 'why not') });
  expect(next2(root)).toEqual({ command: 'openintend approve x', who: 'owner' });
  approveIntentAs(root, 'x');
  expect(next2(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });
  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend archive x', who: 'implementer' });
  archiveAndCheck(root);
});

test('flow 2, high with every row checked: no acceptance is asked and status says so', () => {
  const root = project(flow2Files('x', { risk: 'high', intent: HIGH_INTENT }));
  approveIntentAs(root, 'x');
  expect(next2(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });
  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend archive x', who: 'implementer' });
  const lines = status(root, 'x').stdout.split('\n');
  expect(lines).toContain('  accept: open (not asked: every row is checked)');
  expect(lines).toContain('Accept: not asked: every row is checked');
  archiveAndCheck(root);
});

test('flow 2, high: status says whether an acceptance will be asked', () => {
  const none = project(flow2Files('x', { risk: 'high', intent: HIGH_INTENT, spec: null }));
  expect(status(none, 'x').stdout.split('\n')).toContain('Accept: asked only if the spec leaves a row unchecked');
  const unchecked = project(flow2Files('x', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  approveIntentAs(unchecked, 'x');
  expect(status(unchecked, 'x').stdout.split('\n')).toContain('Accept: asked: 1 row(s) not shown by any check');
  const standard = project(flow2Files('x'));
  expect(status(standard, 'x').stdout).not.toContain('Accept:');
  expect(status(standard, 'x').stdout).toContain('  accept: open (not asked at this risk)');
});

test('flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive', () => {
  const root = project(flow2Files('x', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  expect(next2(root)).toEqual({ command: 'openintend approve x', who: 'owner' });
  approveIntentAs(root, 'x');
  expect(next2(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });
  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend accept x', who: 'owner' });

  decideAs(root, 'x', 'fix', 'missing test');
  expect(next2(root)).toEqual({
    command: 'fix the implementation, then openintend verify x',
    who: 'implementer',
    note: 'missing test',
  });
  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend accept x', who: 'owner' });

  decideAs(root, 'x', 'revise-intent', 'wrong goal');
  expect(next2(root)).toEqual({
    command: 'revise the intent',
    who: 'implementer',
    then: { command: 'openintend approve x', who: 'owner' },
    note: 'wrong goal',
  });
  write(root, { 'openintend/changes/x/intents/cap/intent.md': HIGH_INTENT.replace('why', 'why, revised') });
  expect(next2(root).command).toBe('revise the intent');
  approveIntentAs(root, 'x');
  expect(next2(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });
  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend accept x', who: 'owner' });

  decideAs(root, 'x', 'accept-with-gaps');
  expect(next2(root)).toEqual({ command: 'openintend archive x', who: 'implementer' });

  // An acceptance goes stale with the spec: verify, then the owner accepts again, never approves.
  write(root, { [SPEC_FILE]: SPEC_UNCHECKED.replace('It SHALL work.', 'It SHALL work well.') });
  expect(next2(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });
  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend accept x', who: 'owner' });
  decideAs(root, 'x', 'accept-with-gaps');
  expect(next2(root)).toEqual({ command: 'openintend archive x', who: 'implementer' });
  archiveAndCheck(root);
});

test('flow 2: a standard change touching a high capability asks for an acceptance when a row is unchecked', () => {
  const root = project({
    'openintend/intents/cap/intent.md': HIGH_INTENT,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
    ...flow2Files('x', { intent: HIGH_INTENT, spec: SPEC_UNCHECKED }),
  });
  approveIntentAs(root, 'x');
  expect(verifyX(root).exitCode).toBe(0);
  expect(next2(root)).toEqual({ command: 'openintend accept x', who: 'owner' });
  expect(status(root, 'x').stdout.split('\n')[0]).toBe('x (risk standard, effective high, flow 2)');
});

test('flow 2: validation errors come first', () => {
  const root = project(flow2Files('x', { spec: '# Spec: cap\n## Criteria\n### Criterion: C\nServes: Nothing\n' }));
  approveIntentAs(root, 'x');
  expect(next2(root)).toEqual({ command: 'openintend validate', who: 'implementer' });
});

test('flow 2: --json has change, risk, flow, gates, run, decision, progress and next', () => {
  const root = project(flow2Files('x', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  write(root, { 'openintend/changes/x/progress.md': '- 1. do it\n' });
  approveIntentAs(root, 'x');
  expect(verifyX(root).exitCode).toBe(0);
  decideAs(root, 'x', 'fix', 'missing test');
  const out = JSON.parse(status(root, 'x', true).stdout);
  expect(Object.keys(out)).toEqual(['change', 'risk', 'flow', 'gates', 'run', 'removed', 'dropped', 'fewer_tests', 'decision', 'accepted_files', 'loop', 'classes', 'red', 'reproduction', 'progress', 'next']);
  expect(out).toMatchObject({ change: 'x', risk: 'high', flow: 2, progress: ['1. do it'] });
  expect(Object.keys(out.gates)).toEqual(['intent', 'accept', 'archive']);
  expect(out.gates.intent).toMatchObject({ open: true, by: 'test:reviewer' });
  expect(out.gates.accept).toEqual({ open: false, reason: 'answered fix' });
  expect(out.run).toMatchObject({ n: 1, by: 'verify', ok: true, checks: 1, passed: 1, failed: 0, unchecked: 1, current: true });
  expect(out.decision).toMatchObject({ n: 1, decision: 'fix', reason: 'missing test', by: 'test:reviewer', run: 1 });
  expect(Object.keys(out.decision)).toEqual(['n', 'decision', 'reason', 'by', 'at', 'run']);

  const fresh = JSON.parse(status(project(flow2Files('y')), 'y', true).stdout);
  expect(fresh).toMatchObject({ run: null, decision: null, progress: null });
  expect(Object.keys(fresh)).toEqual(Object.keys(out));
});

test('flow 2: a change without progress.md says nothing about tasks done', () => {
  const root = project(flow2Files('x'));
  expect(status(root, 'x').stdout.split('\n')).toEqual([
    'x (risk standard, flow 2)',
    '  intent: closed (no approval)',
    '  accept: open (not asked at this risk)',
    '  archive: closed (no approval)',
    'Run: none',
    'Classes: 2 new, 0 baseline, 0 regression',
    'Loop: round 0',
    'Next (owner): openintend approve x',
  ]);
  expect(JSON.parse(status(root, 'x', true).stdout).progress).toBeNull();
});

test('flow 2: a progress.md without a task line shows none done', () => {
  const root = project(flow2Files('x'));
  write(root, { 'openintend/changes/x/progress.md': '# Progress: x\n' });
  expect(status(root, 'x').stdout.split('\n')).toContain('Tasks done: 0');
  expect(JSON.parse(status(root, 'x', true).stdout).progress).toEqual([]);
});

test('flow 2: human output shows the three gates, the last run, tasks done and the next step', () => {
  const root = project(flow2Files('x'));
  write(root, { 'openintend/changes/x/progress.md': '- 1. do it\n- 2. and this\n' });
  expect(status(root, 'x').stdout.split('\n')).toEqual([
    'x (risk standard, flow 2)',
    '  intent: closed (no approval)',
    '  accept: open (not asked at this risk)',
    '  archive: closed (no approval)',
    'Run: none',
    'Classes: 2 new, 0 baseline, 0 regression',
    'Loop: round 0',
    'Tasks done: 2',
    'Next (owner): openintend approve x',
  ]);

  approveIntentAs(root, 'x');
  expect(verifyX(root).exitCode).toBe(0);
  write(root, { [SPEC_FILE]: SPEC_UNCHECKED.replace('It SHALL work.', 'It SHALL work well.') });
  const lines = status(root, 'x').stdout.split('\n');
  expect(lines[1]).toMatch(/^ {2}intent: open \(approved by test:reviewer at .+\)$/);
  expect(lines[3]).toBe('  archive: closed (verified against other files)');
  expect(lines[4]).toMatch(/^Run 1: passed at .+ \(2 check\(s\): 2 passed, 0 failed, 0 unchecked\); made against other files$/);
  expect(lines.at(-1)).toBe('Next (implementer): openintend verify x');
});

test('flow 2: a note and a following owner step are printed', () => {
  const root = project(flow2Files('x', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  makeVerifiedHigh(root);
  decideAs(root, 'x', 'revise-intent', 'wrong goal');
  expect(status(root, 'x').stdout.split('\n').slice(-3)).toEqual([
    'Next (implementer): revise the intent',
    'Then (owner): openintend approve x',
    'Note: wrong goal',
  ]);
});

function makeVerifiedHigh(root: string) {
  approveIntentAs(root, 'x');
  expect(verifyX(root).exitCode).toBe(0);
}

test('the list form shows both flows', () => {
  const root = project({ ...changeFiles('old'), ...flow2Files('x') });
  approveIntentAs(root, 'x');
  expect(status(root).stdout).toBe(
    ['old  standard  owner: openintend approve old', 'x  standard  implementer: openintend verify x'].join('\n'),
  );
});

test('a broken verify.yaml: status of the change exits 2', () => {
  const root = project(flow2Files('x'));
  write(root, { 'openintend/changes/x/verify.yaml': 'runs: 3\n' });
  const r = status(root, 'x');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('openintend/changes/x/verify.yaml');
});

test('one unreadable change.yaml does not stop the list', () => {
  const root = project({ ...changeFiles('alpha'), ...flow2Files('x') });
  write(root, { 'openintend/changes/broken/change.yaml': 'id: broken\nflow: 7\n' });
  const r = status(root);
  expect(r.exitCode).toBe(0);
  const lines = r.stdout.split('\n');
  expect(lines[0]).toBe('alpha  standard  owner: openintend approve alpha');
  expect(lines[1]).toMatch(
    /^broken {2}unreadable {2}owner: repair openintend\/changes\/broken\/change.yaml, then openintend approve broken \(.*flow.*\)$/,
  );
  expect(lines[2]).toBe('x  standard  owner: openintend approve x');

  const json = JSON.parse(status(root, undefined, true).stdout);
  expect(json.changes[1]).toEqual({
    change: 'broken',
    risk: null,
    next: { command: 'repair openintend/changes/broken/change.yaml, then openintend approve broken', who: 'owner', note: expect.stringContaining('flow') },
  });
  // Asked for by name, the error is still a usage error.
  expect(status(root, 'broken').exitCode).toBe(2);
});

test('flow 2: a modified outcome only the canonical spec serves: the next step is writing the spec', () => {
  const files = flow2Files('x', { spec: null });
  delete files['openintend/changes/x/intents/cap/intent.md'];
  const root = project({
    ...files,
    'openintend/changes/x/intents/cap/delta.md': '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n',
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
  });
  approveIntentAs(root, 'x');
  expect(nextOf(root)).toEqual({
    command: 'write the spec for what the change alters, then openintend verify x',
    who: 'implementer',
    note: 'not covered by the change\'s own spec: cap: outcome "O"',
  });
  expect(status(root, 'x').stdout).toContain('Next (implementer): write the spec for what the change alters, then openintend verify x');

  write(root, {
    'openintend/changes/x/specs/cap/delta.md':
      '# Spec delta: cap\n## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work otherwise.\n' +
      '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-s2`\n',
  });
  expect(nextOf(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });
});

const LOOP_T = (n: number) => new Date(`2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`);
const LIFT_OR_APPROVE = 'read the block, then openintend approve x or openintend block x --lift';
const loopLineOf = (root: string) => status(root, 'x').stdout.split('\n').find((line) => line.startsWith('Loop:'));

/** An approved `flow: 2` change `x` with a budget, or with none. */
function loopProject(maxRounds: number | null): string {
  const root = project(flow2Files('x', maxRounds === null ? {} : { extra: `loop:\n  max_rounds: ${maxRounds}\n` }));
  approveIntentAs(root, 'x', 'test:reviewer', LOOP_T(0));
  return root;
}
const askLoop = (root: string, minute: number) => runLoop({ cwd: root, change: 'x', now: LOOP_T(minute) });
const blockX = (root: string, minute: number, reason = 'A and B conflict') =>
  runBlock({ cwd: root, change: 'x', reason, now: LOOP_T(minute) });

test('status shows the loop line', () => {
  const root = loopProject(20);
  write(root, { 'openintend/changes/x/progress.md': '- 1. do it\n' });
  expect(loopLineOf(root)).toBe('Loop: round 0 of 20');
  for (const minute of [1, 2, 3, 4]) expect(askLoop(root, minute).exitCode).toBe(1);
  const lines = status(root, 'x').stdout.split('\n');
  // Between the run line and the tasks done.
  expect(lines.slice(4)).toEqual(['Run: none', 'Classes: 2 new, 0 baseline, 0 regression', 'Loop: round 4 of 20', 'Tasks done: 1', 'Next (implementer): openintend verify x']);

  const unlimited = loopProject(null);
  expect(loopLineOf(unlimited)).toBe('Loop: round 0');
  askLoop(unlimited, 1);
  expect(loopLineOf(unlimited)).toBe('Loop: round 1');

  const spent = loopProject(2);
  askLoop(spent, 1);
  expect(loopLineOf(spent)).toBe('Loop: round 1 of 2');
  askLoop(spent, 2);
  expect(loopLineOf(spent)).toBe('Loop: round 2 of 2; budget spent');
  expect(status(spent, 'x').stdout.split('\n').at(-1)).toBe('Next (owner): openintend approve x');
  blockX(spent, 3);
  expect(loopLineOf(spent)).toBe('Loop: round 2 of 2; blocked; budget spent');

  const blocked = loopProject(20);
  blockX(blocked, 1);
  expect(status(blocked, 'x').stdout.split('\n').slice(-3)).toEqual([
    'Loop: round 0 of 20; blocked',
    `Next (owner): ${LIFT_OR_APPROVE}`,
    'Note: A and B conflict',
  ]);
  // An approval answers the block and starts the count again.
  askLoop(blocked, 2);
  approveIntentAs(blocked, 'x', 'test:reviewer', LOOP_T(3));
  expect(loopLineOf(blocked)).toBe('Loop: round 0 of 20');
});

test('status --json has the loop state', () => {
  const root = loopProject(20);
  for (const minute of [1, 2, 3, 4]) askLoop(root, minute);
  const out = JSON.parse(status(root, 'x', true).stdout);
  expect(out.loop).toEqual({ round: 4, max_rounds: 20, blocked: false, budget_spent: false, no_progress: null });
  expect(out.next).toEqual({ command: 'openintend verify x', who: 'implementer' });

  const unlimited = loopProject(null);
  expect(JSON.parse(status(unlimited, 'x', true).stdout).loop).toEqual({ round: 0, max_rounds: null, blocked: false, budget_spent: false, no_progress: null });

  const spent = loopProject(1);
  askLoop(spent, 1);
  blockX(spent, 2);
  const stopped = JSON.parse(status(spent, 'x', true).stdout);
  expect(stopped.loop).toEqual({ round: 1, max_rounds: 1, blocked: true, budget_spent: true, no_progress: null });
  // The block outranks the spent budget, as in `loop`.
  expect(stopped.next).toEqual({ command: LIFT_OR_APPROVE, who: 'owner', note: 'A and B conflict', stop: 'blocked' });
  expect(askLoop(spent, 3).stdout).toBe(`x: stop (blocked). Next (owner): ${LIFT_OR_APPROVE}`);
});

test('a change without flow 2 has no loop line', () => {
  const root = project(changeFiles('x'));
  expect(status(root, 'x').stdout).not.toContain('Loop:');
  expect(JSON.parse(status(root, 'x', true).stdout)).not.toHaveProperty('loop');
});

test('the list shows a blocked change as the owner step', () => {
  const root = project({ ...flow2Files('x'), ...flow2Files('y') });
  approveIntentAs(root, 'x', 'test:reviewer', LOOP_T(0));
  approveIntentAs(root, 'y', 'test:reviewer', LOOP_T(0));
  blockX(root, 1);
  expect(status(root).stdout.split('\n')).toEqual([
    `x  standard  owner: ${LIFT_OR_APPROVE}`,
    'y  standard  implementer: openintend verify y',
  ]);
  expect(JSON.parse(status(root, undefined, true).stdout).changes[0]).toEqual({
    change: 'x',
    risk: 'standard',
    next: { command: LIFT_OR_APPROVE, who: 'owner', note: 'A and B conflict', stop: 'blocked' },
  });
});

test('status writes nothing while a block stands', () => {
  const root = loopProject(1);
  askLoop(root, 1);
  blockX(root, 2);
  const before = snapshot(root);
  for (const json of [false, true]) {
    expect(runStatus({ cwd: root, change: 'x', json }).exitCode).toBe(0);
    expect(runStatus({ cwd: root, json }).exitCode).toBe(0);
  }
  expect(snapshot(root)).toEqual(before);
  // No stop was recorded by asking status: only the round and the block are there.
  expect(readFileSync(join(root, 'openintend/changes/x/loop.yaml'), 'utf8').match(/type: /g)).toHaveLength(2);
});

const CLASSED_SPEC = SPEC_OK.replace('- CHECK: `check-a`\n', '- CHECK: `check-a`\n- BASELINE: held before\n');

test('status carries the classes', () => {
  const root = project(flow2Files('x', { spec: CLASSED_SPEC }));
  const json = JSON.parse(status(root, 'x', true).stdout);
  expect(json.classes).toEqual([
    { capability: 'cap', kind: 'scenario', criterion: 'C', name: 'S', class: 'new', reason: null, red: '-' },
    { capability: 'cap', kind: 'constraint', criterion: null, name: 'A', class: 'baseline', reason: 'held before', red: '-' },
  ]);
  expect(status(root, 'x').stdout.split('\n')).toContain('Classes: 1 new, 1 baseline, 0 regression');
  // Before there is a spec there is nothing to class.
  const bare = project(flow2Files('x', { spec: null }));
  expect(JSON.parse(status(bare, 'x', true).stdout).classes).toEqual([]);
  expect(status(bare, 'x').stdout).not.toContain('Classes:');
});

test('baselines add no owner step', () => {
  for (const risk of ['standard', 'high']) {
    const intent = risk === 'high' ? `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n` : INTENT_OK;
    const root = project(flow2Files('x', { risk, intent, spec: CLASSED_SPEC }));
    approveIntentAs(root, 'x');
    expect(nextOf(root)).toEqual({ command: 'openintend verify x', who: 'implementer' });
    expect(runVerify({ cwd: root, change: 'x', runner: passingRunner }).exitCode).toBe(0);
    expect(nextOf(root)).toEqual({ command: 'openintend archive x', who: 'implementer' });
    expect(JSON.parse(status(root, 'x', true).stdout).gates.accept.open).toBe(true);
  }
});
