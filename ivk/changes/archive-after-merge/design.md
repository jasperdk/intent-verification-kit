# Design: archive-after-merge

## The problem, from the code

`ivk archive` (`src/archive/verified.ts`) writes four things that depend on the tip of
`main` at the moment it runs:

1. the ledger line, whose `prev` is the hash of the last line of `ivk/ledger.jsonl`
   (`appendLine` in `src/ledger.ts`, from `ledger-binding`);
2. the canonical `intent.md`, `spec.md` and `capability.yaml` of each capability, merged
   from the canonical files it finds;
3. `ivk/README.md`, rendered from all canonical files;
4. the archive folder, dated, and `before.yaml` for `--undo`.

Two closing pull requests cut from the same `main` both append a line after the same last
line, so git reports a conflict on the ledger even when they touch different capabilities.
`followDefaultBranch` (`src/archive/follow.ts`, `lasting-decisions`) can re-chain a
branch's own lines after a merge of `main` without an undo, but the branch still changes,
so the reviewer's verdict at the old head no longer counts: every collision costs a push,
CI and a fresh review. When the two share a capability it costs an undo, a merge, a verify
and an archive as well (`startOver`). On 15 December 2026 that came to about fifteen
extra rounds.

What already helps: the guard does not trust the archive in a pull request. Rule K
(`src/guard/approved.ts`) builds a bench from the base branch's config and canonical
files, puts each archived change back as an open change, asks its gates, and writes what
`archive` writes; rule N (`factsOnBench`) works the ledger line's facts out again. So the
archive is already a function of (base branch, change folder) that the guard recomputes.
Only `prev` and the date depend on when it runs.

The repository is owned by a person (`jasperdk`), so GitHub offers it no merge queue. The
`main` ruleset requires a pull request and the checks `verify`, `replay` and `guard`, and
does not require a branch to be up to date before it merges.

## Options

Each is judged on two questions: what the guard can still prove from the pull request
alone, and what it asks of the owner.

### (a) Archive after the merge, by a CI job on `main` (recommended)

The closing pull request ends with `ivk archive <id> --queue`: every refusal of `archive`,
the checks run (or a passing run reused), and only a queue record written. On a push to
`main`, a job archives each queued change in merge order, commits, checks its own commit
and pushes.

- **Guard, from the pull request alone:** everything it proves today for an archive in a
  pull request. Rule K/N runs on the bench for a queued change exactly as for an archived
  one: the owner's decisions cover it, the canonical files it would write, the facts of its
  line. It cannot prove that the archive will still pass once `main` has moved, but neither
  can it today: today that shows as a conflict and a new round, after (a) as a refused job
  that names the reason. `prev` and the date are written by the job, from `main`'s code,
  and the job runs the guard on its own commit (base: the commit before it) before it
  pushes, so the line on `main` passes the same rules as today.
- **Owner steps:** none per change. The second archive pull request after an acceptance
  can go too (see Questions). One setting, once: a credential that may push to `main`.
- **Conflicts:** none between two closing pull requests on different capabilities: neither
  touches the ledger, the README or a canonical file. Two on the same capability are
  serialised by the job; the second is refused only if its own named item moved, which is
  a real conflict.
- **Cost:** a new option, a queue record, a guard input, a workflow, a credential. The
  largest of the three.

### (b) A ledger line that is chained at the merge, not in the pull request

The pull request writes the line without `prev` (or with a placeholder); something chains
it after the merge.

- **Guard:** proves the facts and the content as today; cannot prove `prev`, and until the
  line is chained `ivk ledger --check` must accept an unchained tail, so an edit of that
  tail goes unseen. That weakens `ledger-binding`.
- **Owner steps:** none, but the chaining needs the same writer on `main` as (a).
- **Conflicts:** most stay. Two lines appended at the end of the same file still conflict
  in git whatever they hold; `ivk/README.md` is rewritten by every archive. Avoiding that
  means a new ledger format (one file per line) and a generated, uncommitted README. Net:
  the machinery of (a) plus a format change, for less.

### (c) Serialise merges (merge-queue style)

