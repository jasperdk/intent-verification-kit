// The guard removes every temporary folder it makes: the worktrees of the base and the tip of
// the base branch, the folders that hold them, and its copy of the head (#616).
import { mkdtempSync, readdirSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { copyForJudging } from '../../src/guard/move.js';
import { temporaryRoots } from '../../src/temp.js';
import { write } from '../helpers/project.js';
import { commit, CONFIG, git, judge, repository } from '../untrusted/fixture.js';

/** Run `body` with an empty temporary folder of its own; returns what is left in it, but this process's own roots while they are empty. */
function leftBy(body: () => void): string[] {
  const temp = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-guard-temp-')));
  const names = ['TMPDIR', 'TMP', 'TEMP'] as const;
  const saved = names.map((name) => process.env[name]);
  for (const name of names) process.env[name] = temp;
  try {
    body();
  } finally {
    names.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    });
  }
  const own = new Set(temporaryRoots().paths);
  return readdirSync(temp).filter((name) => !(own.has(join(temp, name)) && readdirSync(join(temp, name)).length === 0));
}

test('the guard leaves no temporary folder behind when the base branch moved on', () => {
  const root = repository();
  write(root, { 'README.md': 'work\n' });
  commit(root, 'work');
  // A commit on main after the branch started: the guard checks out the tip beside the start.
  git(root, 'switch', '-q', 'main');
  write(root, { 'NOTES.md': 'main\n' });
  commit(root, 'main moved');
  git(root, 'switch', '-q', 'work');

  let out = '';
  expect(leftBy(() => (out = judge(root).out))).toEqual([]);
  expect(out).toContain('Workflow guard: ok');
  // Nor a worktree git still lists.
  expect(git(root, 'worktree', 'list').split('\n')).toHaveLength(1);
});

test('a copy of the head that cannot be made leaves no temporary folder behind', () => {
  const root = repository({ 'ivk/notes.md': 'new\n' });
  write(root, { 'openintend/notes.md': 'old\n', 'openintend/config.yaml': CONFIG });
  commit(root, 'both names');
  const repo = { git: (...args: string[]) => git(root, ...args), prefix: '' };
  expect(leftBy(() => expect(() => copyForJudging(repo, root, 'openintend')).toThrow(/land on one path/))).toEqual([]);
});
