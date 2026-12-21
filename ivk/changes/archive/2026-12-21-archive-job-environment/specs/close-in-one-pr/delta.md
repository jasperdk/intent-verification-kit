# Spec delta: close-in-one-pr

## ADDED Criteria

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

## ADDED Constraint Checks

### Constraint: The job tests as CI does
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every test-running job of the archive workflow tests as CI does"`
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "a test condition on only one side of the comparison fails it"`
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "a job the rule does not place as test-running or named fails the comparison"`
