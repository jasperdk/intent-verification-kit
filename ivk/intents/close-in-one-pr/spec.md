# Spec: close-in-one-pr

## Criteria

### Criterion: An approval of a delta binds only its named items
Serves: An approval survives an unrelated archive
The intent gate of a change with a delta SHALL stay open when the canonical intent
changes but no named item of the delta does, whether the approval records its binding
or was recorded before bindings existed and its canonical base is in the git history.

#### Scenario: Another archive adds an unrelated constraint
- GIVEN an approved change whose delta modifies outcome O and adds outcome N
- WHEN the canonical intent gains a constraint B
- THEN `openintend gate <change> intent` exits 0
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"`

#### Scenario: Another archive made by the CLI, seen by the guard
- GIVEN two approved delta changes on one capability, one of them verified
- WHEN the verified one is archived with the CLI
- THEN the other's intent gate is open and the guard reports nothing
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"`

#### Scenario: A replaced section is no named item
- GIVEN an approved delta that replaces the Domain Context
- WHEN another archive rewrites the Domain Context
- THEN the gate stays open
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"`

#### Scenario: An approval recorded before bindings existed
- GIVEN an approval without a recorded binding, committed in git, and its canonical base committed
- WHEN an unrelated archive is committed
- THEN the gate is open, found from the history
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"`

#### Scenario: The approval records the binding
- GIVEN a change with a delta
- WHEN its intent is approved
- THEN the approval holds a hash for each named item, null for an added name
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"`

### Criterion: A moved named item closes the gate and is named
Serves: A named item is still bound
When another archive alters or removes a named item, or adds an item under a name the
change adds, the intent gate SHALL close with the reason
`canonical changed: <capability>: <Kind> "<name>" altered|removed|added by another archive`,
and the guard SHALL report the closed gate: as a notice when the pull request's own
archive moved the item and no file of the change differs, and as a finding otherwise.

#### Scenario: Altered
- GIVEN an approved delta that modifies outcome O
- WHEN another archive rewords O
- THEN the gate closes naming `cap: Outcome "O" altered`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"`

#### Scenario: Removed
- GIVEN an approved delta that modifies outcome O
- WHEN another archive removes O
- THEN the gate closes naming `cap: Outcome "O" removed`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"`

#### Scenario: Added under the same name, matched case-insensitively
- GIVEN an approved delta that adds outcome N
- WHEN another archive adds an outcome named n
- THEN the gate closes naming `cap: Outcome "N" added`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"`

#### Scenario: The guard reports it
- GIVEN a pull request in which a named item of an approved delta changes, once by the pull request's own archive and once by hand
- WHEN the guard compares it with its base
- THEN it reports the intent gate closed with the item in the reason, as a notice that passes for the archive and as a finding for the hand edit
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes|an edit of a canonical file outside the archive"`

#### Scenario: An old approval closes on a named item too
- GIVEN an approval without a recorded binding whose base is in git history
- WHEN a named item is altered
- THEN the gate closes and names it
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"`

### Criterion: An unmerged archive is taken back by one command
Serves: An unmerged archive can be taken back
`openintend archive <change> --undo` SHALL restore the change folder, the canonical
files and the ledger to what they were before the archive, when the archive's ledger
line is the last line and is not on the default branch, without a terminal.

#### Scenario: Committed on the branch
- GIVEN a branch that archived a change and committed it
- WHEN `archive --undo` runs
- THEN it exits 0 and the project is as before the archive, but for the run archive made
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`

#### Scenario: Not committed yet
- GIVEN an archive not yet committed
- WHEN `archive --undo` runs
- THEN the project is as before the archive
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"`

#### Scenario: The record archive keeps
- GIVEN a change archived over an existing canonical intent
- WHEN the archive folder is read
- THEN `before.yaml` holds the canonical files it replaced
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"`

#### Scenario: Two archives, taken back in order
- GIVEN two archives on a branch
- WHEN the first is taken back while the second's line follows
- THEN it is refused; taking back the second then the first restores an empty ledger
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"`

#### Scenario: Nothing to take back, or wrong usage
- GIVEN an open change, or `--undo` with `--fresh`
- WHEN `archive --undo` runs
- THEN it exits 1 saying the change is not archived, or 2
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived|--undo with --fresh is wrong usage"`

