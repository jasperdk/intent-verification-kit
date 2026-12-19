# Design: archive-keeps-main-green

The archive job archives, then judges every archive commit as `main`'s CI would (whole-project
`validate` and every canonical check, from reports of that commit), and pushes only the sound
prefix. The build has two parts:

1. **In the agent's pull request** (outside the job's two files): `validate` reports a draft
   item an archive moved as a warning; `verify`, `status` and `show` handle such a draft;
   `refused.yaml` can say that a change waits for another, and `status` of both changes says
   so; the guard gives a notice for a queued archive that breaks a draft; documentation and
   tests.
2. **The owner's step**: `.github/workflows/archive.yml` and `scripts/archive-job.mjs`. The
   guard fails any pull request that changes them (rule E), so the agent writes them only as a
   patch the owner applies (see "How the change closes").

## The job

### Jobs and what each may do

| Job | Credential | Runs code of | Does |
|---|---|---|---|
| `queued` | none | nothing (shell) | lists the queued changes, as today |
| `results` | none | `github.sha` (the merged pull request) | `npm test` with reports, as today; adds `node bin/ivk.js verify --results <reports> --json` and `validate --json` of `github.sha`, saved beside the reports (the **base verdict**) |
| `prepare` (new) | none | the pinned tools only | the archive commits, chained on `github.sha`, and the plan |
| `retest` (new, a matrix, one entry per archive commit) | none | the archive commit (the merged code plus `ivk/` files) | `npm ci`, `npm run build`, `npm test` with reports, then `validate --json` and `verify --results <reports> --json` of that commit's own build: the **commit verdict** |
| `archive` | deploy key | `scripts/archive-job.mjs` only | checks the plan is `prepare`'s, reads the verdicts, pushes the sound prefix and the refusal records |

`prepare` replaces the archiving half of today's `archive` job; `archive` keeps only judging
and pushing. The credential job no longer builds any tool (today it runs `npm ci` of each pin
with the key on the runner), which narrows what can read the key.

### How the commits and the reports pass between the jobs

- `prepare` runs `node scripts/archive-job.mjs prepare --results <base reports> --tools <dir> --out <dir>`.
  It archives each queued change with its pin exactly as today (`archive --results --no-run`,
  guard, `ledger --check`), and in addition runs the pin's `validate --json` before and after
  each archive (see "An archive that breaks another open change"). It writes
  `<out>/archive.bundle` (`git bundle create … <github.sha>..HEAD`) and `<out>/plan.json`:
  `[{ id, commit, parent, queuedBy, pin, waits?: { change, error } }]`, uploads both as the
  artifact `archive-plan`, and sets the job outputs `tip`, `commits` (a JSON list, the matrix of
  `retest`) and `plan_sha256`.
- `retest` checks out `github.sha` without credentials, fetches its commit from the bundle,
  checks that `HEAD` is `matrix.commit`, runs the tests and the two commands, and uploads the
  artifact `verdict-<commit>` (reports, `validate.json`, `verify.json`).
- `archive` downloads `archive-plan` and every `verdict-*`, and runs
  `node scripts/archive-job.mjs push --plan <dir> --verdicts <dir> --plan-sha256 <x> --tip <x> --branch main`.

**How the pushing job knows the commits are the ones the job made.** A `retest` entry runs the
merged pull request's code, which could upload an artifact named `archive-plan` too. The
job outputs of `prepare` are set by `prepare` alone and cannot be changed by another job, so
`push` checks that `sha256(plan.json)` equals `plan_sha256`, fetches the bundle, and checks
that each plan entry's `commit` exists, has the plan's `parent`, and that the chain from
`github.sha` ends at `tip`. Git checks every object against its hash on fetch, so a commit
with the plan's hash has the content `prepare` made. Anything else: exit `2`, nothing pushed.
This differs from the spec's assumption wording ("the job that pushes makes the archive
commits"): the commits are made by `prepare`, a job without the credential that runs only the
pinned tools and the script, and the pushing job verifies them by hash. A job cannot wait in
the middle for another job, so the job that pushes cannot also be the one that made the
commits before they are tested.

**Trust in the verdicts.** The verdicts and the reports come from the merged code, as today's
reports do: a pull request could forge them, and the guard and the reviews are what stop that.
The verdict is the very command `main`'s CI runs (`validate`, `verify --results`, which also
runs the invariant-tests budget check), so a commit the job pushes is one CI would pass.
The job that pushes starts no test and no command a check names: it only reads JSON.

### Which commits are pushed

