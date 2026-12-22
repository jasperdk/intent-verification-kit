// The change archive-follows-main (#710): when the default branch moves while the archive job
// runs, the same run archives on the new tip, at most three times after its first attempt, and a
// run that fails names a cause. The job runs as the workflow lays it out, attempt by attempt
// (`tests/archive/follow-flow.ts`). Approvals here are made by the test helpers, in temporary
// projects.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { BIN } from '../helpers/build.js';
import { runner } from '../archive/main-green.js';
import {
  ATTEMPTS,
  archiveCommitsOnOrigin,
  moveDuringNextPush,
  moveMain,
  moveMainQueuing,
  moveMainSameTree,
  originSubjects,
  runFollowing,
} from '../archive/follow-flow.js';
import { approveAndVerify, CANONICAL_CAP, CHANGES, changeFiles, commitAll, git, land, ledgerIds, mainRepo, type MainRepo, queue, sel, testsOf } from './fixture.js';

vi.setConfig({ testTimeout: 600_000 });

const CANONICAL_TESTS = ['cap works', 'cap holds'];

/** A project on main with these files and test runner, whose changes `ids` are approved and verified there. */
function ready(files: Record<string, string>, ids: string[], runnerText: string): MainRepo {
  const repo = mainRepo({ ...files, 'tests/run.mjs': runnerText }, []);
  for (const id of ids) approveAndVerify(repo.dir, id);
  commitAll(repo.dir, 'approved and verified');
  git(repo.dir, 'push', '-q', 'origin', 'main');
  return repo;
}

/** Two changes a and b, approved and verified, with a runner whose every test passes. */
const twoChanges = () => ready({ ...CANONICAL_CAP, ...changeFiles('a'), ...changeFiles('b') }, ['a', 'b'], runner([...CANONICAL_TESTS, ...testsOf('cap-a'), ...testsOf('cap-b')]));

const queuing = (id: string) => (dir: string) => queue(dir, id);
const short = (sha: string) => sha.slice(0, 12);
const onOrigin = (repo: MainRepo, path: string) => git(repo.origin, 'ls-tree', '-r', '--name-only', 'main', path);
const originLedger = (repo: MainRepo) => {
  git(repo.dir, 'fetch', '-q', 'origin', 'main');
  git(repo.dir, 'checkout', '-q', '-B', 'main', 'origin/main');
  return ledgerIds(repo.dir);
};
/** The commit a verdict file is of, or null. */
const verdictOf = (dir: string, commit: string) => {
  const file = join(dir, commit, 'verdict.json');
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { commit: string }).commit : null;
};

test('a run follows a default branch that moved before the push', () => {
  const repo = twoChanges();
  land(repo, 'queue-a', [queuing('a')]);
  land(repo, 'queue-b', [queuing('b')]);

  const run = runFollowing(repo, { beforePush: { 1: () => moveMain(repo) } });
  expect(run.exitCode, run.output).toBe(0);
  expect(run.attempts).toHaveLength(2);
  const [first, second] = run.attempts;
  expect(first.outputs.moved).toBe('true');
  expect(first.tip).not.toBe(second.tip);
  // Both changes archived on the new tip, in queuing order, each archive commit tested there.
  expect(originSubjects(repo).slice(0, 2)).toEqual(['archive: b', 'archive: a']);
  expect(git(repo.origin, 'merge-base', '--is-ancestor', second.tip, 'main')).toBe('');
  const pushed = archiveCommitsOnOrigin(repo);
  expect(pushed).toHaveLength(2);
  for (const commit of pushed) {
    expect(second.commits).toContain(commit);
    expect(verdictOf(second.dirs.verdicts, commit)).toBe(commit);
  }
  // The output names both tips.
  expect(run.output).toContain(short(first.tip));
  expect(run.output).toContain(short(second.tip));
  expect(first.jobs.push).toMatch(/follow/i);
  expect(first.jobs.push).toContain(short(second.tip));
});

test('a push rejected as not a fast-forward is followed as a move', () => {
  const repo = twoChanges();
  land(repo, 'queue-a', [queuing('a')]);
  moveDuringNextPush(repo);

  const run = runFollowing(repo);
  expect(run.exitCode, run.output).toBe(0);
  expect(run.attempts).toHaveLength(2);
  expect(run.attempts[0].exitCode, run.attempts[0].jobs.push).toBe(0);
  expect(run.attempts[0].outputs.moved).toBe('true');
  const subjects = originSubjects(repo);
  expect(subjects[0]).toBe('archive: a');
  expect(subjects[1]).toBe('a merge in the last moment');
});

