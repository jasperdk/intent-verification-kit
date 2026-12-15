// item-states (#494): a superseded or removed item stays readable by its id; records only grow.
import { parse } from 'yaml';
import { expect, test, vi } from 'vitest';
import { project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { ADD_THIRD, archive, canonical, change, read, REMOVE_FIRST, show, SUPERSEDE_FIRST } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

test('show prints a superseded item by its id', () => {
  const root = project({ ...canonical(), ...change('c1', SUPERSEDE_FIRST) });
  makeVerified(root, 'c1');
  archive(root);
  const out = show(root, 'cap#O1');
  expect(out).toContain('cap#O1 Outcome: First');
  expect(out).toContain('State: superseded');
  expect(out).toContain('Ended by: change c1');
  expect(out).toContain('Successor: cap#O3 "Newer first"');
  expect(out).toContain('The first thing holds.');
  // An active item is shown by its id too.
  expect(show(root, 'cap#O3')).toContain('A different first thing holds.');
});

test('a later archive keeps the entries of ended items', () => {
  const root = project({ ...canonical(), ...change('c1', REMOVE_FIRST) });
  makeVerified(root, 'c1');
  archive(root);
  const ended = (parse(read(root, 'ivk/intents/cap/items.yaml')) as Array<Record<string, string>>).filter((e) => e.state !== 'active');
  expect(ended.map((e) => e.id).sort()).toEqual(['O1', 'R1']);
  expect(ended.find((e) => e.id === 'O1')?.text).toContain('The first thing holds.');
  write(root, change('c2', ADD_THIRD));
  makeVerified(root, 'c2');
  archive(root, 'c2');
  const after = parse(read(root, 'ivk/intents/cap/items.yaml')) as Array<Record<string, string>>;
  for (const entry of ended) expect(after.find((e) => e.id === entry.id)).toEqual(entry);
  expect(show(root, 'cap#O1')).toContain('State: removed');
});