### Criterion: A merged archive is refused
Serves: A merged archive is never taken back
When the change's archive line is in the default branch's ledger, or the default
branch cannot be read, `archive --undo` SHALL exit 1, say why and write nothing.

#### Scenario: The archive is on the default branch
- GIVEN an archive pushed to origin/main and fetched
- WHEN `archive --undo` runs
- THEN it exits 1 naming origin/main and that a merged archive is never taken back, and nothing changes
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"`

#### Scenario: No default branch
- GIVEN a repository whose origin/HEAD is not set, or a project outside git
- WHEN `archive --undo` runs
- THEN it exits 1 saying the default branch cannot be read, and nothing changes
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back|outside git nothing is taken back"`

### Criterion: A branch that archived follows main with the CLI alone
Serves: A branch that archived can follow main
After `archive --undo`, a branch SHALL merge the default branch without a conflict,
verify and archive again, and the guard SHALL accept the result.

#### Scenario: Main archived an unrelated change meanwhile
- GIVEN a branch that archived c1 while main archived the unrelated c2 on the same capability
- WHEN the branch runs undo, merges origin/main, verifies and archives c1
- THEN the canonical intent holds both, the ledger is c2 then c1, the intent gate held, and `openintend guard origin/main` exits 0
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"`

### Criterion: The intent instructions keep outcomes checkable before the merge
Serves: An intent holds only what can be checked before the merge
`openintend instructions intent` and `openintend instructions elicit` SHALL say that an
outcome must be checkable in the closing pull request and that what only shows once
merged or in use belongs to the verdict or to a later change.

#### Scenario: Both instructions
- GIVEN a project
- WHEN an agent runs `instructions intent` and `instructions elicit`
- THEN both say it
- CHECK: `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"`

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
the next step while the record names the current queuing commit: the agent's fix, or the
owner's step when a standing block, a spent budget, a loop without progress or a gate that
waits for the owner comes first. A refusal already
recorded SHALL make the job commit and push nothing.

#### Scenario: Main moved a named item
- GIVEN a queued change whose named item another archive altered after it was queued
- WHEN the job runs and `ivk status <change>` is asked
- THEN the job fails naming the item, and status shows the refusal and, since the item's move closed the change's intent gate, the owner's step to approve again rather than the agent's fix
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

#### Scenario: A refused change whose loop is blocked
- GIVEN a refused queued change with a refusal record for its current queuing commit and a standing block
- WHEN `ivk status <change>` is asked
- THEN it shows the refusal and the owner's step, to read the block
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a refused change with a block standing stops as blocked"`

### Criterion: The job checks each archive commit as a whole
Serves: The job checks the whole project after each archive
After each archive commit, before it pushes, the archive job SHALL run `ivk validate` over
the whole project of that commit, every open change included, and SHALL answer every check
of the canonical specs on that commit from test reports of that commit. Those reports
SHALL be written by a job that holds no push credential; the job that pushes SHALL start
no test and no command a check names. A report of the commit before the archives SHALL
answer no check of an archive commit.

#### Scenario: A test reads what the archive made canonical
- GIVEN a canonical check whose test passes before the archive and fails once the queued change's outcomes are canonical
- WHEN the job archives the queued change
- THEN the check is answered from the reports of the archive commit, fails, and that archive is not pushed
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a canonical check that fails after the archive is found"`

#### Scenario: The reports come from a job without the credential
- GIVEN the archive workflow
- WHEN its jobs are read
- THEN the tests of the archive commits run in a job without the push credential, and the job that pushes starts no test
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "the archive commits are tested without the credential"`

### Criterion: Only sound archive commits are pushed
Serves: No archive turns the default branch red
The job SHALL push no commit on which `validate` reports an error or a canonical check
fails. It SHALL leave such an archive out, keep its change queued, archive the changes
queued after it again on the last sound commit, answer their checks from reports of the new
commits, and push those that are sound. When a canonical check already fails on the commit
before the archives, the job SHALL push no archive, SHALL record no refusal, and SHALL name
the check as one that fails on the default branch.

#### Scenario: The breaking archive is left out, the others go
- GIVEN three queued changes in merge order, the second breaking a canonical check
- WHEN the job runs
- THEN the first and the third are archived and pushed, the second stays queued, and the pushed tip validates and passes its canonical checks
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a breaking archive is left out and the later ones are archived again"`

