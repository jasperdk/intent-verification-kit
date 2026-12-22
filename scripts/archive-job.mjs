#!/usr/bin/env node
// The archive job (archive-after-merge, archive-keeps-main-green, archive-follows-main): run by
// .github/workflows/archive.yml on the default branch after a merge. It archives every queued
// change, one commit each, in the order their queuing merges entered the branch, tests each
// archive commit as the default branch's CI would, and pushes only the sound ones.
//
// It trusts no code of a pull request with the credential. Which tool to trust is found here with
// plain git, never by a built ivk: each queued change is archived, guarded and ledger-checked only
// by ivk built from the first parent of its queuing commit (the newest commit on the first-parent
// chain that added or changed its queued.yaml), and only when that commit is a merge commit.
// Protected like the guard workflow: a pull request that changes or removes this file fails the
// guard.
//
// One subcommand per job of the workflow, and `report` for its last job. A run holds its first
// attempt and up to MAX_FOLLOWS follows (archive-follows-main): each attempt starts on the
// default branch's tip at that moment, and runs retest, prepare, retest of each archive commit and
// push there. An attempt whose push finds the branch moved pushes nothing, and the next attempt
// archives the changes still queued on the new tip and tests everything again:
//
//   node scripts/archive-job.mjs retest --commit <sha> --out <dir> [--plan <dir>] [--test <command>]
//     Without the credential. Checks out <sha> (from <plan>/archive.bundle when given), runs the
//     tests with IVK_TEST_RESULTS set (default <out>/reports), then that commit's own
//     `node bin/ivk.js validate --json` and `node bin/ivk.js verify --results <reports> --json`, as
//     the default branch's CI runs them, and writes <out>/verdict.json. --test is how the tests
//     run (default: npm test); a failing test fails nothing here.
//
//   node scripts/archive-job.mjs prepare --results <dir> --tools <dir> --out <dir> [--build <command>]
//     Without the credential; runs only the pinned tools. <results> is the `retest` output of the
//     checked-out commit. When a canonical check fails there, it archives nothing. Otherwise it
//     archives each queued change as before (archive --no-run with those reports, the guard and
//     ivk ledger --check on the archive commit), and runs the pin's validate before and after each
//     archive: an archive that makes another open change report a new error waits for that change.
//     Writes <out>/plan.json and <out>/archive.bundle, sets the job outputs commits, tip and
//     plan_sha256 (in $GITHUB_OUTPUT when set), and leaves the checkout where it was.
//
//   node scripts/archive-job.mjs push --plan <dir> --plan-sha256 <hash> --tip <sha> --verdicts <dir>
//                                     --tools <dir> [--build <command>] [--branch <name>] [--push]
//     With the credential. Checks that plan.json is the one prepare made (its hash is a job output
//     of prepare, which no other job can change) and that the bundle's commits are the plan's, on
//     the checked-out commit. Runs the guard and ivk ledger --check of the pins on each archive
//     commit again, reads each commit's verdict (<verdicts>/<commit>/verdict.json), and pushes
//     the archive commits up to the first one that is not sound, then the refusal records. Starts no
//     test and no command a check names. The changes after a left-out archive stay queued: the push
//     starts the next run, which archives them again on what was pushed and tests them again.
//     --attempt <n> is the attempt's number (default 1) and --tested <sha,...> the tips the earlier
//     attempts tested; it sets the job outputs moved (true when it found the branch moved) and
//     tested (those tips and its own).
//
//   node scripts/archive-job.mjs report --needs <json>
//     The workflow's last job, run whatever happened before: <json> is toJSON(needs). Names each
//     job that failed (a timeout is a failure to GitHub) or was cancelled, and each job skipped
//     because a job it needs did not succeed. A job skipped by its own condition is not named.
//
// What the job's own environment does is no refusal (archive-job-environment). A pinned tool that
// does not build, a check that could not start or was stopped by a signal, and a check that stops
// without a result (an exit code other than 0 or 1, or a crash) on the archive commit and on its
// parent alike keep the change queued with no refusal record: the run fails naming it, and the next
// run archives the change again. A finding, or a check that stops without a result on the archive
// commit but runs to one on its parent, is the commit's: a refusal naming the implementer's step.
//
// SIGINT and SIGTERM end the script at once. A watcher it starts undoes what the run left open:
// worktrees, temporary folders, part-written plans and verdicts, and commits and refusal records
// not yet pushed. Nothing is pushed after the signal.
//
// --tools  a folder outside the checkout: each pinned tool is built in <tools>/<commit>
// --build  how a tool is built in its folder (default: npm ci && npm run build)
// --push   push to origin, a fast-forward, never forced. When the branch has moved past the
//          checked-out commit before the push, or the push is rejected and the branch has moved,
//          nothing is pushed (no archive commit, no refusal record) and the job output moved is
//          true: the next attempt follows. In the attempt after the last follow it gives up.
//
// Exit 0: nothing refused (a change that only waits for the owner's acceptance stays queued), or
// the branch moved and the next attempt follows it.
// Exit 1: a change was refused or waits for another change, a change stays queued for the job's
// own environment, a canonical check fails on the default branch before any archive, the run gave
// up on a moving default branch, or (report) a job did not succeed; each is named, and a refusal
// is recorded in its refused.yaml when the job knows its queuing commit.
// Exit 2: wrong usage, a checkout the job cannot work in, a plan or commit that is not what
// prepare made, or an error of the script itself. Ended by a signal: the signal's exit.
//
// Every exit other than 0 that the script makes prints its cause and appends it to the step
// summary ($GITHUB_STEP_SUMMARY) when that is set.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHANGES = 'ivk/changes';
const QUEUE_FILE = 'queued.yaml';
const REFUSAL_FILE = 'refused.yaml';
const PLAN_FILE = 'plan.json';
const BUNDLE_FILE = 'archive.bundle';
const VERDICT_FILE = 'verdict.json';
/** How many times a run follows a moving default branch after its first attempt. */
const MAX_FOLLOWS = 3;

