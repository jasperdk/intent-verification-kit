import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { gateStatus, Refusal } from '../../src/change/approvals.js';
import { changeDigests } from '../../src/change/digest.js';
import { loadChange } from '../../src/change/load.js';
import { runFidelity } from '../../src/commands/fidelity.js';
import { recordReview, type ReviewInput } from '../../src/fidelity/review.js';
import { approveAs, cli, fakeTerminal } from '../helpers/cli.js';
import { changeFiles, LOW_OK, project, snapshot, write } from '../helpers/project.js';

const dir = (root: string) => join(root, 'openintend/changes/c1');
const report = (root: string) => readFileSync(join(dir(root), 'fidelity.md'), 'utf8');

/** A change with approvals and a generated report; optionally every row met. */
function prepared(options: { fill?: boolean; implementation?: string; intent?: string; risk?: string } = {}) {
  const { fill = true, implementation = 'commit 1', intent, risk } = options;
  const root = project(changeFiles('c1', { intent, risk }));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  let text = report(root).replace('Implementation:', `Implementation: ${implementation}`.trimEnd());
  if (fill) text = text.replaceAll('| not addressed |  |', '| met | test |');
  writeFileSync(join(dir(root), 'fidelity.md'), text);
  return root;
}

const input = (patch: Partial<ReviewInput> = {}): ReviewInput => ({
  by: 'test:reviewer',
  consistency: 90,
  consistencyNote: 'fits',
  alignment: 95,
  alignmentNote: 'serves the goal',
  decision: 'accept',
  ...patch,
});
const review = (root: string, patch: Partial<ReviewInput> = {}) =>
  recordReview(loadChange(root, 'c1'), input(patch), new Date('2026-11-21T12:00:00Z'));
const gate = (root: string, step: string) => {
  const change = loadChange(root, 'c1');
  return gateStatus(change, changeDigests(change), step as never);
};

test('fidelity writes a report with rows and computed scores', () => {
  const root = prepared({ fill: false });
  expect(report(root)).toContain('| cap | criterion | C | not addressed |  |');
  expect(report(root)).toContain('| cap | scenario | C › S | not addressed |  |');
  expect(report(root)).toContain('- Completeness: 0');
  expect(report(root)).toContain('- Correctness: 0');
});

test('re-running keeps evidence and the review block, and is byte-stable', () => {
  const root = prepared();
  review(root);
  const before = report(root);
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(report(root)).toBe(before);
});

test('a criterion added to the intent appears as not addressed', () => {
  const root = prepared();
  const intentFile = join(dir(root), 'intents/cap/intent.md');
  writeFileSync(
    intentFile,
    readFileSync(intentFile, 'utf8').replace('## Validation', '### Criterion: New\nSHALL\n#### Scenario: N\nWHEN a THEN b\n## Validation'),
  );
  runFidelity({ cwd: root, change: 'c1' });
  expect(report(root)).toContain('| cap | criterion | C | met | test |');
  expect(report(root)).toContain('| cap | criterion | New | not addressed |  |');
});

test('accept records scores, overall and a revision snapshot', () => {
  const root = prepared();
  const record = review(root);
  expect(record).toMatchObject({
    n: 1, decision: 'accept', completeness: 100, correctness: 100, consistency: 90, alignment: 95, overall: 90,
    implementation: 'commit 1', by: 'test:reviewer',
  });
  expect(loadChange(root, 'c1').reviews).toHaveLength(1);
  expect(report(root)).toContain('- Decision: accept');
  expect(report(root)).toContain('- Consistency: 90 — fits');
  for (const file of ['intents/cap/intent.md', 'design.md', 'tasks.md', 'fidelity.md']) {
    expect(existsSync(join(dir(root), 'reviews/01', file))).toBe(true);
  }
  expect(readFileSync(join(dir(root), 'reviews/01/fidelity.md'), 'utf8')).toBe(report(root));
});

test('no scenarios: correctness and overall are null', () => {
  const root = prepared({ intent: LOW_OK, risk: 'low' });
  expect(review(root)).toMatchObject({ correctness: null, overall: null });
  expect(report(root)).toContain('- Overall: N/A (no scenarios)');
});

