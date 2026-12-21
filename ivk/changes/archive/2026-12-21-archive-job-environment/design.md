# Design: archive-job-environment

The archive job (`scripts/archive-job.mjs`, `.github/workflows/archive.yml`) must not blame a
change for its own environment. Three parts, one per item of the intent. Both files are
owner-only in the guard (rule E), and the `owner-step` label does not waive that. So the
builder's pull request holds the tests, this design and the documentation. Every edit to
the two files is in one patch that the owner applies as a commit on the branch. The tests
fail until it is applied.

## 1. A push-time failure is decided by its cause

`push` builds each pinned tool again, on the runner of the job that holds the credential.
Then it runs the pin's guard and `ivk ledger --check` on each archive commit again. Today
any failure there becomes a refusal with `left_out: true`, which names the implementer.

- **The tool does not build** (`toolAt` fails: `git archive` or the build command) is
  handled like a missing verdict. The entry and every entry after it are not pushed, no
  refusal record is written for it, and the run exits `1`. The run names the build and
  says the change stays queued. The refusals the plan holds for changes queued before it
  are still recorded, as for a missing verdict.
- **How a check ended.** The script's `run` now also returns the spawn error and the
  signal. `ending(r)` maps them:
  - exit `0`: `pass`;
  - exit `1` without Node's crash line (`Node.js v<n>` at the start of a line of error
    output, which Node prints after an uncaught error): `finding`;
  - a spawn error or a signal: `unrun`;
  - any other end (exit `2`, another code, or exit `1` with the crash line): `stopped`.
- **`checkCommit` returns `null`, `{ kind: 'refused' }` or `{ kind: 'kept' }`.**
  - A finding is `refused`, as before. The texts "the guard fails on the archive commit"
    and "ivk ledger --check fails on the archive commit" stay the same.
  - `unrun` is `kept`.
  - `stopped` runs the same check on the parent, in a worktree of its own. The guard
    compares the parent with itself (`guard <parent> --head <tree of parent>`), so on a
    sound project it runs to a result (the review's note on PR #667). `ledger --check`
    runs in the parent's tree. If the parent gives a result (pass or finding), the check is
    `refused`, because the commit is the cause. If it does not, the check is `kept`.
- **`prepare` uses the same rule.** A `kept` check is a plan failure ("not the change's,
  so it stays queued"), as a tool that does not build in `prepare` already is. The spec
  speaks of push time. Without this, the same environment failure in `prepare` would still
  record a refusal. Listed as a deviation.
- **`ivk status` is unchanged.** Without a refusal record for the current queuing commit,
  it already shows `Queued: …; the archive job archives it after the merge` and names
  nothing for the implementer to do. The reason for a run that keeps a change queued is
  only in that run's output (the intent's *My call*). A failure that persists fails every
  run on the default branch, and the owner acts on it.

## 2. An interrupted job leaves nothing half-done

SIGINT and SIGTERM end the script at once, as before. It adds no listener. The script is
synchronous: while it waits in `spawnSync`, no listener would run, and SIGKILL reaches no
listener at all. So the decision of `no-temp-leftovers` ("Signals are the watcher's")
applies here too. The script cannot import `dist/` (the `prepare` and `archive` jobs do
not build the checkout), and a separate file would not be owner-only. So the watcher lives
in the script itself:

- **A journal.** At the start of `retest`, `prepare` and `push`, the script makes
  `ivk-archive-job-*` under the temp folder. It holds a JSON-lines journal. The script
  writes an entry *before* it makes the thing, and a closing entry once it is gone or
  final. Kinds:
  - `worktree <path>`: undone by removing the worktree and running `git worktree prune`.
  - `head <sha>` with `keep` (the untracked files under `ivk/` at that moment): undone by
    `git reset --hard <sha>` and removing the untracked files under `ivk/` that are not in
    `keep`.
  - `rm <path>`: a temporary folder or a part-written file, undone by removing it.
- **The watcher.** It is the script started again as a detached process
  (`--undo-after-exit <journal> <pid>`, never typed and no subcommand). It polls
  `process.ppid` every 50 ms. Once its parent has ended, it undoes what is still open and
  removes the journal folder. It compares with the pid it was given, so a parent that ends
  before the watcher starts is still seen.
- **A normal end** (exit `0`, `1` or `2`, including `usage()` mid-run) undoes what is
  still open in an exit handler, and removes the journal folder itself. So no folder is
  left after a normal end, and the watcher finds nothing to do.
- **Where entries open and close:**
  - `prepare` opens `head` at its start and closes it after `finish` has put the checkout
    back.
  - `push` opens `head` once the plan is checked. It closes it after the last refusal
    commit, before `git push`. A push under way is git's to finish (the intent's
    *My call*), and with `--push` off the local commits stay as before.
  - `inTree` (the worktree of an archive commit or of its parent) opens `rm` and
    `worktree` before `git worktree add`.