/** Append lines to the step summary, when the job has one. Never throws. */
function summary(lines) {
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  try {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
  } catch {
    // the output above still names the cause
  }
}

/** End with `code`, the cause printed and written to the step summary. */
function fail(code, lines) {
  const text = lines.filter((line) => line.trim() !== '');
  if (text.length === 0) text.push('archive job: stopped without a cause it could name; this is a fault of the job script');
  process.stderr.write(`${text.join('\n')}\n`);
  summary(['### Archive job', '', ...text.map((line) => (line.startsWith('- ') ? line : `${line}  `))]);
  process.exit(code);
}

function usage(message) {
  fail(2, [`archive job: ${message}`]);
}

// An error of the script itself is a cause too: named, with the step summary, exit 2.
process.on('uncaughtException', (error) => {
  fail(2, [`archive job: the job script stopped on an error of its own: ${error?.stack ?? error}`]);
});

const SUBCOMMANDS = {
  retest: { values: ['commit', 'out', 'plan', 'test'], flags: [], required: ['commit', 'out'] },
  prepare: { values: ['results', 'tools', 'out', 'build'], flags: [], required: ['results', 'tools', 'out'] },
  push: { values: ['plan', 'plan-sha256', 'tip', 'verdicts', 'tools', 'build', 'branch', 'attempt', 'tested'], flags: ['push'], required: ['plan', 'plan-sha256', 'verdicts', 'tools'] },
  report: { values: ['needs'], flags: [], required: ['needs'] },
};

function options(argv) {
  const [command, ...rest] = argv;
  const spec = SUBCOMMANDS[command];
  if (spec === undefined) usage(`the first argument is one of ${Object.keys(SUBCOMMANDS).join(', ')}, not ${command ?? 'nothing'}`);
  const opts = { command, build: 'npm ci && npm run build', test: 'npm test', push: false };
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    const name = arg.startsWith('--') ? arg.slice(2) : null;
    if (name !== null && spec.flags.includes(name)) opts[name] = true;
    else if (name !== null && spec.values.includes(name)) {
      if (rest[i + 1] === undefined) usage(`${arg} needs a value`);
      opts[name] = rest[++i];
    } else usage(`unknown argument ${arg} for ${command}`);
  }
  for (const name of spec.required) if (opts[name] === undefined) usage(`${command}: --${name} is required`);
  for (const name of ['results', 'tools', 'out', 'plan', 'verdicts']) if (opts[name] !== undefined) opts[name] = resolve(opts[name]);
  if (command === 'push') {
    const attempt = Number(opts.attempt ?? '1');
    if (!Number.isInteger(attempt) || attempt < 1 || attempt > MAX_FOLLOWS + 1) usage(`--attempt is a number from 1 to ${MAX_FOLLOWS + 1}, not ${opts.attempt}`);
    opts.attempt = attempt;
    opts.tested = (opts.tested ?? '').split(',').filter(Boolean);
  }
  return opts;
}

// ---- an interrupted run leaves nothing half-done ----
//
// SIGINT and SIGTERM end this script at once, as SIGKILL does: no listener of it would run while
// it waits in spawnSync, and none runs for SIGKILL. So what a run would leave half-done is written
// to a journal before it is made, and a watcher, a detached process this script starts, undoes
// what is still open once the script's process has ended. A run that ends by itself (exit 0, 1 or
// 2) undoes it in an exit handler. The kinds:
//   worktree  a worktree of the checkout: removed, and git's record of it pruned
//   head      the checkout moved from a commit by commits not yet pushed: reset to it, and the files
//             under ivk/ that are untracked now and were not when it was opened removed
//   rm        a temporary folder, or a file not yet whole: removed
// Plans and verdicts are written whole or not at all: to a part file, then renamed.

/** How the script starts its watcher: never typed, not a subcommand. */
const WATCH = '--undo-after-exit';

/** Undo what the journal holds open, in the checkout `cwd`. Never throws. */
function undo(file, cwd) {
  let entries;
  try {
    entries = readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line) => {
        try {
          return [JSON.parse(line)];
        } catch {
          return []; // an empty line, or one the end cut short
        }
      });
  } catch {
    return;
  }
  const open = new Map();
  for (const entry of entries) {
    const key = `${entry.kind}\u0000${entry.path}`;
    if (entry.done === true) open.delete(key);
    else open.set(key, entry);
  }
  const items = [...open.values()];
  const quiet = (...args) => spawnSync('git', args, { cwd, stdio: 'ignore' });
  const remove = (path) => {
    try {
      rmSync(path, { recursive: true, force: true });
    } catch {
      // nothing more can be done here
    }
  };
  for (const item of items.filter((i) => i.kind === 'worktree')) {
    quiet('worktree', 'remove', '--force', item.path);
    remove(item.path);
  }
  if (items.some((i) => i.kind === 'worktree')) quiet('worktree', 'prune');
  for (const item of items.filter((i) => i.kind === 'head')) {
    quiet('reset', '-q', '--hard', item.path);
    for (const path of untrackedUnderIvk(cwd)) if (!(item.keep ?? []).includes(path)) remove(join(cwd, path));
  }
  for (const item of items.filter((i) => i.kind === 'rm')) remove(item.path);
}