test('a follow reuses no verdict of another commit', () => {
  const repo = twoChanges();
  land(repo, 'queue-a', [queuing('a')]);

  const run = runFollowing(repo, { beforePush: { 1: () => moveMainSameTree(repo) } });
  expect(run.exitCode, run.output).toBe(0);
  const [first, second] = run.attempts;
  expect(git(repo.origin, 'rev-parse', `${first.tip}^{tree}`)).toBe(git(repo.origin, 'rev-parse', `${second.tip}^{tree}`));
  // The new tip and its archive commit are tested on that tip: their verdicts are of those commits.
  expect((JSON.parse(readFileSync(join(second.dirs.results, 'verdict.json'), 'utf8')) as { commit: string }).commit).toBe(second.tip);
  expect(second.commits).toHaveLength(1);
  expect(first.commits).not.toContain(second.commits[0]);
  expect(verdictOf(second.dirs.verdicts, second.commits[0])).toBe(second.commits[0]);
  expect(archiveCommitsOnOrigin(repo)).toEqual(second.commits);

  // Handed the tip's verdict of the first attempt, of a commit with an equal tree, the job judges nothing on it.
  const other = twoChanges();
  land(other, 'queue-a', [queuing('a')]);
  let firstResults = '';
  const reused = runFollowing(other, {
    beforePush: { 1: () => moveMainSameTree(other) },
    afterResults: {
      1: (attempt) => {
        firstResults = attempt.dirs.results;
      },
      2: (attempt) => writeFileSync(join(attempt.dirs.results, 'verdict.json'), readFileSync(join(firstResults, 'verdict.json'))),
    },
  });
  expect(reused.exitCode, reused.output).toBe(1);
  expect(reused.attempts).toHaveLength(2);
  const [r1, r2] = reused.attempts;
  expect(r2.jobs.push).toContain(short(r1.tip));
  expect(r2.jobs.push).toContain(short(r2.tip));
  expect(archiveCommitsOnOrigin(other)).toEqual([]);
  expect(onOrigin(other, `${CHANGES}/a`)).not.toContain('refused.yaml');
});

test('a run gives up after three follows and names the tips and the queue', () => {
  const repo = twoChanges();
  const queuedBy = land(repo, 'queue-a', [queuing('a')]);
  const date = git(repo.dir, 'log', '-1', '--format=%cs', queuedBy);
  let last = '';
  const move = () => {
    last = moveMain(repo);
  };

  const run = runFollowing(repo, { beforePush: { 1: move, 2: move, 3: move, 4: move } });
  expect(run.attempts).toHaveLength(ATTEMPTS);
  for (const attempt of run.attempts.slice(0, 3)) {
    expect(attempt.exitCode, attempt.jobs.push).toBe(0);
    expect(attempt.outputs.moved).toBe('true');
  }
  const final = run.attempts[3];
  expect(run.exitCode, final.jobs.push).toBe(1);
  // Nothing pushed, no refusal recorded, the change still queued.
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(last);
  expect(archiveCommitsOnOrigin(repo)).toEqual([]);
  expect(originSubjects(repo).some((s) => s.startsWith('archive:'))).toBe(false);
  expect(onOrigin(repo, `${CHANGES}/a`)).toContain('queued.yaml');
  expect(onOrigin(repo, `${CHANGES}/a`)).not.toContain('refused.yaml');
  // It says it gave up, the four tips it tested, the last tip and the queue with its date.
  for (const text of [final.jobs.push, final.summary]) {
    expect(text).toMatch(/gave up on a moving default branch/);
    for (const attempt of run.attempts) expect(text).toContain(short(attempt.tip));
    expect(text).toContain(short(last));
    expect(text).toMatch(new RegExp(`^- a, queued by ${short(queuedBy)} on ${date}`, 'm'));
  }
});

