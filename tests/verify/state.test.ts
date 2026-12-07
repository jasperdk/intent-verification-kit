import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkedState } from '../../src/verify/state.js';
import { flow2Files, project, write } from '../helpers/project.js';

const ID = 'c1';
const DIR = `openintend/changes/${ID}`;

function fresh(): string {
  const root = project(flow2Files(ID));
  write(root, { 'src/a.ts': 'export const a = 1;\n', [`${DIR}/design.md`]: '# Design\n' });
  return root;
}

test('the checked state is the same for the same files', () => {
  const root = fresh();
  expect(checkedState(root, ID)).toMatch(/^[0-9a-f]{64}$/);
  expect(checkedState(root, ID)).toBe(checkedState(root, ID));
});

test('a file that is changed, added or removed gives another checked state', () => {
  const root = fresh();
  const before = checkedState(root, ID);
  write(root, { 'src/a.ts': 'export const a = 2;\n' });
  const changed = checkedState(root, ID);
  expect(changed).not.toBe(before);
  write(root, { 'src/b.ts': '' });
  const added = checkedState(root, ID);
  expect(added).not.toBe(changed);
  rmSync(join(root, 'src/b.ts'));
  expect(checkedState(root, ID)).toBe(changed);
  rmSync(join(root, 'src/a.ts'));
  expect(checkedState(root, ID)).not.toBe(changed);
});

test('a file moved to another path gives another checked state', () => {
  const root = fresh();
  const before = checkedState(root, ID);
  rmSync(join(root, 'src/a.ts'));
  write(root, { 'src/c.ts': 'export const a = 1;\n' });
  expect(checkedState(root, ID)).not.toBe(before);
});

test('the design, tasks and progress of the change are part of the checked state', () => {
  const root = fresh();
  const before = checkedState(root, ID);
  write(root, { [`${DIR}/design.md`]: '# Design\nmore\n' });
  expect(checkedState(root, ID)).not.toBe(before);
});

test('another open change is part of the checked state', () => {
  const root = fresh();
  const before = checkedState(root, ID);
  write(root, { 'openintend/changes/other/design.md': '# Design\n' });
  expect(checkedState(root, ID)).not.toBe(before);
});

test('what the workflow itself writes in the change is not part of the checked state', () => {
  const root = fresh();
  const before = checkedState(root, ID);
  write(root, {
    [`${DIR}/change.yaml`]: 'id: c1\nflow: 2\nrisk: standard\nimplementer: human\napprovals: []\n',
    [`${DIR}/verify.yaml`]: 'runs: []\n',
    [`${DIR}/fidelity.md`]: '# Fidelity\n',
    [`${DIR}/loop.yaml`]: 'events: []\n',
    [`${DIR}/reviews/01/verify.yaml`]: 'runs: []\n',
  });
  expect(checkedState(root, ID)).toBe(before);
});

test('.git and node_modules are not part of the checked state, at any depth', () => {
  const root = fresh();
  const before = checkedState(root, ID);
  write(root, {
    '.git/HEAD': 'ref: refs/heads/main\n',
    'node_modules/x/index.js': '',
    'packages/p/node_modules/y/index.js': '',
  });
  expect(checkedState(root, ID)).toBe(before);
  // A worktree has a file named .git.
  rmSync(join(root, '.git'), { recursive: true });
  writeFileSync(join(root, '.git'), 'gitdir: elsewhere\n');
  expect(checkedState(root, ID)).toBe(before);
});

test('an empty folder changes nothing', () => {
  const root = fresh();
  const before = checkedState(root, ID);
  mkdirSync(join(root, 'empty'));
  expect(checkedState(root, ID)).toBe(before);
});
