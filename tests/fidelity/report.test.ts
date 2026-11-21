import { expect, test } from 'vitest';
import { parseIntent } from '../../src/intent/parse.js';
import {
  mergeRows,
  newReport,
  parseReport,
  renderReport,
  rowsFromIntents,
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
