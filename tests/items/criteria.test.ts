// item-states (#494): a criterion follows the item it serves; the fidelity report lists the criteria a change revises or supersedes.
import { parse } from 'yaml';
import { expect, test, vi } from 'vitest';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { archive, canonical, change, intentDelta, read, show, specDelta, SUPERSEDE_FIRST } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const entries = (root: string) => parse(read(root, 'ivk/intents/cap/items.yaml')) as Array<Record<string, string>>;

test('a criterion that serves another item is superseded', () => {
  const root = project({
    ...canonical(),
    ...change('c1', {
      intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Second\nThe second thing holds, and more.\n'),
      spec: specDelta(
        '## MODIFIED Criteria\n\n### Criterion: First works\nServes: Second\nIt SHALL do the first.\n\n#### Scenario: S1\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-1`\n',
        '## ADDED Criteria\n\n### Criterion: First anew\nServes: First\nIt SHALL do the first anew.\n\n#### Scenario: S4\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-4`\n',
      ),
    }),
  });
  makeVerified(root, 'c1');
  archive(root);
  expect(entries(root).find((e) => e.id === 'R1')).toMatchObject({ state: 'superseded', successor: 'R3' });
  expect(show(root, 'cap')).toMatch(/Criterion: First works.*\[R3, active\]/);
});

test('a criterion whose outcome is superseded is superseded', () => {
  const root = project({ ...canonical(), ...change('c1', SUPERSEDE_FIRST) });
  makeVerified(root, 'c1');
  archive(root);
  expect(entries(root).find((e) => e.id === 'O1')).toMatchObject({ state: 'superseded', successor: 'O3' });
  expect(entries(root).find((e) => e.id === 'R1')).toMatchObject({ state: 'superseded', successor: 'R3' });
  expect(entries(root).find((e) => e.id === 'R2')).toMatchObject({ state: 'active' });
});

test('the fidelity report lists revised and superseded criteria', () => {
  const root = project({
    ...canonical(),
    ...change('c1', {
      intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Second\nThe second thing holds, and more.\n'),
      spec: specDelta(
        '## MODIFIED Criteria\n\n' +
          '### Criterion: First works anew\nSupersedes: R1\nServes: First\nIt SHALL do the first in a new way.\n\n#### Scenario: S1\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-1`\n\n' +
          '### Criterion: Second works\nServes: Second\nIt SHALL do the second, and more.\n\n#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-2`\n',
      ),
    }),
  });
  approveIntentAs(root, 'c1');
  const r = runVerify({ cwd: root, change: 'c1', runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
  const fidelity = read(root, 'ivk/changes/c1/fidelity.md');
  expect(fidelity).toMatch(/Revises criterion: cap#R2 "Second works"/);
  expect(fidelity).toMatch(/Supersedes criterion: cap#R1 "First works" by "First works anew"/);
});