#### Scenario: The default branch is already red
- GIVEN a canonical check that fails before any archive, and a queued change
- WHEN the job runs
- THEN nothing is pushed, the change stays queued without a refusal, and the job fails naming the check as the default branch's
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a red default branch refuses no change"`

### Criterion: A refused check names the test and the implementer's step
Serves: The refusal says who acts
When a canonical check fails on an archive commit, the job SHALL record a refusal for that
change that names the check and its test, and says that the implementer corrects the change
in a new pull request and queues it again; the job SHALL fail naming the same. `ivk status
<change>` SHALL show that refusal as it shows any other.

#### Scenario: Status after a failing check
- GIVEN a queued change whose archive made a canonical check fail
- WHEN the job has run and the agent runs `ivk status <change>`
- THEN it shows the failing check and the step: correct the change in a new pull request and queue it again
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a failing check is refused with the implementer's step"`

### Criterion: An archive goes ahead past a moved named item
Serves: An archive waits only for a correction that can come first
When a `validate` error an archive commit causes in another open change is on a named item of
that change that the archive alters, removes or adds under the same name, or on a criterion
of its spec that serves such an item, the job SHALL treat the archive as sound for that error.
`validate` SHALL report such an error as a warning, naming the item, the archived change and
the other change owner's step, when the archive that moved the item is dated on or after the
other change's `created`; otherwise it SHALL stay an error. The other change's intent gate
SHALL close as "A named item is still bound" says.

#### Scenario: The archive removes an outcome a draft modifies
- GIVEN an open draft whose intent delta modifies outcome X, and a queued change that removes X
- WHEN the job runs
- THEN the archive is pushed, `validate` exits `0` with a warning naming X, the archived change and the draft owner's step, and the draft's intent gate is closed naming X
- CHECK: `npx vitest run tests/archive/job.test.ts -t "an archive that moves a draft's named item goes ahead"`

#### Scenario: Both add the same name
- GIVEN an open draft and a queued change whose intent deltas both add outcome X
- WHEN the queued change is archived and `ivk validate` runs
- THEN it exits `0` with a warning naming X for the draft
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "an item an archive added after the draft is a warning"`

#### Scenario: A name that was gone before the draft
- GIVEN an open draft created after the archive that removed outcome X, whose intent delta modifies X
- WHEN `ivk validate` runs
- THEN it reports the error as before
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "an item moved before the draft was created stays an error"`
- BASELINE: validate already reports `delta-item-missing` as an error for such a delta; this change keeps that for an item moved before the draft's `created`

### Criterion: An archive waits for any other error it causes
Serves: An archive waits only for a correction that can come first
When an archive commit makes `validate` report any other error in another open change, and
none is on the commit before it, the job SHALL leave the archived change queued, SHALL record
that it waits for that change, naming it and the error, and SHALL fail naming both.
`ivk status` of the archived change SHALL name the other change; `ivk status` of the other
change SHALL name the error, the change whose archive it holds back, and that its owner
corrects it. The first run after the correction is on the default branch SHALL archive the
change without its being queued again.

#### Scenario: Waiting, then archived after the draft is corrected
- GIVEN an open draft with a baseline on a scenario, and a queued change whose archive makes that scenario the same as the canonical one
- WHEN the job runs, a pull request then takes the baseline out of the draft, and the job runs again
- THEN the first run does not push that archive, records that the change waits for the draft, and fails; the second archives the change
- CHECK: `npx vitest run tests/archive/job.test.ts -t "an archive waits for the draft it breaks"`

#### Scenario: Both statuses say it
- GIVEN a queued change waiting for an open draft it breaks
- WHEN the agent runs `ivk status` for the queued change and for the draft
- THEN the first names the draft and its error; the second names the error, the queued change it holds back and that its owner corrects it
- CHECK: `npx vitest run tests/commands/status.test.ts -t "both changes say who corrects the draft"`