test('a failed run never lists an empty cause', () => {
  // The merged code's verify marks the default branch not sound and names no failing check.
  const silent =
    "import { appendFileSync } from 'node:fs';\n" +
    "appendFileSync(process.env.IVK_TOOL_LOG, 'trusted ' + process.argv.slice(2).join(' ') + '\\n');\n" +
    "if (process.argv[2] === 'verify') { console.log(JSON.stringify({ ok: false, failures: [] })); process.exit(1); }\n" +
    `await import(${JSON.stringify(BIN)});\n`;
  const repo = ready({ ...CANONICAL_CAP, ...changeFiles('a'), 'bin/ivk.js': silent }, ['a'], runner([...CANONICAL_TESTS, ...testsOf('cap-a')]));
  land(repo, 'queue-a', [queuing('a')]);
  const before = git(repo.origin, 'rev-parse', 'main');

  const run = runFollowing(repo);
  expect(run.exitCode, run.output).toBe(1);
  const [attempt] = run.attempts;
  for (const text of [attempt.jobs.push, attempt.summary]) {
    expect(text).toMatch(/names no failure/);
    expect(text).toContain(short(attempt.tip));
    // The step that holds the reason: the retest step of the job results.
    expect(text).toMatch(/\bresults\b/);
  }
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(before);
});

test('changes queued longest are archived first across follows and runs', () => {
  // A move that queues b while the job follows: a, already in the run, comes first.
  const repo = twoChanges();
  land(repo, 'queue-a', [queuing('a')]);
  const run = runFollowing(repo, { beforePush: { 1: () => moveMainQueuing(repo, 'b') } });
  expect(run.exitCode, run.output).toBe(0);
  expect(originSubjects(repo).slice(0, 2)).toEqual(['archive: b', 'archive: a']);
  expect(originLedger(repo)).toEqual(['a', 'b']);

  // A run that gives up moves nobody back in line: the next run archives a first.
  const other = twoChanges();
  land(other, 'queue-a', [queuing('a')]);
  const move = () => moveMain(other);
  const gaveUp = runFollowing(other, { beforePush: { 1: () => moveMainQueuing(other, 'b'), 2: move, 3: move, 4: move } });
  expect(gaveUp.exitCode, gaveUp.output).toBe(1);
  const said = gaveUp.attempts[3].jobs.push;
  expect(said.search(/^- a, queued/m), said).toBeGreaterThanOrEqual(0);
  expect(said.search(/^- a, queued/m)).toBeLessThan(said.search(/^- b, queued/m));
  const next = runFollowing(other);
  expect(next.exitCode, next.output).toBe(0);
  expect(originLedger(other)).toEqual(['a', 'b']);
});

test('a followed push pushes only commits with a sound verdict of their own', () => {
  // On the new tip, b's archive breaks a canonical check: it is left out, a is pushed.
  const repo = ready(
    { ...CANONICAL_CAP, ...changeFiles('a'), ...changeFiles('b') },
    ['a', 'b'],
    runner([...CANONICAL_TESTS, ...testsOf('cap-a'), ...testsOf('cap-b')], [{ test: 'cap works', whenExists: 'ivk/intents/cap-b/intent.md' }]),
  );
  land(repo, 'queue-a', [queuing('a')]);
  land(repo, 'queue-b', [queuing('b')]);
  const run = runFollowing(repo, { beforePush: { 1: () => moveMain(repo) } });
  expect(run.exitCode, run.output).toBe(1);
  const second = run.attempts[1];
  expect(second.jobs.push).toContain(sel('cap works'));
  const pushed = archiveCommitsOnOrigin(repo);
  expect(pushed).toHaveLength(1);
  for (const commit of pushed) {
    const verdict = JSON.parse(readFileSync(join(second.dirs.verdicts, commit, 'verdict.json'), 'utf8')) as { commit: string; validate: { errors: number }; verify: { ok: boolean } };
    expect(verdict.commit).toBe(commit);
    expect(verdict.validate.errors).toBe(0);
    expect(verdict.verify.ok).toBe(true);
  }
  expect(originSubjects(repo)).toContain('archive: refused b');
  expect(originSubjects(repo)).not.toContain('archive: b');
  // A fast-forward of the tip the attempt tested: never forced.
  expect(git(repo.origin, 'merge-base', '--is-ancestor', second.tip, 'main')).toBe('');
});

test('a run after one that followed and pushed archives no change twice', () => {
  const repo = twoChanges();
  land(repo, 'queue-a', [queuing('a')]);
  const run = runFollowing(repo, { beforePush: { 1: () => moveMain(repo) } });
  expect(run.exitCode, run.output).toBe(0);
  const pushed = git(repo.origin, 'rev-parse', 'main');

  // The run of the push it followed starts after it: on the tip of that moment.
  const later = runFollowing(repo);
  expect(later.exitCode, later.output).toBe(0);
  expect(git(repo.origin, 'rev-parse', 'main')).toBe(pushed);
  expect(originLedger(repo)).toEqual(['a']);
  expect(later.attempts[0].commits).toEqual([]);
});
