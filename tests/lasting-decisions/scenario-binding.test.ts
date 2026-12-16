// runner-and-scenario-gaps: an acceptance made on an unchecked scenario is bound to the
// scenario's own words and the statement of its criterion, not to the criterion's other
// scenarios, where the change does not name that criterion. Acceptances recorded before
// keep the binding to the whole criterion.
//
// Validation refuses a scenario without a command, so no verified change has an unchecked
// scenario row today and `ivk accept` cannot record one. These tests mark the row unchecked
// in the rows the binding is computed from, and compare bindings as the `accept` gate does.
import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { acceptanceBinding, changedSinceAcceptance, earlierRowBinding, type Binding } from '../../src/change/binding.js';
import { reviewRows } from '../../src/change/gates.js';
import { loadChange } from '../../src/change/load.js';
import { project, write } from '../helpers/project.js';
import { canonicalOf, deltaChange, read, SPEC_FILE } from './setup.js';

/** Criterion `K` with two scenarios; `S1` is the one read by a person. */
const K =
  '### Criterion: K\nServes: O\nIt SHALL keep.\n' +
  '#### Scenario: S1\n- GIVEN one\n- WHEN two\n- THEN three\n- CHECK: `check-s1`\n' +
  '#### Scenario: S2\n- GIVEN four\n- WHEN five\n- THEN six\n- CHECK: `check-k`';

/** The canonical files of `cap`, with `K` after criterion `C`. */
const canonical = () => {
  const files = canonicalOf('cap');
  files[SPEC_FILE] = files[SPEC_FILE].replace('## Constraint Checks', `${K}\n## Constraint Checks`);
  return files;
};

const INTENT_DELTA = '## ADDED Constraints\n### Constraint: B\nIt is small.\n';
/** `g`: adds constraint `B` with a check; it names nothing of `K`. */
const G = deltaChange('g', { intent: INTENT_DELTA, spec: '## ADDED Constraint Checks\n### Constraint: B\n- CHECK: `check-b`\n' });

/** The rows of `g` with the named scenarios unchecked. */
const rowsOf = (root: string, unchecked: string[]) =>
  reviewRows(loadChange(root, 'g')).map((row) => (row.kind === 'scenario' && unchecked.includes(row.item) ? { ...row, status: 'unchecked' as const } : row));
/** What an acceptance recorded now on `g` is made on, with `S1` unchecked. */
const accepted = (root: string): Binding => acceptanceBinding(loadChange(root, 'g'), rowsOf(root, ['S1']));
/** What the `accept` gate finds changed since `then`, with these scenarios unchecked now. */
const changed = (root: string, then: Binding, unchecked = ['S1']) => {
  const change = loadChange(root, 'g');
  const rows = rowsOf(root, unchecked);
  return changedSinceAcceptance(then, acceptanceBinding(change, rows), earlierRowBinding(change, rows));
};
/** Edit a file as another archive, or the agent, would leave it. */
const move = (root: string, file: string, from: string, to: string) => {
  const text = read(root, file);
  expect(text).toContain(from);
  write(root, { [file]: text.replace(from, to) });
};
const S1_KEY = 'unchecked: cap: Scenario "S1"';

test('a sibling scenario is edited', () => {
  const root = project({ ...canonical(), ...G });
  const then = accepted(root);
  expect(Object.keys(then)).toContain(S1_KEY);
  move(root, SPEC_FILE, '- GIVEN four', '- GIVEN four and a half');
  expect(changed(root, then)).toEqual([]);
});

test('a sibling scenario the change names is edited', () => {
  // In the change's own spec delta.
  const own = deltaChange('g', {
    intent: INTENT_DELTA,
    spec: `## ADDED Criteria\n${K.replace('Criterion: K', 'Criterion: K2').replace('Serves: O', 'Serves: B').replace(/S([12])\b/g, 'T$1')}\n`,
  });
  const one = project({ ...canonical(), ...own });
  const rows = (root: string) =>
    reviewRows(loadChange(root, 'g')).map((row) => (row.kind === 'scenario' && row.item === 'T1' ? { ...row, status: 'unchecked' as const } : row));
  const then = acceptanceBinding(loadChange(one, 'g'), rows(one));
  move(one, 'ivk/changes/g/specs/cap/delta.md', '- GIVEN four', '- GIVEN four and a half');
  const change = loadChange(one, 'g');
  expect(changedSinceAcceptance(then, acceptanceBinding(change, rows(one)), earlierRowBinding(change, rows(one)))).toEqual([
    "the change's own files changed",
  ]);

  // Under a criterion the change modifies, edited by another archive.
  const two = project({ ...canonical(), ...deltaChange('g', { intent: INTENT_DELTA, spec: `## MODIFIED Criteria\n${K}\n` }) });
  const before = accepted(two);
  move(two, SPEC_FILE, '- GIVEN four', '- GIVEN four and a half');
  expect(changed(two, before)).toEqual(['cap: Criterion "K" altered by another archive']);
});

test('the unchecked scenario or its criterion is edited', () => {
  const one = project({ ...canonical(), ...G });
  const then = accepted(one);
  move(one, SPEC_FILE, '- GIVEN one', '- GIVEN one and a half');
  expect(changed(one, then)).toEqual(['unchecked row cap: Scenario "S1" reworded']);

  const two = project({ ...canonical(), ...G });
  const before = accepted(two);
  move(two, SPEC_FILE, 'It SHALL keep.', 'It SHALL keep everything.');
  expect(changed(two, before)).toEqual(['unchecked row cap: Scenario "S1" reworded']);
});

test('a sibling becomes unchecked', () => {
  const root = project({ ...canonical(), ...G });
  const then = accepted(root);
  expect(changed(root, then, ['S1', 'S2'])).toEqual(['unchecked row cap: Scenario "S2" is new']);
});

test('an acceptance recorded before the narrowing', () => {
  /** The acceptance as recorded before: the row of `S1` bound to the whole criterion `K`. */
  const earlier = (root: string): Binding => ({
    ...accepted(root),
    [S1_KEY]: createHash('sha256').update(JSON.stringify([[[K]]])).digest('hex'),
  });
  // Nothing changed: it stands.
  const one = project({ ...canonical(), ...G });
  expect(changed(one, earlier(one))).toEqual([]);

  // Another archive edits a sibling: it ends, as it did.
  const two = project({ ...canonical(), ...G });
  const then = earlier(two);
  move(two, SPEC_FILE, '- GIVEN four', '- GIVEN four and a half');
  expect(changed(two, then)).toEqual(['unchecked row cap: Scenario "S1" reworded']);
});
