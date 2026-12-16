// The change archive-after-merge (#533): the guard archives a queued change on the bench.
import { cpSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { approveAndVerify, CHANGES, changeFiles, commitAll, ivk, mainRepo, verifyPassing, writeFile } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** A copy of the project as it is now: the base of a pull request. */
function baseOf(dir: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(dir, base, { recursive: true });
  return base;
}

test('a queued archive the owner did not approve fails', () => {
  const repo = mainRepo(changeFiles('a'), ['cap-a']);
  verifyPassing(repo.dir, 'a');
  commitAll(repo.dir, 'verified, not approved');
  const base = baseOf(repo.dir);
  // A queue record written by hand: queue itself refuses a change without an approval.
  writeFile(repo.dir, `${CHANGES}/a/queued.yaml`, 'run: 1\nintent: x\nspec: y\nqueued_on: z\n');

  const { violations } = guard({ base, head: repo.dir });
  const finding = violations.find((v) => v.includes(`${CHANGES}/a`) && v.includes('queued'));
  expect(finding, violations.join('\n')).toBeDefined();
  expect(finding).toContain("the owner's approval does not cover it (no approval)");
});

test('a covered queued archive passes', () => {
  const repo = mainRepo(changeFiles('a'), ['cap-a']);
  approveAndVerify(repo.dir, 'a');
  commitAll(repo.dir, 'verified');
  const base = baseOf(repo.dir);
  const r = ivk(repo.dir, 'archive', 'a', '--queue');
  expect(r.exitCode, r.stderr).toBe(0);

  const { violations } = guard({ base, head: repo.dir });
  expect(violations).toEqual([]);
});
