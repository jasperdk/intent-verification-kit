// item-states (#494): decisions get ids in their scope; the records keep their format, and an archive writes no other file (decision-records).
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runDecisions } from '../../src/commands/decisions.js';
import { project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { archive, changeWith, decision, read, recordPath } from '../decisions/fixture.js';

vi.setConfig({ testTimeout: 60_000 });

test('decision ids are kept beside the records, which stay unchanged', () => {
  const root = project(changeWith('c1', [decision('New way')]));
  makeVerified(root, 'c1');
  archive(root);
  const record = read(root, recordPath('New way'));
  expect(record).not.toMatch(/^Id:/m);
  expect(readdirSync(join(root, 'ivk/decisions'))).toEqual(['new-way.md']);
  expect(runDecisions({ cwd: root }).stdout).toMatch(/^D1 New way \(project\)/m);

  write(root, changeWith('c2', [decision('Newer way', { supersedes: ['New way'] })], { extra: 'decisions:\n  supersede: [New way]\n' }));
  makeVerified(root, 'c2');
  archive(root, 'c2');
  expect(readdirSync(join(root, 'ivk/decisions')).sort()).toEqual(['new-way.md', 'newer-way.md']);
  // The record changed only by the line decision-records adds.
  expect(read(root, recordPath('New way')).replace(/^Superseded by: .*\n/m, '')).toBe(record);
  const all = runDecisions({ cwd: root, all: true }).stdout;
  expect(all).toMatch(/^D1 New way \(project\).*superseded/m);
  expect(all).toMatch(/^D2 Newer way \(project\)/m);
  const listed = JSON.parse(runDecisions({ cwd: root, all: true, json: true }).stdout) as { all: Array<{ id: string; name: string }> };
  expect(listed.all.map((d) => [d.id, d.name])).toEqual([
    ['D1', 'New way'],
    ['D2', 'Newer way'],
  ]);
});
