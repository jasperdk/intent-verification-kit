// The change archive-follows-main (#710): a run of the archive workflow follows a moving default
// branch, at most three times after its first attempt. These helpers run the workflow as it is
// laid out, attempt by attempt: each attempt starts on origin's tip at that moment (`queued`),
// runs `results` (a `retest` of that tip) and `prepare` there, a `retest` of each archive commit
// in a checkout of its own, then `push` with `--attempt` and `--tested`; the next attempt runs
// only when `push` sets the job output `moved=true`. A move of the default branch is a commit
// pushed to origin from another clone, before a push or, through a pre-push hook, during it.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { commitAll, git, JOB, type MainRepo, queue, writeFile } from '../archive-after-merge/fixture.js';
import { TEST_COMMAND } from './main-green.js';

/** The attempts of one run: the first and three follows, as the workflow lays them out. */
export const ATTEMPTS = 4;

const tmp = (prefix: string) => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

/** Run the job script as a step of the workflow, in `cwd`, with the job's environment. */
export function job(args: string[], cwd: string, env: Record<string, string> = {}) {
  const full: NodeJS.ProcessEnv = { ...process.env, ...env };
  if (env.IVK_TEST_RESULTS === undefined) delete full.IVK_TEST_RESULTS;
  delete full.GITHUB_OUTPUT;
  delete full.GITHUB_STEP_SUMMARY;
  if (env.GITHUB_OUTPUT !== undefined) full.GITHUB_OUTPUT = env.GITHUB_OUTPUT;
  if (env.GITHUB_STEP_SUMMARY !== undefined) full.GITHUB_STEP_SUMMARY = env.GITHUB_STEP_SUMMARY;
  const r = spawnSync('node', [JOB, ...args], { cwd, encoding: 'utf8', env: full, maxBuffer: 64 * 1024 * 1024 });
  return { exitCode: r.status, signal: r.signal, stdout: r.stdout ?? '', stderr: r.stderr ?? '', output: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/** A checkout of its own of a commit of origin (or of the job's checkout), as a runner has. */
export function checkoutOf(repo: MainRepo, commit: string): string {
  const dir = join(tmp('ivk-runner-'), 'checkout');
  git(repo.dir, 'clone', '-q', '--no-checkout', repo.origin, dir);
  git(dir, 'fetch', '-q', repo.dir, commit);
  git(dir, 'checkout', '-q', '--detach', commit);
  return dir;
}

/** The `GITHUB_OUTPUT` lines a job wrote, as a record. */
export function outputsOf(file: string): Record<string, string> {
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, 'utf8')
      .split('\n')
      .filter((line) => line.includes('='))
      .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
  );
}

/** An empty file for a job's `GITHUB_OUTPUT` or `GITHUB_STEP_SUMMARY`. */
export function ghFile(name: string): string {
  const file = join(tmp('ivk-gh-'), name);
  writeFileSync(file, '');
  return file;
}

/** A clone of origin, the place other pull requests land from while the job runs. */
export function otherClone(repo: MainRepo): string {
  const dir = join(tmp('ivk-other-'), 'clone');
  git(repo.dir, 'clone', '-q', repo.origin, dir);
  return dir;
}

/** Land a commit on origin's main from another clone: a move of the default branch. Gives the new tip. */
export function moveMain(repo: MainRepo, name = 'a later merge'): string {
  const dir = otherClone(repo);
  writeFile(dir, `moves/${name.replace(/\W+/g, '-')}-${Date.now()}.txt`, `${name}\n`);
  commitAll(dir, name);
  git(dir, 'push', '-q', 'origin', 'main');
  return git(dir, 'rev-parse', 'HEAD');
}

/** Land an empty commit on origin's main: a move whose tree equals the tip's. Gives the new tip. */
export function moveMainSameTree(repo: MainRepo): string {
  const dir = otherClone(repo);
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'an empty merge');
  git(dir, 'push', '-q', 'origin', 'main');
  return git(dir, 'rev-parse', 'HEAD');
}

