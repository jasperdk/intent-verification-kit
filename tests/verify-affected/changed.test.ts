import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { changedFiles } from '../../src/verify/affected.js';
import { git, gitProject } from '../helpers/affected.js';

test('changed files of the working tree', () => {
  const root = gitProject({
    'a.txt': 'a\n',
    'staged.txt': 's\n',
    'unstaged.txt': 'u\n',
    'gone.txt': 'g\n',
    'old.txt': 'same text for the rename\n',
    '.gitignore': 'ignored.txt\n',
  });
  // On a branch: one commit, then changes in every state.
  git(root, 'checkout', '-q', '-b', 'work');
  writeFileSync(join(root, 'committed.txt'), 'c\n');
  git(root, 'add', 'committed.txt');
  git(root, 'commit', '-q', '-m', 'work');
  // main moves on after the branch: its own change is no change of the branch.
  git(root, 'checkout', '-q', 'main');
  writeFileSync(join(root, 'main-only.txt'), 'm\n');
  git(root, 'add', 'main-only.txt');
  git(root, 'commit', '-q', '-m', 'main moves');
  git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(root, 'checkout', '-q', 'work');
  writeFileSync(join(root, 'staged.txt'), 's2\n');
  git(root, 'add', 'staged.txt');
  writeFileSync(join(root, 'unstaged.txt'), 'u2\n');
  mkdirSync(join(root, 'new'));
  writeFileSync(join(root, 'new/untracked.txt'), 'n\n');
  rmSync(join(root, 'gone.txt'));
  git(root, 'mv', 'old.txt', 'renamed.txt');
  writeFileSync(join(root, 'ignored.txt'), 'i\n');

  const c = changedFiles(root);
  expect(c.ok).toBe(true);
  if (!c.ok) return;
  expect(c.base).toBe('origin/main');
  expect(c.mergeBase).toBe(git(root, 'rev-parse', 'main~1').trim());
  expect(c.files).toEqual(['committed.txt', 'gone.txt', 'new/untracked.txt', 'old.txt', 'renamed.txt', 'staged.txt', 'unstaged.txt']);
  // --since names another base.
  const since = changedFiles(root, 'main');
  expect(since.ok && since.base).toBe('main');
});
