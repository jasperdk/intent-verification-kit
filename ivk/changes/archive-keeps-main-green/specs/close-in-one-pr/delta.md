# Spec delta: close-in-one-pr

## ADDED Criteria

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

## ADDED Constraint Checks

### Constraint: Only the owner changes the job
- CHECK: `npx vitest run tests/guard/archive-job.test.ts -t "a pull request that changes the job fails the guard"`
- BASELINE: rule E of the guard has failed a pull request that changes `.github/workflows/archive.yml` or `scripts/archive-job.mjs` since archive-after-merge; this change only adds the test

## ADDED Assumptions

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