/** The untracked files under ivk/ of a checkout, as git names them. */
function untrackedUnderIvk(cwd) {
  const r = spawnSync('git', ['ls-files', '--others', '-z', '--', 'ivk'], { cwd, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split('\u0000').filter(Boolean) : [];
}

/** The watcher: once the process `parent` has ended, undo what its journal holds open. */
function watch(file, parent) {
  const timer = setInterval(() => {
    if (process.ppid === parent) return;
    clearInterval(timer);
    undo(file, process.cwd());
    rmSync(dirname(file), { recursive: true, force: true });
  }, 50);
}

let journal = null;

/** Start the journal and its watcher; a run without them still runs, as before. */
function startJournal(cwd) {
  try {
    const folder = mkdtempSync(join(tmpdir(), 'ivk-archive-job-'));
    journal = join(folder, 'journal');
    writeFileSync(journal, '');
    const watcher = spawn(process.execPath, [fileURLToPath(import.meta.url), WATCH, journal, String(process.pid)], { cwd, detached: true, stdio: 'ignore' });
    watcher.on('error', () => {});
    watcher.unref();
  } catch {
    journal = null;
  }
  process.on('exit', () => {
    if (journal === null) return;
    undo(journal, cwd);
    rmSync(dirname(journal), { recursive: true, force: true });
  });
}

const note = (entry) => {
  if (journal !== null) appendFileSync(journal, `${JSON.stringify(entry)}\n`);
};
/** Something an interrupted run would leave: undone unless it is closed first. */
const opened = (kind, path, extra = {}) => note({ kind, path, ...extra });
const closed = (kind, path) => note({ kind, path, done: true });

/**
 * For the tests only: end this process with a signal at a named point, as a signal arriving there
 * would. IVK_ARCHIVE_JOB_STOP=<point>:<signal>, where <point> is worktree (a worktree of a commit
 * is held), plan or verdict (the file is being written) or record (a refusal record is written
 * and not yet committed). The workflow never sets it.
 */
function stopPoint(point) {
  const [at, signal] = (process.env.IVK_ARCHIVE_JOB_STOP ?? '').split(':');
  if (at === point) process.kill(process.pid, signal || 'SIGTERM');
}

/** Write a file whole or not at all. */
function writeWhole(path, text, point) {
  const part = `${path}.part-${process.pid}`;
  opened('rm', part);
  writeFileSync(part, text);
  stopPoint(point);
  renameSync(part, path);
  closed('rm', part);
}

const watching = process.argv[2] === WATCH;
const opts = watching ? null : options(process.argv.slice(2));
const root = process.cwd();

function run(command, args, cwd = root, env = process.env) {
  const r = spawnSync(command, args, { cwd, env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return { ok: r.status === 0, status: r.status, signal: r.signal ?? null, error: r.error ?? null, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

/** git in the checkout, as the job's committer where none is configured. */
function git(...args) {
  const identity = run('git', ['config', 'user.email']).out === '' ? ['-c', 'user.name=ivk archive job', '-c', 'user.email=ivk-archive-job@users.noreply.github.com'] : [];
  return run('git', [...identity, '-c', 'commit.gpgsign=false', ...args]);
}

function must(...args) {
  const r = git(...args);
  if (!r.ok) usage(`git ${args.join(' ')} failed: ${r.err || r.out}`);
  return r.out;
}

const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const readJson = (path) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
};

/** A job output, in $GITHUB_OUTPUT when set. */
function output(name, value) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

// ---- retest: without the credential ----

function retest() {
  if (opts.plan !== undefined) {
    const bundle = join(opts.plan, BUNDLE_FILE);
    if (!existsSync(bundle)) usage(`retest: ${bundle} is missing`);
    must('fetch', '-q', bundle, 'HEAD');
  }
  must('checkout', '-q', '--detach', opts.commit);
  if (must('rev-parse', 'HEAD') !== must('rev-parse', `${opts.commit}^{commit}`)) usage(`retest: the checkout is not ${opts.commit}`);
  const reports = resolve(process.env.IVK_TEST_RESULTS ?? join(opts.out, 'reports'));
  mkdirSync(reports, { recursive: true });
  const env = { ...process.env, IVK_TEST_RESULTS: reports };
  // A failed test fails no step here: the verdict says what failed.
  const tests = spawnSync('sh', ['-c', opts.test], { cwd: root, env, stdio: 'inherit' });
  const ivk = (args) => run(process.execPath, [join(root, 'bin', 'ivk.js'), ...args], root, env);
  const validate = ivk(['validate', '--json']);
  const verify = ivk(['verify', '--results', reports, '--json']);
  const validated = (() => {
    try {
      const data = JSON.parse(validate.out);
      const issues = (data.files ?? []).flatMap((f) => (f.issues ?? []).filter((i) => i.level === 'error').map((i) => ({ path: f.path, line: i.line, code: i.code, message: i.message })));
      return { exit: validate.status, errors: data.errors ?? issues.length, issues };
    } catch {
      return { exit: validate.status, errors: null, issues: [], unread: (validate.err || validate.out).slice(-2000) };
    }
  })();
  const verified = (() => {
    try {
      const data = JSON.parse(verify.out);
      return { exit: verify.status, ok: data.ok === true, failures: (data.failures ?? []).map((f) => ({ command: f.command, status: f.status, tail: f.tail ?? '' })) };
    } catch {
      return { exit: verify.status, ok: false, failures: [], unread: (verify.err || verify.out).slice(-2000) };
    }
  })();
  mkdirSync(opts.out, { recursive: true });
  // The job whose output holds the reason, for a verdict that names no failure.
  const verdict = { commit: must('rev-parse', 'HEAD'), job: process.env.GITHUB_JOB ?? null, tests: tests.status, validate: validated, verify: verified };
  writeWhole(join(opts.out, VERDICT_FILE), `${JSON.stringify(verdict, null, 2)}\n`, 'verdict');
  process.stdout.write(
    `archive job: ${verdict.commit.slice(0, 12)}: validate ${validated.errors === 0 ? 'has no error' : `reports ${validated.errors ?? 'an unreadable result'} error(s)`}; ` +
      `${verified.ok ? 'every canonical check passes' : `${verified.failures.length || 'some'} canonical check(s) fail`}\n`,
  );
}

/**
 * Whether a verdict says the commit `commit` is sound, and if not, why, as lines. A verdict of
 * another commit is never used. A verdict that marks the commit not sound and names no failing
 * check and no validate error says so, with the commit and the step that holds the reason.
 */
function judged(verdict, commit) {
  const step = (job) => `read the output of the step "node scripts/archive-job.mjs retest" in the job ${job ?? 'that tested it'}`;
  if (verdict === null) return { sound: false, reasons: [`the verdict of ${commit.slice(0, 12)} names no failure: it is missing or does not read (no test report, or one the job cannot read); ${step(null)}`], checks: [] };
  if (verdict.commit !== commit) {
    return { sound: false, reasons: [`the verdict handed on is of ${String(verdict.commit).slice(0, 12)}, not of ${commit.slice(0, 12)}, the commit tested here; no verdict of another commit is used`], checks: [] };
  }
  const noFailure = (what) => `the verdict of ${commit.slice(0, 12)} names no failure: ${what}; ${step(verdict.job)}`;
  const reasons = [];
  if (verdict.validate?.errors !== 0) {
    reasons.push(
      ...(verdict.validate?.issues ?? []).map((i) => `ivk validate: ${i.line === undefined ? i.path : `${i.path}:${i.line}`} ${i.code} ${i.message}`),
    );
    if (reasons.length === 0) reasons.push(noFailure(`ivk validate does not pass and names no error${verdict.validate?.unread ? ` (it said: ${verdict.validate.unread})` : ''}`));
  }
  const checks = (verdict.verify?.failures ?? []).map((f) => f.command);
  for (const command of checks) reasons.push(`the canonical check \`${command}\` fails`);
  if (verdict.verify?.ok !== true && checks.length === 0) {
    reasons.push(noFailure(`ivk verify does not pass and names no failing check${verdict.verify?.unread ? ` (it said: ${verdict.verify.unread})` : ''}`));
  }
  return { sound: reasons.length === 0, reasons, checks };
}

// ---- prepare and push: the pinned tools ----

/** The open changes that hold a queue record. */
function queuedChanges() {
  const dir = join(root, CHANGES);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'archive' && existsSync(join(dir, e.name, QUEUE_FILE)))
    .map((e) => e.name)
    .sort();
}

/** The newest commit on the first-parent chain of `ref` that added or changed the change's queue record, or null. */
function queuingCommit(id, ref = 'HEAD') {
  const r = git('log', ref, '--first-parent', '--diff-filter=AM', '-1', '--format=%H', '--', `${CHANGES}/${id}/${QUEUE_FILE}`);
  return r.ok && r.out !== '' ? r.out : null;
}

/** The changes queued at `ref`, read with plain git, in archive order: oldest queuing merge first, with its date. */
function queueAt(ref) {
  const listed = git('ls-tree', '-r', '--name-only', ref, '--', CHANGES);
  const ids = (listed.ok ? listed.out.split('\n') : [])
    .map((path) => new RegExp(`^${CHANGES}/([^/]+)/${QUEUE_FILE}$`).exec(path)?.[1])
    .filter((id) => id !== undefined && id !== 'archive');
  const chain = git('rev-list', '--first-parent', ref).out.split('\n');
  const position = new Map(chain.map((commit, i) => [commit, i]));
  return ids
    .map((id) => {
      const queuedBy = queuingCommit(id, ref);
      const at = queuedBy === null ? null : git('log', '-1', '--format=%cI', queuedBy).out;
      return { id, queuedBy, at };
    })
    .sort((a, b) => (position.get(b.queuedBy) ?? Infinity) - (position.get(a.queuedBy) ?? Infinity));
}

/** Build ivk from a commit into a folder of its own, outside the checkout, once per commit. */
function toolAt(commit) {
  const dir = join(opts.tools, commit);
  const bin = join(dir, 'bin', 'ivk.js');
  if (existsSync(join(dir, '.ivk-built'))) return { bin };
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const unpack = spawnSync('sh', ['-c', 'git archive --format=tar "$1" | tar -x -C "$2"', 'sh', commit, dir], { cwd: root, encoding: 'utf8' });
  if (unpack.status !== 0) return { error: `git archive of ${commit} failed: ${(unpack.stderr ?? '').trim()}` };
  const build = spawnSync('sh', ['-c', opts.build], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (build.status !== 0) return { error: `"${opts.build}" failed: ${`${build.stdout ?? ''}${build.stderr ?? ''}`.trim().split('\n').slice(-5).join(' / ')}` };
  writeFileSync(join(dir, '.ivk-built'), '');
  return { bin };
}

const ivk = (bin, args, cwd = root) => run(process.execPath, [bin, ...args], cwd);

/** Put the checkout back at a commit: nothing of a refused archive is kept. */
function resetTo(commit, id) {
  must('reset', '-q', '--hard', commit);
  git('clean', '-fdq', '--', `${CHANGES}/${id}`, `${CHANGES}/archive`);
}

/** Stage what an archive of one change wrote: everything under ivk/ but the other changes' folders. */
function stageArchive(id) {
  must('add', '-A', '--', 'ivk', ':(exclude)ivk/changes');
  must('add', '-A', '--', `${CHANGES}/${id}`, `${CHANGES}/archive`);
}

/** `fn` on a detached worktree of a commit in a temporary folder of its own, which is removed again. */
function inTree(commit, fn) {
  const folder = mkdtempSync(join(tmpdir(), 'ivk-archive-commit-'));
  const tree = join(folder, 'head');
  opened('rm', folder);
  opened('worktree', tree);
  const added = git('worktree', 'add', '-q', '--detach', tree, commit);
  // usage() exits the process, which runs no finally: the exit handler removes what is open.
  if (!added.ok) usage(`git worktree add ${commit} failed: ${added.err || added.out}`);
  stopPoint('worktree');
  try {
    return fn(tree);
  } finally {
    // The worktree, and the temporary folder that holds it.
    if (existsSync(tree)) git('worktree', 'remove', '--force', tree);
    rmSync(folder, { recursive: true, force: true });
    closed('worktree', tree);
    closed('rm', folder);
  }
}

/** Node's own last line after an uncaught error: a crash, not a finding. */
const CRASH = /^Node\.js v\d/m;

/**
 * How a check of a pinned tool ended: `pass`, `finding` (exit 1, no crash), `unrun` (it could not
 * start, or a signal stopped it) or `stopped` (it ended without a result: another exit code, or a crash).
 */
function ending(r) {
  if (r.error !== null || r.signal !== null) return 'unrun';
  if (r.status === 0) return 'pass';
  if (r.status === 1 && !CRASH.test(r.err)) return 'finding';
  return 'stopped';
}

/** The checks of a pin on an archive commit. The guard compares with `base`; on a parent, the parent with itself. */
const CHECKS = [
  { name: 'the guard', run: (bin, base, tree) => ivk(bin, ['guard', base, '--head', tree]) },
  { name: 'ivk ledger --check', run: (bin, _base, tree) => ivk(bin, ['ledger', '--check'], tree) },
];

const said = (r) => `${r.out}\n${r.err}`.trim();
const lastLines = (text) => text.split('\n').slice(-5).join(' / ');

/**
 * The guard and the ledger check of a pin on an archive commit, as a project of its own: null when
 * both pass. Otherwise `refused` when the commit is the cause (a finding, or a check that stops
 * without a result on the commit and runs to one on its parent), and `kept` when it is not (a check
 * that could not start or was stopped by a signal, or stops without a result on the parent alike).
 */
function checkCommit(bin, before, commit) {
  const ran = inTree(commit, (tree) => {
    for (const check of CHECKS) {
      const r = check.run(bin, before, tree);
      if (ending(r) !== 'pass') return { check, r };
    }
    return null;
  });
  if (ran === null) return null;
  const { check, r } = ran;
  const end = ending(r);
  if (end === 'finding') return { kind: 'refused', text: `${check.name} fails on the archive commit:\n${said(r)}` };
  if (end === 'unrun') {
    return { kind: 'kept', text: `${check.name} did not run on the archive commit ${commit.slice(0, 12)}: ${r.error?.message ?? `stopped by ${r.signal}`}` };
  }
  // It stopped without a result: the commit's when the same check runs to a result on its parent.
  const onParent = inTree(before, (tree) => check.run(bin, before, tree));
  const parentEnd = ending(onParent);
  if (parentEnd === 'pass' || parentEnd === 'finding') {
    return { kind: 'refused', text: `${check.name} stops without a result on the archive commit and runs to a result on its parent ${before.slice(0, 12)}:\n${said(r)}` };
  }
  return {
    kind: 'kept',
    text: `${check.name} stops without a result on the archive commit ${commit.slice(0, 12)} and on its parent ${before.slice(0, 12)} alike: ${lastLines(said(r))}`,
  };
}

/** The refusal of an archive as ivk printed it: its refusals from the JSON, else what it wrote. */
function refusalOf(result) {
  try {
    const data = JSON.parse(result.out);
    if (Array.isArray(data.refusals) && data.refusals.length > 0) return { reason: data.refusals.join('\n'), waiting: data.waiting === true };
  } catch {
    // not JSON: an older tool, or a crash
  }
  return { reason: (result.err || result.out || `exit ${result.status}`).trim(), waiting: false };
}

/** The errors of the open changes other than `id`, by file, as the pin's validate gives them; null when it does not read. */
function otherErrors(bin, id) {
  const r = ivk(bin, ['validate', '--json']);
  try {
    const data = JSON.parse(r.out);
    const errors = new Map();
    for (const file of data.files ?? []) {
      const m = /^ivk\/changes\/([^/]+)\//.exec(file.path ?? '');
      if (m === null || m[1] === 'archive' || m[1] === id) continue;
      for (const issue of file.issues ?? []) {
        if (issue.level !== 'error') continue;
        const text = `${issue.line === undefined ? file.path : `${file.path}:${issue.line}`} ${issue.code} ${issue.message}`;
        errors.set(`${file.path}\u0000${issue.code}\u0000${issue.message}`, { change: m[1], text });
      }
    }
    return errors;
  } catch {
    return null;
  }
}

/** The refused.yaml a refusal record holds, as the job writes it. */
function recordText(refusal) {
  return (
    `queued_at: ${JSON.stringify(refusal.queuedBy)}\nreason: ${JSON.stringify(refusal.reason)}\n` +
    (refusal.waits_for === undefined ? '' : `waits_for: ${JSON.stringify(refusal.waits_for)}\nerror: ${JSON.stringify(refusal.error)}\n`) +
    (refusal.check === undefined ? '' : `check: ${JSON.stringify(refusal.check)}\n`) +
    (refusal.left_out === true ? 'left_out: true\n' : '')
  );
}

/**
 * Whether the change's refused.yaml records that its archive commit was left out for this
 * queuing commit (a failing check, or a validate error or another finding on the archive
 * commit): it is not archived or tested again until it is queued again, so it holds up no
 * change queued after it.
 */
function leftOut(id, queuedBy) {
  const path = join(root, CHANGES, id, REFUSAL_FILE);
  if (!existsSync(path)) return false;
  const text = readFileSync(path, 'utf8');
  return text.includes(`queued_at: ${JSON.stringify(queuedBy)}`) && /^(check: |left_out: true$)/m.test(text);
}

const STEP = (id) =>
  `Next (implementer): correct the change in a new pull request that runs ivk verify ${id} until it passes and ivk archive ${id} --queue again, merged with a merge commit`;

function prepare() {
  if (git('status', '--porcelain', '--untracked-files=no').out !== '') usage('the checkout has uncommitted changes');
  const start = must('rev-parse', 'HEAD');
  // The archive commits move the checkout; an interrupted run is put back where it was.
  opened('head', start, { keep: untrackedUnderIvk(root) });
  mkdirSync(opts.out, { recursive: true });
  const plan = { sha: start, base_red: null, entries: [], refusals: [], failures: [], lines: [] };
  const finish = () => {
    if (plan.entries.length > 0) must('bundle', 'create', '-q', join(opts.out, BUNDLE_FILE), 'HEAD', `^${start}`);
    writeWhole(join(opts.out, PLAN_FILE), `${JSON.stringify(plan, null, 2)}\n`, 'plan');
    output('commits', JSON.stringify(plan.entries.map((e) => e.commit)));
    output('tip', plan.entries.length > 0 ? plan.entries[plan.entries.length - 1].commit : start);
    output('plan_sha256', sha256(join(opts.out, PLAN_FILE)));
    must('reset', '-q', '--hard', start);
    closed('head', start);
    for (const line of plan.lines) process.stdout.write(`${line}\n`);
    process.stdout.write(`archive job: ${plan.entries.length} archive commit(s) to test, ${plan.refusals.length} refusal(s)\n`);
  };

  // A canonical check that already fails on the default branch refuses no change: nothing is archived.
  const base = judged(readJson(join(opts.results, VERDICT_FILE)), start);
  if (!base.sound) {
    plan.base_red = base.reasons;
    return finish();
  }

  const chain = must('rev-list', '--first-parent', 'HEAD').split('\n');
  const position = new Map(chain.map((commit, i) => [commit, i]));
  const queued = queuedChanges().map((id) => ({ id, queuedBy: queuingCommit(id) }));
  // Oldest queuing merge first; a change without one is named first.
  queued.sort((a, b) => (position.get(b.queuedBy) ?? Infinity) - (position.get(a.queuedBy) ?? Infinity));

  for (const [order, { id, queuedBy }] of queued.entries()) {
    const refuse = (reason, extra = {}) => plan.refusals.push({ id, queuedBy, order, reason, ...extra });
    if (queuedBy === null || !position.has(queuedBy)) {
      plan.failures.push(
        `${id}: has no queuing commit: no commit on the first-parent chain of HEAD added or changed ${CHANGES}/${id}/${QUEUE_FILE}, ` +
          'so the job cannot tell which tool to trust; it stays queued',
      );
      continue;
    }
    if (leftOut(id, queuedBy)) {
      plan.failures.push(`${id}: its archive commit was left out when queued by ${queuedBy.slice(0, 12)}; it is not archived again until it is queued again. ${STEP(id)}`);
      continue;
    }
    const parents = must('rev-list', '--parents', '-n', '1', queuedBy).split(' ').slice(1);
    if (parents.length !== 2) {
      refuse(
        `queued by ${queuedBy}, which is not a merge commit: the job takes its tool only from before a merge commit. ` +
          `Queue it again (ivk archive ${id} --queue) in a pull request that is merged with a merge commit`,
      );
      continue;
    }
    const pin = parents[0];
    const tool = toolAt(pin);
    if (tool.error !== undefined) {
      plan.failures.push(`${id}: the tool from ${pin} (before ${queuedBy}) did not build: ${tool.error}; it stays queued`);
      continue;
    }
    const before = must('rev-parse', 'HEAD');
    const errorsBefore = otherErrors(tool.bin, id);
    const archived = ivk(tool.bin, ['archive', id, '--results', join(opts.results, 'reports'), '--no-run', '--json']);
    if (!archived.ok) {
      const { reason, waiting } = refusalOf(archived);
      resetTo(before, id);
      if (waiting) {
        plan.lines.push(`${id}: waiting for the owner's acceptance (ivk accept ${id}); it stays queued`);
        continue;
      }
      refuse(reason);
      continue;
    }
    stageArchive(id);
    must('commit', '-q', '-m', `archive: ${id}`);
    const commit = must('rev-parse', 'HEAD');
    const checked = checkCommit(tool.bin, before, commit);
    if (checked !== null) {
      resetTo(before, id);
      if (checked.kind === 'kept') plan.failures.push(`${id}: ${checked.text}; not the change's, so it stays queued`);
      else refuse(checked.text);
      continue;
    }
    // An error the archive causes in another open change: the archive waits for that change's correction.
    const errorsAfter = otherErrors(tool.bin, id);
    if (errorsBefore === null || errorsAfter === null) {
      resetTo(before, id);
      plan.failures.push(`${id}: ivk validate of the tool from ${pin.slice(0, 12)} did not give a result to compare; it stays queued`);
      continue;
    }
    const caused = [...errorsAfter].filter(([key]) => !errorsBefore.has(key)).map(([, e]) => e);
    if (caused.length > 0) {
      resetTo(before, id);
      const other = caused[0].change;
      const error = caused.filter((e) => e.change === other).map((e) => e.text).join('; ');
      refuse(
        `waits for ${other}: its archive would make ${other} report ${error}. The owner of ${other} corrects it so that it validates before and after the archive; ` +
          `the first run after that is on the default branch archives ${id} without its being queued again`,
        { waits_for: other, error },
      );
      continue;
    }
    plan.entries.push({ id, commit, parent: before, queuedBy, pin, order });
    plan.lines.push(`${id}: archive commit ${commit.slice(0, 12)} by the tool from ${pin.slice(0, 12)} (before ${queuedBy.slice(0, 12)}), to be tested`);
  }
  finish();
}

function push() {
  if (git('status', '--porcelain', '--untracked-files=no').out !== '') usage('the checkout has uncommitted changes');
  const planFile = join(opts.plan, PLAN_FILE);
  if (!existsSync(planFile)) usage(`push: ${planFile} is missing`);
  if (sha256(planFile) !== opts['plan-sha256']) usage('push: plan.json is not the one prepare made (its hash differs from the job output plan_sha256); nothing is pushed');
  const plan = JSON.parse(readFileSync(planFile, 'utf8'));
  const start = must('rev-parse', 'HEAD');
  if (plan.sha !== start) usage(`push: the plan is of ${plan.sha}, the checkout is at ${start}; nothing is pushed`);
  const branch = opts.branch ?? must('rev-parse', '--abbrev-ref', 'HEAD');
  if (branch === 'HEAD') usage('the checkout is detached: give --branch <name>');
  // Until the push starts, an interrupted run is put back where it was: no commit and no refusal
  // record of it is left in the checkout.
  opened('head', start, { keep: untrackedUnderIvk(root) });

  const failures = [...plan.failures];
  const lines = [...plan.lines.filter((line) => !line.includes(', to be tested'))];

  if (plan.base_red !== null) {
    const reasons = plan.base_red.length > 0 ? plan.base_red : [`the verdict of ${start.slice(0, 12)} names no failure: the plan gives no reason; read the output of the job that ran "node scripts/archive-job.mjs prepare"`];
    // A red tip is not followed further: this attempt fails naming it.
    fail(1, [
      `archive job: on ${start.slice(0, 12)}, before any archive, the default branch is not sound; no change is archived and none is refused:`,
      ...reasons.map((reason) => `- ${reason} on main before any archive`),
      'Correct the default branch first (it fails on main before any archive); the queued changes stay queued and the next run archives them.',
    ]);
  }

  // The commits are the ones prepare made: the bundle's tip is the job output tip, and each commit's parent is the plan's.
  let sound = plan.entries.length;
  let left = null;
  if (plan.entries.length > 0) {
    const tip = plan.entries[plan.entries.length - 1].commit;
    if (opts.tip !== tip) usage(`push: the plan's last commit ${tip} is not the job output tip ${opts.tip}; nothing is pushed`);
    const bundle = join(opts.plan, BUNDLE_FILE);
    if (!existsSync(bundle)) usage(`push: ${bundle} is missing`);
    must('fetch', '-q', bundle, 'HEAD');
    if (must('rev-parse', 'FETCH_HEAD') !== tip) usage('push: the bundle does not end at the plan\'s last commit; nothing is pushed');
    let parent = start;
    for (const entry of plan.entries) {
      const parents = must('rev-list', '--parents', '-n', '1', entry.commit).split(' ').slice(1);
      if (entry.parent !== parent || parents.length !== 1 || parents[0] !== parent) usage(`push: ${entry.commit} is not the plan's commit on ${parent}; nothing is pushed`);
      parent = entry.commit;
    }

    for (const [i, entry] of plan.entries.entries()) {
      // A tool that does not build here, on the runner of this job, is the job's environment, not the change.
      const tool = toolAt(entry.pin);
      const checked =
        tool.error !== undefined
          ? { kind: 'kept', text: `the tool from ${entry.pin.slice(0, 12)} (before ${entry.queuedBy.slice(0, 12)}) did not build at push time: ${tool.error}` }
          : checkCommit(tool.bin, entry.parent, entry.commit);
      if (checked !== null) {
        sound = i;
        left =
          checked.kind === 'kept'
            ? { entry, reason: null, kept: `${checked.text}. Not the change's: it stays queued, and the next run archives it again` }
            : { entry, reason: `${checked.text}\n${STEP(entry.id)}` };
        break;
      }
      const verdict = readJson(join(opts.verdicts, entry.commit, VERDICT_FILE));
      const { sound: ok, reasons, checks } = judged(verdict, entry.commit);
      if (verdict === null || verdict.commit !== entry.commit) {
        sound = i;
        left = { entry, reason: null, kept: `no test verdict of the archive commit ${entry.commit.slice(0, 12)}; it stays queued for the next run` };
        break;
      }
      if (!ok) {
        sound = i;
        left = {
          entry,
          reason: `its archive commit is not sound: ${reasons.join('; ')} (answered from the reports of the archive commit). ${STEP(entry.id)}`,
          check: checks[0],
        };
        break;
      }
    }
  }

  // The sound archive commits, then the refusal records of the changes before the left-out one, and its own.
  must('reset', '-q', '--hard', sound === 0 ? start : plan.entries[sound - 1].commit);
  for (const entry of plan.entries.slice(0, sound)) lines.push(`${entry.id}: archived by the tool from ${entry.pin.slice(0, 12)} (before ${entry.queuedBy.slice(0, 12)})`);
  const limit = left === null ? Infinity : left.entry.order;
  const refusals = plan.refusals.filter((r) => r.order < limit);
  if (left !== null && left.reason !== null) {
    refusals.push({ id: left.entry.id, queuedBy: left.entry.queuedBy, order: left.entry.order, reason: left.reason, left_out: true, ...(left.check === undefined ? {} : { check: left.check }) });
  }
  if (left?.kept !== undefined) failures.push(`${left.entry.id}: ${left.kept}`);
  if (left !== null) {
    const later = plan.entries.slice(sound + 1).map((e) => e.id);
    if (later.length > 0) lines.push(`${later.join(', ')}: made on top of ${left.entry.id}, so not pushed; the next run archives them again on what this run pushed`);
  }
  for (const refusal of refusals.sort((a, b) => a.order - b.order)) {
    failures.push(`${refusal.id}: ${refusal.reason}`);
    const path = join(root, CHANGES, refusal.id, REFUSAL_FILE);
    const text = recordText(refusal);
    if (existsSync(path) && readFileSync(path, 'utf8') === text) continue;
    writeFileSync(path, text);
    stopPoint('record');
    must('add', '--', `${CHANGES}/${refusal.id}/${REFUSAL_FILE}`);
    must('commit', '-q', '-m', `archive: refused ${refusal.id}`);
  }
  // Every commit is made: from here the checkout stays as it is, pushed or not.
  closed('head', start);
  const tested = [...opts.tested, start];
  output('tested', tested.join(','));

  if (opts.push && must('rev-parse', 'HEAD') !== start) {
    // The branch as it is now: past the tested commit, nothing is pushed and the next attempt follows.
    const tipNow = () => {
      must('fetch', '-q', 'origin', branch);
      return must('rev-parse', `origin/${branch}`);
    };
    const before = tipNow();
    if (before !== start) moved(branch, start, before, tested);
    const pushed = git('push', '-q', 'origin', `HEAD:${branch}`);
    if (!pushed.ok) {
      // Rejected as not a fast-forward: a merge came after the last look. Followed as any move.
      const tip = tipNow();
      if (tip === start) usage(`push to origin/${branch} failed: ${pushed.err}`);
      moved(branch, start, tip, tested);
    }
  }
  output('moved', 'false');

  if (lines.length === 0 && failures.length === 0) process.stdout.write('archive job: nothing queued\n');
  for (const line of lines) process.stdout.write(`${line}\n`);
  if (failures.length > 0) fail(1, [`archive job: ${failures.length} queued change(s) not archived:`, ...failures.map((failure) => `- ${failure}`)]);
}

/**
 * The branch moved past the tested commit `start` to `tip`: nothing is pushed, no refusal is
 * recorded. Before the last attempt the next attempt follows (exit 0, moved=true); in the last
 * the run gives up (exit 1) naming each tip it tested, the tip the branch moved to and the queue
 * there in archive order.
 */
function moved(branch, start, tip, tested) {
  if (opts.attempt <= MAX_FOLLOWS) {
    output('moved', 'true');
    process.stdout.write(
      `archive job: ${branch} moved past ${start.slice(0, 12)} (now ${tip.slice(0, 12)}); nothing pushed. ` +
        `Following it: attempt ${opts.attempt + 1} of ${MAX_FOLLOWS + 1} archives the changes still queued on ${tip.slice(0, 12)} again, in queuing order, and tests them there.\n`,
    );
    process.exit(0);
  }
  output('moved', 'false');
  const queue = queueAt(`origin/${branch}`);
  fail(1, [
    `archive job: gave up on a moving default branch after ${MAX_FOLLOWS} follows: ${branch} moved again, past ${start.slice(0, 12)} to ${tip.slice(0, 12)}, after the last follow; nothing pushed and no refusal recorded.`,
    `Tips tested: ${tested.map((sha) => sha.slice(0, 12)).join(', ')}. The branch moved to ${tip.slice(0, 12)}.`,
    `Still queued on ${tip.slice(0, 12)}, in archive order (the next run starts with the first):`,
    ...(queue.length === 0 ? ['- none'] : queue.map((q) => `- ${q.id}, queued by ${q.queuedBy === null ? 'no queuing commit' : `${q.queuedBy.slice(0, 12)} on ${q.at}`}`)),
  ]);
}

// ---- report: the workflow's last job ----

const STAGES = ['queued', 'results', 'prepare', 'retest', 'archive'];

/** The jobs a job of the workflow needs, from its name: <stage> for the first attempt, <stage>_<n> for a follow. */
function needsOfJob(name) {
  const m = /^(queued|results|prepare|retest|archive)(?:_(\d+))?$/.exec(name);
  if (m === null) return [];
  const n = Number(m[2] ?? '1');
  const s = n === 1 ? '' : `_${n}`;
  const previous = n === 2 ? '' : `_${n - 1}`;
  switch (m[1]) {
    case 'queued':
      return n === 1 ? [] : [`archive${previous}`];
    case 'results':
      return [`queued${s}`];
    case 'prepare':
      return [`queued${s}`, `results${s}`];
    case 'retest':
      return [`queued${s}`, `prepare${s}`];
    default:
      return [`queued${s}`, `results${s}`, `prepare${s}`, `retest${s}`, ...(n === 1 ? [] : [`archive${previous}`])];
  }
}

function report() {
  let needs;
  try {
    needs = JSON.parse(opts.needs);
  } catch {
    usage('report: --needs is not JSON (toJSON(needs) of the job)');
  }
  const result = (name) => needs[name]?.result ?? 'success';
  const order = (name) => {
    const m = /^(\w+?)(?:_(\d+))?$/.exec(name);
    return Number(m?.[2] ?? '1') * 10 + Math.max(0, STAGES.indexOf(m?.[1] ?? ''));
  };
  const names = Object.keys(needs).sort((a, b) => order(a) - order(b));
  // The first job that did not succeed, for each job skipped because of it.
  const cause = new Map();
  const failed = [];
  for (const name of names) {
    const r = result(name);
    if (r === 'failure' || r === 'cancelled') {
      failed.push(name);
      cause.set(name, name);
    } else if (r === 'skipped') {
      const by = needsOfJob(name).find((need) => cause.has(need));
      if (by !== undefined) cause.set(name, cause.get(by));
    }
  }
  if (failed.length === 0) {
    process.stdout.write('archive job: every job succeeded or was skipped by its own condition\n');
    return;
  }
  const what = (r) => (r === 'failure' ? 'failure (it failed or timed out)' : 'cancelled');
  fail(1, [
    `archive job: ${failed.length} job(s) did not succeed:`,
    ...failed.map((name) => {
      const skipped = names.filter((n) => n !== name && cause.get(n) === name);
      return `- ${name}: ${what(result(name))}${skipped.length === 0 ? '' : `; skipped because of it: ${skipped.join(', ')}`}`;
    }),
  ]);
}

if (watching) watch(process.argv[3], Number(process.argv[4]));
else {
  startJournal(root);
  if (opts.command === 'retest') retest();
  else if (opts.command === 'prepare') prepare();
  else if (opts.command === 'report') report();
  else push();
}
