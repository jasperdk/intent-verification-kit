#!/usr/bin/env node
// The archive job (archive-after-merge): run by .github/workflows/archive.yml on the default
// branch after a merge, in a checkout that may push. It archives every queued change, one
// commit each, in the order their queuing merges entered the branch, and pushes them.
//
// It trusts no code of a pull request. Which tool to trust is found here with plain git,
// never by a built ivk: each queued change is archived, guarded and ledger-checked only by
// ivk built from the first parent of its queuing commit (the newest commit on the first-parent
// chain that added or changed its queued.yaml), and only when that commit is a merge commit.
// The checks are answered from test reports a job without the credential wrote; no command a
// check names is started. Protected like the guard workflow: a pull request that changes or
// removes this file fails the guard.
//
//   node scripts/archive-job.mjs --results <dir> --tools <dir> [--build <command>] [--branch <name>] [--push]
//
// --results  the test reports of the checked-out commit (written by the read-only job)
// --tools    a folder outside the checkout: each pinned tool is built in <tools>/<commit>
// --build    how a tool is built in its folder (default: npm ci && npm run build)
// --branch   the branch to push to (default: the branch checked out)
// --push     push the commits to origin. The checkout is the commit the reports are of; when
//            the branch has moved past it, nothing is pushed and the changes stay queued for
//            the run of the newer push, which has its own reports
//
// Exit 0: nothing refused (a change that only waits for the owner's acceptance stays queued).
// Exit 1: a change was refused; each is named, and recorded in its refused.yaml when the
// job knows its queuing commit. Exit 2: wrong usage or a checkout the job cannot work in.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CHANGES = 'ivk/changes';
const QUEUE_FILE = 'queued.yaml';
const REFUSAL_FILE = 'refused.yaml';

function usage(message) {
  process.stderr.write(`archive job: ${message}\n`);
  process.exit(2);
}

function options(argv) {
  const opts = { build: 'npm ci && npm run build', push: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--push') opts.push = true;
    else if (arg === '--results' || arg === '--tools' || arg === '--build' || arg === '--branch') {
      if (argv[i + 1] === undefined) usage(`${arg} needs a value`);
      opts[arg.slice(2)] = argv[++i];
    } else usage(`unknown argument ${arg}`);
  }
  if (opts.results === undefined) usage('--results <dir> is required');
  if (opts.tools === undefined) usage('--tools <dir> is required');
  return { ...opts, results: resolve(opts.results), tools: resolve(opts.tools) };
}

const opts = options(process.argv.slice(2));
const root = process.cwd();

function run(command, args, cwd = root) {
  const r = spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, status: r.status, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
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

/** The open changes that hold a queue record. */
function queuedChanges() {
  const dir = join(root, CHANGES);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'archive' && existsSync(join(dir, e.name, QUEUE_FILE)))
    .map((e) => e.name)
    .sort();
}

