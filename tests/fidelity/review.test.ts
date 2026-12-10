import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { gateStatus, Refusal } from '../../src/change/approvals.js';
import { changeDigests } from '../../src/change/digest.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runFidelity } from '../../src/commands/fidelity.js';
import { recordReview, type ReviewInput } from '../../src/fidelity/review.js';
import { approveAs, cli, fakeTerminal } from '../helpers/cli.js';
import { changeFiles, LOW_OK, project, snapshot, STANDARD_OK, write } from '../helpers/project.js';
import { withoutHint } from '../helpers/hints.js';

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

/** Set the C › S scenario row to a status other than met. */
const markScenario = (root: string, status: 'unmet' | 'partial') =>
  writeFileSync(
    join(dir(root), 'fidelity.md'),
    report(root).replace('| C › S | met | test |', `| C › S | ${status} | fails on empty input |`),
  );

test.each(['unmet', 'partial'] as const)('accept with a row %s is refused and names accept-deviation', (status) => {
  const root = prepared();
  markScenario(root, status);
  const before = snapshot(root);
  expect(() => review(root)).toThrow(Refusal);
  expect(() => review(root)).toThrow(/accept-deviation/);
  expect(snapshot(root)).toEqual(before);
});

test.each(['unmet', 'partial'] as const)('accept-deviation with a reason is recorded with a row %s', (status) => {
  const root = prepared();
  markScenario(root, status);
  const record = review(root, { decision: 'accept-deviation', reason: 'empty input is out of scope' });
  expect(record).toMatchObject({ decision: 'accept-deviation', reason: 'empty input is out of scope' });
  expect(loadChange(root, 'c1').reviews).toHaveLength(1);
  expect(report(root)).toContain('- Decision: accept-deviation');
});