/** Land, with a merge commit, a pull request that queues `id`, from another clone. Gives the new tip. */
export function moveMainQueuing(repo: MainRepo, id: string): string {
  const dir = otherClone(repo);
  git(dir, 'checkout', '-q', '-b', `queue-${id}`);
  queue(dir, id);
  commitAll(dir, `queue ${id}`);
  git(dir, 'checkout', '-q', 'main');
  git(dir, 'merge', '-q', '--no-ff', `queue-${id}`, '-m', `Merge pull request queue-${id}`);
  git(dir, 'push', '-q', 'origin', 'main');
  return git(dir, 'rev-parse', 'HEAD');
}

/**
 * A pre-push hook in the job's checkout that, on its first push only, lands a commit on origin
 * from another clone: a merge after the job's last look at the tip and before `git push`.
 */
export function moveDuringNextPush(repo: MainRepo): void {
  const other = otherClone(repo);
  const marker = join(tmp('ivk-hook-'), 'done');
  const hook = join(repo.dir, '.git', 'hooks', 'pre-push');
  writeFileSync(
    hook,
    '#!/bin/sh\n' +
      'unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE\n' +
      `[ -e ${JSON.stringify(marker)} ] && exit 0\n` +
      `touch ${JSON.stringify(marker)}\n` +
      `cd ${JSON.stringify(other)} || exit 1\n` +
      'git fetch -q origin main && git reset -q --hard origin/main || exit 1\n' +
      'git -c user.name=test -c user.email=test@example.com -c commit.gpgsign=false commit -q --allow-empty -m "a merge in the last moment" || exit 1\n' +
      'git push -q origin main || exit 1\n' +
      'exit 0\n',
  );
  chmodSync(hook, 0o755);
}

export interface Attempt {
  /** The attempt's number, 1 to 4. */
  n: number;
  /** origin's tip when the attempt started: what it tested. */
  tip: string;
  /** The folders of the attempt: the tip's results, the plan, the verdicts of the archive commits. */
  dirs: { results: string; plan: string; verdicts: string };
  /** The archive commits prepare made. */
  commits: string[];
  /** The job outputs of push (moved, tested). */
  outputs: Record<string, string>;
  /** What each job printed. */
  jobs: Record<string, string>;
  /** What push wrote to the step summary. */
  summary: string;
  exitCode: number | null;
}

export interface FollowOptions {
  /** Called in attempt n after the archive commits are tested and before push: a move of the branch. */
  beforePush?: Record<number, () => void>;
  /** Called in attempt n after `results` and before `prepare`, with the attempt so far: to alter what it hands on. */
  afterResults?: Record<number, (attempt: Attempt) => void>;
  /** More environment for every job of the run. */
  env?: Record<string, string>;
}

/** The exit code of the run's last push, the attempts and what every job printed. */
export interface FollowRun {
  exitCode: number | null;
  attempts: Attempt[];
  output: string;
  summary: string;
}