- GitHub's merge queue is not offered for a repository owned by a person. A queue of our
  own (a bot that takes one ready pull request at a time, merges `main` into it, runs
  `archive` again and waits for checks) is today's process automated: every step after
  the first still pushes to the pull request, so every one still needs a fresh review.
- **Guard:** as today. **Owner steps:** none added, but no review is saved.

### Also considered

- **The next owner step archives** (approve, accept, verdict sweep queued changes): owner
  steps are rare and carry the `owner-step` label, which turns some findings into notices;
  an archive must never ride under it. Rejected.
- **Carry the review across a mechanical re-archive** (the guard proves the push only
  re-chained the ledger): a change to review rules, not to `ivk`; worth asking the
  Orchestrator side, independent of this change.

## The approach for (a)

### `ivk archive <id> --queue`

Runs `check()` and the verify step of `archiveVerified` unchanged, then writes
`ivk/changes/<id>/queued.yaml` instead of publishing:

```yaml
run: 4                 # the passing run archive would publish on
intent: <hash>         # changeHashes at queue time
spec: <hash>
queued_on: <commit>    # HEAD when --queue ran
```

`queued_on` makes every queuing a change to the file. Without it, a re-queue that finds
the same reusable run writes the same bytes, git has nothing to commit, no new queuing
commit appears, and the change stays refused for good. That is the case after a squash or
rebase landing that the job refused, and after any refusal whose fix lies outside the
change folder. A re-queue runs on a new branch, whose `HEAD` is never the commit of the
earlier queuing, so the bytes differ. `--queue` refuses outside git, where it has no
`HEAD`. Nothing reads `queued_on` to decide: the guard and the job recompute everything.

It refuses everything `archive` refuses but a missing acceptance (see "Waiting for the
acceptance" below), with the same exit codes, and also, with exit `1`, a check that is no test selection (see "The job runs no check" below). A second `--queue` after an edit rewrites it. Not an approved
file; the hooks need no new rule: a hand-written queue record proves nothing, because the
guard and the job both recompute everything from the change folder.

### The guard

`src/guard/guard.ts` adds every change whose `queued.yaml` the pull request adds or changes
to the list `notApproved` (rule K/N) judges, as if archived at the head's date, without a
ledger line to compare (rule N compares facts only when a line exists). An archive in the
pull request keeps working as today, for a project without the job.

### The job

#### The job runs no check: what the reports do not answer is refused

`archive` reuses the pull request's passing run only while `checkedState` is unchanged
(`reusableRun` in `src/archive/verified.ts`). Once another merge touched a checked file it
runs the change's checks again. `--results` answers only test selections; a `CHECK:` that is
a plain command would still run, and `verify --results` already runs one that way
(`node tests/invariants/support/budget.mjs`, `docs/ci.md`). In the `archive` job that
command would run on the checkout of `main` that holds the push credential. A change's
`specs/` is the agent's to write and is not approved, and only `tests/ci.test.ts`, which a
pull request can change, forbids plain-command checks; neither the guard nor the bench
does.

So `archive` gets `--results <dir> --no-run`, which the job always passes: every check is
answered from the reports or reused from a run, and a check that neither answers is a
refusal (`check not answered by the reports: <check>`), never a command started. The
change stays queued with that reason. `--queue` refuses the same, early: it names every
check of the change that is no test selection, so a change the job could never archive is
not queued. It is then archived in a pull request, as today, or its check is rewritten as
a test.

#### The tool is pinned per queued change, not per run

A run of the job does not archive only what the pushed merge queued. A change queued by
merge M1 is archived by a later run when M1's run failed (its `results` job can be made to
fail by a pull request), when the change was refused and stays queued, when a
non-fast-forward restarts the job, or when the concurrency group replaces a pending run,
which GitHub does even without `cancel-in-progress`. A tool built from the first parent of
the *pushed* commit M2 would then contain M1's own `src/archive`, `src/guard`,
`package-lock.json` and install scripts: the pull request would install, archive and judge
itself with the push credential.

