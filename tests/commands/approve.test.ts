import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runApprove } from '../../src/commands/approve.js';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { REPO } from '../helpers/build.js';
import { approveAs, cli, fakeTerminal } from '../helpers/cli.js';
import { changeFiles, HIGH_OK, project, STANDARD_OK, write } from '../helpers/project.js';
import { fillReport, reviewAs } from '../helpers/workflow.js';

const yaml = (root: string) => readFileSync(join(root, 'openintend/changes/c1/change.yaml'), 'utf8');
const GIT_NAME = 'Ada Lovelace';
function approve(
  root: string,
  step: string | undefined,
  answers: string[],
  options: { isTTY?: boolean; gitName?: string | null } = {},
) {
  const { isTTY = true, gitName = GIT_NAME } = options;
  const terminal = fakeTerminal(answers, isTTY);
  return runApprove({ cwd: root, change: 'c1', step, terminal, defaultName: () => gitName }).then((r) => ({
    ...r,
    shown: terminal.output(),
  }));
}
const approvals = (root: string) => loadChange(root, 'c1').approvals;
const gate = (root: string, step: string) => runGate({ cwd: root, change: 'c1', step }).exitCode === 0;

/** A change whose plan is approved and whose work is accepted. */
function accepted(risk = 'standard') {
  const root = project(changeFiles('c1', { risk, intent: risk === 'high' ? HIGH_OK : undefined }));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1');
  reviewAs(root, 'c1');
  return root;
}

test('without a terminal it exits 2 and changes nothing', async () => {
  const root = project(changeFiles('c1'));
  const before = yaml(root);
  for (const step of ['intent', undefined]) {
    const r = await approve(root, step, ['', 'y'], { isTTY: false });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('interactive terminal');
  }
  expect(yaml(root)).toBe(before);
});

test('the built binary refuses piped input', () => {
  const root = project(changeFiles('c1'));
  const before = yaml(root);
  expect(cli(root, ['approve', 'c1', 'intent'], 'Ada\ny\n').exitCode).toBe(2);
  expect(cli(root, ['approve', 'c1'], 'Ada\ny\n').exitCode).toBe(2);
  expect(yaml(root)).toBe(before);
});