test.each([
  ['no implementation reference', {}, { implementation: '' }],
  ['score above 100', { consistency: 101 }, {}],
  ['score below 0', { alignment: -1 }, {}],
  ['fractional score', { alignment: 90.5 }, {}],
  ['empty consistency note', { consistencyNote: '  ' }, {}],
  ['empty alignment note', { alignmentNote: '' }, {}],
  ['blank reviewer', { by: ' ' }, {}],
  ['unknown decision', { decision: 'maybe' as never }, {}],
  ['accept-deviation without a reason', { decision: 'accept-deviation' as const }, {}],
  ['correct without a reason', { decision: 'correct' as const }, {}],
  ['reopen without a reason', { decision: 'reopen' as const, reason: ' ' }, {}],
])('refused: %s', (_name, patch, options) => {
  const root = prepared(options);
  const before = snapshot(root);
  expect(() => review(root, patch)).toThrow(Refusal);
  expect(snapshot(root)).toEqual(before);
});

test('accepting with a row not addressed is refused, but reopening is allowed', () => {
  const root = prepared({ fill: false });
  expect(() => review(root)).toThrow(/not addressed/);
  expect(() => review(root, { decision: 'accept-deviation', reason: 'r' })).toThrow(/not addressed/);
  expect(review(root, { decision: 'reopen', reason: 'wrong goal' }).decision).toBe('reopen');
});

test('reopen closes the intent gate with no file edited and keeps the first intent', () => {
  const root = prepared();
  expect(gate(root, 'intent').ok).toBe(true);
  review(root, { decision: 'reopen', reason: 'completed tasks obscure outstanding work', alignment: 40 });
  expect(gate(root, 'intent')).toEqual({ ok: false, reason: 'superseded by reopen' });
  expect(gate(root, 'tasks').ok).toBe(false);
  const original = readFileSync(join(dir(root), 'reviews/01/intents/cap/intent.md'), 'utf8');
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': original.replace('why', 'a better why') });
  expect(readFileSync(join(dir(root), 'reviews/01/intents/cap/intent.md'), 'utf8')).toBe(original);
  expect(report(root)).toContain('- Reason: completed tasks obscure outstanding work');
});

test('correct keeps earlier gates open and needs a different implementation next time', () => {
  const root = prepared();
  review(root, { decision: 'correct', reason: 'bug in sorting' });
  for (const step of ['intent', 'design', 'tasks']) expect(gate(root, step).ok).toBe(true);
  expect(() => review(root)).toThrow(/implementation reference/);
  writeFileSync(join(dir(root), 'fidelity.md'), report(root).replace('Implementation: commit 1', 'Implementation: commit 2'));
  expect(review(root)).toMatchObject({ n: 2, decision: 'accept', implementation: 'commit 2' });
  expect(existsSync(join(dir(root), 'reviews/02/fidelity.md'))).toBe(true);
});

test('--review without a terminal exits 2 and writes nothing', async () => {
  const root = prepared();
  const before = snapshot(root);
  const r = await runFidelity({ cwd: root, change: 'c1', review: true, terminal: fakeTerminal([], false) });
  expect(r.exitCode).toBe(2);
  expect(snapshot(root)).toEqual(before);
  expect(cli(root, ['fidelity', 'c1', '--review'], '90\n').exitCode).toBe(2);
  expect(snapshot(root)).toEqual(before);
});

test('--review asks for scores, notes, decision, reason and name', async () => {
  const root = prepared();
  const terminal = fakeTerminal(['85', 'mostly fits', '40', 'lists finished work', 'reopen', 'obscures open tasks', 'Ada']);
  const r = await runFidelity({ cwd: root, change: 'c1', review: true, terminal });
  expect(r.exitCode).toBe(0);
  expect(terminal.output()).toContain('Completeness: 100');
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({
    by: 'Ada', consistency: 85, alignment: 40, decision: 'reopen', reason: 'obscures open tasks', overall: 40,
  });
});

test('--review does not ask for a reason on accept, and bad input records nothing', async () => {
  const root = prepared();
  const bad = await runFidelity({
    cwd: root, change: 'c1', review: true, terminal: fakeTerminal(['ninety', 'n', '90', 'n', 'accept', 'Ada']),
  });
  expect(bad.exitCode).toBe(1);
  expect(loadChange(root, 'c1').reviews).toEqual([]);
  const ok = await runFidelity({
    cwd: root, change: 'c1', review: true, terminal: fakeTerminal(['90', 'fits', '95', 'yes', 'accept', 'Ada']),
  });
  expect(ok.exitCode).toBe(0);
  expect(loadChange(root, 'c1').reviews[0].decision).toBe('accept');
});
