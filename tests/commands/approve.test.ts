import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { loadChange, saveChange } from '../../src/change/load.js';
import { runApprove, runApproveAll } from '../../src/commands/approve.js';
import { runArchive } from '../../src/commands/archive.js';
import { runBlock } from '../../src/commands/block.js';
import { runGate } from '../../src/commands/gate.js';
import { runLoop } from '../../src/commands/loop.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerify } from '../../src/commands/verify.js';
import type { Runner } from '../../src/verify/run.js';
import { REPO } from '../helpers/build.js';
import { approveAs, approveIntentAs, cli, fakeTerminal, words } from '../helpers/cli.js';
import { changeFiles, flow2Files, HIGH_OK, INTENT_OK, project, snapshot, STANDARD_OK, write } from '../helpers/project.js';
import { fillReport, passingRunner, reviewAs } from '../helpers/workflow.js';
import { withoutHint } from '../helpers/hints.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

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

// Intent-driven changes (`flow: 2`)

const CHOICES =
  '  1. Approve: the agent may derive the spec and build it\n  2. Do not approve: nothing is recorded\nChoice (1-2): ';
const BELOW_HIGH_SENTENCE = 'You will not be asked again: the change is archived when its checks pass.';
const HIGH_SENTENCE = 
  'You will be asked once more only if the agent leaves something unchecked; otherwise the change is archived when its checks pass.';

test('flow 2: without a terminal it exits 2 and writes nothing', async () => {
  const root = project(flow2Files('c1'));
  const before = yaml(root);
  for (const step of ['intent', undefined]) {
    const r = await approve(root, step, ['', '1'], { isTTY: false });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('interactive terminal');
  }
  expect(cli(root, ['approve', 'c1'], 'Ada\n1\n').exitCode).toBe(2);
  expect(yaml(root)).toBe(before);
});

test('flow 2: approve lists change.yaml and the intent files, then what is asked next', async () => {
  const root = project(flow2Files('c1', { extra: 'corrects:\n  - old\ncapabilities:\n  - cap\n' }));
  const r = await approve(root, undefined, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/^c1 intent: approved by Ada Lovelace at /);
  expect(r.shown).toContain('Approving the intent of "c1" (risk standard).\n');
  expect(r.shown).toContain('This approval covers:\n');
  expect(words(r.shown)).toContain(
    words('  - openintend/changes/c1/change.yaml (id "c1", risk "standard", corrects old, capabilities cap)\n'),
  );
  expect(r.shown).toContain('  - openintend/changes/c1/intents/cap/intent.md\n');
  expect(r.shown).toContain(`${BELOW_HIGH_SENTENCE}\n`);
  expect(words(r.shown)).not.toContain(HIGH_SENTENCE);
  expect(r.shown).toContain(CHOICES);
  expect(r.shown).not.toContain('[y/N]');
  expect(gate(root, 'intent')).toBe(true);
  expect(approvals(root)).toMatchObject([{ seq: 1, step: 'intent', by: 'Ada Lovelace' }]);
});