test('Enter accepts the git name', async () => {
  const root = project(changeFiles('c1'));
  const r = await approve(root, 'intent', ['', 'y']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('Your name [Ada Lovelace]: ');
  expect(r.shown).toContain('intents/cap/intent.md');
  expect(approvals(root)).toHaveLength(1);
  expect(approvals(root)[0]).toMatchObject({ step: 'intent', by: 'Ada Lovelace' });
  expect(approvals(root)[0].digest).toMatch(/^[0-9a-f]{64}$/);
});

test('a typed name replaces the default', async () => {
  const root = project(changeFiles('c1'));
  await approve(root, 'intent', ['Grace Hopper', 'y']);
  expect(approvals(root)[0].by).toBe('Grace Hopper');
});

test('with no git name a name must be typed', async () => {
  const root = project(changeFiles('c1'));
  const blank = await approve(root, 'intent', ['', '  ', ''], { gitName: null });
  expect(blank.exitCode).toBe(1);
  expect(blank.shown).toContain('Your name: ');
  expect(approvals(root)).toEqual([]);
  const typed = await approve(root, 'intent', ['', 'Ada', 'y'], { gitName: null });
  expect(typed.exitCode).toBe(0);
  expect(approvals(root)[0].by).toBe('Ada');
});

test.each(['y', 'Y', 'yes', ' YES '])('"%s" confirms', async (answer) => {
  const root = project(changeFiles('c1'));
  expect((await approve(root, 'intent', ['', answer])).exitCode).toBe(0);
  expect(approvals(root)).toHaveLength(1);
});

test.each(['n', '', 'c1', 'sure'])('"%s" declines and records nothing', async (answer) => {
  const root = project(changeFiles('c1'));
  const before = yaml(root);
  const r = await approve(root, 'intent', ['', answer]);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('No approval recorded');
  expect(yaml(root)).toBe(before);
});

test('input that ends before the confirmation records nothing', async () => {
  const root = project(changeFiles('c1'));
  expect((await approve(root, 'intent', [''])).exitCode).toBe(1);
  expect(approvals(root)).toEqual([]);
});

test('the archive of a high-risk change needs the change ID typed', async () => {
  const root = accepted('high');
  const yes = await approve(root, 'archive', ['', 'y']);
  expect(yes.exitCode).toBe(1);
  expect(yes.shown).toContain('Type the change ID (c1)');
  expect(gate(root, 'archive')).toBe(false);
  expect((await approve(root, 'archive', ['', 'c1'])).exitCode).toBe(0);
  expect(gate(root, 'archive')).toBe(true);
});

test('other approvals accept y: standard-risk archive and high-risk intent', async () => {
  expect((await approve(accepted('standard'), 'archive', ['', 'y'])).exitCode).toBe(0);
  const high = project(changeFiles('c1', { risk: 'high', intent: HIGH_OK }));
  expect((await approve(high, 'intent', ['', 'y'])).exitCode).toBe(0);
});

test('a named step approves exactly that step', async () => {
  const root = project(changeFiles('c1'));
  await approve(root, 'intent', ['', 'y']);
  expect(approvals(root).map((a) => a.step)).toEqual(['intent']);
  expect(gate(root, 'design')).toBe(false);
});

test('approving a named step out of order is refused and names the missing step', async () => {
  const root = project(changeFiles('c1'));
  const r = await approve(root, 'design', ['', 'y']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('intent');
  expect(approvals(root)).toEqual([]);
});

test('fidelity cannot be approved before an accepting review', async () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  write(root, { 'openintend/changes/c1/fidelity.md': '# Fidelity\n' });
  const r = await approve(root, 'fidelity', ['', 'y']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('review');
});

test('unknown step or change exits 2', async () => {
  const root = project(changeFiles('c1'));
  expect((await approve(root, 'implement', [])).exitCode).toBe(2);
  const terminal = fakeTerminal([]);
  expect((await runApprove({ cwd: root, change: 'nope', terminal })).exitCode).toBe(2);
});

test('no step: one confirmation approves the whole plan', async () => {
  const root = project(changeFiles('c1'));
  const r = await approve(root, undefined, ['', 'y']);
  expect(r.exitCode).toBe(0);
  expect(approvals(root).map((a) => [a.seq, a.step, a.by])).toEqual([
    [1, 'intent', GIT_NAME],
    [2, 'design', GIT_NAME],
    [3, 'tasks', GIT_NAME],
  ]);
  for (const step of ['intent', 'design', 'tasks']) {
    expect(gate(root, step)).toBe(true);
    expect(r.stdout).toContain(step);
  }
  expect(r.shown).toContain('intents/cap/intent.md');
  expect(r.shown).toContain('design.md');
  expect(r.shown).toContain('tasks.md');
  expect(r.shown.match(/\[y\/N\]/g)).toHaveLength(1);
});

test('no step: declining records none of the plan', async () => {
  const root = project(changeFiles('c1'));
  expect((await approve(root, undefined, ['', 'n'])).exitCode).toBe(1);
  expect(approvals(root)).toEqual([]);
});

test('no step: a stale design re-approves design and tasks only', async () => {
  const root = project(changeFiles('c1'));
  await approve(root, undefined, ['', 'y']);
  const intentBefore = approvals(root)[0];
  write(root, { 'openintend/changes/c1/design.md': '# Design\nrevised\n' });
  const r = await approve(root, undefined, ['Grace Hopper', 'y']);
  expect(r.exitCode).toBe(0);
  expect(approvals(root).slice(3).map((a) => [a.step, a.by])).toEqual([
    ['design', 'Grace Hopper'],
    ['tasks', 'Grace Hopper'],
  ]);
  expect(approvals(root)[0]).toEqual(intentBefore);
  expect(r.stdout).not.toContain('intent');
  expect(gate(root, 'tasks')).toBe(true);
});

test('no step: after a reopen review all three are approved again', async () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1');
  reviewAs(root, 'c1', 'reopen', 'misses the goal');
  expect((await approve(root, undefined, ['', 'y'])).exitCode).toBe(0);
  expect(approvals(root).slice(-3).map((a) => a.step)).toEqual(['intent', 'design', 'tasks']);
  expect(gate(root, 'tasks')).toBe(true);
});

test('no step: with the plan approved and no accepting review, nothing is recorded', async () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  const before = yaml(root);
  const r = await approve(root, undefined, ['', 'y']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('fidelity c1 --review');
  expect(yaml(root)).toBe(before);
});

test('no step: with the work accepted it asks for the archive approval', async () => {
  const root = accepted();
  const r = await approve(root, undefined, ['', 'y']);
  expect(r.exitCode).toBe(0);
  expect(approvals(root).at(-1)).toMatchObject({ step: 'archive', by: GIT_NAME });
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
});

test('no step: a high-risk archive still needs the change ID', async () => {
  const root = accepted('high');
  expect((await approve(root, undefined, ['', 'y'])).exitCode).toBe(1);
  expect((await approve(root, undefined, ['', 'c1'])).exitCode).toBe(0);
});

test('no step: when everything is approved it says so and records nothing', async () => {
  const root = accepted();
  await approve(root, undefined, ['', 'y']);
  const before = yaml(root);
  const r = await approve(root, undefined, ['', 'y']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('archive');
  expect(yaml(root)).toBe(before);
});

test('the published package contains no test helpers', () => {
  const out = execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: REPO, encoding: 'utf8' });
  const files: string[] = JSON.parse(out)[0].files.map((f: { path: string }) => f.path);
  expect(files.some((f) => f.startsWith('dist/'))).toBe(true);
  expect(files.filter((f) => f.startsWith('tests/') || f.includes('helpers'))).toEqual([]);
});

test('a plan approval lists the delta files it covers', async () => {
  const files = changeFiles('c1');
  delete files['openintend/changes/c1/intents/cap/intent.md'];
  const root = project({
    ...files,
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/changes/c1/intents/cap/delta.md': '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\ny\n',
  });
  const r = await approve(root, undefined, ['', 'y']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('openintend/changes/c1/intents/cap/delta.md');
  expect(r.shown).not.toContain('intents/cap/intent.md');
});

test('a nested capability named delta.md is listed by its intent.md', async () => {
  const root = project({ ...changeFiles('c1'), 'openintend/changes/c1/intents/cap/delta.md/intent.md': STANDARD_OK });
  const r = await approve(root, undefined, ['', 'y']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('openintend/changes/c1/intents/cap/intent.md\n');
  expect(r.shown).toContain('openintend/changes/c1/intents/cap/delta.md/intent.md\n');
  expect(r.shown).not.toContain('openintend/changes/c1/intents/cap/delta.md\n');
});