/** The newest commit on HEAD's first-parent chain that added or changed the change's queue record, or null. */
function queuingCommit(id) {
  const r = git('log', '--first-parent', '--diff-filter=AM', '-1', '--format=%H', '--', `${CHANGES}/${id}/${QUEUE_FILE}`);
  return r.ok && r.out !== '' ? r.out : null;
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

/** The archive commit as a project of its own, with git, where the guard and the ledger check read it. */
function checkCommit(bin, before) {
  const tree = join(mkdtempSync(join(tmpdir(), 'ivk-archive-commit-')), 'head');
  must('worktree', 'add', '-q', '--detach', tree, 'HEAD');
  try {
    const guard = ivk(bin, ['guard', before, '--head', tree]);
    if (!guard.ok) return `the guard fails on the archive commit:\n${guard.out}\n${guard.err}`.trim();
    const ledger = ivk(bin, ['ledger', '--check'], tree);
    if (!ledger.ok) return `ivk ledger --check fails on the archive commit:\n${ledger.out}\n${ledger.err}`.trim();
    return null;
  } finally {
    git('worktree', 'remove', '--force', tree);
  }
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

/** One pass over the queued changes. Commits each archive and each new refusal record; pushes nothing. */
function archiveAll() {
  const failures = [];
  const lines = [];
  const chain = must('rev-list', '--first-parent', 'HEAD').split('\n');
  const position = new Map(chain.map((commit, i) => [commit, i]));
  const queued = queuedChanges().map((id) => ({ id, queuedBy: queuingCommit(id) }));
  // Oldest queuing merge first; a change without one is named first.
  queued.sort((a, b) => (position.get(b.queuedBy) ?? Infinity) - (position.get(a.queuedBy) ?? Infinity));

  const refuse = (id, queuedBy, reason) => {
    failures.push(`${id}: ${reason}`);
    const path = join(root, CHANGES, id, REFUSAL_FILE);
    const record = `queued_at: ${JSON.stringify(queuedBy)}\nreason: ${JSON.stringify(reason)}\n`;
    if (existsSync(path) && readFileSync(path, 'utf8') === record) return;
    writeFileSync(path, record);
    must('add', '--', `${CHANGES}/${id}/${REFUSAL_FILE}`);
    must('commit', '-q', '-m', `archive: refused ${id}`);
  };

  for (const { id, queuedBy } of queued) {
    if (queuedBy === null || !position.has(queuedBy)) {
      failures.push(
        `${id}: has no queuing commit: no commit on the first-parent chain of HEAD added or changed ${CHANGES}/${id}/${QUEUE_FILE}, ` +
          'so the job cannot tell which tool to trust; it stays queued',
      );
      continue;
    }
    const parents = must('rev-list', '--parents', '-n', '1', queuedBy).split(' ').slice(1);
    if (parents.length !== 2) {
      refuse(
        id,
        queuedBy,
        `queued by ${queuedBy}, which is not a merge commit: the job takes its tool only from before a merge commit. ` +
          `Queue it again (ivk archive ${id} --queue) in a pull request that is merged with a merge commit`,
      );
      continue;
    }
    const pin = parents[0];
    const tool = toolAt(pin);
    if (tool.error !== undefined) {
      failures.push(`${id}: the tool from ${pin} (before ${queuedBy}) did not build: ${tool.error}; it stays queued`);
      continue;
    }
    const before = must('rev-parse', 'HEAD');
    const archived = ivk(tool.bin, ['archive', id, '--results', opts.results, '--no-run', '--json']);
    if (!archived.ok) {
      const { reason, waiting } = refusalOf(archived);
      resetTo(before, id);
      if (waiting) {
        lines.push(`${id}: waiting for the owner's acceptance (ivk accept ${id}); it stays queued`);
        continue;
      }
      refuse(id, queuedBy, reason);
      continue;
    }
    stageArchive(id);
    must('commit', '-q', '-m', `archive: ${id}`);
    const finding = checkCommit(tool.bin, before);
    if (finding !== null) {
      resetTo(before, id);
      refuse(id, queuedBy, finding);
      continue;
    }
    lines.push(`${id}: archived by the tool from ${pin.slice(0, 12)} (before ${queuedBy.slice(0, 12)})`);
  }
  return { failures, lines };
}

if (git('status', '--porcelain', '--untracked-files=no').out !== '') usage('the checkout has uncommitted changes');
const branch = opts.branch ?? must('rev-parse', '--abbrev-ref', 'HEAD');
if (branch === 'HEAD') usage('the checkout is detached: give --branch <name>');
const start = must('rev-parse', 'HEAD');
const outcome = archiveAll();
if (opts.push && must('rev-parse', 'HEAD') !== start) {
  const pushed = git('push', '-q', 'origin', `HEAD:${branch}`);
  if (!pushed.ok) {
    // Pushed onto a branch that moved: the reports are of the commit checked out, not of its
    // new tip, so nothing is archived with them there. The newer push starts a run of its own.
    must('fetch', '-q', 'origin', branch);
    const tip = must('rev-parse', `origin/${branch}`);
    if (tip === start) usage(`push to origin/${branch} failed: ${pushed.err}`);
    process.stdout.write(
      `archive job: ${branch} moved past ${start.slice(0, 12)} (now ${tip.slice(0, 12)}); nothing pushed. ` +
        'The queued changes stay queued for the run of the newer push, which tests that commit.\n',
    );
    process.exit(0);
  }
}

if (outcome.lines.length === 0 && outcome.failures.length === 0) process.stdout.write('archive job: nothing queued\n');
for (const line of outcome.lines) process.stdout.write(`${line}\n`);
if (outcome.failures.length > 0) {
  process.stderr.write(`archive job: ${outcome.failures.length} queued change(s) not archived:\n`);
  for (const failure of outcome.failures) process.stderr.write(`- ${failure}\n`);
  process.exit(1);
}
