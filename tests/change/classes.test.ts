import { expect, test } from 'vitest';
import { mergedCapabilities } from '../../src/change/capabilities.js';
import { baselineIssues, classifyItems } from '../../src/change/classes.js';
import { loadChange } from '../../src/change/load.js';
import { parseSpec } from '../../src/intent/spec-file.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from '../helpers/project.js';

const C = 'openintend/changes/c1';

/** A canonical spec with two scenarios under `C` and the constraint check `A`. */
const CANON_SPEC =
  '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
  '#### Scenario: S\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n' +
  '#### Scenario: S2\n- WHEN b\n- THEN c\n- CHECK: `check-s2`\n' +
  '## Constraint Checks\n### Constraint: A\n- CHECK: `check-a`\n';

const modified = (scenarios: string, constraint = '') =>
  '# Spec delta: cap\n## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work better.\n' +
  scenarios +
  (constraint === '' ? '' : `## MODIFIED Constraint Checks\n### Constraint: A\n${constraint}`);

const S = '#### Scenario: S\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n';
const S2 = '#### Scenario: S2\n- WHEN b\n- THEN c\n- CHECK: `check-s2`\n';

/** A change on the canonical capability `cap` whose spec delta is `delta`. */
function onCanonical(delta: string, canonicalSpec = CANON_SPEC) {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({
    ...files,
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': canonicalSpec,
    [`${C}/specs/cap/delta.md`]: delta,
  });
  return mergedCapabilities(loadChange(root, 'c1'));
}

const brief = (items: ReturnType<typeof classifyItems>) =>
  items.map((i) => [i.kind, i.criterion, i.name, i.class, i.reason]);

test('without a canonical spec every item is new', () => {
  const items = classifyItems(mergedCapabilities(loadChange(project(flow2Files('c1')), 'c1')));
  expect(brief(items)).toEqual([
    ['scenario', 'C', 'S', 'new', null],
    ['constraint', null, 'A', 'new', null],
  ]);
  expect(items[0]).toMatchObject({ capability: 'cap', commands: ['check-s'] });
});

test('an unchanged item is a regression', () => {
  const items = classifyItems(onCanonical(modified(S + S2)));
  expect(brief(items)).toEqual([
    ['scenario', 'C', 'S', 'regression', null],
    ['scenario', 'C', 'S2', 'regression', null],
    ['constraint', null, 'A', 'regression', null],
  ]);
});

test('a changed CHECK line makes the scenario new', () => {
  const items = classifyItems(onCanonical(modified(S + S2.replace('check-s2', 'check-s3'))));
  expect(brief(items).map((i) => i[3])).toEqual(['regression', 'new', 'regression']);
});

test('a BASELINE line makes a changed item a baseline', () => {
  const delta = modified(
    S + S2.replace('check-s2', 'check-s3') + '- BASELINE: it already did this\n',
    '- CHECK: `check-b`\n- baseline:  shown by an older test \n',
  );
  expect(brief(classifyItems(onCanonical(delta)))).toEqual([
    ['scenario', 'C', 'S', 'regression', null],
    ['scenario', 'C', 'S2', 'baseline', 'it already did this'],
    ['constraint', null, 'A', 'baseline', 'shown by an older test'],
  ]);
});

test('a canonical BASELINE line keeps an unchanged item a regression', () => {
  const canonical = CANON_SPEC.replace('- CHECK: `check-s2`\n', '- CHECK: `check-s2`\n- BASELINE: adopted\n');
  const items = classifyItems(onCanonical(modified(S + S2 + '- BASELINE: adopted\n'), canonical));
  expect(items[1]).toMatchObject({ name: 'S2', class: 'regression' });
  // Left out, too: the line does not make the item differ.
  expect(classifyItems(onCanonical(modified(S + S2), canonical))[1]).toMatchObject({ class: 'regression' });
});

test('an old-format capability has no regressions', () => {
  const files = flow2Files('c1');
  const root = project({
    ...files,
    'openintend/intents/cap/intent.md': '# T\n## Intent\nwhy\n## Success Criteria\n### Criterion: C\nIt SHALL.\n',
    'openintend/intents/cap/spec.md': SPEC_OK,
  });
  expect(classifyItems(mergedCapabilities(loadChange(root, 'c1'))).map((i) => i.class)).toEqual(['new', 'new']);
});

test('baselineIssues: no reason, misplaced, repeated and on a regression, each with its line', () => {
  const spec = parseSpec(
    '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n- BASELINE: misplaced\n' + // 6
      '#### Scenario: S\n- WHEN b\n- THEN c\n- CHECK: `check-x`\n- BASELINE:\n' + // 11
      '#### Scenario: S2\n- WHEN b\n- THEN c\n- CHECK: `check-s3`\n- BASELINE: one\n- BASELINE: two\n' + // 16, 17
      '## Constraint Checks\n### Constraint: A\n- CHECK: `check-a`\n- BASELINE: claimed\n', // 21
  );
  const issues = baselineIssues(spec, parseSpec(CANON_SPEC));
  expect(issues.map((i) => [i.code, i.line])).toEqual([
    ['baseline-misplaced', 6],
    ['baseline-without-reason', 11],
    ['baseline-repeated', 17],
    ['baseline-on-regression', 21],
  ]);
  expect(issues.every((i) => i.level === 'error')).toBe(true);
  expect(issues[3].item).toEqual({ kind: 'constraint', criterion: null, name: 'A' });
  expect(baselineIssues(parseSpec(SPEC_OK), null)).toEqual([]);
});

test('item hash leaves BASELINE lines out', () => {
  const hashOf = (spec: string) => {
    const root = project(flow2Files('c1', { spec }));
    return classifyItems(mergedCapabilities(loadChange(root, 'c1'))).map((item) => item.hash);
  };
  const plain = hashOf(SPEC_OK);
  const withBaseline = hashOf(SPEC_OK.replace('- CHECK: `check-s`', '- BASELINE: it exists\n- CHECK: `check-s`'));
  const edited = hashOf(SPEC_OK.replace('- CHECK: `check-s`', '- CHECK: `check-s2`'));
  expect(plain).toHaveLength(2);
  expect(plain[0]).toMatch(/^[0-9a-f]{64}$/);
  expect(withBaseline).toEqual(plain);
  expect(edited[0]).not.toBe(plain[0]);
  expect(edited[1]).toBe(plain[1]);
});
