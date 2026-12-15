// item-states (#494): ids and states change only through archive; the hook and the guard protect items.yaml.
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { checkWrite } from '../../src/hooks/rules.js';
import { project } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { copy } from '../contexts/fixture.js';
import { archive, canonical, change, REMOVE_FIRST } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const ITEMS = 'ivk/intents/cap/items.yaml';

test('the hook refuses an edit of items.yaml', () => {
  const root = project(canonical());
  for (const path of [ITEMS, 'ivk/decisions/items.yaml', 'ivk/contexts/billing/decisions/items.yaml']) {
    expect(checkWrite(root, path, 'x'), path).toMatch(/Rule 4/);
  }
});

test('the guard accepts the items.yaml an archive writes and flags one no archive writes', () => {
  const base = project({ ...canonical(), ...change('c1', REMOVE_FIRST) });
  makeVerified(base, 'c1');

  const archived = copy(base);
  archive(archived);
  expect(existsSync(join(archived, ITEMS))).toBe(true);
  expect(guard({ base, head: archived }).violations).toEqual([]);

  const edited = copy(archived);
  writeFileSync(join(edited, ITEMS), '- id: O1\n  kind: outcome\n  name: First\n  state: active\n');
  expect(guard({ base, head: edited }).violations.some((v) => v.startsWith(`${ITEMS}:`))).toBe(true);

  const sneaked = copy(base);
  writeFileSync(join(sneaked, ITEMS), '- id: O1\n  kind: outcome\n  name: First\n  state: removed\n');
  expect(guard({ base, head: sneaked }).violations.some((v) => v.startsWith(`${ITEMS}:`))).toBe(true);
});