So the pin is per queued change. Its **queuing commit** Q is the newest commit on `main`'s
first-parent chain that added or changed `ivk/changes/<id>/queued.yaml`
(`git log --first-parent --diff-filter=AM -1 --format=%H -- <path>`). The change is
archived, guarded and ledger-checked only by `ivk` built, with its own `npm ci`, from
`Q^1`, and only when Q is a **merge commit** (two parents). Then `Q^1` is `main` as it was
just before the pull request landed, and holds none of its code. Re-queuing in a later
pull request moves the pin to before that pull request, never into it. The tool that runs
is always code that was on `main` before the queuing pull request merged, the same trust
the guard workflow gives the base branch.

Only a merge commit, because `Q^1` is not `main` before the pull request in the other two
ways GitHub lands one. A rebase merge puts each of the pull request's commits on the
first-parent chain: c1 changes `src/archive`, `src/guard` or `package-lock.json`, c2 adds
`queued.yaml`, they land as `c1', c2'`, Q is `c2'`, and `Q^1` = `c1'` already holds the
pull request's code. A squash is safe, but from `git` alone it looks like a one-commit
rebase, and a commit of a longer rebase looks the same too. Nothing in `git` records where
`main` was before a push, and the push event's `before` is lost when runs are coalesced. So
a queuing commit with one parent is refused, never trusted: the change stays queued with
`queued by <Q>, which is not a merge commit: the job takes its tool only from before a
merge commit`, and the agent re-queues it in a pull request that is merged with a merge
commit. This repository merges that way already (every first-parent commit of `main` is a
merge of a pull request). `docs/ci.md` says that a project using the job merges pull
requests with merge commits, and the owner may restrict the ruleset to that method; the
job does not need it.

The job's own commits have one parent, but they never change `queued.yaml` (see the
refusal record below), so they are never a queuing commit.

The pins and the order are found by the workflow with plain `git`, not by a built `ivk`:
which tool to trust cannot be decided by a tool that might be the untrusted one. Changes
are archived in the first-parent order of their queuing commits. It fails closed: a queued
change without a queuing commit on the first-parent chain, whose queuing commit is not a
merge commit, or whose pinned build fails,
is left queued and the job fails naming it; the next queued change still runs.

`.github/workflows/archive.yml`, on `push` to `main`, concurrency group `archive`, never
cancelled:

1. job `results` (read-only): `npm ci`, `npm test` with `IVK_TEST_RESULTS`, upload the
   reports. This job runs the merged code and holds no credential.
2. job `archive` (needs `results`): check out `main` with the push credential and download
   the reports. For each queued change, in order: find its queuing commit Q; refuse it
   when Q is not a merge commit; build `ivk`
   from `Q^1` into a folder of its own, outside the checkout (cached per pin); run that
   `ivk archive <id> --results <dir> --no-run`, then that `ivk guard <commit before> --head .`
   and `ivk ledger --check`; commit (`archive: <id>`). Push once all are done. On a
   non-fast-forward, fetch and start the job again: the pins are found anew and are the
   same.

#### A refusal: recorded on `main`, and the other archives still pushed

When a change is refused (by `archive`, by its pinned build, or because the guard or
`ivk ledger --check` fails on its archive commit), the job resets to the commit before that
change's archive, so nothing of it is kept, and writes `ivk/changes/<id>/refused.yaml`:

```yaml
queued_at: <queuing commit>   # the commit the pin was taken from
reason: <the refusal, as archive or the guard printed it>
```

and commits it (`archive: refused <id>`). Then it goes on with the next queued change. It
pushes every commit it made, the archives that passed and the refusal records, in one push,
and exits `1` when anything was refused, naming each. A refusal never holds back another
change's archive: each archive commit was guarded and ledger-checked on its own.

The record is a file of its own, not a key in `queued.yaml`: the job's commit must never be
the newest one that changed `queued.yaml`, or the pin would move past the pull request that
queued the change. The record is the same bytes for the same refusal of the same queuing
commit, so the run that the job's own push starts (a deploy key's push starts workflows)
finds nothing new, commits nothing and pushes nothing: no loop. `archive` moves
`refused.yaml` with the change folder, so an archived change keeps the last refusal it had.
A hand-edited record changes nothing the job decides; the job recomputes everything.