test.each([
  ['low', BELOW_HIGH_SENTENCE],
  ['standard', BELOW_HIGH_SENTENCE],
  ['high', HIGH_SENTENCE],
])('flow 2: at risk %s the prompt says what is asked next', async (risk, sentence) => {
  const root = project(flow2Files('c1', { risk }));
  const r = await approve(root, 'intent', ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(words(r.shown)).toContain(words(`${sentence}\n`));
  expect(r.shown).toContain(`(id "c1", risk "${risk}")`);
  expect(r.shown).toContain(CHOICES);
});

test('flow 2: a low change on a high capability shows the effective risk and the high sentence', async () => {
  const root = project({
    ...flow2Files('c1', { risk: 'low' }),
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  });
  const r = await approve(root, undefined, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(words(r.shown)).toContain('(id "c1", risk "low", effective risk "high")');
  expect(r.shown).toContain('Approving the intent of "c1" (risk low, effective high).\n');
  expect(words(r.shown)).toContain(words(`${HIGH_SENTENCE}\n`));
  expect(r.shown).not.toContain(BELOW_HIGH_SENTENCE);
});

test('flow 2: a delta is listed as the file it is', async () => {
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': INTENT_OK });
  write(root, { 'openintend/changes/c1/intents/cap/delta.md': '# Delta: cap\n' });
  rmSync(join(root, 'openintend/changes/c1/intents/cap/intent.md'));
  const r = await approve(root, undefined, ['', '2']);
  expect(r.shown).toContain('  - openintend/changes/c1/intents/cap/delta.md\n');
});

test('flow 2: choice 2 records nothing', async () => {
  const root = project(flow2Files('c1'));
  const before = yaml(root);
  const r = await approve(root, undefined, ['', '2']);
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe('No approval recorded: not approved');
  expect(yaml(root)).toBe(before);
});

test.each([[['', '', '']], [['y', 'yes', 'approve']], [['0', '3', '1 ok']], [[]]])(
  'flow 2: nothing is preselected: answers %j record nothing',
  async (answers) => {
    const root = project(flow2Files('c1'));
    const before = yaml(root);
    const r = await approve(root, undefined, ['', ...answers]);
    expect(r.exitCode).toBe(1);
    expect(withoutHint(r.stderr)).toBe('No approval recorded: no choice was made');
    expect(yaml(root)).toBe(before);
    expect(gate(root, 'intent')).toBe(false);
  },
);

test('flow 2: an invalid choice is explained and asked again', async () => {
  const root = project(flow2Files('c1'));
  const r = await approve(root, undefined, ['', 'y', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('Type a number from 1 to 2.');
});

test('flow 2: the summary is in the prompt: purpose, outcomes and constraints in full, and the path to the full text', async () => {
  const root = project(flow2Files('c1'));
  const r = await approve(root, undefined, ['', '2']);
  expect(r.shown).toContain(
    'cap (new)\n\n  Purpose\n    why\n\n  Outcomes\n    1. O\n       Something is true.\n\n' +
      '  Constraints\n    1. A\n       x\n\n  Full text: openintend/changes/c1/intents/cap/intent.md\n',
  );
  expect(r.shown.indexOf('cap (new)')).toBeLessThan(r.shown.indexOf('Your name'));
});

test('flow 2: a change to a canonical intent marks what is new and changed and names what is removed', async () => {
  const canonical = INTENT_OK.replace('### Constraint: A\nx\n', '### Constraint: A\nx\n### Constraint: Old\ngone\n');
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': canonical });
  write(root, {
    'openintend/changes/c1/intents/cap/intent.md': INTENT_OK.replace('Something is true.', 'Something else is true.').replace(
      '## Constraints\n',
      '### Outcome: N\nA new thing.\n## Constraints\n',
    ),
  });
  const r = await approve(root, undefined, ['', '2']);
  expect(r.shown).toContain('cap (changes the canonical intent)\n');
  expect(r.shown).toContain(
    '    1. O [changed]\n       Was:  Something is true.\n       Now:  Something else is true.\n\n    2. N [new]\n       A new thing.\n',
  );
  expect(r.shown).toContain('  Constraints\n    1. Old [removed]\n       gone\n');
  expect(r.shown).toContain('  Unchanged: 1 constraint, 2 sections\n');
});

test('flow 2: a delta is summarised as what it changes in the intent it results in', async () => {
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': INTENT_OK });
  write(root, { 'openintend/changes/c1/intents/cap/delta.md': '# Delta: cap\n## ADDED Outcomes\n### Outcome: N\nA new thing.\n' });
  rmSync(join(root, 'openintend/changes/c1/intents/cap/intent.md'));
  const r = await approve(root, undefined, ['', '2']);
  expect(r.shown).toContain('cap (changes the canonical intent)\n\n  Outcomes\n    1. N [new]\n       A new thing.\n');
  expect(r.shown).not.toContain('Something is true.');
  expect(r.shown).toContain('  Full text: openintend/changes/c1/intents/cap/delta.md\n');
});

test.each(['archive', 'review', 'design', 'tasks', 'fidelity', 'nope'])(
  'flow 2: approve x %s exits 2 and writes nothing',
  async (step) => {
    const root = project(flow2Files('c1'));
    const before = yaml(root);
    const r = await approve(root, step, ['', '1']);
    expect(r.exitCode).toBe(2);
    expect(withoutHint(r.stderr)).toBe(`"${step}" cannot be approved in this change: only its intent is approved ("ivk approve c1")`);
    expect(yaml(root)).toBe(before);
  },
);

test('flow 2: nothing to approve when the intent gate is open', async () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  const before = yaml(root);
  for (const step of [undefined, 'intent']) {
    const r = await approve(root, step, ['', '1']);
    expect(r).toMatchObject({ exitCode: 0, stdout: 'c1: nothing to approve', stderr: '' });
  }
  expect(yaml(root)).toBe(before);
});

test('flow 2: a stale approval is approved again', async () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': `${INTENT_OK}more\n` });
  expect(gate(root, 'intent')).toBe(false);
  expect((await approve(root, undefined, ['', '1'])).exitCode).toBe(0);
  expect(gate(root, 'intent')).toBe(true);
  expect(approvals(root).map((a) => a.seq)).toEqual([1, 2]);
});

test('flow 2: an approval after a reopen gets a higher seq and opens the intent gate', async () => {
  const root = project(flow2Files('c1', { risk: 'high' }));
  approveIntentAs(root, 'c1');
  const change = loadChange(root, 'c1');
  change.decisions.push({ seq: 2, n: 1, by: 'test:reviewer', at: '2026-11-26T10:00:00.000Z', decision: 'reopen',
    reason: 'wrong', intent: 'x', spec: 'y' });
  saveChange(change);
  expect(gate(root, 'intent')).toBe(false);
  expect((await approve(root, undefined, ['', '1'])).exitCode).toBe(0);
  expect(approvals(root).map((a) => a.seq)).toEqual([1, 3]);
  expect(gate(root, 'intent')).toBe(true);
});

/** Approve with a terminal that runs `edit` when the confirmation is asked, before answering `1`. */
async function approveWhileEditing(root: string, edit: () => void) {
  const terminal = fakeTerminal(['', '1']);
  const ask = terminal.ask.bind(terminal);
  terminal.ask = async (question) => {
    if (question.startsWith('Choice')) edit();
    return ask(question);
  };
  const r = await runApprove({ cwd: root, change: 'c1', terminal, defaultName: () => GIT_NAME });
  return { ...r, shown: terminal.output() };
}

const CHANGED_WHILE_ASKED =
  'No approval recorded: the change was edited while you were asked; run "ivk approve c1" again';

test('flow 2: an intent edited during confirmation is not approved', async () => {
  const root = project(flow2Files('c1'));
  const r = await approveWhileEditing(root, () =>
    write(root, { 'openintend/changes/c1/intents/cap/intent.md': `${INTENT_OK}more\n` }),
  );
  expect({ ...r, stderr: withoutHint(r.stderr) }).toMatchObject({ exitCode: 1, stdout: '', stderr: CHANGED_WHILE_ASKED });
  expect(approvals(root)).toEqual([]);
  expect(gate(root, 'intent')).toBe(false);
});

test('flow 2: a canonical intent edited during confirmation is not approved', async () => {
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': INTENT_OK });
  const r = await approveWhileEditing(root, () => write(root, { 'openintend/intents/cap/intent.md': `${INTENT_OK}x\n` }));
  expect({ ...r, stderr: withoutHint(r.stderr) }).toMatchObject({ exitCode: 1, stderr: CHANGED_WHILE_ASKED });
  expect(approvals(root)).toEqual([]);
});

test('flow 2: an effective risk raised during confirmation is not approved', async () => {
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': INTENT_OK });
  const r = await approveWhileEditing(root, () =>
    write(root, { 'openintend/intents/cap/capability.yaml': 'risk: high\n' }),
  );
  expect({ ...r, stderr: withoutHint(r.stderr) }).toMatchObject({ exitCode: 1, stderr: CHANGED_WHILE_ASKED });
  expect(approvals(root)).toEqual([]);
});

test('flow 2: an approval keeps a change.yaml edit made during confirmation', async () => {
  const root = project(flow2Files('c1'));
  const r = await approveWhileEditing(root, () =>
    write(root, { 'openintend/changes/c1/change.yaml': yaml(root).replace('implementer: agent:test', 'implementer: agent:other') }),
  );
  expect(r.exitCode).toBe(0);
  expect(yaml(root)).toContain('implementer: agent:other');
  expect(approvals(root)).toMatchObject([{ seq: 1, step: 'intent', by: GIT_NAME }]);
  expect(gate(root, 'intent')).toBe(true);
});

test('flow 2: a malformed verify.yaml does not stop the intent approval', async () => {
  const root = project(flow2Files('c1'));
  write(root, { 'openintend/changes/c1/verify.yaml': 'runs: [\n' });
  const r = await approve(root, undefined, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(approvals(root)).toMatchObject([{ step: 'intent', by: GIT_NAME }]);
  expect((await approve(root, undefined, ['', '1'])).stdout).toBe('c1: nothing to approve');
  expect(runGate({ cwd: root, change: 'c1', step: 'archive' }).exitCode).toBe(2);
});

// The loop: a budget the owner approves, and an approval that answers a stopped loop.
const LOOP_T = (n: number) => new Date(`2026-12-04T10:${String(n).padStart(2, '0')}:00.000Z`);
const failingRunner: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' });
const askLoop = (root: string, minute?: number) =>
  runLoop({ cwd: root, change: 'c1', ...(minute === undefined ? {} : { now: LOOP_T(minute) }) });

/** An approved `flow: 2` change `c1` with a budget, or with none. */
function loopChange(maxRounds: number | null): string {
  const root = project(flow2Files('c1', maxRounds === null ? {} : { extra: `loop:\n  max_rounds: ${maxRounds}\n` }));
  approveIntentAs(root, 'c1', 'test:reviewer', LOOP_T(0));
  return root;
}

/** A change whose budget of two rounds is spent on a failing run. */
function spentChange(): string {
  const root = loopChange(2);
  expect(runVerify({ cwd: root, change: 'c1', runner: failingRunner }).exitCode).toBe(1);
  expect(askLoop(root, 1).exitCode).toBe(1);
  expect(askLoop(root, 2).exitCode).toBe(1);
  expect(askLoop(root, 3).stdout).toContain('stop (budget: 2 of 2 rounds used)');
  return root;
}

/** A change with rounds left on which the agent recorded a block. */
function blockedChange(): string {
  const root = loopChange(20);
  expect(
    runBlock({ cwd: root, change: 'c1', reason: 'O and A cannot both hold', item: 'A', now: LOOP_T(1) }).exitCode,
  ).toBe(0);
  return root;
}

test('the prompt states the budget', async () => {
  const root = project(flow2Files('c1', { extra: 'loop:\n  max_rounds: 20\n' }));
  const r = await approve(root, undefined, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('The agent may loop for up to 20 rounds.\n');
  expect(r.shown).not.toContain('The loop stopped');

  const one = await approve(project(flow2Files('c1', { extra: 'loop:\n  max_rounds: 1\n' })), undefined, ['', '1']);
  expect(one.shown).toContain('The agent may loop for up to 1 round.\n');

  const none = await approve(project(flow2Files('c1')), undefined, ['', '1']);
  expect(none.exitCode).toBe(0);
  expect(none.shown).not.toContain('The agent may loop');
});

test('nothing to approve while the loop runs', async () => {
  const root = loopChange(2);
  expect(askLoop(root, 1).exitCode).toBe(1);
  const before = snapshot(root);
  const r = await approve(root, undefined, ['', '1']);
  expect(r).toMatchObject({ exitCode: 0, stdout: 'c1: nothing to approve', stderr: '', shown: '' });
  expect(snapshot(root)).toEqual(before);
});

test('approving again grants rounds', async () => {
  const root = spentChange();
  const r = await approve(root, undefined, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/^c1 intent: approved by Ada Lovelace at /);
  expect(r.shown).toContain('The agent may loop for up to 2 rounds.\n');
  expect(r.shown).toContain('The loop stopped: budget (2 of 2 rounds used).\n');
  // The latest run, as status prints it.
  const runLine = runStatus({ cwd: root, change: 'c1' }).stdout.split('\n').find((line) => line.startsWith('Run '));
  expect(runLine).toMatch(/^Run 1: failed at .+ \(2 check\(s\): 0 passed, 2 failed, 0 unchecked\)$/);
  expect(words(r.shown)).toContain(words(`${runLine}\n`));
  expect(r.shown).toContain('Approving again grants the rounds anew.\n');

  const [first, second] = approvals(root);
  expect(approvals(root)).toHaveLength(2);
  expect(second.digest).toBe(first.digest);
  expect(second.seq).toBeGreaterThan(first.seq);
  expect(second.by).toBe('Ada Lovelace');
  const next = askLoop(root);
  expect(next.exitCode).toBe(1);
  expect(next.stderr).toBe('c1: continue (round 1 of 2). Next (implementer): ivk verify c1');
  expect((await approve(root, undefined, ['', '1'])).stdout).toBe('c1: nothing to approve');
});

test('approving again answers a block', async () => {
  const root = blockedChange();
  const r = await approve(root, undefined, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('The loop stopped: blocked.\n');
  expect(r.shown).toContain('  Reason: O and A cannot both hold\n');
  expect(r.shown).toContain('  About: A\n');
  expect(r.shown).toContain('Run: none\n');
  expect(r.shown).toContain('Approving again tells the agent to go on with the intent as it is.\n');
  expect(approvals(root).map((a) => a.seq)).toEqual([1, 2]);

  expect(JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout).loop.blocked).toBe(false);
  expect(askLoop(root).exitCode).toBe(1);
  expect(runBlock({ cwd: root, change: 'c1', lift: true }).exitCode).toBe(1);
});

test('a block is shown when the approval that opens the gate also answers it', async () => {
  const root = blockedChange();
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': `${INTENT_OK}more\n` });
  expect(gate(root, 'intent')).toBe(false);
  // verify.yaml is not read while the gate is closed: no run line, and a broken file is no obstacle.
  write(root, { 'openintend/changes/c1/verify.yaml': 'runs: [' });
  const r = await approve(root, undefined, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('The loop stopped: blocked.\n  Reason: O and A cannot both hold\n  About: A\n');
  expect(r.shown).not.toContain('Run');
  expect(r.shown).not.toContain('Approving again');
  expect(gate(root, 'intent')).toBe(true);
});

test('a spent budget on a passing change is not a reason to approve', async () => {
  const root = loopChange(1);
  expect(askLoop(root, 1).exitCode).toBe(1);
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  expect(JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout).loop.budget_spent).toBe(true);
  const before = snapshot(root);
  const r = await approve(root, undefined, ['', '1']);
  expect(r).toMatchObject({ exitCode: 0, stdout: 'c1: nothing to approve', stderr: '', shown: '' });
  expect(snapshot(root)).toEqual(before);
});

test('a stopped loop is not approved without a confirmation', async () => {
  const refused: [string[], string][] = [
    [['2'], 'No approval recorded: not approved'],
    [['n', '', 'sure'], 'No approval recorded: no choice was made'],
  ];
  for (const root of [spentChange(), blockedChange()]) {
    const before = snapshot(root);
    for (const [answers, message] of refused) {
      const r = await approve(root, undefined, ['', ...answers]);
      expect(r.exitCode).toBe(1);
      expect(withoutHint(r.stderr)).toBe(message);
    }
    expect(snapshot(root)).toEqual(before);
    expect(approvals(root)).toHaveLength(1);
  }
});

test('a stopped loop still needs an interactive terminal', async () => {
  const fresh = project(flow2Files('c1', { extra: 'loop:\n  max_rounds: 20\n' }));
  const running = loopChange(2);
  for (const root of [fresh, running, spentChange(), blockedChange()]) {
    const before = snapshot(root);
    const r = await approve(root, undefined, ['', 'y'], { isTTY: false });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/interactive terminal/);
    expect(r.shown).toBe('');
    expect(snapshot(root)).toEqual(before);
  }
});

test('a block lifted while the owner is asked is not approved', async () => {
  const root = blockedChange();
  const r = await approveWhileEditing(root, () => runBlock({ cwd: root, change: 'c1', lift: true }));
  expect({ ...r, stderr: withoutHint(r.stderr) }).toMatchObject({ exitCode: 1, stdout: '', stderr: CHANGED_WHILE_ASKED });
  expect(approvals(root)).toHaveLength(1);
});

// approve --all (lighter-owner-steps): every intent-driven change whose intent waits,
// one after the other, the name asked once, and approvals recorded together at the end.

const approvalsOf = (root: string, id: string) => loadChange(root, id).approvals;
async function approveAll(root: string, answers: string[], edit?: { atChoice: number; run: () => void }) {
  const terminal = fakeTerminal(answers);
  const ask = terminal.ask.bind(terminal);
  let choices = 0;
  terminal.ask = async (question) => {
    if (question.startsWith('Choice')) {
      choices += 1;
      if (edit && choices === edit.atChoice) edit.run();
    }
    return ask(question);
  };
  const r = await runApproveAll({ cwd: root, terminal, defaultName: () => GIT_NAME });
  return { ...r, shown: terminal.output() };
}
const twoWaiting = () => project({ ...flow2Files('a'), ...flow2Files('b') });

test('approve --all: records only the changes answered 1', async () => {
  const root = twoWaiting();
  const r = await approveAll(root, ['', '1', '2']);
  expect(r.exitCode).toBe(0);
  expect(approvalsOf(root, 'a')).toHaveLength(1);
  expect(approvalsOf(root, 'a')[0]).toMatchObject({ step: 'intent', by: GIT_NAME });
  expect(approvalsOf(root, 'b')).toEqual([]);
  expect(r.stdout).toContain(`a intent: approved by ${GIT_NAME}`);
  expect(r.stdout).toContain('b: skipped, nothing recorded');
  // The name is asked once; each change is shown and asked about on its own.
  expect(r.shown.match(/Your name/g)).toHaveLength(1);
  expect(r.shown.match(/Choice \(1-2\)/g)).toHaveLength(2);
  expect(r.shown).toContain('[1/2] "a" (risk standard)');
  expect(r.shown).toContain('[2/2] "b" (risk standard)');
  expect(r.shown).toContain('  1. Approve: ');
  expect(r.shown).toContain('  2. Skip: ');
  expect(r.shown).not.toMatch(/approve all/i);
});

test('approve --all: each change shows its purpose, the names of its outcomes and constraints, and the full text', async () => {
  const root = twoWaiting();
  const r = await approveAll(root, ['', '2', '2']);
  expect(r.exitCode).toBe(0);
  const first = r.shown.slice(r.shown.indexOf('[1/2]'), r.shown.indexOf('[2/2]'));
  expect(first).toContain('    Purpose\n      why\n');
  expect(first).toContain('    Outcomes\n      1. O\n');
  expect(first).toContain('    Constraints\n      1. A\n');
  expect(first).toContain('    Full text: openintend/changes/a/intents/cap/intent.md\n');
  expect(first).not.toContain('Something is true.');
  expect(approvalsOf(root, 'a')).toEqual([]);
});

test('approve --all: a change without flow 2 is skipped with its approve command', async () => {
  const root = project({ ...flow2Files('a'), ...changeFiles('old', { risk: 'high', intent: HIGH_OK }) });
  approveAs(root, 'old', ['intent', 'design', 'tasks']);
  fillReport(root, 'old');
  reviewAs(root, 'old');
  const before = approvalsOf(root, 'old');
  const r = await approveAll(root, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('[1/1] "a"');
  expect(r.shown).not.toContain('"old" (risk');
  expect(words(r.shown)).toContain('old: skipped, not an intent-driven change: the archive step is approved with "ivk approve old"');
  expect(approvalsOf(root, 'old')).toEqual(before);
  expect(approvalsOf(root, 'old').some((a) => a.step === 'archive')).toBe(false);
  expect(approvalsOf(root, 'a')).toHaveLength(1);
});

test('approve --all: an intent that does not validate and a stopped loop are skipped with why', async () => {
  const root = project({
    ...flow2Files('a'),
    ...flow2Files('bad', { intent: '# T\n## Intent\nwhy\n' }),
  });
  const stopped = loopChange(2);
  write(stopped, flow2Files('a'));
  expect(runVerify({ cwd: stopped, change: 'c1', runner: failingRunner }).exitCode).toBe(1);
  expect(askLoop(stopped, 1).exitCode).toBe(1);
  expect(askLoop(stopped, 2).exitCode).toBe(1);
  expect(askLoop(stopped, 3).exitCode).toBe(0);

  const r = await approveAll(root, ['', '2']);
  expect(words(r.shown)).toMatch(/bad: skipped, its intent does not validate \(openintend\/changes\/bad\/intents\/cap\/intent\.md: /);
  expect(r.shown).not.toContain('"bad" (risk');
  const s = await approveAll(stopped, ['', '2']);
  expect(words(s.shown)).toContain('c1: skipped, its loop stopped: "ivk approve c1" asks about it');
  expect(s.shown).toContain('[1/1] "a"');
});

test('approve --all: nothing waiting is said, and nothing is asked', async () => {
  const root = project(flow2Files('a'));
  approveIntentAs(root, 'a');
  const r = await approveAll(root, []);
  expect(r).toMatchObject({ exitCode: 0, stdout: 'No intent waits for approval.' });
  expect(r.shown).toBe('');
});

test('approve --all: three invalid answers record nothing', async () => {
  const root = twoWaiting();
  const before = snapshot(root);
  const r = await approveAll(root, ['', '1', '', '', '']);
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe('No approval recorded for any change: no choice was made for "b"');
  expect(snapshot(root)).toEqual(before);
});

test('approve --all: input that ends records nothing', async () => {
  const root = twoWaiting();
  const before = snapshot(root);
  expect((await approveAll(root, ['', '1'])).exitCode).toBe(1);
  expect(snapshot(root)).toEqual(before);
});

test('approve --all: a change edited during the prompt records nothing', async () => {
  const root = twoWaiting();
  const before = approvalsOf(root, 'b');
  const r = await approveAll(root, ['', '1', '1'], {
    atChoice: 2,
    run: () => write(root, { 'openintend/changes/a/intents/cap/intent.md': `${INTENT_OK}more\n` }),
  });
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe(
    'No approval recorded for any change: "a" was edited while you were asked; run "ivk approve --all" again',
  );
  expect(approvalsOf(root, 'a')).toEqual([]);
  expect(approvalsOf(root, 'b')).toEqual(before);
});

test('approve --all: without a terminal it exits 2 and writes nothing', async () => {
  const root = twoWaiting();
  const before = snapshot(root);
  const r = await runApproveAll({ cwd: root, terminal: fakeTerminal(['', '1', '1'], false) });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('approve --all needs an interactive terminal');
  const piped = cli(root, ['approve', '--all'], '\n1\n1\n');
  expect(piped.exitCode).toBe(2);
  expect(piped.stderr).toContain('interactive terminal');
  expect(snapshot(root)).toEqual(before);
});

test('approve --all takes no change, and approve without a change needs --all', () => {
  const root = twoWaiting();
  expect(cli(root, ['approve', 'a', '--all']).exitCode).toBe(2);
  expect(cli(root, ['approve']).stderr).toContain('approve needs a change ID, or --all');
});

// readable-approve: the summary set out in numbered sections and wrapped to the terminal.
const LONG = 'A person at a terminal reads each outcome as wrapped text that never runs off the screen, however long the statement is, and every word of it is kept in order.';
const longIntent = INTENT_OK.replace('Something is true.', LONG).replace(
  '## Constraints\n',
  '### Outcome: Second\nAnother thing is true.\n## Constraints\n',
);

test('readable-approve: a new capability is shown in numbered sections', async () => {
  const root = project(flow2Files('c1'));
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': longIntent });
  const r = await approve(root, undefined, ['', '2']);
  const summary = r.shown.slice(r.shown.indexOf('cap (new)'), r.shown.indexOf('This approval covers:'));
  expect(summary).toMatch(/\n {2}Purpose\n {4}why\n\n {2}Outcomes\n {4}1\. O\n {7}A person/);
  expect(summary).toContain('\n\n    2. Second\n       Another thing is true.\n\n  Constraints\n    1. A\n       x\n\n');
  expect(summary.trimEnd().endsWith('  Full text: openintend/changes/c1/intents/cap/intent.md')).toBe(true);
  // The statement is wrapped, and its words are all there, in order.
  const statement = summary.slice(summary.indexOf('1. O\n') + 5, summary.indexOf('\n\n    2. Second'));
  expect(statement.split('\n').length).toBeGreaterThan(1);
  expect(statement.split('\n').map((l) => l.trim()).join(' ')).toBe(LONG);
});

test('readable-approve: marks and removed items are kept', async () => {
  const canonical = INTENT_OK.replace('### Constraint: A\nx\n', '### Constraint: A\nx\n### Constraint: Old\ngone\n');
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': canonical });
  write(root, {
    'openintend/changes/c1/intents/cap/delta.md':
      '# Delta: cap\n## ADDED Outcomes\n### Outcome: N\nA new thing.\n' +
      '## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n' +
      '## REMOVED Constraints\n### Constraint: Old\nNo longer needed.\n',
  });
  rmSync(join(root, 'openintend/changes/c1/intents/cap/intent.md'));
  const r = await approve(root, undefined, ['', '2']);
  expect(r.shown).toContain('cap (changes the canonical intent)\n');
  expect(r.shown).toContain('    1. O [changed]\n       Was:  Something is true.\n       Now:  Something else is true.\n\n    2. N [new]\n       A new thing.\n');
  expect(r.shown).toContain('\n    1. Old [removed]\n       gone\n       Reason: No longer needed.\n');
  expect(r.shown).toContain('\n  Full text: openintend/changes/c1/intents/cap/delta.md\n');
});

test('readable-approve: no line wider than the width', async () => {
  for (const screen of [undefined, { columns: 60 }, { columns: 200 }, { columns: 10 }]) {
    const root = project(flow2Files('c1'));
    write(root, { 'openintend/changes/c1/intents/cap/intent.md': longIntent });
    const terminal = fakeTerminal(['', '2'], true, screen);
    await runApprove({ cwd: root, change: 'c1', terminal, defaultName: () => GIT_NAME });
    const width = screen === undefined ? 80 : Math.min(80, Math.max(40, screen.columns));
    // Only the prompt above the name: the fake terminal does not echo answers, so a
    // question and the next line run together in its output.
    const shown = terminal.output();
    // A word longer than the width, such as a path, stands alone on its line, unbroken.
    const tooWide = shown
      .slice(0, shown.indexOf('Your name'))
      .split('\n')
      .filter((l) => l.length > width && l.trim().replace(/^(- |\d+\. )/, '').includes(' '));
    expect(tooWide).toEqual([]);
  }
});

test('readable-approve: a resize does not refuse', async () => {
  const root = project(flow2Files('c1'));
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': longIntent });
  const terminal = fakeTerminal(['', '1'], true, { columns: 100, resizeTo: 50 });
  const r = await runApprove({ cwd: root, change: 'c1', terminal, defaultName: () => GIT_NAME });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(approvals(root)).toHaveLength(1);
});

test('readable-approve: a resize does not refuse approve --all', async () => {
  const root = project({ ...flow2Files('a'), ...flow2Files('b') });
  write(root, { 'openintend/changes/a/intents/cap/intent.md': longIntent });
  const terminal = fakeTerminal(['', '1', '1'], true, { columns: 100, resizeTo: 50 });
  const r = await runApproveAll({ cwd: root, terminal, defaultName: () => GIT_NAME });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(approvalsOf(root, 'a')).toHaveLength(1);
  expect(approvalsOf(root, 'b')).toHaveLength(1);
});

test('readable-approve: an edit is still refused by approve --all', async () => {
  const root = project({ ...flow2Files('a'), ...flow2Files('b') });
  const r = await approveAll(root, ['', '1', '1'], {
    atChoice: 2,
    run: () => write(root, { 'openintend/changes/a/intents/cap/intent.md': longIntent }),
  });
  expect(r.exitCode).toBe(1);
  expect(approvalsOf(root, 'a')).toEqual([]);
});

test('readable-approve: approve --all shows numbered names', async () => {
  const root = project({ ...flow2Files('a'), ...flow2Files('b') });
  write(root, { 'openintend/changes/a/intents/cap/intent.md': longIntent });
  const r = await approveAll(root, ['', '2', '2']);
  const first = r.shown.slice(r.shown.indexOf('[1/2]'), r.shown.indexOf('[2/2]'));
  expect(first).toContain('    Outcomes\n      1. O\n      2. Second\n    Constraints\n      1. A\n');
  expect(first).not.toContain(LONG.slice(0, 30));
});

// readable-approve: the approve page's approve and approve --all examples (docs/commands/approve.md) are the prompts as they are.
const HANDOVER_INTENT =
  '# handover\n## Intent\nThe outgoing shift leaves a note the incoming shift can act on.\n## Domain Context\nd\n' +
  '## Outcomes\n### Outcome: The next shift knows what is left\n' +
  'Someone coming on shift sees what still has to be done without asking anyone.\n' +
  '## Constraints\n### Constraint: The note is plain text\nIt can be read on any terminal.\n';

test('readable-approve: the README shows the approve prompts as they are', async () => {
  const readme = readFileSync(join(REPO, 'docs/commands/approve.md'), 'utf8');
  const files = flow2Files('shift-handover', { capability: 'handover', intent: HANDOVER_INTENT });
  const one = fakeTerminal(['', '2']);
  await runApprove({ cwd: project(files), change: 'shift-handover', terminal: one, defaultName: () => 'A. Reviewer' });
  const prompt = one.output().slice(0, one.output().indexOf('Your name'));
  expect(prompt).toContain('  Outcomes\n    1. The next shift knows what is left\n');
  expect(readme).toContain(`\`\`\`\n${prompt}Your name [A. Reviewer]:\n`);

  const all = fakeTerminal(['', '2']);
  await runApproveAll({ cwd: project(files), terminal: all, defaultName: () => 'A. Reviewer' });
  const shown = all.output();
  const change = shown.slice(shown.indexOf('[1/1]'), shown.indexOf('  1. Approve'));
  expect(readme).toContain(change.replace('[1/1]', '[1/2]'));
});

test('approve asks about a loop stopped for no progress', async () => {
  const root = loopChange(20);
  const failA: Runner = (command) =>
    command === 'check-a'
      ? { command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' }
      : { command, status: 'passed', exitCode: 0, durationMs: 1, tail: '' };
  expect(runVerify({ cwd: root, change: 'c1', runner: failA }).exitCode).toBe(1);
  for (const minute of [1, 2, 3]) expect(askLoop(root, minute).exitCode).toBe(1);
  expect(askLoop(root, 4).stdout).toContain('stop (no progress');

  const r = await approve(root, undefined, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/^c1 intent: approved by Ada Lovelace at /);
  expect(r.shown).toContain('The loop stopped: no progress (the same checks failed at rounds 1-3: check-a).\n');
  expect(r.shown).toContain('Approving again counts the rounds anew.\n');
  expect(approvals(root)).toHaveLength(2);
  const next = askLoop(root);
  expect(next.exitCode).toBe(1);
  expect(next.stderr).toBe('c1: continue (round 1 of 20). Next (implementer): ivk verify c1');
  expect((await approve(root, undefined, ['', '1'])).stdout).toBe('c1: nothing to approve');
});
