// The change archive-keeps-main-green (#618): in a pull request that queues an archive, the guard
// archives the change on a copy of the pull request's project, runs validate there, and gives a
// notice for each error the archive causes in another open change. A notice fails nothing.
import { cpSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { approveAndVerify, changeFiles, commitAll, ivk, mainRepo } from '../archive-after-merge/fixture.js';
import { WAITING } from '../archive/main-green.js';

vi.setConfig({ testTimeout: 60_000 });

/** A copy of the project as it is now: the base of a pull request. */
function baseOf(dir: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(dir, base, { recursive: true });
  return base;
}

/** The base of a pull request with change `id` approved and verified, and the head that queues it. */
function queuing(files: Record<string, string>, id: string) {
  const repo = mainRepo(files, []);
  approveAndVerify(repo.dir, id);
  commitAll(repo.dir, 'verified');
  const base = baseOf(repo.dir);
  const r = ivk(repo.dir, 'archive', id, '--queue');
  expect(r.exitCode, `${r.stdout}${r.stderr}`).toBe(0);
  return { base, head: repo.dir };
}

test('a queued archive that breaks a draft is a notice', () => {
  const { base, head } = queuing(WAITING, 'q');

  const result = guard({ base, head });
  expect(result.violations).toEqual([]);
  const notice = result.notices.find((n) => n.includes('baseline-on-regression'));
  expect(notice, result.notices.join('\n')).toBeDefined();
  expect(notice).toContain('q');
  expect(notice).toContain('ivk/changes/d/');
  expect(notice).toMatch(/waits for it/);
});

test('a queued archive that breaks nothing gives no notice', () => {
  const { base, head } = queuing(changeFiles('a'), 'a');

  const result = guard({ base, head });
  expect(result.violations).toEqual([]);
  expect(result.notices).toEqual([]);
});
