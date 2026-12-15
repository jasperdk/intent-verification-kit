// item-states (#494): every item has a state, shown by show and named by status.
import { expect, test, vi } from 'vitest';
import { runStatus } from '../../src/commands/status.js';
import { project } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { archive, canonical, change, COMBINED, show, SUPERSEDE_FIRST } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

test('show prints the state of each item', () => {
  const root = project({ ...canonical(), ...change('c1', SUPERSEDE_FIRST) });
  makeVerified(root, 'c1');
  archive(root);
  const out = show(root, 'cap');
  expect(out).toMatch(/Outcome: Newer first.*\[O3, active\]/);
  expect(out).toMatch(/Outcome: Second.*\[O2, active\]/);
  expect(out).toMatch(/O1 Outcome: First.*superseded by cap#O3/);
});

test('status names the items the change proposes, revises, supersedes and removes', () => {
  const root = project({ ...canonical(), ...change('c1', COMBINED) });
  const r = runStatus({ cwd: root, change: 'c1' });
  expect(r.exitCode, r.stderr).toBe(0);
  const line = r.stdout.split('\n').find((l) => l.startsWith('Items:')) ?? '';
  expect(line).toMatch(/proposes 2\b/);
  expect(line).toMatch(/revises [^;]*cap#O2/);
  expect(line).toMatch(/supersedes [^;]*cap#O1/);
  expect(line).toMatch(/removes [^;]*cap#C1/);
});
