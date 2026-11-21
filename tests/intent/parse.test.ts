import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseIntent } from '../../src/intent/parse.js';
import { ELEMENTS } from '../../src/intent/types.js';

const read = (name: string) =>
  readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8');

const doc = parseIntent(read('complete.md'));

test('title and six elements', () => {
  expect(doc.title).toBe('Sample');
  expect(Object.keys(doc.elements)).toEqual([...ELEMENTS]);
});

test('element body is trimmed text', () => {
  expect(doc.elements.Intent?.body).toBe('Why this exists.');
  expect(doc.elements.Intent?.line).toBe(3);
});

test('criteria carry their scenarios', () => {
  expect(doc.criteria.map((c) => c.name)).toEqual(['First', 'Second']);
  expect(doc.criteria[0].scenarios.map((s) => s.name)).toEqual(['Happy path', 'Failure']);
  expect(doc.criteria[0].body).toBe('The system SHALL do the first thing.');
  expect(doc.criteria[0].scenarios[1].body).toContain('THEN an error is shown');
});

test('constraints are itemised', () => {
  expect(doc.constraints.map((c) => c.name)).toEqual(['Node 20', 'No network']);
  expect(doc.constraints[0].body).toBe('Runs on Node 20 or later.');
});

test('headings in code fences are ignored', () => {
  expect(doc.criteria.some((c) => c.name === 'fake')).toBe(false);
  expect(doc.duplicateElements).toEqual([]);
  expect(doc.otherHeadings).toEqual([]);
  expect(doc.elements.Validation?.body).toContain('### Criterion: fake');
});

test('CRLF, case and trailing space are tolerated', () => {
  const d = parseIntent(
    '# T\r\n\r\n## intent \r\nwhy\r\n## CONSTRAINTS\r\n### Constraint: A\r\nx\r\n',
  );
  expect(d.elements.Intent?.body).toBe('why');
  expect(d.constraints[0].name).toBe('A');
  expect(d.constraints[0].body).toBe('x');
});

test('duplicate element is recorded', () => {
  expect(parseIntent('# T\n## Intent\na\n## Intent\nb\n').duplicateElements).toEqual(['Intent']);
});

test('mis-levelled scenario lands in otherHeadings', () => {
  const d = parseIntent(
    '# T\n## Success Criteria\n### Criterion: A\nSHALL\n### Scenario: B\n- WHEN x THEN y\n',
  );
  expect(d.criteria[0].scenarios).toEqual([]);
  expect(d.otherHeadings).toContainEqual({ level: 3, text: 'Scenario: B', line: 5 });
});

test('a criterion outside Success Criteria is not an item', () => {
  const d = parseIntent('# T\n## Intent\n### Criterion: A\nx\n');
  expect(d.criteria).toEqual([]);
  expect(d.otherHeadings).toContainEqual({ level: 3, text: 'Criterion: A', line: 3 });
});

test('unknown second-level heading is recorded', () => {
  const d = parseIntent('# T\n## Intent\na\n## Notes\nb\n');
  expect(d.otherHeadings).toEqual([{ level: 2, text: 'Notes', line: 4 }]);
  expect(d.elements.Intent?.body).toBe('a');
});

test('empty input', () => {
  expect(parseIntent('')).toMatchObject({ title: null, criteria: [], constraints: [] });
});