/** One run of the archive workflow: up to four attempts, each on origin's tip at its start. */
export function runFollowing(repo: MainRepo, options: FollowOptions = {}): FollowRun {
  const attempts: Attempt[] = [];
  let tested = '';
  for (let n = 1; n <= ATTEMPTS; n++) {
    const suffix = n === 1 ? '' : `_${n}`;
    const env = { IVK_TOOL_LOG: repo.log, ...(options.env ?? {}) };
    // queued: the tip at this moment.
    git(repo.dir, 'fetch', '-q', 'origin', 'main');
    git(repo.dir, 'checkout', '-q', '-B', 'main', 'origin/main');
    const tip = git(repo.dir, 'rev-parse', 'HEAD');
    const tools = tmp('ivk-tools-');
    const attempt: Attempt = { n, tip, dirs: { results: tmp('ivk-results-'), plan: tmp('ivk-plan-'), verdicts: tmp('ivk-verdicts-') }, commits: [], outputs: {}, jobs: {}, summary: '', exitCode: null };
    attempts.push(attempt);

    const results = job(['retest', '--commit', tip, '--test', TEST_COMMAND, '--out', attempt.dirs.results], checkoutOf(repo, tip), {
      ...env,
      GITHUB_JOB: `results${suffix}`,
      IVK_TEST_RESULTS: join(attempt.dirs.results, 'reports'),
    });
    attempt.jobs.results = results.output;
    if (results.exitCode !== 0) {
      attempt.exitCode = results.exitCode;
      break;
    }
    options.afterResults?.[n]?.(attempt);

    const prepareOutputs = ghFile('output');
    const prepare = job(['prepare', '--results', attempt.dirs.results, '--tools', tools, '--build', 'true', '--out', attempt.dirs.plan], repo.dir, {
      ...env,
      GITHUB_JOB: `prepare${suffix}`,
      GITHUB_OUTPUT: prepareOutputs,
    });
    attempt.jobs.prepare = prepare.output;
    if (prepare.exitCode !== 0) {
      attempt.exitCode = prepare.exitCode;
      break;
    }
    const prepared = outputsOf(prepareOutputs);
    attempt.commits = JSON.parse(prepared.commits ?? '[]') as string[];
    for (const commit of attempt.commits) {
      const r = job(['retest', '--plan', attempt.dirs.plan, '--commit', commit, '--test', TEST_COMMAND, '--out', join(attempt.dirs.verdicts, commit)], checkoutOf(repo, tip), {
        ...env,
        GITHUB_JOB: `retest${suffix}`,
        IVK_TEST_RESULTS: join(attempt.dirs.verdicts, commit, 'reports'),
      });
      attempt.jobs[`retest ${commit.slice(0, 12)}`] = r.output;
    }

    options.beforePush?.[n]?.();

    const pushOutputs = ghFile('output');
    const summary = ghFile('summary');
    const push = job(
      [
        'push',
        '--plan', attempt.dirs.plan,
        '--plan-sha256', prepared.plan_sha256 ?? '',
        '--tip', prepared.tip ?? '',
        '--verdicts', attempt.dirs.verdicts,
        '--tools', tools,
        '--build', 'true',
        '--branch', 'main',
        '--attempt', String(n),
        '--tested', tested,
        '--push',
      ],
      repo.dir,
      { ...env, GITHUB_JOB: `archive${suffix}`, GITHUB_OUTPUT: pushOutputs, GITHUB_STEP_SUMMARY: summary },
    );
    attempt.jobs.push = push.output;
    attempt.outputs = outputsOf(pushOutputs);
    attempt.summary = readFileSync(summary, 'utf8');
    attempt.exitCode = push.exitCode;
    tested = attempt.outputs.tested ?? tested;
    if (push.exitCode !== 0 || attempt.outputs.moved !== 'true') break;
  }
  const last = attempts[attempts.length - 1];
  return {
    exitCode: last.exitCode,
    attempts,
    output: attempts.flatMap((a) => Object.entries(a.jobs).map(([name, text]) => `[attempt ${a.n} ${name}]\n${text}`)).join('\n'),
    summary: attempts.map((a) => a.summary).join('\n'),
  };
}

/** The archive commits on origin's main, newest first, as subjects. */
export const originSubjects = (repo: MainRepo) => git(repo.origin, 'log', '--format=%s', 'main').split('\n');

/** The commits on origin's main whose subject is `archive: <id>` for some change, newest first. */
export const archiveCommitsOnOrigin = (repo: MainRepo) =>
  git(repo.origin, 'log', '--format=%H %s', 'main')
    .split('\n')
    .filter((line) => / archive: (?!refused )/.test(line))
    .map((line) => line.split(' ')[0]);
