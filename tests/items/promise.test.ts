// item-states (#494): what never counts as drastic is decided by the tool, and nobody is asked about it.
import { expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runStatus } from '../../src/commands/status.js';
import { itemPlans } from '../../src/items/change.js';
import { project } from '../helpers/project.js';
import { canonical, change, INTENT, intentDelta, specDelta, summary } from './fixture.js';

const itemsLine = (root: string) =>
  runStatus({ cwd: root, change: 'c1' })
    .stdout.split('\n')
    .find((l) => l.startsWith('Items:')) ?? '';

test('a rename, whitespace and a changed check keep the promise', () => {
  const root = project({
    ...canonical(),
    ...change('c1', {
      intent: intentDelta(
        '## MODIFIED Outcomes\n\n### Outcome: First renamed\nId: O1\nThe first   thing\nholds.\n',
        '## MODIFIED Constraints\n\n### Constraint: Limit\nStay within\n  the limit.\n',
      ),
      spec: specDelta(
        '## MODIFIED Criteria\n\n### Criterion: First works\nServes: O1\nIt SHALL do the first.\n\n#### Scenario: S1\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-1-renamed`\n',
      ),
    }),
  });
  const text = summary(root);
  expect(text).not.toMatch(/Revises/);
  expect(text).not.toMatch(/Supersedes outcome|Supersedes constraint/);
  // The items are revisions, each kept under its id.
  expect(itemsLine(root)).toMatch(/revises cap#O1, cap#C1, cap#R1/);
});

test('words carried from another archive do not change the promise', () => {
  // Another archive reworded Second; the change's delta carries that wording word for word.
  const reworded = INTENT.replace('The second thing holds.', 'The second thing holds, as worded by another archive.');
  const root = project({
    ...canonical('cap', reworded),
    ...change('c1', {
      intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Second\nThe second thing holds, as worded by another archive.\n'),
    }),
  });
  expect(summary(root)).not.toMatch(/Revises outcome/);
  expect(itemsLine(root)).toMatch(/revises cap#O2/);
});

// item-states-hardening (#521): only a criterion leaves lines out of its promise.
const revisionOf = (root: string, id: string) => itemPlans(loadChange(root, 'c1')).flatMap((p) => p.revised).find((r) => r.id === id);

test("an outcome's check-like and Serves-like lines are part of its promise", () => {
  const intent = INTENT.replace('The first thing holds.', 'The first thing holds.\n- Check: the owner reads the report').replace(
    'Stay within the limit.',
    'Stay within the limit.\nServes: the team',
  );
  const root = project({
    ...canonical('cap', intent),
    ...change('c1', {
      intent: intentDelta(
        '## MODIFIED Outcomes\n\n### Outcome: First\nThe first thing holds.\n- Check: nobody reads the report\n',
        '## MODIFIED Constraints\n\n### Constraint: Limit\nStay within the limit.\nServes: nobody\n',
      ),
    }),
  });
  expect(revisionOf(root, 'O1')?.promise_changed).toBe(true);
  expect(revisionOf(root, 'C1')?.promise_changed).toBe(true);
  const text = summary(root);
  expect(text).toContain('Revises outcome: cap#O1 "First"');
  expect(text).toContain('Revises constraint: cap#C1 "Limit"');
});

test("a criterion's check lines stay out of its promise", () => {
  const root = project({
    ...canonical(),
    ...change('c1', {
      spec: specDelta(
        '## MODIFIED Criteria\n\n### Criterion: First works\nServes: First\nIt SHALL do the first.\n\n#### Scenario: S1\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-1-moved`\n- CHECK: `check-1-more`\n',
      ),
    }),
  });
  const r1 = revisionOf(root, 'R1');
  expect(r1).toBeDefined();
  expect(r1?.promise_changed).toBe(false);
});
