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

const range = (x: { line: number; endLine: number } | undefined) => x && [x.line, x.endLine];

const three = [
  '# T', //                       1
  '', //                          2
  '## Success Criteria', //       3
  '', //                          4
  '### Criterion: A', //          5
  'The system SHALL a.', //       6
  '', //                          7
  '### Criterion: B', //          8
  'The system SHALL b.', //       9
  '', //                          10
  '#### Scenario: B1', //         11
  '- WHEN b THEN b', //           12
  '', //                          13
  '', //                          14
  '### Criterion: C', //          15
  'The system SHALL c.', //       16
  '', //                          17
  '#### Scenario: C1', //         18
  '- WHEN c THEN c', //           19
  '', //                          20
  '## Constraints', //            21
  '### Constraint: X', //         22
  'x', //                         23
  '### Constraint: Y', //         24
  'y', //                         25
  '', //                          26
  '### Constraint: Z', //         27
  'z', //                         28
  '', //                          29
].join('\n');

test('end lines for the first, middle and last item of an element', () => {
  const d = parseIntent(three);
  expect(d.criteria.map(range)).toEqual([
    [5, 6],
    [8, 12],
    [15, 19],
  ]);
  expect(d.criteria[1].scenarios.map(range)).toEqual([[11, 12]]);
  expect(d.criteria[2].scenarios.map(range)).toEqual([[18, 19]]);
  expect(d.constraints.map(range)).toEqual([
    [22, 23],
    [24, 25],
    [27, 28],
  ]);
  expect(range(d.elements['Success Criteria'])).toEqual([3, 19]);
  expect(range(d.elements.Constraints)).toEqual([21, 28]);
});

test('end lines in the sample fixture', () => {
  expect(range(doc.elements.Intent)).toEqual([3, 4]);
  expect(range(doc.elements['Success Criteria'])).toEqual([9, 29]);
  expect(doc.criteria.map(range)).toEqual([
    [11, 22],
    [24, 29],
  ]);
  expect(doc.criteria[0].scenarios.map(range)).toEqual([
    [14, 17],
    [19, 22],
  ]);
  expect(range(doc.elements.Validation)).toEqual([31, 42]);
  expect(doc.constraints.map(range)).toEqual([
    [46, 47],
    [49, 50],
  ]);
  expect(range(doc.elements['Ethical Considerations'])).toEqual([52, 53]);
});

test('an item followed by a fenced block containing headings ends at the fence', () => {
  const d = parseIntent(
    [
      '# T', //                     1
      '## Success Criteria', //     2
      '### Criterion: A', //        3
      'The system SHALL a.', //     4
      '', //                        5
      '```markdown', //             6
      '## Constraints', //          7
      '### Criterion: fake', //     8
      '#### Scenario: fake', //     9
      '```', //                     10
      '', //                        11
      '## Constraints', //          12
      '### Constraint: X', //       13
      'x', //                       14
      '~~~', //                     15
      '### Constraint: fake', //    16
      '~~~', //                     17
    ].join('\n'),
  );
  expect(d.criteria.map(range)).toEqual([[3, 10]]);
  expect(range(d.elements['Success Criteria'])).toEqual([2, 10]);
  expect(d.constraints.map(range)).toEqual([[13, 17]]);
  expect(range(d.elements.Constraints)).toEqual([12, 17]);
});

test('end lines in a file without a trailing newline', () => {
  const d = parseIntent('# T\n## Constraints\n### Constraint: A\na\n### Constraint: B\nb');
  expect(d.constraints.map(range)).toEqual([
    [3, 4],
    [5, 6],
  ]);
  expect(range(d.elements.Constraints)).toEqual([2, 6]);
});

test('an item with only a heading ends on its heading line', () => {
  const d = parseIntent('# T\n## Constraints\n### Constraint: A\n\n### Constraint: B\n');
  expect(d.constraints.map(range)).toEqual([
    [3, 3],
    [5, 5],
  ]);
});

test('end lines with CRLF line endings', () => {
  const d = parseIntent(three.replace(/\n/g, '\r\n'));
  expect(d.criteria.map(range)).toEqual([
    [5, 6],
    [8, 12],
    [15, 19],
  ]);
  expect(d.constraints.map(range)).toEqual([
    [22, 23],
    [24, 25],
    [27, 28],
  ]);
  expect(range(d.elements.Constraints)).toEqual([21, 28]);
});

// A closing fence has nothing after the fence characters but spaces or tabs.
const nestedFence = (outer: string, inner: string) =>
  parseIntent(
    [
      '# Cap', //                                  1
      '## Validation', //                          2
      'A delta looks like this:', //               3
      outer, //                                    4
      '# Delta: cap', //                           5
      inner, //                                    6
      '## Constraints', //                         7
      outer, //                                    8
      '', //                                       9
      '## Constraints', //                         10
      '### Constraint: A', //                      11
      'x', //                                      12
    ].join('\n'),
  );

test('a fence line with an info string does not close an open backtick fence', () => {
  const doc = nestedFence('```', '```markdown');
  expect(doc.duplicateElements).toEqual([]);
  expect(doc.elements.Constraints?.line).toBe(10);
  expect(doc.constraints.map((c) => c.name)).toEqual(['A']);
  expect(doc.elements.Validation?.body).toContain('```markdown\n## Constraints\n```');
});

test('a fence line with an info string does not close an open tilde fence', () => {
  const doc = nestedFence('~~~', '~~~text');
  expect(doc.duplicateElements).toEqual([]);
  expect(doc.elements.Constraints?.line).toBe(10);
  expect(doc.constraints.map((c) => c.name)).toEqual(['A']);
});

test('a closing fence may carry trailing spaces and tabs', () => {
  const doc = parseIntent(
    '# Cap\n## Validation\n```\n## Intent\n``` \t\n## Constraints\n### Constraint: A\nx\n',
  );
  expect(doc.elements.Intent).toBeUndefined();
  expect(doc.constraints.map((c) => c.name)).toEqual(['A']);
});