`push` walks the plan in order. A commit is **sound** when its verdict has no `validate` error
and every canonical check passes. It pushes `c1 … c(k-1)` for the first unsound `ck`, then a
refusal commit for `ck`'s change (`archive: refused <id>`, only `refused.yaml`), and stops. The
plan entries after `ck` are not pushed: they were made on top of `ck`.

**The changes after a left-out one are archived again on the last sound commit** by the next
run: the push by the deploy key starts the workflow again (a push with a deploy key, unlike one
with `GITHUB_TOKEN`, starts workflows), on the new tip, where `prepare` archives them with their
own pins and `retest` tests the new commits. In the job tests, "the job runs" is the job run
until a run pushes nothing new. A run that leaves `ck` out always pushes (a new or changed
`refused.yaml`), so the next run always comes. `prepare` skips a change whose `refused.yaml`
names a failing check at the same `queued_at`: the implementer corrects it and queues again,
which moves the pin; re-testing it on every run would cost a full test run each time and
change nothing.

The refusal commit itself is tested by the next run's `results` job, after the push; it adds
only `ivk/changes/<id>/refused.yaml` on a sound commit.

**A red default branch.** `prepare` reads the base verdict first. When a canonical check
fails on `github.sha`, it makes no archive, and `push` pushes nothing, records no refusal and
fails naming each failing check as one that fails on `main` (no implementer step: the
default branch's owner of that check fixes `main`).

**A failing check on an archive commit.** The refusal names the check (`<capability>:
<scenario>`) and its test selection, and the step: "correct the change in a new pull request
that verifies and runs `ivk archive <id> --queue` again". A `validate` error the pin did not
foresee (see below) is refused the same way, naming the error. `ivk status <id>` shows the
reason as it shows any refusal today.

### An archive that breaks another open change

`prepare` runs the pin's `validate --json` on the commit before an archive and on the archive
commit, and compares the errors in **other** open changes (file, code, line, message). An
error that is new on the archive commit means the archive waits: `prepare` resets the archive,
writes `waits: { change, error }` in the plan entry, and goes on with the next queued change
on the same commit, so the others are not held up. `push` records it in `refused.yaml`:

```yaml
queued_at: "<queuing commit>"
reason: "waits for <change>: <error>; the owner of <change> corrects it, then the next run archives <id>"
waits_for: "<change>"
```

A waiting change is tried again on every run (only `validate`, which is cheap; no test run
while it still waits), so the first run after the correction archives it without a new
`--queue`.

An error on a named item the archive moves is a **warning** from part 1 on (below), so it is
not an error on the archive commit and the archive goes ahead. A pin from before part 1 still
reports it as an error, so such an archive waits until its change is queued again with a newer
pin; that lasts only while pins from before part 1 are queued.

**A later queued change that depends on a left-out one** (its delta names an item only the
left-out archive adds): in the next run it is archived on the last sound commit by its own pin,
whose `ivk archive` judges it against the canonical text there; its delta then names an item
the canonical text lacks (`delta-item-missing`, an error: the item was never moved), so the
archive refuses it, and `push` adds to the reason "<item> is added only by <left-out change>,
which was left out". It is never archived against a text it was not judged on, because every
archive is made fresh on the commit it is pushed on.

### Job time per archive

Today: `results` (one full test run, about 8 minutes) and `archive`. Now: `results`, `prepare`
(pin builds and two `validate` runs per change, 1 to 2 minutes), `retest` (one full test run per
archive commit, in parallel, about 8 minutes of wall time whatever the number of archives, n
runs of compute), `archive` (seconds, no build). So about 10 more minutes per run. A left-out
archive costs one more run (about 20 minutes) for the changes after it. A change that only
waits for a draft costs no test run.

## Part 1: the files outside the job

### `validate`: a named item an archive moved is a warning

In `src/intent/section-delta.ts` (`checkSectionDelta`) the errors `delta-item-missing` and
`delta-item-exists` stay. In `src/commands/validate.ts`, for an open change's delta, such an
error on an outcome or a constraint, or on a criterion whose `Serves:` names one, becomes the
warning `delta-item-moved` when an archived change in `ivk/changes/archive/` dated on or after
the change's `created` altered, removed or added that item (its intent delta or complete
intent names it). The message names the item, the archived change and the step: "the owner of
<change> has its `intents/` corrected to fit, then approves again (`ivk approve <change>`)". A
change without `created`, or an item moved before it, keeps the error. A new module
`src/change/moved-items.ts` finds the archive that moved an item; the guard and status use it
too.

### `verify`, `status` and `show` on such a draft

- `verify <change>` refuses (exit `1`) a change with a `delta-item-moved` warning, before it
  runs a check: "<item> was moved by the archive of <other>; <owner's step>". It never merges
  a delta that does not apply.
