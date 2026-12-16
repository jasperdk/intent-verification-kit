// The change archive-after-merge (#533): two closing pull requests that queue do not conflict.
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { approveAndVerify, changeFiles, commitAll, git, mainRepo, queue } from './fixture.js';

vi.setConfig({ testTimeout: 90_000 });

/** The project as it is at a commit, in a folder of its own (a git worktree). */
function at(dir: string, ref: string): string {
  const out = join(realpathSync(mkdtempSync(join(tmpdir(), 'ivk-at-'))), 'tree');
  git(dir, 'worktree', 'add', '-q', '--detach', out, ref);
  return out;
}

test('two queued branches merge without a conflict', () => {
  for (const order of [['x', 'y'], ['y', 'x']]) {
    const repo = mainRepo({ ...changeFiles('a'), ...changeFiles('b') }, ['cap-a', 'cap-b']);
    approveAndVerify(repo.dir, 'a');
    approveAndVerify(repo.dir, 'b');
    const start = commitAll(repo.dir, 'both verified');
    for (const [branch, id] of [['x', 'a'], ['y', 'b']]) {
      git(repo.dir, 'checkout', '-q', '-b', branch, start);
      queue(repo.dir, id);
      commitAll(repo.dir, `queue ${id}`);
    }
    git(repo.dir, 'checkout', '-q', 'main');
    const [first, second] = order;
    git(repo.dir, 'merge', '-q', '--no-ff', first, '-m', `merge ${first}`);
    const afterFirst = git(repo.dir, 'rev-parse', 'HEAD');
    // No conflict: git merges the second without help.
    git(repo.dir, 'merge', '-q', '--no-ff', second, '-m', `merge ${second}`);
    expect(git(repo.dir, 'status', '--porcelain')).toBe('');
    // The guard passes for the second against the first's merge.
    const { violations } = guard({ base: at(repo.dir, afterFirst), head: at(repo.dir, 'HEAD') });
    expect(violations, order.join(' then ')).toEqual([]);
  }
});
