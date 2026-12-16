// The change archive-after-merge (#533): `ivk archive <change> --queue`.
import { cpSync, existsSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { decideAs } from '../helpers/workflow.js';
import {
  approveAndVerify,
  CHANGES,
  changeFiles,
  commitAll,
  git,
  ivk,
  LEDGER,
  mainRepo,
  read,
  reportingRunner,
  specOf,
  verifyPassing,
} from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** What git sees changed in the checkout: `<status> <path>` per line. */
const changedFiles = (dir: string) => git(dir, 'status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean).sort();

test('queue writes only the queue record', () => {
  const repo = mainRepo(changeFiles('a'), ['cap-a']);
  approveAndVerify(repo.dir, 'a');
  const head = commitAll(repo.dir, 'verified');
  const ledger = read(repo.dir, LEDGER);

  const r = ivk(repo.dir, 'archive', 'a', '--queue');
  expect(r.exitCode, r.stderr).toBe(0);
  expect(r.stdout).toContain('queued');
  // Only the queue record: no ledger line, canonical file, project README or archive folder.
  expect(changedFiles(repo.dir)).toEqual([`?? ${CHANGES}/a/queued.yaml`]);
  expect(read(repo.dir, LEDGER)).toBe(ledger);
  expect(existsSync(join(repo.dir, CHANGES, 'archive'))).toBe(false);
  const record = parse(read(repo.dir, `${CHANGES}/a/queued.yaml`)!) as Record<string, unknown>;
  expect(record).toMatchObject({ run: 1, queued_on: head });
  expect(typeof record.intent).toBe('string');
  expect(typeof record.spec).toBe('string');
  // The change is still open, and status says it is queued.
  const status = ivk(repo.dir, 'status', 'a');
  expect(status.stdout).toMatch(/queued/i);
});

test('queue refuses a check that is no test selection', () => {
  const files = changeFiles('a');
  files[`${CHANGES}/a/specs/cap-a/spec.md`] = specOf('cap-a', { extraCheck: 'node check.mjs' });
  const repo = mainRepo({ ...files, 'check.mjs': '' }, ['cap-a']);
  approveIntentAs(repo.dir, 'a');
  // The verify run passes: the plain command passes under this runner too.
  expect(runVerify({ cwd: repo.dir, change: 'a', runner: reportingRunner() }).exitCode).toBe(0);
  commitAll(repo.dir, 'verified');

  const r = ivk(repo.dir, 'archive', 'a', '--queue');
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('node check.mjs');
  expect(r.stderr).toContain('no test selection');
  expect(changedFiles(repo.dir)).toEqual([]);
});

test('queue does not wait for the acceptance', () => {
  const repo = mainRepo(changeFiles('a', { risk: 'high', unchecked: true }), ['cap-a']);
  approveAndVerify(repo.dir, 'a');
  commitAll(repo.dir, 'verified');

  const r = ivk(repo.dir, 'archive', 'a', '--queue');
  expect(r.exitCode, r.stderr).toBe(0);
  expect(r.stdout).toContain('acceptance');
  expect(changedFiles(repo.dir)).toEqual([`?? ${CHANGES}/a/queued.yaml`]);

  const archive = ivk(repo.dir, 'archive', 'a');
  expect(archive.exitCode).toBe(1);
  expect(archive.stderr).toContain('accept: no acceptance');
});

test('queue refuses an acceptance reason that is no waiting', () => {
  const repo = mainRepo({ ...changeFiles('r', { risk: 'high', unchecked: true }), ...changeFiles('f', { risk: 'high', unchecked: true }) }, [
    'cap-r',
    'cap-f',
  ]);
  // f last: another change's records make a run stale, and archive would run the checks again.
  approveAndVerify(repo.dir, 'r');
  decideAs(repo.dir, 'r', 'revise-intent');
  approveAndVerify(repo.dir, 'f');
  decideAs(repo.dir, 'f', 'fix');
  commitAll(repo.dir, 'answered');

  const revise = ivk(repo.dir, 'archive', 'r', '--queue');
  expect(revise.exitCode).toBe(1);
  expect(revise.stderr).toContain('revise-intent');
  const fix = ivk(repo.dir, 'archive', 'f', '--queue');
  expect(fix.exitCode).toBe(1);
  expect(fix.stderr).toContain('the last acceptance answered fix and no verify run is newer');
  expect(changedFiles(repo.dir)).toEqual([]);
});

test('queue refuses what archive refuses', () => {
  // The intent gate is closed: no approval.
  const repo = mainRepo({ ...changeFiles('a'), ...changeFiles('b') }, ['cap-a', 'cap-b']);
  verifyPassing(repo.dir, 'a');
  commitAll(repo.dir, 'unapproved');
  const archived = ivk(repo.dir, 'archive', 'a');
  const queued = ivk(repo.dir, 'archive', 'a', '--queue');
  expect(queued.exitCode).toBe(archived.exitCode);
  expect(queued.exitCode).toBe(1);
  expect(queued.stderr).toContain('intent: no approval');
  expect(changedFiles(repo.dir)).toEqual([]);

  // The latest run failed, and the checks fail again: the same refusal as archive's, and no queue record.
  approveIntentAs(repo.dir, 'b');
  expect(runVerify({ cwd: repo.dir, change: 'b', runner: reportingRunner('failed') }).exitCode).toBe(1);
  commitAll(repo.dir, 'failed run');
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-copy-')));
  cpSync(repo.dir, copy, { recursive: true });
  const now = new Date('2026-12-16T12:00:00.000Z');
  const archive = runArchive({ cwd: copy, change: 'b', runner: reportingRunner('failed'), now });
  const queue = runArchive({ cwd: repo.dir, change: 'b', runner: reportingRunner('failed'), now, queue: true });
  expect(archive.exitCode).toBe(1);
  expect(queue.exitCode).toBe(1);
  const reasons = (text: string) => text.split('\n').filter((line) => line.startsWith('  - '));
  expect(reasons(queue.stderr)).toEqual(reasons(archive.stderr));
  expect(reasons(queue.stderr).length).toBeGreaterThan(0);
  // What queue wrote is what archive wrote: the failed run, no queue record, no archive.
  expect(changedFiles(repo.dir)).toEqual(changedFiles(copy));
  expect(existsSync(join(repo.dir, CHANGES, 'b', 'queued.yaml'))).toBe(false);
  expect(read(repo.dir, LEDGER)).toBe('');
});

test('a re-queue after a refusal changes the queue record', () => {
  const repo = mainRepo(changeFiles('a'), ['cap-a']);
  approveAndVerify(repo.dir, 'a');
  commitAll(repo.dir, 'verified');
  // Queued on a branch, landed by a squash: one commit with one parent, which the job refuses.
  git(repo.dir, 'checkout', '-q', '-b', 'first');
  queue(repo.dir);
  commitAll(repo.dir, 'queue a');
  git(repo.dir, 'checkout', '-q', 'main');
  git(repo.dir, 'merge', '-q', '--squash', 'first');
  commitAll(repo.dir, 'queue a (squashed)');
  const before = read(repo.dir, `${CHANGES}/a/queued.yaml`);

  // A new branch from main: the passing run is still reusable, and the queue record changes.
  git(repo.dir, 'checkout', '-q', '-b', 'again');
  const r = ivk(repo.dir, 'archive', 'a', '--queue');
  expect(r.exitCode, r.stderr).toBe(0);
  expect(r.stdout).toContain('no check was run again');
  const after = read(repo.dir, `${CHANGES}/a/queued.yaml`);
  expect(after).not.toBe(before);
  expect(changedFiles(repo.dir).map((line) => line.trim())).toEqual([`M ${CHANGES}/a/queued.yaml`]);
});

function queue(dir: string): void {
  const r = ivk(dir, 'archive', 'a', '--queue');
  expect(r.exitCode, r.stderr).toBe(0);
}
