import { expect, test } from 'vitest';
import { parseIntent } from '../../src/intent/parse.js';
import {
  changedRows,
  mergeRows,
  newReport,
  parseReport,
  renderReport,
  rowsFromIntents,
  sameText,
  scoreRows,
  type Row,
} from '../../src/fidelity/report.js';
import { LOW_OK } from '../helpers/project.js';

const INTENT =
  '# T\n## Intent\nwhy\n## Success Criteria\n' +
  '### Criterion: First\nSHALL\n#### Scenario: A\nWHEN x THEN y\n#### Scenario: B\nWHEN x THEN y\n' +
  '### Criterion: Second\nSHALL\n#### Scenario: A\nWHEN x THEN y\n' +
  '## Constraints\n### Constraint: Fast | cheap\nx\n## Ethical Considerations\nBe kind.\n';
const rows = () => rowsFromIntents([{ capability: 'cap', doc: parseIntent(INTENT) }]);

test('one row per criterion, scenario, constraint and ethical element', () => {
  expect(rows().map((r) => `${r.kind}:${r.item}`)).toEqual([
    'criterion:First',
    'scenario:First › A',
    'scenario:First › B',
    'criterion:Second',
    'scenario:Second › A',
    'constraint:Fast | cheap',
    'ethical:Ethical Considerations',
  ]);
  expect(rows().every((r) => r.status === 'not addressed' && r.evidence === '' && r.capability === 'cap')).toBe(true);
});

test('no ethical row when the element is absent', () => {
  const r = rowsFromIntents([{ capability: 'cap', doc: parseIntent(LOW_OK) }]);
  expect(r.map((x) => x.kind)).toEqual(['constraint']);
});

test('scores: completeness counts addressed rows, correctness counts met scenarios with evidence', () => {
  const r = rows();
  expect(scoreRows(r)).toEqual({ completeness: 0, correctness: 0 });
  r[0].status = 'met';
  r[1].status = 'met';
  r[1].evidence = 'test A';
  r[2].status = 'met'; // met but no evidence: not correct
  r[4].status = 'unmet';
  expect(scoreRows(r)).toEqual({ completeness: 57, correctness: 33 });
});

test('no scenarios: correctness is null', () => {
  const r = rowsFromIntents([{ capability: 'cap', doc: parseIntent(LOW_OK) }]);
  r[0].status = 'met';
  expect(scoreRows(r)).toEqual({ completeness: 100, correctness: null });
});

test('merge keeps entered evidence, drops removed rows, adds new ones as not addressed', () => {
  const existing: Row[] = rows().map((r) => ({ ...r, status: 'met', evidence: `ev ${r.item}` }));
  const fresh = rows().filter((r) => r.item !== 'Second › A');
  fresh.push({ capability: 'cap', kind: 'criterion', item: 'Third', status: 'not addressed', evidence: '' });
  const merged = mergeRows(fresh, existing);
  expect(merged.find((r) => r.item === 'First')).toMatchObject({ status: 'met', evidence: 'ev First' });
  expect(merged.find((r) => r.item === 'Second › A')).toBeUndefined();
  expect(merged.find((r) => r.item === 'Third')).toMatchObject({ status: 'not addressed', evidence: '' });
});

test('render and parse round-trip, including pipes in names and evidence', () => {
  const report = newReport('c1', rows());
  report.implementation = 'commit abc123';
  report.rows[5].status = 'partial';
  report.rows[5].evidence = 'see a | b';
  const text = renderReport(report);
  expect(parseReport(text)).toEqual(report);
  expect(renderReport(parseReport(text))).toBe(text);
});

test('a new report says it is not reviewed and shows N/A without scenarios', () => {
  const text = renderReport(newReport('c1', rowsFromIntents([{ capability: 'cap', doc: parseIntent(LOW_OK) }])));
  expect(text).toContain('Implementation:');
  expect(text).toContain('- Correctness: N/A (no scenarios)');
  expect(text).toContain('## Review\n\nNot reviewed.');
});

test('an unknown status in a hand-edited report is treated as not addressed', () => {
  const text = renderReport(newReport('c1', rows())).replace('| not addressed |', '| done! |');
  expect(parseReport(text).rows[0].status).toBe('not addressed');
});

// Changed items (deltas-and-authoring task 5)

const doc = parseIntent;
const items = (rows: Row[]) => rows.map((r) => `${r.kind}:${r.item}`);
/** An intent with `n` criteria, each with two scenarios, two constraints and an ethical element. */
function big(n = 10, edit: (text: string) => string = (t) => t): string {
  const criteria = Array.from(
    { length: n },
    (_, i) =>
      `### Criterion: C${i + 1}\nThe system SHALL do ${i + 1}.\n` +
      `#### Scenario: S1\nWHEN a${i + 1} THEN b\n#### Scenario: S2\nWHEN c${i + 1} THEN d\n`,
  ).join('');
  return edit(
    '# T\n## Intent\nwhy\n## Domain Context\nd\n## Success Criteria\n' +
      criteria +
      '## Validation\nv\n## Constraints\n### Constraint: A\nx\n### Constraint: B\ny\n' +
      '## Ethical Considerations\nBe kind.\n',
  );
}