- `status <change>`: the intent gate is already closed (`canonical changed`); the Next line names
  the moved item and the owner's step instead of `ivk validate`.
- `show <change>`: prints the warning in place of the error; the merged view skips the delta
  item that no longer applies and marks it.

### `status` of a waiting change and of the change it waits for

`refused.yaml` gains `waits_for` (`docs/file-formats.md`). `status <queued>` shows the reason
as today; `status <other>` reads every open change's `refused.yaml` and, where `waits_for`
names it, prints `Holds back: <queued> (<error>); its owner corrects it` and makes that the
Next step.

### The guard's notice

In `src/guard/guard.ts`, rule K already archives each change the pull request queues on a
bench. After that archive the guard runs `validate` on the bench and on the pull request's
head and gives, for each error or `delta-item-moved` warning in another open change that is
only on the bench, a notice: "queued <id>: its archive makes <other> report <code> at
<file>:<line>; the archive goes ahead past it (a moved named item) | waits for it". Notices
never fail the guard. The guard runs no test.

### Documentation

`docs/ci.md` (The archive job: the five jobs, what is pushed, waiting, the red default branch,
job time), `docs/file-formats.md` (`waits_for`), `docs/commands/validate.md`
(`delta-item-moved`), `docs/commands/status.md`, `docs/commands/verify.md`,
`docs/commands/guard.md` (the notice), `docs/workflow.md` where it describes the job, and the
README's limits line on the job.

## Part 2: the job files (the owner's step)

The patch rewrites `scripts/archive-job.mjs` into the subcommands `prepare` and `push` above
(today's archiving moves into `prepare`; `push` adds plan checking, verdict reading and the
sound-prefix push) and `.github/workflows/archive.yml` into the five jobs above. The agent
writes it as `archive-job.patch` against `main`, registered in the session's artifacts and
pasted in the pull request description with the exact steps for the owner.

## Which checks pass when

| Scenario (check) | Before the owner's step | After it |
|---|---|---|
| Both add the same name (validate) | yes | yes |
| A name that was gone before the draft (validate) | yes | yes |
| Both statuses say it (status) | yes | yes |
| Queued, breaking a draft (guard) | yes | yes |
| Queued, breaking nothing (guard) | yes | yes |
| Only the owner changes the job (constraint, baseline) | yes | yes |
| The archive removes an outcome a draft modifies (job) | yes: today's job pushes it anyway, and part 1 turns the error into a warning | yes |
| A test reads what the archive made canonical (job) | no | yes |
| The reports come from a job without the credential (workflow) | no | yes |
| The breaking archive is left out, the others go (job) | no | yes |
| The default branch is already red (job) | no | yes |
| Status after a failing check (job) | no | yes |
| Waiting, then archived after the draft is corrected (job) | no | yes |

The job tests run the real `scripts/archive-job.mjs` (`tests/archive-after-merge/fixture.ts`)
and the workflow test reads the real `archive.yml`. Six checks fail until the owner's patch is
in, so the change cannot be verified, and so not queued, before that.

## How the change closes

`ivk verify` must pass before `ivk archive --queue`, and six checks pass only once the job
files are changed, which only the owner does. So the change cannot close in a pull request
that leaves the job files alone. Options, for the owner to choose:

- **A. One pull request; the owner adds the patch to it (recommended).** The agent pushes the
  red run, then part 1. The owner applies the patch as a commit on the same branch. The agent
  then verifies, queues and pushes. The guard keeps failing on rule E only, and the owner merges
  past that check after the reviews. The red run sees all twelve items red; the pull request
  closes #618. The new job runs first on this merge, with a pin from before part 1, which it
  handles (see "An archive that breaks another open change").
- **B. The owner's pull request first.** The owner merges the patch past the guard first; the
  agent's pull request then has only part 1 and closes #618 without touching the job files.
  Costs: the patch is written before part 1 is reviewed, so a review change to part 1's
  interfaces needs a second owner patch; and the workflow scenario passes before the red run,
  so its check must become a `BASELINE` in the spec, and the red rule no longer sees it red.
- **C. Split, with a third closing pull request.** The agent's pull request has part 1 and the
  checks that pass before the owner's step and closes nothing; the owner's patch follows; a
  third pull request adds the job tests, verifies and queues. The job items are never seen red
  (the code is on `main` before their tests), which `red: required` refuses unless they become
  baselines. Not recommended.

## Out of scope

- A bisection of the archive commits: the matrix tests each commit in parallel instead.
- Caching the pinned tools between `prepare` and `archive`: `archive` builds none.
- Archiving the later changes again within the same run: that needs a test run of new commits,
  which only a job without the credential may do, and a run cannot wait for another job twice.
