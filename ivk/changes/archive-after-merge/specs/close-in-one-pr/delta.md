# Spec delta: close-in-one-pr

## REMOVED Criteria

### Criterion: The instructions say the closing pull request archives
The outcome it served is superseded by "The closing pull request queues the archive", which the criterion "The instructions say the closing pull request queues the archive" serves.

## ADDED Criteria

### Criterion: The instructions say the closing pull request queues the archive
Serves: The closing pull request queues the archive
`ivk archive <change> --queue` SHALL refuse exactly what `ivk archive <change>` refuses, with
the same exit codes, and on success SHALL write only the change's queue record: no ledger
line, canonical file, project README or archive folder. `ivk instructions loop`,
`README.md`, `CLAUDE.md` and `docs/commands/archive.md` SHALL say that the closing pull
request ends with it.

#### Scenario: Queued
- GIVEN a change whose gates are open and whose latest verify run passes
- WHEN the agent runs `ivk archive <change> --queue`
- THEN it exits `0`, the change is still open and marked queued, and the ledger, the canonical files and the project README are as they were
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"`

#### Scenario: Refused as archive refuses
- GIVEN a change whose intent gate is closed, and one whose latest run failed
- WHEN the agent runs `ivk archive <change> --queue` on each
- THEN each exits `1` with the reason `ivk archive` gives, and nothing is written
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses what archive refuses"`

#### Scenario: The instructions
- GIVEN the built binary and the repository's documentation
- WHEN `ivk instructions loop` is printed and README.md, CLAUDE.md and the archive page are read
- THEN each says that the closing pull request ends with `ivk archive <change> --queue`
- CHECK: `npx vitest run tests/archive-after-merge/docs.test.ts -t "the closing pull request queues the archive"`

### Criterion: The guard archives a queued change on the bench
Serves: The guard judges a queued archive from the pull request alone
For each change a pull request queues, `ivk guard` SHALL archive it on a copy of the base
branch and SHALL report every finding of rules K and N it reports for an archive the pull
request makes itself.

#### Scenario: Queued without the owner's approval
- GIVEN a pull request that queues a change whose approval does not cover its intent
- WHEN the guard runs
- THEN it fails and names the change and what the approval does not cover
- CHECK: `npx vitest run tests/archive-after-merge/guard.test.ts -t "a queued archive the owner did not approve fails"`

#### Scenario: Queued and covered
- GIVEN a pull request that queues an approved, verified change
- WHEN the guard runs
- THEN it passes
- CHECK: `npx vitest run tests/archive-after-merge/guard.test.ts -t "a covered queued archive passes"`

### Criterion: Two queued pull requests merge cleanly
Serves: Two closing pull requests do not conflict
Two branches cut from the same commit that each queue a different change touching different
capabilities SHALL merge into that commit, one after the other, without a conflict, and the
guard SHALL pass on the second against the first's merge.

#### Scenario: Merged one after the other
- GIVEN two branches from one commit, each queueing its own change
- WHEN both are merged with git, in either order
- THEN git reports no conflict and the guard passes for the second
- CHECK: `npx vitest run tests/archive-after-merge/merge.test.ts -t "two queued branches merge without a conflict"`

### Criterion: The job archives queued changes in merge order
Serves: Main archives what was queued, in merge order
The archive job SHALL archive every queued change of the default branch in the order their
merges entered it, one commit per archive. Each change SHALL be archived, guarded and
ledger-checked only by `ivk` built from the first parent of the commit on the default
branch's first-parent chain that last added or changed its queue record, whichever run
archives it, and a change without such a commit SHALL stay queued with the job failing.
The job SHALL push only when the guard and `ivk ledger --check` pass on its commits.

#### Scenario: Two queued changes
- GIVEN a default branch where two merges queued two changes
- WHEN the job runs
- THEN the ledger gains two chained lines in merge order and `ivk ledger --check` exits `0`
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"`

#### Scenario: Two merges, one run: each change is judged by the tool from before its own merge
- GIVEN merge M1 queues change A and changes the archive and guard code so that any run of it is seen, and merge M2 then queues change B, and the run for M1 never archived A
- WHEN one run of the job archives both
- THEN A is archived by the tool built from M1's first parent and B by the tool built from M2's first parent, and M1's code never runs in the job that pushes
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"`

#### Scenario: No queuing commit, nothing archived
- GIVEN a queued change whose queue record no commit on the first-parent chain added
- WHEN the job runs
- THEN the change stays queued, the job fails naming it, and the other queued changes are still archived
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change without a queuing commit fails closed"`

#### Scenario: The guard fails on the job's commit
- GIVEN a queued change whose archive the guard would fail
- WHEN the job runs
- THEN it pushes nothing and fails naming the finding
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "nothing is pushed when the guard fails"`

### Criterion: A refused archive stays queued with its reason
Serves: A refused archive is reported, not lost
When `ivk archive` refuses a queued change on the default branch, the job SHALL leave the
change open and queued, exit non-zero and name the reason, and `ivk status <change>` SHALL
show the reason and the agent's next step.

#### Scenario: Main moved a named item
- GIVEN a queued change whose named item another archive altered after it was queued
- WHEN the job runs and `ivk status <change>` is asked
- THEN the job fails naming the item, and status shows the refusal and the agent's next step
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"`

## ADDED Constraint Checks

### Constraint: The pull request holds no ledger line
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"`

### Constraint: The code of a pull request never runs with write access
- CHECK: `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"`
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"`

### Constraint: The chain is unchanged
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"`