The workflow is an installed hook (`src/hooks/installed.ts`), so rule E fails a pull
request that changes or removes it, like `ivk-guard.yml`.

### Waiting for the acceptance

At `high` risk with an unchecked row, `archive` refuses until the owner accepts. `--queue`
does not wait for that: it queues when the acceptance is the only refusal.

**What counts as waiting for the owner.** The `accept` gate (`reviewGate` in
`src/change/gates.ts`) closes with three reasons, and not all of them mean the owner is
next. A change is *waiting* when the gate's reason is one of

- `no acceptance`: nothing recorded yet;
- `stale` or `stale: …`: an acceptance whose files changed since, typically a fix;
- `answered fix`: the owner found the result wrong, and the agent has fixed it;

and, in each case, `reviewBlocker` returns null: the owner could run `ivk accept` now. For
`answered fix` that requires a passing verify run newer than that decision. Without one, the
agent's fix is not done, and that is a refusal (`the last acceptance answered fix and no
verify run is newer`). Every other reason is a refusal: `answered revise-intent` (the
intent has to change, which no acceptance mends), `intent closed`, and any blocker
`reviewBlocker` names. `--queue` and the job use the same test, written once.

After a `fix` answer on a merged, queued change, the agent fixes it in a new pull request,
verifies, and runs `--queue`. The gate reads `answered fix` with a newer passing run, so
the change queues. The job leaves it waiting, and archives it once the owner's new
acceptance is on `main`. No second archive pull request, and no failing job meanwhile. The guard judges
such a queued change on the bench with every gate but `accept`. The job runs the full
`archive`: when its only refusal is the missing acceptance it leaves the change queued,
writes no refusal record and does not count it as a failure. The owner's `ivk accept` opens
its own pull request (label `owner-step`) as today; once that merges, the next run of the job
archives the change, and its guard run on the job's commit checks the acceptance like any
archive's. The acceptance pull request does not touch `queued.yaml`, so the pin stays where
the build pull request put it. This removes the second archive pull request an agent opens
today after an acceptance; the owner's step is the same `ivk accept`.

### `ivk status`

A queued change shows `queued`. When `refused.yaml` names the change's current queuing
commit, status shows its reason and `Next (agent):` the fix: a pull request that corrects
the change and runs `--queue` again, which moves the pin and makes the record stale. A
record for an older queuing commit is not shown. Status also runs the read-only `check()`
of `archive`, so a refusal that `main` causes now (a moved named item, a capability
published meanwhile) shows before the next run of the job.

### Files

`src/commands/archive.ts`, new `src/archive/queue.ts`, `src/guard/guard.ts`,
`src/guard/approved.ts`, `src/hooks/installed.ts`, `src/commands/status.ts`,
`src/commands/instructions.ts` (loop contract), `.github/workflows/archive.yml`,
`README.md`, `CLAUDE.md`, `docs/commands/archive.md`, `docs/workflow.md`, `docs/ci.md`,
`docs/file-formats.md`; tests under `tests/archive-after-merge/`.

## Limits

- A secret on `main` is readable by any workflow that runs on `main`. A pull request that
  adds a workflow naming the credential is not caught by rule E. The owner's review of a
  new workflow is the defence; a guard finding for a new workflow that names the secret is
  a possible follow-up.
- The job's commit is not reviewed by a person. What it may write is exactly what the
  guard recomputes from what the owner approved and reviewed, and it is checked by the
  guard before it is pushed.
- The intent must still be on `main` before the pull request that queues its archive, as
  for an archive today.

## The owner's choices (16 December 2026)

1. **Option (a)**: CI archives after the merge.
2. **Credential**: a deploy key with write access, added as a bypass to the `main` ruleset
   and as a secret, used only by the `archive` job.
3. **Queue before an acceptance**: yes, `--queue` is allowed when only the acceptance is
   missing.
