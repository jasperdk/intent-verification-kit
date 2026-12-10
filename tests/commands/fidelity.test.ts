import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { gateStatus } from '../../src/change/approvals.js';
import { changeDigests } from '../../src/change/digest.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runFidelity } from '../../src/commands/fidelity.js';
import { runStatus } from '../../src/commands/status.js';
import { approveAs, fakeTerminal } from '../helpers/cli.js';
import { changeFiles, project } from '../helpers/project.js';
import { fillReport } from '../helpers/workflow.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

// `fidelity --review` of a change without `flow: 2` (lighter-owner-steps): the name and
// a numbered decision, no score, a reason only when it is not a plain accept, and an
// accept that also approves the archive.

const file = (root: string) => join(root, 'openintend/changes/c1/fidelity.md');

/** A `high` change without `flow: 2`, its plan approved and its report filled, every row met. */
function prepared(): string {
  const root = project(changeFiles('c1', { risk: 'high', intent: HIGH }));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1');
  return root;
}
const HIGH =
  '# T\n## Intent\nwhy\n## Domain Context\nd\n## Success Criteria\n' +
  '### Criterion: C\nIt SHALL work.\n#### Scenario: S\nWHEN a THEN b\n' +
  '## Validation\nv\n## Constraints\n### Constraint: A\nx\n## Ethical Considerations\nNobody is harmed.\n';

const setRow = (root: string, item: string, status: string, evidence: string) =>
  writeFileSync(
    file(root),
    readFileSync(file(root), 'utf8').replace(new RegExp(`\\| ${item} \\| met \\| test \\|`), `| ${item} | ${status} | ${evidence} |`),
  );
const addFindings = (root: string) =>
  writeFileSync(file(root), `${readFileSync(file(root), 'utf8')}\n## Findings for later changes\n\n1. **R1.** Left for the next change.\n`);

async function review(root: string, answers: string[]) {
  const terminal = fakeTerminal(answers);
  const r = await runFidelity({ cwd: root, change: 'c1', review: true, terminal, defaultName: () => 'Ada' });
  return { ...r, shown: terminal.output() };
}
const gate = (root: string, step: 'fidelity' | 'archive') => {
  const change = loadChange(root, 'c1');
  return gateStatus(change, changeDigests(change), step).ok;
};

test('review: a plain accept asks no score and no reason', async () => {
  const root = prepared();
  const r = await review(root, ['', '1']);
  expect(r.exitCode).toBe(0);
  const questions = r.shown.match(/^.*: $/gm) ?? [];
  expect(r.shown).toContain('Your name [Ada]: ');
  expect(r.shown).toContain('Choice (1-3): ');
  expect(r.shown).not.toMatch(/Consistency|Alignment|Why|0-100|Reason/);
  expect(r.shown.match(/Your name|Choice \(/g)).toHaveLength(2);
  expect(questions.length).toBeLessThanOrEqual(2);
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({
    by: 'Ada', decision: 'accept', consistency: null, alignment: null,
  });
  expect(loadChange(root, 'c1').reviews[0]).not.toHaveProperty('reason');
});

test('review: accept-deviation offers the rows not met as reasons', async () => {
  const root = prepared();
  setRow(root, 'C › S', 'partial', 'fails on empty input');
  // 1 accept-deviation, 2 correct, 3 reopen. Reasons: 1 the row, 2 "Write my own".
  const r = await review(root, ['', '1', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('Reasons:\n  1. Accepted although not met: scenario "C › S" (partial)\n  2. Write my own\n');
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({
    decision: 'accept-deviation',
    reason: 'Accepted although not met: scenario "C › S" (partial)',
    consistency: null,
    alignment: null,
  });
});

test('review: a written reason is kept, and the scores stay null in the record', async () => {
  const root = prepared();
  // 1 accept, 2 correct, 3 reopen; no row is not met, so the reason is written.
  const r = await review(root, ['', '2', 'the sort is wrong']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('Your reason: ');
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({ decision: 'correct', reason: 'the sort is wrong' });
});

test('findings: accept on recorded findings is recorded as accept-deviation naming the rows', async () => {
  const root = prepared();
  setRow(root, 'C › S', 'partial', 'fails on empty input (see Findings)');
  addFindings(root);
  // 1 accept, 2 accept-deviation, 3 correct, 4 reopen.
  const r = await review(root, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('cap / scenario / C › S: partial (recorded as a finding)');
  expect(r.shown).toContain('1. accept: the work is done, the rows not met are recorded as findings');
  expect(r.shown).not.toContain('Reason');
  const recorded = loadChange(root, 'c1').reviews[0];
  expect(recorded).toMatchObject({
    decision: 'accept-deviation',
    reason: 'cap / scenario "C › S" (partial): recorded as a finding for later changes',
  });
  expect(recorded.reason).not.toContain('R1');
  expect(r.stdout).toContain('(accept-deviation');
  expect(r.stdout).toContain('Reason recorded: cap / scenario "C › S" (partial): recorded as a finding for later changes');
});

test('close: an accept also approves the archive', async () => {
  const root = prepared();
  const r = await review(root, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(gate(root, 'fidelity')).toBe(true);
  expect(gate(root, 'archive')).toBe(true);
  expect(r.stdout).toContain('The fidelity and archive gates are open. Next: "openintend archive c1".');
  const approval = loadChange(root, 'c1').approvals.find((a) => a.step === 'archive');
  expect(approval).toMatchObject({ by: 'Ada' });
  expect(approval?.base).toBeDefined();
  const status = runStatus({ cwd: root, change: 'c1' });
  expect(status.stdout).toContain('Next (implementer): openintend archive c1');
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
});

test('close: an accept-deviation also approves the archive', async () => {
  const root = prepared();
  setRow(root, 'C › S', 'partial', 'slow');
  expect((await review(root, ['', '1', '2', 'slow is fine'])).exitCode).toBe(0);
  expect(gate(root, 'archive')).toBe(true);
});

test.each([
  ['correct', '2'],
  ['reopen', '3'],
])('close: %s approves no archive', async (decision, choice) => {
  const root = prepared();
  const r = await review(root, ['', choice, 'not yet']);
  expect(r.exitCode).toBe(0);
  expect(loadChange(root, 'c1').reviews[0].decision).toBe(decision);
  expect(gate(root, 'archive')).toBe(false);
  expect(loadChange(root, 'c1').approvals.filter((a) => a.step === 'archive' || a.step === 'fidelity')).toEqual([]);
  expect(r.stdout).not.toContain('openintend archive');
});
