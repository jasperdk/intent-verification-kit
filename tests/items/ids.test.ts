// item-states (#494): every item of a current-format capability has an id that a rename keeps and that is never given again.
import { parse } from 'yaml';
import { expect, test, vi } from 'vitest';
import { runValidate } from '../../src/commands/validate.js';
import { STANDARD_OK, project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { ADD_THIRD, archive, canonical, change, intentDelta, read, REMOVE_FIRST, show, specDelta } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** The line of `show` output naming the item. */
const lineOf = (text: string, item: string) => text.split('\n').find((l) => l.includes(item)) ?? '';

test('show prints the id of each item, in the order of the canonical files', () => {
  const out = show(project(canonical()), 'cap');
  expect(lineOf(out, 'Outcome: First')).toContain('[O1, active]');
  expect(lineOf(out, 'Outcome: Second')).toContain('[O2, active]');
  expect(lineOf(out, 'Constraint: Limit')).toContain('[C1, active]');
  expect(lineOf(out, 'Criterion: First works')).toContain('[R1, active]');
  expect(lineOf(out, 'Criterion: Second works')).toContain('[R2, active]');
});

test('a rename by Id keeps the id', () => {
  const root = project({
    ...canonical(),
    ...change('c1', {
      intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: First renamed\nId: O1\nThe first thing holds.\n'),
      spec: specDelta(
        '## MODIFIED Criteria\n\n### Criterion: First works\nServes: O1\nIt SHALL do the first.\n\n#### Scenario: S1\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-1`\n',
      ),
    }),
  });
  makeVerified(root, 'c1');
  archive(root);
  const intent = read(root, 'ivk/intents/cap/intent.md');
  expect(intent).toContain('### Outcome: First renamed\nThe first thing holds.');
  expect(intent).not.toContain('Id: O1');
  expect(lineOf(show(root, 'cap'), 'Outcome: First renamed')).toContain('[O1, active]');
});

test('Serves may name an outcome by its id', () => {
  const root = project({
    ...canonical(),
    ...change('c1', {
      spec: specDelta(
        '## MODIFIED Criteria\n\n### Criterion: Second works\nServes: O2\nIt SHALL do the second, better.\n\n#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-2`\n',
      ),
    }),
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(0);
  expect(lineOf(show(root, 'c1'), 'Criterion: Second works')).toContain('→ Second');
});

test('an old-format capability has no ids', () => {
  const root = project({ 'ivk/intents/old/intent.md': STANDARD_OK, ...canonical() });
  expect(show(root, 'old')).not.toMatch(/\[[OCR]\d+/);
  expect(show(root, 'cap')).toContain('[O1, active]');
});

test('archive writes items.yaml when the order no longer gives the ids', () => {
  const root = project({ ...canonical(), ...change('c1', REMOVE_FIRST) });
  makeVerified(root, 'c1');
  archive(root);
  const entries = parse(read(root, 'ivk/intents/cap/items.yaml')) as Array<Record<string, string>>;
  expect(entries.find((e) => e.id === 'O1')).toMatchObject({ kind: 'outcome', name: 'First', state: 'removed', ended_by: 'c1' });
  expect(entries.find((e) => e.id === 'O2')).toMatchObject({ kind: 'outcome', name: 'Second', state: 'active' });
  expect(entries.find((e) => e.id === 'R1')).toMatchObject({ state: 'removed' });
  expect(lineOf(show(root, 'cap'), 'Outcome: Second')).toContain('[O2, active]');
});

test('a new item never gets the id of an ended one', () => {
  const root = project({ ...canonical(), ...change('c1', REMOVE_FIRST) });
  makeVerified(root, 'c1');
  archive(root);
  // The next change adds an outcome: it gets O3, not O1 or O2.
  write(root, change('c2', ADD_THIRD));
  makeVerified(root, 'c2');
  archive(root, 'c2');
  const out = show(root, 'cap');
  expect(lineOf(out, 'Outcome: Third')).toContain('[O3, active]');
  expect(lineOf(out, 'Criterion: Third works')).toContain('[R3, active]');
});

// item-states-hardening (#521): a Serves line names only its own capability's items.
const servesIn = (serves: string) =>
  project({
    ...canonical('a'),
    ...change('c1', {
      capability: 'a',
      spec: specDelta(
        `## MODIFIED Criteria\n\n### Criterion: Second works\nServes: ${serves}\nIt SHALL do the second, better.\n\n#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`check-2\`\n`,
      ).replace('# Spec delta: cap', '# Spec delta: a'),
    }),
  });

test("Serves with another capability's id is reported, not read as a local item", () => {
  const root = servesIn('b#O2');
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(1);
  const reported = r.stdout.split('\n').filter((l) => l.includes('b#O2'));
  expect(reported.length, r.stdout).toBeGreaterThan(0);
  // The line of the Serves: in the spec delta, line 7.
  expect(reported.join('\n')).toMatch(/:7\b|line 7/);
  expect(lineOf(show(root, 'c1'), 'Criterion: Second works')).not.toContain('→ Second');
});

test("Serves with the own capability's id serves that item", () => {
  const root = servesIn('a#O2');
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(0);
  expect(r.stdout).not.toContain('a#O2');
  expect(lineOf(show(root, 'c1'), 'Criterion: Second works')).toContain('→ Second');
});