### Criterion: The guard reports a draft the queued archive would break
Serves: The guard warns in the queuing pull request
For each change a pull request queues, `ivk guard` SHALL archive it on a copy of the pull
request's project and run `validate` there, and SHALL report each error that is in another
open change and is not reported without the archive as a notice naming that change, the
error, and whether the archive goes ahead past it or waits for it. Such a notice SHALL not
fail the guard.

#### Scenario: Queued, breaking a draft
- GIVEN a pull request that queues an approved, verified change whose archive makes an open draft report a validate error
- WHEN the guard runs
- THEN it passes and gives a notice naming the draft, its error and that the archive waits for it
- CHECK: `npx vitest run tests/guard/queued-validate.test.ts -t "a queued archive that breaks a draft is a notice"`

#### Scenario: Queued, breaking nothing
- GIVEN a pull request that queues an approved, verified change that breaks no other change
- WHEN the guard runs
- THEN it passes without a notice
- CHECK: `npx vitest run tests/guard/queued-validate.test.ts -t "a queued archive that breaks nothing gives no notice"`
- BASELINE: the guard gives no notice for a covered queued archive today; this change keeps that when the archive breaks no other change

### Criterion: The job's own failure at push time is no refusal
Serves: A tool that does not build leaves the change queued
When, at push time, the tool from before a queuing merge does not build, a process cannot start or is stopped by a signal, or the guard or `ivk ledger --check` stops without a result on an archive commit and on its parent alike, the job SHALL leave the change queued without a refusal record or a left-out mark, SHALL fail naming what did not run, and SHALL archive the change in a later run without a new `--queue`. A check that stops without a result on the archive commit but runs to a result on its parent, and a finding either check reports, SHALL be a refusal naming the implementer's step.

#### Scenario: The tool does not build at push time
- GIVEN a queued change whose archive commit was made and tested
- WHEN the tool from before its queuing merge does not build when the job pushes
- THEN the job pushes no archive of that change, writes no refusal record for it, exits `1` naming the build, and `ivk status` of the change shows it queued for the archive job and names no step for the implementer
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a tool that does not build at push time leaves the change queued"`

#### Scenario: A check that does not run to a result
- GIVEN the same change
- WHEN the guard stops without a result at push time on its archive commit and on that commit's parent alike
- THEN the change stays queued without a refusal record, as for a failed build
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a push-time check that does not run leaves the change queued"`

#### Scenario: A check the archive commit stops
- GIVEN the same change
- WHEN the guard stops without a result at push time on its archive commit but runs to a result on that commit's parent
- THEN the change is refused and left out, and `ivk status` of the change names the implementer's step
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a push-time check the archive commit stops is a refusal"`

#### Scenario: The next run archives it
- GIVEN that change after such a run
- WHEN the job runs again and the tool builds
- THEN the job archives the change without a new `--queue`
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a change kept queued for a failed build is archived by the next run"`

### Criterion: A signal leaves nothing half-done
Serves: An interrupted job leaves nothing half-done
On SIGINT or SIGTERM during `retest`, `prepare` or `push`, `scripts/archive-job.mjs` SHALL exit non-zero, SHALL start no push after the signal, and SHALL leave no worktree registered, no uncommitted refusal record and no partly written plan or verdict file. The tests MAY deliver the signal at a named point through a seam of the script that only the tests set, so that they do not depend on timing.

#### Scenario: Interrupted while it checks an archive commit
- GIVEN a job that holds a temporary worktree of an archive commit
- WHEN it receives SIGTERM
- THEN it exits non-zero, git lists no worktree of it, and nothing is pushed
- CHECK: `npx vitest run tests/archive/job.test.ts -t "an interrupted job removes its worktree and pushes nothing"`

#### Scenario: Interrupted while it writes its records
- GIVEN a job stopped at the point where it writes a plan, a verdict or a refusal record
- WHEN it receives SIGINT there
- THEN each such file is whole or absent, and no refusal record is left uncommitted in the checkout
- CHECK: `npx vitest run tests/archive/job.test.ts -t "an interrupted job leaves no partial record"`

### Criterion: A run that finds the branch moved archives on the new tip
Serves: A run follows a moving default branch
Each attempt of the archive job, its first included, SHALL start on the default branch's tip at that moment. When at push time the default branch is past the commit the run tested, or the push is rejected as not a fast-forward, the job SHALL make the archive commits again on the new tip for every change still queued there, in queuing order with each change's own pin, test the new tip and each new archive commit with no verdict of another commit reused, and push the sound ones in the same run, naming each tip it followed.

