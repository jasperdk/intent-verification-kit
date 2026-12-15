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
```

Exit codes as `archive`. A second `--queue` after an edit rewrites it. Not an approved
file; the hooks need no new rule: a hand-written queue record proves nothing, because the
guard and the job both recompute everything from the change folder.

### The guard

`src/guard/guard.ts` adds every change whose `queued.yaml` the pull request adds or changes
to the list `notApproved` (rule K/N) judges, as if archived at the head's date, without a
ledger line to compare (rule N compares facts only when a line exists). An archive in the
pull request keeps working as today, for a project without the job.

### The job

`ivk archive <id> --results <dir>` answers test-selection checks from test reports, as
`verify --results` does, so the archive runs no project code.

#### The tool is pinned per queued change, not per run

A run of the job does not archive only what the pushed merge queued. A change queued by
merge M1 is archived by a later run when M1's run failed (its `results` job can be made to
fail by a pull request), when the change was refused and stays queued, when a
non-fast-forward restarts the job, or when the concurrency group replaces a pending run,
which GitHub does even without `cancel-in-progress`. A tool built from the first parent of
the *pushed* commit M2 would then contain M1's own `src/archive`, `src/guard`,
`package-lock.json` and install scripts: the pull request would install, archive and judge
itself with the push credential.

So the pin is per queued change. Its **queuing commit** is the newest commit on `main`'s
first-parent chain that added or changed `ivk/changes/<id>/queued.yaml`
(`git log --first-parent --diff-filter=AM -1 --format=%H -- <path>`; for a merge commit,
a squash or a rebase alike, that is the commit the pull request landed as). The change is
archived, guarded and ledger-checked only by `ivk` built, with its own `npm ci`, from the
first parent of its queuing commit, which never holds the code of the pull request that
queued it. Re-queuing in a later pull request moves the pin to before that pull request,
never into it. The tool that runs is always code that was on `main` before the queuing
pull request merged, the same trust the guard workflow gives the base branch.

The pins and the order are found by the workflow with plain `git`, not by a built `ivk`:
which tool to trust cannot be decided by a tool that might be the untrusted one. Changes
are archived in the first-parent order of their queuing commits. It fails closed: a queued
change without a queuing commit on the first-parent chain, or whose pinned build fails,
is left queued and the job fails naming it; the next queued change still runs.

`.github/workflows/archive.yml`, on `push` to `main`, concurrency group `archive`, never
cancelled:

1. job `results` (read-only): `npm ci`, `npm test` with `IVK_TEST_RESULTS`, upload the
   reports. This job runs the merged code and holds no credential.
2. job `archive` (needs `results`): check out `main` with the push credential and download
   the reports. For each queued change, in order: find its queuing commit Q; build `ivk`
   from `Q^1` into a folder of its own, outside the checkout (cached per pin); run that
   `ivk archive <id> --results`, then that `ivk guard <commit before> --head .` and
   `ivk ledger --check`; commit (`archive: <id>`). Push once all are done. On a
   non-fast-forward, fetch and start the job again: the pins are found anew and are the
   same.

The workflow is an installed hook (`src/hooks/installed.ts`), so rule E fails a pull
request that changes or removes it, like `ivk-guard.yml`.

### `ivk status`

A queued change shows `queued`; when the job refused it, the reason, read from the
job's last refusal recorded in `queued.yaml` (`refused:` with the reason and commit), and
`Next (agent):` the fix.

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

## Questions for the owner

1. **Option (a)?** Recommended. (b) needs a format change and the same writer; (c) saves
   no review.
2. **Credential:** a deploy key with write access, added as a bypass to the `main` ruleset
   and as a secret, used only by the `archive` job. Recommended over a personal token,
   which reaches every repository of the account.
3. **Queue before an acceptance:** allow `--queue` when only the acceptance is missing, so
   the job archives once the owner's `ivk accept` pull request merges and no agent opens a
   second archive pull request. Recommended; it adds no owner step and removes one round
   per accepted change.