test('interactively, accept is not offered while a row is not met and not a finding', async () => {
  const root = prepared();
  markScenario(root, 'partial');
  // 1 accept-deviation, 2 correct, 3 reopen; the reason offers the row (1) and "Write my own" (2).
  const r = await interactive(root, ['', '1', '2', 'out of scope']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('1. accept-deviation:');
  expect(r.shown).not.toMatch(/\d\. accept:/);
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({ decision: 'accept-deviation', reason: 'out of scope' });
}, 30_000);

test('interactively, three invalid choices record nothing', async () => {
  const root = prepared();
  markScenario(root, 'unmet');
  const before = snapshot(root);
  const r = await interactive(root, ['', 'accept', '', '7', '1', 'x']);
  expect(r.exitCode).toBe(1);
  expect(r.shown.match(/Type a number from 1 to 3\./g)).toHaveLength(3);
  expect(snapshot(root)).toEqual(before);
}, 30_000);

/** Point the C › S row to the findings, and add a findings section with one entry. */
const asFinding = (root: string, status: 'unmet' | 'partial' = 'partial', evidence = 'fails on empty input (see Findings)') =>
  writeFileSync(
    join(dir(root), 'fidelity.md'),
    report(root).replace('| C › S | met | test |', `| C › S | ${status} | ${evidence} |`) +
      '\n## Findings for later changes\n\n- **Empty input.** Fixed by the next change.\n',
  );

test('findings: accept on recorded findings is recorded as accept-deviation naming the rows', () => {
  const root = prepared();
  asFinding(root);
  const record = review(root);
  expect(record.decision).toBe('accept-deviation');
  expect(record.reason).toBe('cap / scenario "C › S" (partial): recorded as a finding for later changes');
  expect(record.reason).not.toContain('Empty input');
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({ decision: 'accept-deviation', reason: record.reason });
  expect(report(root)).toContain('- Decision: accept-deviation');
  expect(report(root)).toContain('recorded as a finding for later changes');
  expect(gate(root, 'fidelity').ok).toBe(true);
});

test('findings: a row not met without a finding still refuses accept', () => {
  const root = prepared();
  asFinding(root);
  // A second row not met whose evidence does not point to the findings.
  writeFileSync(join(dir(root), 'fidelity.md'), report(root).replace('| criterion | C | met | test |', '| criterion | C | partial | slow |'));
  const before = snapshot(root);
  expect(() => review(root)).toThrow(/accept-deviation is needed/);
  expect(snapshot(root)).toEqual(before);
  expect(review(root, { decision: 'accept-deviation', reason: 'slow is fine' })).toMatchObject({
    decision: 'accept-deviation', reason: 'slow is fine',
  });
});

test.each([
  ['see finding R1', true],
  ['SEE FINDINGS below', true],
  ['see the findings', false],
  ['findings', false],
])('findings: evidence "%s" points to the findings: %s', (evidence, points) => {
  const root = prepared();
  asFinding(root, 'partial', evidence);
  if (points) expect(review(root).decision).toBe('accept-deviation');
  else expect(() => review(root)).toThrow(Refusal);
});

test('findings: a findings section without an entry covers nothing', () => {
  const root = prepared();
  writeFileSync(
    join(dir(root), 'fidelity.md'),
    report(root).replace('| C › S | met | test |', '| C › S | partial | see Findings |') + '\n## Findings for later changes\n\nNone yet.\n',
  );
  expect(() => review(root)).toThrow(/accept-deviation is needed/);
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
  expect(cli(root, ['fidelity', 'c1', '--review'], '\n1\n').exitCode).toBe(2);
  expect(snapshot(root)).toEqual(before);
}, 30_000);

const interactive = (root: string, answers: string[], gitName: string | null = 'Ada Lovelace') => {
  const terminal = fakeTerminal(answers);
  return runFidelity({ cwd: root, change: 'c1', review: true, terminal, defaultName: () => gitName }).then(
    (r) => ({ ...r, shown: terminal.output() }),
  );
};

test('--review asks the name first, then a numbered decision; correct offers the rows not met', async () => {
  const root = prepared();
  markScenario(root, 'partial');
  // 1 accept-deviation, 2 correct, 3 reopen; reasons: 1 the row, 2 write my own.
  const r = await interactive(root, ['Ada', '2', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown.indexOf('Your name')).toBeLessThan(r.shown.indexOf('1. accept-deviation'));
  expect(r.shown).toContain('  1. Needs work: scenario "C › S" (partial)\n  2. Write my own');
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({
    by: 'Ada', decision: 'correct', reason: 'Needs work: scenario "C › S" (partial)', consistency: null, alignment: null,
  });
}, 30_000);

test('--review offers the git name and skips the reason on accept', async () => {
  const root = prepared();
  const r = await interactive(root, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('Your name [Ada Lovelace]: ');
  expect(r.shown).not.toContain('Reason');
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({ by: 'Ada Lovelace', decision: 'accept' });
}, 30_000);

test('no score is asked: the record keeps its keys with null scores', async () => {
  const root = prepared();
  const r = await interactive(root, ['', '1']);
  expect(r.shown).not.toMatch(/Consistency, |Alignment, |Why: /);
  expect(loadChange(root, 'c1').reviews[0]).toMatchObject({
    completeness: 100, correctness: 100, consistency: null, alignment: null, overall: 100,
  });
  expect(report(root)).toContain('- Consistency: not asked');
  expect(report(root)).toContain('- Alignment: not asked');
}, 30_000);

test('three invalid decisions exit 1 and leave the project unchanged', async () => {
  const root = prepared();
  const before = snapshot(root);
  const r = await interactive(root, ['', 'accept', 'maybe', '9', '1']);
  expect(r.exitCode).toBe(1);
  expect(r.shown).toContain('1. accept: ');
  expect(snapshot(root)).toEqual(before);
}, 30_000);

test('input that ends mid-review records nothing', async () => {
  const root = prepared();
  const before = snapshot(root);
  expect((await interactive(root, [''])).exitCode).toBe(1);
  expect(snapshot(root)).toEqual(before);
}, 30_000);

test('rows that are not met are shown before the first question', async () => {
  const root = prepared();
  writeFileSync(
    join(dir(root), 'fidelity.md'),
    report(root).replace('| C › S | met | test |', '| C › S | unmet | fails on empty input |'),
  );
  const r = await interactive(root, ['', '1', '1']);
  const row = r.shown.indexOf('cap / scenario / C › S: unmet — fails on empty input');
  expect(row).toBeGreaterThan(-1);
  expect(row).toBeLessThan(r.shown.indexOf('Your name'));
  expect(r.shown).not.toContain('Every row is met.');
}, 30_000);

test('when every row is met the review says so', async () => {
  const r = await interactive(prepared(), ['', '1']);
  expect(r.shown.indexOf('Every row is met.')).toBeLessThan(r.shown.indexOf('Your name'));
}, 30_000);

test.each(['accept', 'accept-deviation'] as const)('%s opens the fidelity gate for the reviewer', (decision) => {
  const root = prepared();
  review(root, { decision, reason: decision === 'accept' ? undefined : 'known gap' });
  const status = gate(root, 'fidelity');
  expect(status).toMatchObject({ ok: true, approval: { step: 'fidelity', by: 'test:reviewer' } });
  expect(readFileSync(join(dir(root), 'reviews/01/fidelity.md'), 'utf8')).toBe(report(root));
});

test.each(['correct', 'reopen'] as const)('%s records no fidelity approval', (decision) => {
  const root = prepared();
  review(root, { decision, reason: 'not yet' });
  expect(loadChange(root, 'c1').approvals.filter((a) => a.step === 'fidelity')).toEqual([]);
});

test('editing the report after an accepted review closes the fidelity gate', () => {
  const root = prepared();
  review(root);
  writeFileSync(join(dir(root), 'fidelity.md'), report(root).replace('| met | test |', '| met | other evidence |'));
  expect(gate(root, 'fidelity')).toEqual({ ok: false, reason: 'stale' });
});

test('with a stale plan the review is kept, no fidelity approval is recorded and the step is named', async () => {
  const root = prepared();
  writeFileSync(join(dir(root), 'design.md'), '# Design\nedited after approval\n');
  const r = await interactive(root, ['', '1']);
  expect(r.exitCode).toBe(0);
  expect(loadChange(root, 'c1').reviews).toHaveLength(1);
  expect(gate(root, 'fidelity').ok).toBe(false);
  expect(gate(root, 'archive').ok).toBe(false);
  expect(r.stdout).toContain('design');
}, 30_000);

test('plan approval, an accepting review and the archive approval are enough to archive', () => {
  const root = prepared();
  review(root);
  approveAs(root, 'c1', ['archive']);
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
});

// Reports limited to changed items (deltas-and-authoring task 5)

const CANON =
  '# T\n## Intent\nwhy\n## Domain Context\nd\n## Success Criteria\n' +
  '### Criterion: C\nIt SHALL work.\n#### Scenario: S\nWHEN a THEN b\n' +
  '### Criterion: D\nIt SHALL last.\n#### Scenario: S1\nWHEN c THEN d\n#### Scenario: S2\nWHEN e THEN f\n' +
  '## Validation\nv\n## Constraints\n### Constraint: A\nx\n### Constraint: B\ny\n';

/** A change `c1` on an existing capability `cap`, whose folder holds `delta.md` or `intent.md`. */
function onExisting(file: { delta: string } | { intent: string }) {
  const files = changeFiles('c1');
  delete files['openintend/changes/c1/intents/cap/intent.md'];
  const [name, text] = 'delta' in file ? ['delta.md', file.delta] : ['intent.md', file.intent];
  return project({
    ...files,
    'openintend/intents/cap/intent.md': CANON,
    'openintend/intents/cap/capability.yaml': 'risk: standard\n',
    [`openintend/changes/c1/intents/cap/${name}`]: text,
  });
}
const tableRows = (root: string) =>
  report(root)
    .split('\n')
    .filter((line) => line.startsWith('| cap |'));

test('a delta modifying one criterion reports that criterion and its scenarios only', () => {
  const root = onExisting({
    delta:
      '# Delta: cap\n\n## MODIFIED Criteria\n\n### Criterion: D\nIt SHALL last longer.\n' +
      '#### Scenario: S1\nWHEN c THEN d\n#### Scenario: S2\nWHEN e THEN f\n',
  });
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(tableRows(root)).toEqual([
    '| cap | criterion | D | not addressed |  |',
    '| cap | scenario | D › S1 | not addressed |  |',
    '| cap | scenario | D › S2 | not addressed |  |',
  ]);
});

test('a complete file differing from the canonical intent in one constraint reports one row', () => {
  const root = onExisting({ intent: CANON.replace('Constraint: B\ny\n', 'Constraint: B\nz\n') });
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(tableRows(root)).toEqual(['| cap | constraint | B | not addressed |  |']);
});

test('a new capability reports every row', () => {
  const root = project(changeFiles('c1', { intent: CANON }));
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(tableRows(root)).toHaveLength(7);
});

const REMOVE_B = '# Delta: cap\n\n## REMOVED Constraints\n\n### Constraint: B\nNo longer needed.\n';

test('a removal-only delta gives an empty report that can be reviewed and archived', () => {
  const root = onExisting({ delta: REMOVE_B });
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  const r = runFidelity({ cwd: root, change: 'c1' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('0 row(s)');
  expect(tableRows(root)).toEqual([]);
  expect(report(root)).toContain('- Completeness: 100');
  expect(report(root)).toContain('- Correctness: N/A (no scenarios)');
  writeFileSync(join(dir(root), 'fidelity.md'), report(root).replace('Implementation:', 'Implementation: commit 1'));
  const record = review(root);
  expect(record).toMatchObject({ decision: 'accept', completeness: 100, correctness: null, overall: null });
  expect(gate(root, 'fidelity').ok).toBe(true);
  approveAs(root, 'c1', ['archive']);
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(readFileSync(join(root, 'openintend/intents/cap/intent.md'), 'utf8')).toBe(
    CANON.replace('### Constraint: B\ny\n', ''),
  );
});

test('a removal-only complete file gives an empty report and can be reviewed and archived', () => {
  const root = onExisting({ intent: CANON.replace('### Constraint: B\ny\n', '') });
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(tableRows(root)).toEqual([]);
  writeFileSync(join(dir(root), 'fidelity.md'), report(root).replace('Implementation:', 'Implementation: commit 1'));
  expect(review(root)).toMatchObject({ correctness: null, overall: null });
  approveAs(root, 'c1', ['archive']);
  expect(runArchive({ cwd: root, change: 'c1' }).exitCode).toBe(0);
});

test('evidence entered for a changed row survives a re-run', () => {
  const root = onExisting({ delta: '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: E\nnew\n' });
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  writeFileSync(
    join(dir(root), 'fidelity.md'),
    report(root).replace('| constraint | E | not addressed |  |', '| constraint | E | met | test E |'),
  );
  expect(runFidelity({ cwd: root, change: 'c1' }).exitCode).toBe(0);
  expect(tableRows(root)).toEqual(['| cap | constraint | E | met | test E |']);
  expect(report(root)).toContain('- Completeness: 100');
});

test('a delta with an error is refused, pointing to validate, and writes no report', () => {
  const root = onExisting({ delta: '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: A\nagain\n' });
  const r = runFidelity({ cwd: root, change: 'c1' });
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe('"c1" has delta errors: run "openintend validate"');
  expect(existsSync(join(dir(root), 'fidelity.md'))).toBe(false);
});
