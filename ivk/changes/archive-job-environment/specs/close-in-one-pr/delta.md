# Spec delta: close-in-one-pr

## ADDED Criteria

### Criterion: A push-time build failure is no refusal
Serves: A tool that does not build leaves the change queued
When the tool from before a queuing merge does not build at push time, the job SHALL leave the change queued without a refusal record or a left-out mark, SHALL fail naming the build, and SHALL archive the change in a later run without a new `--queue`.

#### Scenario: The tool does not build at push time
- GIVEN a queued change whose archive commit was made and tested
- WHEN the tool from before its queuing merge does not build when the job pushes
- THEN the job pushes no archive of that change, writes no `refused.yaml` for it, exits `1` naming the build, and `ivk status` of the change names no step for the implementer
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a tool that does not build at push time leaves the change queued"`

#### Scenario: The next run archives it
- GIVEN that change after such a run
- WHEN the job runs again and the tool builds
- THEN the job archives the change without a new `--queue`
- CHECK: `npx vitest run tests/archive/job.test.ts -t "a change kept queued for a failed build is archived by the next run"`

### Criterion: A signal leaves nothing half-done
Serves: An interrupted job leaves nothing half-done
On SIGINT or SIGTERM in any step, the job SHALL exit non-zero after removing every temporary folder and worktree it created, SHALL leave no uncommitted refusal record and no partly written plan or verdict file, and SHALL push nothing it had not pushed before the signal.

#### Scenario: Interrupted while it checks an archive commit
- GIVEN a job that holds a temporary worktree of an archive commit
- WHEN it receives SIGTERM
- THEN it exits non-zero, the folder is gone, git lists no worktree for it, and nothing is pushed
- CHECK: `npx vitest run tests/archive/job.test.ts -t "an interrupted job removes its worktree and pushes nothing"`

#### Scenario: Interrupted while it writes its records
- GIVEN a job that is writing a plan, a verdict or a refusal record
- WHEN it receives SIGINT
- THEN each such file is whole or absent, and no refusal record is left uncommitted in the checkout
- CHECK: `npx vitest run tests/archive/job.test.ts -t "an interrupted job leaves no partial record"`

## ADDED Constraint Checks

### Constraint: The job tests as CI does
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every test-running job of the archive workflow tests as CI does"`
