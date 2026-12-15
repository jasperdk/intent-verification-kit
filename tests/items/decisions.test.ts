// item-states (#494): decisions get ids in a file beside their records; the records keep their format.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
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
  expect(existsSync(join(root, 'ivk/decisions/items.yaml'))).toBe(true);
  expect(parse(read(root, 'ivk/decisions/items.yaml'))).toEqual([{ id: 'D1', kind: 'decision', name: 'New way', state: 'active', since: 'c1' }]);
  expect(runDecisions({ cwd: root }).stdout).toMatch(/^D1 New way \(project\)/m);

  write(root, changeWith('c2', [decision('Newer way', { supersedes: ['New way'] })], { extra: 'decisions:\n  supersede: [New way]\n' }));
  makeVerified(root, 'c2');
  archive(root, 'c2');
  const entries = parse(read(root, 'ivk/decisions/items.yaml')) as Array<Record<string, string>>;
  expect(entries.find((e) => e.id === 'D1')).toMatchObject({ state: 'superseded', successor: 'D2', ended_by: 'c2' });
  expect(entries.find((e) => e.id === 'D2')).toMatchObject({ name: 'Newer way', state: 'active' });
  // The record changed only by the line decision-records adds.
  expect(read(root, recordPath('New way')).replace(/^Superseded by: .*\n/m, '')).toBe(record);
  expect(runDecisions({ cwd: root, all: true }).stdout).toMatch(/^D1 New way \(project\).*superseded/m);
});