#### Scenario: Main moves once while the job runs
- GIVEN a default branch with two queued changes, and a pull request that merges after the job has tested its archive commits and before it pushes
- WHEN the job pushes
- THEN it archives both changes on the new tip in queuing order, each archive commit tested on that tip, and names both tips in its output
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run follows a default branch that moved before the push"`

#### Scenario: Main moves in the last moment
- GIVEN a queued change, and a merge after the job's last look at the tip and before its `git push`
- WHEN the push is rejected as not a fast-forward
- THEN the run follows the new tip as for any other move, and does not fail for the rejected push
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a push rejected as not a fast-forward is followed as a move"`

#### Scenario: A run starts on the current tip
- GIVEN a run started by a push of commit T1, and a default branch at T2 when its first attempt starts
- WHEN the run starts
- THEN its first attempt tests T2 and makes the archive commits on T2, and counts no follow for T1
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "each attempt starts on the default branch's tip at that moment"`

#### Scenario: A tree equal to a tested one is tested again
- GIVEN a run that tested archive commits on T1, and a move to T2 whose tree equals T1's
- WHEN the run follows to T2
- THEN each archive commit made on T2 is tested on T2 and no verdict of a commit on T1 is used
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a follow reuses no verdict of another commit"`

### Criterion: A run gives up after three follows and says so
Serves: Following is bounded and the run says when it gives up
The archive job SHALL follow the default branch at most three times after its first attempt. When the branch has moved again after the last follow, it SHALL push nothing, record no refusal, leave every change queued, fail, and print that it gave up on a moving default branch, each tip it tested, the tip the branch moved to, and the queued changes in archive order with the date of each queuing merge.

#### Scenario: Main moves four times
- GIVEN a default branch with a queued change, and a merge after each of four attempts to push
- WHEN the job runs
- THEN it pushes nothing, the change stays queued with no refusal record, the run fails, and the output names the four tips tested, the last tip and the change with its queuing date
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run gives up after three follows and names the tips and the queue"`

### Criterion: A failed run lists at least one cause
Serves: A stopped run names what failed
Every non-zero exit of `scripts/archive-job.mjs` SHALL print at least one cause and write it to the step summary; a verdict that marks a commit not sound without naming a failure SHALL be reported as such, naming the commit and the step. The archive workflow SHALL end with a step that runs whatever happened before and names each job that failed, timed out or was skipped by a failure, with its result.

#### Scenario: An unsound default branch with no named failure
- GIVEN a default branch whose verdict before any archive is not sound and names no failing check or error
- WHEN the job pushes
- THEN it fails, and its output and step summary say that the verdict names no failure, with the commit and the step that holds the reason
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a failed run never lists an empty cause"`

#### Scenario: Every exit path names a cause
- GIVEN every non-zero exit of the script, and every job of the workflow failing, timing out or being skipped by a failure in turn
- WHEN the run ends
- THEN each script exit prints a cause, and the last step names each job that did not succeed with its result
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every failed run of the archive job names a cause"`

### Criterion: The order of the queue survives follows and runs
Serves: Changes queued longest are archived first
The archive job SHALL archive queued changes in the order their queuing merges entered the default branch, put a change queued by a followed move after those already in the run, and start the next run with the change queued longest after a run that gave up, failed or was interrupted.

#### Scenario: A change queued while the job follows
- GIVEN a queued change, and a move of the default branch that queues a second change
- WHEN the job follows the move, and in a second case gives up
- THEN the first change is archived before the second, and after the give-up the next run archives the first change first
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "changes queued longest are archived first across follows and runs"`

### Criterion: The CI page describes following
Serves: The documentation says how a run follows the default branch
`docs/ci.md` SHALL describe how a run follows a moving default branch, what it tests again, the bound and its cost, what a run that gives up prints, the order, that a busy branch can still hold the queue, and how a newer push's run relates to one under way, and SHALL NOT say that a run that finds the branch moved leaves its changes to the newer run. The README SHALL say it in brief.

#### Scenario: The pages say it
- GIVEN the CI page and the README
- WHEN a reader looks for what the archive job does when the default branch moves
- THEN both say the run follows it, up to three times, what it prints when it gives up, and that a busy branch can still hold the queue
- CHECK: `npx vitest run tests/archive-after-merge/docs.test.ts -t "the CI page and the README say how the archive job follows a moving default branch"`

## Constraint Checks

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"`