test('sameText ignores trailing whitespace and blank lines', () => {
  expect(sameText('a  \n\nb', 'a\nb')).toBe(true);
  expect(sameText('a\n\n\nb\n\n', 'a \nb')).toBe(true);
  expect(sameText('a\nb', 'a\nc')).toBe(false);
  expect(sameText(' a', 'a')).toBe(false);
});

test('no canonical intent: every row, as before', () => {
  expect(changedRows('cap', null, doc(INTENT))).toEqual(rowsFromIntents([{ capability: 'cap', doc: doc(INTENT) }]));
});

test('identical intents report nothing', () => {
  expect(changedRows('cap', doc(big()), doc(big()))).toEqual([]);
});

test('whitespace-only differences report nothing', () => {
  const spaced = big(10, (t) => t.replaceAll('\n', '  \n\n'));
  expect(changedRows('cap', doc(big()), doc(spaced))).toEqual([]);
});

test('a criterion whose statement changed brings all its scenarios, changed or not', () => {
  const merged = big(10, (t) => t.replace('do 3.', 'do three.'));
  const rows = changedRows('cap', doc(big()), doc(merged));
  expect(items(rows)).toEqual(['criterion:C3', 'scenario:C3 › S1', 'scenario:C3 › S2']);
  expect(rows.every((r) => r.capability === 'cap' && r.status === 'not addressed' && r.evidence === '')).toBe(true);
});

test('a scenario whose text changed, statement unchanged, reports that scenario only', () => {
  const merged = big(10, (t) => t.replace('WHEN c4 THEN d', 'WHEN c4 THEN e'));
  expect(items(changedRows('cap', doc(big()), doc(merged)))).toEqual(['scenario:C4 › S2']);
});

test('a scenario added to an unchanged criterion reports the criterion and the new scenario', () => {
  const merged = big(10, (t) => t.replace('WHEN c5 THEN d\n', 'WHEN c5 THEN d\n#### Scenario: S3\nWHEN e THEN f\n'));
  expect(items(changedRows('cap', doc(big()), doc(merged)))).toEqual(['criterion:C5', 'scenario:C5 › S3']);
});

test('a new criterion reports itself and its scenarios', () => {
  const merged = big(10, (t) => t.replace('## Validation', '### Criterion: New\nSHALL\n#### Scenario: N\nWHEN x THEN y\n## Validation'));
  expect(items(changedRows('cap', doc(big()), doc(merged)))).toEqual(['criterion:New', 'scenario:New › N']);
});

test('a changed constraint is one row; an added constraint is one row', () => {
  expect(items(changedRows('cap', doc(big()), doc(big(10, (t) => t.replace('Constraint: B\ny\n', 'Constraint: B\nz\n')))))).toEqual(['constraint:B']);
  const added = big(10, (t) => t.replace('### Constraint: B', '### Constraint: Z\nnew\n### Constraint: B'));
  expect(items(changedRows('cap', doc(big()), doc(added)))).toEqual(['constraint:Z']);
});

test('changed ethical text is one ethical row', () => {
  const merged = big(10, (t) => t.replace('Be kind.', 'Be very kind.'));
  expect(items(changedRows('cap', doc(big()), doc(merged)))).toEqual(['ethical:Ethical Considerations']);
});

test('removed items have no row', () => {
  const removed = big(10, (t) =>
    t.replace(/### Criterion: C2\n[^#]*#### Scenario: S1\n[^#]*#### Scenario: S2\n[^#]*/, '').replace('### Constraint: B\ny\n', ''),
  );
  expect(doc(removed).criteria).toHaveLength(9);
  expect(changedRows('cap', doc(big()), doc(removed))).toEqual([]);
});

test('replacing Intent, Domain Context or Validation reports nothing', () => {
  const merged = big(10, (t) => t.replace('why', 'because').replace('\nd\n', '\nctx\n').replace('\nv\n', '\nw\n'));
  expect(changedRows('cap', doc(big()), doc(merged))).toEqual([]);
});

test('names match case-insensitively and reordering reports nothing', () => {
  const renamed = big(10, (t) => t.replace('Criterion: C1\n', 'Criterion: c1\n').replace('Scenario: S1\nWHEN a1', 'Scenario: s1\nWHEN a1'));
  expect(changedRows('cap', doc(big()), doc(renamed))).toEqual([]);
  const reordered = big(10, (t) => t.replace('### Constraint: A\nx\n### Constraint: B\ny\n', '### Constraint: B\ny\n### Constraint: A\nx\n'));
  expect(changedRows('cap', doc(big()), doc(reordered))).toEqual([]);
});
