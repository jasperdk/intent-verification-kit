import { expect, test } from 'vitest';
import { coverageRefusals, uncoveredItems } from '../../src/change/coverage.js';
import { loadChange } from '../../src/change/load.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from '../helpers/project.js';

const C = 'openintend/changes/c1';
const CANONICAL = { 'openintend/intents/cap/intent.md': INTENT_OK, 'openintend/intents/cap/spec.md': SPEC_OK };

/** A change on the existing capability `cap`: an intent delta and, when given, a spec file. */
function onExisting(delta: string | null, spec: Record<string, string> = {}): string {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  return project({
    ...files,
    ...(delta === null ? {} : { [`${C}/intents/cap/delta.md`]: delta }),
    ...Object.fromEntries(Object.entries(spec).map(([name, text]) => [`${C}/specs/cap/${name}`, text])),
    ...CANONICAL,
  });
}

const uncovered = (root: string) => uncoveredItems(loadChange(root, 'c1'));

const MODIFIED_O = '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n';
const criterion = (operation: string, name: string, serves: string) =>
  `# Spec delta: cap\n## ${operation} Criteria\n### Criterion: ${name}\nServes: ${serves}\nIt SHALL work.\n` +
  '#### Scenario: T\n- WHEN d\n- THEN e\n- CHECK: `check-t`\n';

test('a new capability whose spec serves every outcome and checks every constraint is covered', () => {
  expect(uncovered(project(flow2Files('c1')))).toEqual([]);
});

test('a new capability without a spec: every outcome and constraint is uncovered', () => {
  expect(uncovered(project(flow2Files('c1', { spec: null })))).toEqual([
    { capability: 'cap', kind: 'outcome', name: 'O' },
    { capability: 'cap', kind: 'constraint', name: 'A' },
  ]);
});

test('a new capability whose spec has no constraint check for a constraint', () => {
  const spec = SPEC_OK.slice(0, SPEC_OK.indexOf('## Constraint Checks'));
  expect(uncovered(project(flow2Files('c1', { spec })))).toEqual([{ capability: 'cap', kind: 'constraint', name: 'A' }]);
});

test('a modified outcome served only by the canonical spec is uncovered', () => {
  expect(uncovered(onExisting(MODIFIED_O))).toEqual([{ capability: 'cap', kind: 'outcome', name: 'O' }]);
});

test('a modified outcome is covered by a criterion the spec delta modifies', () => {
  expect(uncovered(onExisting(MODIFIED_O, { 'delta.md': criterion('MODIFIED', 'C', 'O') }))).toEqual([]);
});

test('a modified outcome is covered by a criterion the spec delta adds, names compared without case', () => {
  expect(uncovered(onExisting(MODIFIED_O, { 'delta.md': criterion('ADDED', 'D', 'o') }))).toEqual([]);
});

test('a spec delta that adds a criterion for another outcome does not cover the modified one', () => {
  const delta = '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n## ADDED Outcomes\n### Outcome: P\nMore.\n';
  expect(uncovered(onExisting(delta, { 'delta.md': criterion('ADDED', 'D', 'P') }))).toEqual([
    { capability: 'cap', kind: 'outcome', name: 'O' },
  ]);
});

test('a complete spec.md in the change covers what its criteria serve', () => {
  expect(uncovered(onExisting(MODIFIED_O, { 'spec.md': SPEC_OK }))).toEqual([]);
});

test('an added constraint needs a constraint check in the change', () => {
  const delta = '# Delta: cap\n## ADDED Constraints\n### Constraint: B\nA limit.\n';
  expect(uncovered(onExisting(delta, { 'delta.md': criterion('ADDED', 'D', 'O') }))).toEqual([
    { capability: 'cap', kind: 'constraint', name: 'B' },
  ]);
  const checked = '# Spec delta: cap\n## ADDED Constraint Checks\n### Constraint: B\n- CHECK: `check-b`\n';
  expect(uncovered(onExisting(delta, { 'delta.md': checked }))).toEqual([]);
});

test('a changed constraint is also covered by a criterion of the change that serves it', () => {
  const delta = '# Delta: cap\n## MODIFIED Constraints\n### Constraint: A\nA tighter limit.\n';
  expect(uncovered(onExisting(delta, { 'delta.md': criterion('ADDED', 'D', 'A') }))).toEqual([]);
});

test('a modified constraint checked only by the canonical spec is uncovered', () => {
  const delta = '# Delta: cap\n## MODIFIED Constraints\n### Constraint: A\nA tighter limit.\n';
  expect(uncovered(onExisting(delta))).toEqual([{ capability: 'cap', kind: 'constraint', name: 'A' }]);
});

test('a removed outcome and a replaced element are not changed items', () => {
  const delta =
    '# Delta: cap\n## REMOVED Outcomes\n### Outcome: O\nNo longer wanted.\n## REPLACED Intent\nAnother why.\n';
  expect(uncovered(onExisting(delta))).toEqual([]);
});

test('a change that only changes the spec has no changed item', () => {
  expect(uncovered(onExisting(null, { 'delta.md': criterion('ADDED', 'D', 'O') }))).toEqual([]);
});

test('the refusals name capability, kind and item, and where the spec belongs', () => {
  const root = onExisting(MODIFIED_O);
  expect(coverageRefusals(loadChange(root, 'c1'))).toEqual([
    `cap: outcome "O" is changed by c1 but no criterion of the change's own spec serves it: ` +
      `add or modify one in ${C}/specs/cap/delta.md (or a complete spec.md)`,
  ]);
  const constraint = onExisting('# Delta: cap\n## ADDED Constraints\n### Constraint: B\nA limit.\n');
  expect(coverageRefusals(loadChange(constraint, 'c1'))).toEqual([
    `cap: constraint "B" is changed by c1 but the change's own spec has no criterion that serves it and no constraint check for it: ` +
      `add or modify one in ${C}/specs/cap/delta.md (or a complete spec.md)`,
  ]);
});

test('for a new capability the refusal points at spec.md', () => {
  const root = project(flow2Files('c1', { spec: null }));
  expect(coverageRefusals(loadChange(root, 'c1'))[0]).toBe(
    `cap: outcome "O" is changed by c1 but no criterion of the change's own spec serves it: write ${C}/specs/cap/spec.md`,
  );
});

test('a comma name served as the intent writes it is covered', () => {
  const delta = '# Delta: cap\n## ADDED Outcomes\n### Outcome: A loop ends, and is recorded\nTrue.\n';
  expect(uncovered(onExisting(delta, { 'delta.md': criterion('ADDED', 'D', 'O, a loop ends ,and is recorded') }))).toEqual([]);
  expect(uncovered(onExisting(delta, { 'delta.md': criterion('ADDED', 'D', 'A loop ends') }))).toEqual([
    { capability: 'cap', kind: 'outcome', name: 'A loop ends, and is recorded' },
  ]);
});
