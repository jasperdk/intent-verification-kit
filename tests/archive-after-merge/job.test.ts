// The change archive-after-merge (#533): the job on the default branch archives what was
// queued, in merge order, with the tool from before each queuing merge.
import { existsSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { decideAs } from '../helpers/workflow.js';
import {
  approveAndVerify,
  CANONICAL_CAP,
  CHANGES,
  changeFiles,
  commitAll,
  deltaFiles,
  git,
  ivk,
  land,
  ledgerIds,
  mainRepo,
  type MainRepo,
  queue,
  read,
  reportingRunner,
  runJob,
  shim,
  specOf,
  toolRuns,
  verifyPassing,
  writeFile,
} from './fixture.js';

vi.setConfig({ testTimeout: 120_000 });

/** A project on main whose changes are approved and verified there. */
function ready(files: Record<string, string>, ids: string[], caps: string[]): MainRepo {
  const repo = mainRepo(files, caps);
  for (const id of ids) approveAndVerify(repo.dir, id);
  commitAll(repo.dir, 'approved and verified');
  git(repo.dir, 'push', '-q', 'origin', 'main');
  return repo;
}

const queuing = (id: string) => (dir: string) => queue(dir, id);
const head = (repo: MainRepo) => git(repo.dir, 'rev-parse', 'HEAD');
const originHead = (repo: MainRepo) => git(repo.origin, 'rev-parse', 'main');
const subjects = (repo: MainRepo, ref = 'main') => git(repo.dir, 'log', '--format=%s', ref).split('\n');
const isQueued = (repo: MainRepo, id: string) => existsSync(join(repo.dir, CHANGES, id, 'queued.yaml'));
const refusal = (repo: MainRepo, id: string) => {
  const text = read(repo.dir, `${CHANGES}/${id}/refused.yaml`);
  return text === null ? null : (parse(text) as { queued_at: string; reason: string });
};

test('queued changes are archived in merge order', () => {
  const repo = ready({ ...changeFiles('a'), ...changeFiles('b') }, ['a', 'b'], ['cap-a', 'cap-b']);
  land(repo, 'queue-b', [queuing('b')]);
  land(repo, 'queue-a', [queuing('a')]);

  const r = runJob(repo, { push: true });
  expect(r.exitCode, r.output).toBe(0);
  // Merge order: b's queuing merge entered main first.
  expect(ledgerIds(repo.dir)).toEqual(['b', 'a']);
  expect(subjects(repo).slice(0, 2)).toEqual(['archive: a', 'archive: b']);
  expect(isQueued(repo, 'a') || isQueued(repo, 'b')).toBe(false);
  // The chain is unchanged: each line carries the hash of the one before.
  expect(ivk(repo.dir, 'ledger', '--check').exitCode).toBe(0);
  expect(originHead(repo)).toBe(head(repo));
  expect(git(repo.dir, 'status', '--porcelain')).toBe('');
});

test('a coalesced run pins the tool per queued change', () => {
  const repo = ready({ ...changeFiles('a'), ...changeFiles('b') }, ['a', 'b'], ['cap-a', 'cap-b']);
  // M1 queues a and changes the tool: any run of its code is logged as "M1".
  land(repo, 'm1', [(dir) => writeFile(dir, 'bin/ivk.js', shim('M1')), queuing('a')]);
  // A later pull request replaces the tool again, and M2 queues b. The run for M1 never happened.
  land(repo, 'later', [(dir) => writeFile(dir, 'bin/ivk.js', shim('later'))]);
  land(repo, 'm2', [queuing('b')]);

  const r = runJob(repo);
  expect(r.exitCode, r.output).toBe(0);
  expect(ledgerIds(repo.dir)).toEqual(['a', 'b']);
  const runs = toolRuns(repo);
  // a by the tool from before M1, b by the tool from before M2; M1's code never runs.
  expect(runs.filter((line) => line.startsWith('trusted archive a'))).toHaveLength(1);
  expect(runs.filter((line) => line.startsWith('later archive b'))).toHaveLength(1);
  expect(runs.some((line) => line.startsWith('trusted guard'))).toBe(true);
  expect(runs.some((line) => line.startsWith('later guard'))).toBe(true);
  expect(runs.filter((line) => line.startsWith('M1'))).toEqual([]);
});

test('a queued change waits for its acceptance without failing', () => {
  const repo = ready(changeFiles('a', { risk: 'high', unchecked: true }), ['a'], ['cap-a']);
  land(repo, 'queue-a', [queuing('a')]);

  const before = head(repo);
  const first = runJob(repo, { push: true });
  expect(first.exitCode, first.output).toBe(0);
  expect(first.output).toContain('acceptance');
  expect(head(repo)).toBe(before);
  expect(isQueued(repo, 'a')).toBe(true);
  expect(refusal(repo, 'a')).toBeNull();

  land(repo, 'accept-a', [(dir) => void decideAs(dir, 'a', 'accept-with-gaps', 'constraint A is checked by hand')]);
  const second = runJob(repo, { push: true });
  expect(second.exitCode, second.output).toBe(0);
  expect(ledgerIds(repo.dir)).toEqual(['a']);
  expect(isQueued(repo, 'a')).toBe(false);
});

test('after a fix answer the fix queues and is archived once accepted', () => {
  const repo = ready(changeFiles('a', { risk: 'high', unchecked: true }), ['a'], ['cap-a']);
  land(repo, 'queue-a', [queuing('a')]);
  land(repo, 'answer-fix', [(dir) => void decideAs(dir, 'a', 'fix', 'the result is wrong')]);
  // The fix: code changed, a newer passing run, and the change queued again.
  land(repo, 'fix-a', [
    (dir) => {
      writeFile(dir, 'code.txt', 'fixed\n');
      verifyPassing(dir, 'a');
      queue(dir, 'a');
    },
  ]);

  const first = runJob(repo, { push: true });
  expect(first.exitCode, first.output).toBe(0);
  expect(isQueued(repo, 'a')).toBe(true);
  expect(refusal(repo, 'a')).toBeNull();
  expect(ledgerIds(repo.dir)).toEqual([]);

  land(repo, 'accept-a', [(dir) => void decideAs(dir, 'a', 'accept-with-gaps', 'constraint A is checked by hand')]);
  const second = runJob(repo, { push: true });
  expect(second.exitCode, second.output).toBe(0);
  expect(ledgerIds(repo.dir)).toEqual(['a']);
});

test('a check the reports do not answer is refused, never run', () => {
  const repo = ready(changeFiles('a'), ['a'], ['cap-a']);
  land(repo, 'queue-a', [queuing('a')]);
  const ran = join(realpathSync(mkdtempSync(join(tmpdir(), 'ivk-ran-'))), 'ran');
  const command = `touch ${ran}`;
  // After the queuing: the spec gains a plain command, and another merge changes a checked file.
  land(repo, 'plain-check', [(dir) => writeFile(dir, `${CHANGES}/a/specs/cap-a/spec.md`, specOf('cap-a', { extraCheck: command }))]);
  land(repo, 'other', [(dir) => writeFile(dir, 'code.txt', 'changed\n')]);

  const r = runJob(repo);
  expect(r.exitCode).toBe(1);
  expect(r.output).toContain(`check not answered by the reports: ${command}`);
  expect(existsSync(ran)).toBe(false);
  expect(isQueued(repo, 'a')).toBe(true);
  expect(refusal(repo, 'a')?.reason).toContain(command);
  expect(ledgerIds(repo.dir)).toEqual([]);
});

test('a queuing commit that is no merge commit fails closed', () => {
  const repo = ready(changeFiles('a'), ['a'], ['cap-a']);
  // Two commits, rebased onto main: the first changes the tool, the second queues.
  const tip = land(repo, 'rebased', [(dir) => writeFile(dir, 'bin/ivk.js', shim('PR')), queuing('a')], 'rebase');

  const r = runJob(repo);
  expect(r.exitCode).toBe(1);
  expect(r.output).toContain(`queued by ${tip}, which is not a merge commit`);
  expect(toolRuns(repo)).toEqual([]);
  expect(isQueued(repo, 'a')).toBe(true);
  expect(ledgerIds(repo.dir)).toEqual([]);
});

test('a queued change without a queuing commit fails closed', () => {
  const repo = ready({ ...changeFiles('a'), ...changeFiles('z') }, ['a', 'z'], ['cap-a', 'cap-z']);
  land(repo, 'queue-a', [queuing('a')]);
  // z's queue record is in the checkout, but no commit on main's first-parent chain added it.
  queue(repo.dir, 'z');
  // Its new run is committed; the queue record is not.
  git(repo.dir, 'add', `${CHANGES}/z/verify.yaml`, `${CHANGES}/z/fidelity.md`);
  git(repo.dir, 'commit', '-q', '-m', "z's run");

  const r = runJob(repo);
  expect(r.exitCode).toBe(1);
  expect(r.output).toMatch(/z: .*no queuing commit/);
  expect(ledgerIds(repo.dir)).toEqual(['a']);
  expect(toolRuns(repo).some((line) => line.includes('archive z'))).toBe(false);
  expect(git(repo.dir, 'ls-files', `${CHANGES}/z/queued.yaml`)).toBe('');
});

test('an archive the guard fails is not pushed', () => {
  const repo = ready({ ...changeFiles('a'), 'bin/ivk.js': shim('trusted', { guardFails: 'finding: the archive of a is forged' }) }, ['a'], ['cap-a']);
  land(repo, 'queue-a', [queuing('a')]);

  const r = runJob(repo, { push: true });
  expect(r.exitCode).toBe(1);
  expect(r.output).toContain('finding: the archive of a is forged');
  expect(subjects(repo, 'origin/main')).not.toContain('archive: a');
  expect(git(repo.origin, 'log', '--format=%s', 'main')).not.toContain('archive: a\n');
  expect(isQueued(repo, 'a')).toBe(true);
  expect(ledgerIds(repo.dir)).toEqual([]);
});

test('a refused queued archive stays queued and status names why', () => {
  const repo = ready({ ...CANONICAL_CAP, ...deltaFiles('a', 'A is true.'), ...deltaFiles('c', 'C is true.') }, ['a', 'c'], ['cap']);
  land(repo, 'queue-a', [queuing('a')]);
  // Another change archives in its own pull request and alters the outcome a names.
  land(repo, 'archive-c', [(dir) => expect(runArchive({ cwd: dir, change: 'c', runner: reportingRunner() }).exitCode).toBe(0)]);

  const r = runJob(repo);
  expect(r.exitCode).toBe(1);
  expect(r.output).toContain('Outcome "O"');
  expect(isQueued(repo, 'a')).toBe(true);
  expect(refusal(repo, 'a')?.reason).toContain('canonical changed');

  const status = ivk(repo.dir, 'status', 'a');
  expect(status.stdout).toContain('Refused after the merge');
  expect(status.stdout).toContain('canonical changed');
  // The moved item closed the intent gate: the owner's step comes before the fix (loop-queued).
  expect(status.stdout).toContain('intent: closed (canonical changed');
  expect(status.stdout).toContain('Next (owner): ivk approve a');
  expect(status.stdout).not.toMatch(/Next \(implementer\): .*--queue/);
});

test('a refusal is recorded and the other archives are pushed', () => {
  const repo = ready({ ...changeFiles('a'), ...changeFiles('b') }, ['a', 'b'], ['cap-a', 'cap-b']);
  const queuedA = land(repo, 'queue-a', [queuing('a')]);
  land(repo, 'queue-b', [queuing('b')]);
  // a's approved intent changes after it was queued: its intent gate closes.
  land(repo, 'edit-a', [(dir) => writeFile(dir, `${CHANGES}/a/intents/cap-a/intent.md`, `${read(dir, `${CHANGES}/a/intents/cap-a/intent.md`)}\nMore.\n`)]);
  const record = read(repo.dir, `${CHANGES}/a/queued.yaml`);

  const r = runJob(repo, { push: true });
  expect(r.exitCode).toBe(1);
  expect(r.output).toMatch(/a: .*intent: stale/);
  const pushed = git(repo.origin, 'log', '--format=%s', 'main').split('\n');
  expect(pushed.slice(0, 2).sort()).toEqual(['archive: b', 'archive: refused a']);
  expect(read(repo.dir, `${CHANGES}/a/queued.yaml`)).toBe(record);
  expect(refusal(repo, 'a')).toMatchObject({ queued_at: queuedA });
  expect(ledgerIds(repo.dir)).toEqual(['b']);
});

// Review of #560: the reports are those of the pushed commit. When main moved past it, the job
// archives nothing with them: the run of the newer push archives what is queued.
test('a push refused because main moved leaves the changes queued', () => {
  const repo = ready(changeFiles('a'), ['a'], ['cap-a']);
  land(repo, 'queue-a', [queuing('a')]);
  // Another merge lands on origin while the job runs.
  const other = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-other-')));
  git(other, 'clone', '-q', repo.origin, 'clone');
  writeFile(join(other, 'clone'), 'later.txt', 'later\n');
  commitAll(join(other, 'clone'), 'a later merge');
  git(join(other, 'clone'), 'push', '-q', 'origin', 'main');
  const moved = originHead(repo);
  const at = head(repo);

  const r = runJob(repo, { push: true });
  expect(r.exitCode, r.output).toBe(0);
  expect(r.output).toContain('moved');
  // Nothing pushed, nothing reset to the new tip: the change stays queued for the newer run.
  expect(originHead(repo)).toBe(moved);
  expect(git(repo.origin, 'log', '--format=%s', 'main')).not.toContain('archive: a');
  expect(git(repo.dir, 'rev-parse', 'HEAD')).not.toBe(moved);
  expect(git(repo.dir, 'merge-base', '--is-ancestor', at, 'HEAD')).toBe('');
});

// Review of #560: a refusal made with the reports of an older commit is never written to main.
test('main moved: no refusal is recorded with the older commit\'s reports', () => {
  const repo = ready({ ...changeFiles('a'), ...changeFiles('b') }, ['a', 'b'], ['cap-a', 'cap-b']);
  land(repo, 'queue-a', [queuing('a')]);
  land(repo, 'queue-b', [queuing('b')]);
  // At the commit the reports are of, a's check is not answered: the job would refuse it.
  land(repo, 'plain-check', [(dir) => writeFile(dir, `${CHANGES}/a/specs/cap-a/spec.md`, specOf('cap-a', { extraCheck: 'node never.mjs' }))]);
  // A newer merge on origin, which may well fix that: its own run judges it.
  const other = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-other-')));
  git(other, 'clone', '-q', repo.origin, 'clone');
  writeFile(join(other, 'clone'), 'later.txt', 'later\n');
  commitAll(join(other, 'clone'), 'a later merge');
  git(join(other, 'clone'), 'push', '-q', 'origin', 'main');
  const moved = originHead(repo);

  const r = runJob(repo, { push: true });
  expect(r.exitCode, r.output).toBe(0);
  expect(r.output).toContain('nothing pushed');
  expect(originHead(repo)).toBe(moved);
  const onOrigin = git(repo.origin, 'log', '--format=%s', 'main');
  expect(onOrigin).not.toContain('archive: refused a');
  expect(onOrigin).not.toContain('archive: b');
  expect(git(repo.origin, 'ls-tree', '-r', '--name-only', 'main', `${CHANGES}/a`)).not.toContain('refused.yaml');
});

test('a refusal already recorded pushes nothing', () => {
  const repo = ready(changeFiles('a'), ['a'], ['cap-a']);
  land(repo, 'queue-a', [queuing('a')]);
  land(repo, 'edit-a', [(dir) => writeFile(dir, `${CHANGES}/a/intents/cap-a/intent.md`, `${read(dir, `${CHANGES}/a/intents/cap-a/intent.md`)}\nMore.\n`)]);
  const first = runJob(repo, { push: true });
  expect(first.exitCode).toBe(1);
  expect(subjects(repo)[0]).toBe('archive: refused a');
  const [local, pushed] = [head(repo), originHead(repo)];
  expect(pushed).toBe(local);

  const again = runJob(repo, { push: true });
  expect(again.exitCode).toBe(1);
  expect(head(repo)).toBe(local);
  expect(originHead(repo)).toBe(pushed);
});
