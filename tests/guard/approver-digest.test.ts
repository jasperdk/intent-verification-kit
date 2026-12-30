// The change ai-approver (#675): the digest of a step at a reviewed commit, which the guard and the
// archive work out in a temporary folder. In a file of its own: it imports a module the code at the
// change's red run does not have, and the checks of tests/guard/approver-findings.test.ts load there.
import { readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, test } from 'vitest';
import { digestAtCommit } from '../../src/guard/approver.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../../src/temp.js';
import { changeFiles, commitAll, git } from '../archive-after-merge/fixture.js';
import { approverConfig, recordOf } from '../helpers/approver.js';
import { project } from '../helpers/project.js';

const REVIEW = { id: 501, url: 'https://github.com/example/project/pull/7#pullrequestreview-501', commit: 'a'.repeat(40) };

test('ai-approver: the digest at a reviewed commit leaves no folder behind', () => {
  const root = project(changeFiles('c1'), approverConfig());
  git(root, 'init', '-q', '-b', 'main');
  const commit = commitAll(root, 'start');
  // This process's folder for temporary folders: where `digestAtCommit` makes its own.
  const probe = makeTemporaryFolder('ivk-guard-');
  const parent = dirname(probe);
  removeTemporaryFolder(probe);
  const left = () => readdirSync(parent).filter((name) => name.startsWith('ivk-guard-'));
  const before = left();
  // It finds the digest the record holds, and leaves nothing.
  expect(digestAtCommit(root, 'c1', 'intent', commit)).toBe(recordOf(root, 'c1', { review: REVIEW }).digest);
  expect(left()).toEqual(before);
  // No verify run at that commit: nothing to accept, and nothing left.
  expect(digestAtCommit(root, 'c1', 'accept', commit)).toBeNull();
  // A commit git does not have, a change the commit does not hold, and a folder without git.
  expect(digestAtCommit(root, 'c1', 'intent', 'b'.repeat(40))).toBeNull();
  expect(digestAtCommit(root, 'no-such-change', 'intent', commit)).toBeNull();
  expect(digestAtCommit(project(changeFiles('c1'), approverConfig()), 'c1', 'intent', commit)).toBeNull();
  expect(left()).toEqual(before);
});
