# Spec delta: close-in-one-pr

## REMOVED Criteria

### Criterion: The instructions say the closing pull request archives
The outcome it served is superseded by "The closing pull request queues the archive", which the criterion "The instructions say the closing pull request queues the archive" serves.

## ADDED Criteria

### Criterion: The instructions say the closing pull request queues the archive
Serves: The closing pull request queues the archive
`ivk archive <change> --queue` SHALL refuse everything `ivk archive <change>` refuses but a
missing acceptance (the `accept` gate closed with `no acceptance`, `stale` or `answered
fix`, while the owner could record an acceptance now; every other `accept:` reason is a
refusal), with the same exit codes, and also, with exit `1`, a check that is no
test selection; on success SHALL write only the change's queue record: no ledger
line, canonical file, project README or archive folder. `ivk instructions loop`,
`README.md`, `CLAUDE.md` and `docs/commands/archive.md` SHALL say that the closing pull
request ends with it.

#### Scenario: Queued
- GIVEN a change whose gates are open and whose latest verify run passes
- WHEN the agent runs `ivk archive <change> --queue`
- THEN it exits `0`, the change is still open and marked queued, and the ledger, the canonical files and the project README are as they were
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"`

#### Scenario: A check the job could not answer
- GIVEN a change whose spec has a `CHECK:` that is a plain command, not a test selection
- WHEN the agent runs `ivk archive <change> --queue`
- THEN it exits `1` naming that check, and nothing is written
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses a check that is no test selection"`

#### Scenario: Only the acceptance is missing
- GIVEN a high-risk change with an unchecked row, verified, whose acceptance the owner has not recorded
- WHEN the agent runs `ivk archive <change> --queue`
- THEN it exits `0` and writes the queue record, and `ivk archive <change>` still refuses naming the acceptance
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue does not wait for the acceptance"`

#### Scenario: Not waiting: revise-intent, or fix without a newer run
- GIVEN a verified high-risk change whose latest acceptance answered `revise-intent`, and one whose latest answered `fix` with no passing run newer than that answer
- WHEN the agent runs `ivk archive <change> --queue` on each
- THEN each exits `1` naming the acceptance's reason, and nothing is written
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses an acceptance reason that is no waiting"`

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
archives it, and only when that commit is a merge commit. A change without such a commit,
or whose commit has one parent (a rebase or a squash), SHALL stay queued with the job
failing, and no tool built from that commit's parent SHALL run.
A queued change whose only refusal is a missing acceptance, as the criterion "The instructions say
the closing pull request queues the archive" defines it, SHALL be left queued, without a
refusal record and without failing the job, and SHALL be archived by the first run after the
acceptance is on the default branch. The job SHALL start no command a check names: a check the test reports or a reused run do
not answer SHALL be a refusal. An archive commit SHALL be pushed only when the guard and
`ivk ledger --check` pass on it.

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

#### Scenario: Waiting for the acceptance, then archived
- GIVEN a queued change whose acceptance is missing on the default branch
- WHEN the job runs, and runs again after a merge that records the owner's acceptance
- THEN the first run leaves it queued, writes no refusal record and does not fail; the second archives it
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change waits for its acceptance without failing"`

#### Scenario: After a fix answer, the fix queues and is archived once accepted
- GIVEN a merged, queued high-risk change whose acceptance the owner answered `fix`, and a pull request that fixes it, verifies with a newer passing run and runs `--queue`
- WHEN that pull request merges, the job runs, the owner's new acceptance merges, and the job runs again
- THEN `--queue` exits `0`; the first run leaves the change waiting without a refusal record and without failing; the second archives it
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "after a fix answer the fix queues and is archived once accepted"`

#### Scenario: A plain-command check on main
- GIVEN a queued change whose spec gained a `CHECK:` that is a plain command after it was queued, and a checked file another merge changed
- WHEN the job runs
- THEN the command is never started, the change is refused naming the check and stays queued
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"`

#### Scenario: Landed by a rebase: the pin would fall inside the pull request
- GIVEN a pull request of two commits, the first changing the archive and guard code so that any run of it is seen and the second adding the queue record, landed on the default branch by a rebase
- WHEN the job runs
- THEN the change stays queued, the job fails naming the queuing commit as no merge commit, and no tool built from that commit's parent runs
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a queuing commit that is no merge commit fails closed"`

#### Scenario: No queuing commit, nothing archived
- GIVEN a queued change whose queue record no commit on the first-parent chain added
- WHEN the job runs
- THEN the change stays queued, the job fails naming it, and the other queued changes are still archived
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change without a queuing commit fails closed"`

#### Scenario: The guard fails on the job's commit
- GIVEN a queued change whose archive the guard would fail
- WHEN the job runs
- THEN that archive is not pushed, the change stays queued, and the job fails naming the finding
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "an archive the guard fails is not pushed"`

### Criterion: A refused archive stays queued with its reason
Serves: A refused archive is reported, not lost
When a queued change is refused on the default branch, the job SHALL keep nothing of its
archive, leave the change open and queued, commit a refusal record with the reason and the
queuing commit outside the queue record, still push the archives of the other changes that
passed, exit non-zero and name the reason. `ivk status <change>` SHALL show the reason and
the agent's next step while the record names the current queuing commit. A refusal already
recorded SHALL make the job commit and push nothing.

#### Scenario: Main moved a named item
- GIVEN a queued change whose named item another archive altered after it was queued
- WHEN the job runs and `ivk status <change>` is asked
- THEN the job fails naming the item, and status shows the refusal and the agent's next step
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"`

#### Scenario: Re-queued after a squash landing
- GIVEN a change the job refused because its queuing commit is a squash, and nothing else about the change moved, so its passing run is still reusable
- WHEN the agent runs `ivk archive <change> --queue` on a new branch from the default branch
- THEN the queue record changes, so the pull request that carries it makes a new queuing commit
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "a re-queue after a refusal changes the queue record"`

#### Scenario: One refused, one archived
- GIVEN two queued changes, the first of which `archive` refuses
- WHEN the job runs
- THEN the push holds the refusal record of the first and the archive of the second, the queue record of the first is unchanged, and the job exits non-zero naming the first
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal is recorded and the other archives are pushed"`

#### Scenario: The same refusal again
- GIVEN a refusal record for the current queuing commit
- WHEN the job runs again and is refused for the same reason
- THEN it commits nothing and pushes nothing
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal already recorded pushes nothing"`

## ADDED Constraint Checks

### Constraint: The pull request holds no ledger line
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"`

### Constraint: The code of a pull request never runs with write access
- CHECK: `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"`
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"`
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"`

### Constraint: The chain is unchanged
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"`
