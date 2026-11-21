import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseIntent } from '../../src/intent/parse.js';
import { ELEMENTS, type Risk } from '../../src/intent/types.js';
import { requiredElements, validateIntent } from '../../src/intent/validate.js';

const read = (name: string) =>
  readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8');

const codes = (markdown: string, risk: Risk) =>
  validateIntent(parseIntent(markdown), risk).map((i) => i.code);

const LOW_OK = '# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n';

test('required elements by risk', () => {
  expect(requiredElements('low')).toEqual(['Intent', 'Constraints']);
  expect(requiredElements('standard')).toEqual([
    'Intent',
    'Domain Context',
    'Success Criteria',
    'Validation',
    'Constraints',
  ]);
  expect(requiredElements('high')).toEqual([...ELEMENTS]);
});

test('complete fixture is clean at high', () => {
  expect(validateIntent(parseIntent(read('complete.md')), 'high')).toEqual([]);
});

test('low risk needs only Intent and Constraints', () => {
  expect(codes(LOW_OK, 'low')).toEqual([]);
  expect(codes(LOW_OK, 'standard').filter((c) => c === 'missing-element')).toHaveLength(3);
});

test('high risk requires Ethical Considerations', () => {
  const withoutEthics = read('complete.md').split('## Ethical Considerations')[0];
  expect(codes(withoutEthics, 'standard')).toEqual([]);
  const issues = validateIntent(parseIntent(withoutEthics), 'high');
  expect(issues.map((i) => i.code)).toEqual(['missing-element']);
  expect(issues[0].message).toContain('Ethical Considerations');
});

test('missing title', () => {
  expect(codes('## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n', 'low')).toEqual([
    'missing-title',
  ]);
});

test('whitespace-only element is empty', () => {
  expect(codes('# T\n## Intent\n\n  \n## Constraints\n### Constraint: A\nx\n', 'low')).toEqual([
    'empty-element',
  ]);
});

test('comment-only element is empty', () => {
  expect(
    codes('# T\n## Intent\n<!-- fill\nin -->\n## Constraints\n### Constraint: A\nx\n', 'low'),
  ).toEqual(['empty-element']);
});

test('an element that is not required may be empty', () => {
  expect(codes(LOW_OK + '## Validation\n', 'low')).toEqual([]);
});

test('duplicate element', () => {
  expect(codes(LOW_OK + '## Intent\nagain\n', 'low')).toEqual(['duplicate-element']);
});

test('duplicate constraint names, ignoring case', () => {
  expect(codes(LOW_OK + '### Constraint: a\ny\n', 'low')).toEqual(['duplicate-item']);
});

test('duplicate criterion names', () => {
  const md =
    LOW_OK +
    '## Success Criteria\n### Criterion: C\nSHALL\n#### Scenario: S\nWHEN a THEN b\n' +
    '### Criterion: C\nSHALL\n#### Scenario: S\nWHEN a THEN b\n';
  expect(codes(md, 'low')).toEqual(['duplicate-item']);
});

test('constraints without items', () => {
  expect(codes('# T\n## Intent\nwhy\n## Constraints\njust prose\n', 'low')).toEqual([
    'no-constraint-items',
  ]);
});

const standard = (criteria: string) =>
  `# T\n## Intent\nwhy\n## Domain Context\nd\n## Success Criteria\n${criteria}## Validation\nv\n## Constraints\n### Constraint: A\nx\n`;

test('success criteria without items', () => {
  expect(codes(standard('prose only\n'), 'standard')).toEqual(['no-criterion-items']);
});

test('criterion without scenario at standard', () => {
  const md = standard('### Criterion: C\nIt SHALL work.\n');
  const issues = validateIntent(parseIntent(md), 'standard');
  expect(issues.map((i) => i.code)).toEqual(['criterion-without-scenario']);
  expect(issues[0].message).toContain('C');
  expect(issues[0].line).toBe(7);
});

test('criterion without scenario is fine at low', () => {
  expect(codes(standard('### Criterion: C\nIt SHALL work.\n'), 'low')).toEqual([]);
});

test('scenario without WHEN and THEN', () => {
  const md = standard('### Criterion: C\nIt SHALL work.\n#### Scenario: S\n- it works whenever\n');
  expect(codes(md, 'standard')).toEqual(['scenario-not-testable']);
});

test('scenario keywords are case-insensitive', () => {
  const md = standard('### Criterion: C\nIt SHALL work.\n#### Scenario: S\n- when a\n- then b\n');
  expect(codes(md, 'standard')).toEqual([]);
});

test('three-hash scenario is an error, not silence', () => {
  const md = '# T\n## Success Criteria\n### Criterion: A\nSHALL\n### Scenario: B\n- WHEN x THEN y\n';
  const issues = validateIntent(parseIntent(md), 'low').filter(
    (i) => i.code === 'mislevelled-heading',
  );
  expect(issues).toHaveLength(1);
  expect(issues[0].level).toBe('error');
  expect(issues[0].line).toBe(5);
});

test('criterion that is not normative is a warning', () => {
  const md = standard('### Criterion: C\nIt works.\n#### Scenario: S\nWHEN a THEN b\n');
  const issues = validateIntent(parseIntent(md), 'standard');
  expect(issues).toMatchObject([{ level: 'warning', code: 'criterion-not-normative' }]);
});

test('unknown second-level heading is a warning', () => {
  const issues = validateIntent(parseIntent(LOW_OK + '## Notes\nn\n'), 'low');
  expect(issues).toMatchObject([{ level: 'warning', code: 'unknown-heading', line: 7 }]);
});

test('ordinary sub-headings are not reported', () => {
  expect(codes('# T\n## Intent\n### Background\nwhy\n## Constraints\n### Constraint: A\nx\n', 'low')).toEqual([]);
});

test('issues are sorted by line', () => {
  const md = '# T\n## Notes\nn\n## Intent\nwhy\n## Constraints\nprose\n';
  expect(validateIntent(parseIntent(md), 'low').map((i) => i.line)).toEqual([2, 6]);
});
