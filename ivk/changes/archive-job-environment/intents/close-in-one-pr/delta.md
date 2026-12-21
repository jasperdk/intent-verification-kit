# Delta: close-in-one-pr

## ADDED Outcomes

### Outcome: A tool that does not build leaves the change queued
When the job pushes and the tool from before a queuing merge does not build, the change is treated as it is when its test verdict is missing: it stays queued, the job records no refusal and does not mark it left out, fails naming the build, and the next run archives it again without a new `--queue`. `ivk status <change>` names no step for the implementer. `docs/ci.md` says so. *My call:* this covers the tool's build only; a finding of the guard or of `ivk ledger --check` on an archive commit stays a refusal.

### Outcome: An interrupted job leaves nothing half-done
When the job is interrupted by SIGINT or SIGTERM in any of its steps, it exits non-zero and leaves no temporary folder or worktree it created, no refusal record that is written but not committed, and no plan or verdict file that is only partly written. What it had not pushed before the signal is not pushed, and the next run starts as if the interrupted one had not run.

## ADDED Constraints

### Constraint: The job tests as CI does
Every job of the archive workflow that runs the project's tests runs them under the conditions of CI's test job: the same checkout history, Node version, test command and test selection, and the same environment variables and setup steps the tests read. A test reads both workflows and fails when CI has such a condition that a test-running job of the archive workflow lacks or sets differently, so the difference fails the pull request that makes it, before the job meets it on the default branch. *My call:* what does not reach the tests, such as the credential and the steps after the tests, is not compared.