- **Whole or absent.** `plan.json` and `verdict.json` are written to `<file>.part-<pid>`
  (opened as `rm`) and then renamed. The bundle is written by `git bundle create`, which
  writes through a lock file of its own.
- **The test seam.** `IVK_ARCHIVE_JOB_STOP=<point>:<signal>`, where `<point>` is
  `worktree`, `plan`, `verdict` or `record`. The script sends itself the signal at that
  point. The workflow never sets it. `docs/development.md` names it with the other
  internal test settings.

## 3. The job tests as CI does

`tests/archive/test-conditions.ts` compares every test-running job of `archive.yml` with
CI's `verify` job, in both directions.

- **Placement.** A job runs tests when one of its steps runs `npm test`, `npm run test`,
  `vitest` or `archive-job.mjs retest`, whatever its name. Every other job of both
  workflows is named in `NOT_COMPARED`, with why: `replay` in CI; `queued`, `prepare` and
  `archive` in the archive workflow. A job that is neither fails, and so does a named job
  that runs tests.
- **Conditions.**
  - history: `fetch-depth`, `fetch-tags`, `filter` and `sparse-checkout` of each
    checkout, with their defaults.
  - node: the `with` of `setup-node`, without `cache` and `cache-dependency-path`.
  - command: the test command as it is started, with its arguments.
  - env: the environment it starts with, beyond the runner's own.
- **Found by running.** The command and the environment are found by running the test
  step as written, in a sandbox git project. There, `npm`, `npx` and `vitest` only record
  their arguments and environment. On the archive side, the step runs the real
  `scripts/archive-job.mjs retest`, so whatever the script adds, its default `--test`
  included, is what is compared. Shell variables (`PWD`, `SHLVL`, …) are left out.
- **Exempt by name.** The results path (`IVK_TEST_RESULTS`) must be set on both sides,
  and its value may differ. The commit checked out (`ref`, the expressions `github.sha`
  and `matrix.commit`) is not a condition. Neither is what does not reach the tests:
  `setup-node`'s cache, and the pending-reinstall step, which is no test step.
- **The other change.** CI's class decision of the open change `ci-skips-unchanged-code`
  is not on `main`. When it lands, its steps that only choose what runs for an owner
  record or a draft go into the test's exemptions, and the archive job stays compared with
  the run of code.
- **The patch.** The comparison found one difference beyond #663's history depth: the
  archive job ran `npm test`, and CI runs `npm test -- --exclude 'tests/invariants/**'`
  (the invariant tests run in `verify`'s budget check). The patch passes CI's command to
  `retest` in `results` and in `retest`.
- **#663.** The new test replaces #663's history-depth test (the intent's *My call*). This
  branch builds on #663 once it is merged and removes that test.

## Files

- `scripts/archive-job.mjs` (owner's patch): `run` with signal and error, the journal and
  watcher, `writeWhole`, the seam, `inTree`, `ending`, `checkCommit` by cause, `prepare`
  and `push` as above, and the header.
- `.github/workflows/archive.yml` (owner's patch): CI's test command in `results` and
  `retest`.
- `tests/archive/job.test.ts`: one test per scenario of the two criteria.
- `tests/archive/main-green.ts`: `runFlow` takes per-job environment and a push-time build
  command (a tools folder of its own, as the runner of the push job has). It also gives the
  signal and the plan and verdict folders.
- `tests/archive/test-conditions.ts`, `tests/archive/workflow.test.ts`: the comparison and
  its three checks.
- `docs/ci.md`, `docs/development.md`, `README.md`: what the job does on a failure of its
  own environment and on a signal, and that it tests as CI does.

## Out of scope

- The workflow steps around the script (`npm ci`, the build, the artifact steps), and a
  push already under way when a signal arrives (the intent's *My call*).
- A rare kill caused by the content (out of memory on a huge file) counts as a signal and
  keeps the change queued. That fails closed and makes it the owner's step (the review of
  PR #667 accepted it).
- A record of why a run kept a change queued: the run's output holds it (the intent's
  *My call*).