### Constraint: Recorded approvals keep their state
- CHECK: `npx vitest run tests/close-in-one-pr/self.test.ts`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current|stays closed when its base is in no history"`
- CHECK: `npx vitest run tests/self.test.ts`

### Constraint: Records on the default branch only grow
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back|a canonical file that is as it is on the default branch"`

### Constraint: The rules for the agent stay
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"`

### Constraint: A new capability is bound as today
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"`
- CHECK: `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"`

### Constraint: The pull request holds no ledger line
- CHECK: `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"`

### Constraint: The code of a pull request never runs with write access
- CHECK: `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"`
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"`
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"`

### Constraint: The chain is unchanged
- CHECK: `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"`

### Constraint: Only the owner changes the job
- CHECK: `npx vitest run tests/guard/archive-job.test.ts -t "a pull request that changes the job fails the guard"`
- BASELINE: rule E of the guard has failed a pull request that changes `.github/workflows/archive.yml` or `scripts/archive-job.mjs` since archive-after-merge; this change only adds the test

### Constraint: The job tests as CI does
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every test-running job of the archive workflow tests as CI does"`
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "a test condition on only one side of the comparison fails it"`
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "a job the rule does not place as test-running or named fails the comparison"`

### Constraint: A followed push keeps the default branch green
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a followed push pushes only commits with a sound verdict of their own"`

### Constraint: A newer run loses no work
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "a newer run cancels no run under way and a replaced run loses no change"`
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run after one that followed and pushed archives no change twice"`

### Constraint: A follow keeps write access away from merged code
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"`

### Constraint: The job's edits come as a patch for the owner
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "the guard still fails a pull request that changes the archive job"`

## Assumptions

### Assumption: A replaced section binds nothing
The Domain Context defines a named item as an outcome or a constraint, so a `REPLACED`
section of a delta is not bound; an archive that only changes that section is unrelated.

### Assumption: The default branch is the local origin/HEAD, not fetched
`--undo` reads the local `origin/HEAD` ref and fetches nothing, so it never touches the
network. The README tells the user to fetch first; a stale ref can only let undo pass where a
fresh one would refuse, and the guard still reports a removed ledger line against the base.

### Assumption: Only the last ledger line is taken back
"The ledger as it was before its archive" holds exactly only when no line follows; taking
back only the last line also keeps a hash chain between earlier lines intact.

### Assumption: The verify run archive made stays with the change
A run `archive` recorded is a real run of the checks, so undo keeps it and removes only
`published:`; the canonical files and the ledger are restored exactly.

### Assumption: An old approval's base is found in git history
An approval recorded before bindings existed carries only `base`, a sha256 of the canonical
intents. The commit whose canonical intents hash to it holds the text the owner read, so the
binding is computed from it; without that history the gate closes as before.

### Assumption: The archive commits are tested after they are made
The job that pushes makes the archive commits without pushing; a job without the
credential then runs the tests on them and hands back the reports, and the job that pushes
checks that the commits it pushes are the ones it made. How the commits and the reports pass
between the jobs, and how a breaking commit is found among several, is the design's.

### Assumption: Every other error can be corrected on both sides
An error an archive causes in another open change that is not on a moved named item is in
what that change's agent may edit (its spec, its design, its tasks, or an intent nobody has
approved), so a correction exists that validates before and after the archive, such as
taking out a baseline line or renaming a criterion.

### Assumption: What happened on 17 December 2026
The archive job archived five queued changes and the default branch stayed red for a day:
the draft guard-line-facts got a validate error (`baseline-on-regression`) once
guard-base-ledger was archived, and a documentation test failed on guided-intent outcomes
made canonical by the archive of intent-elicitation (#606, #607). The scenarios "Waiting,
then archived after the draft is corrected" and "A test reads what the archive made
canonical" are those two cases.
