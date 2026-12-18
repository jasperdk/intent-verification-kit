# Delta: ivk

## ADDED Constraints

### Constraint: No temporary folder is left behind
Every `ivk` command, and the repository's scripts (`scripts/archive-job.mjs`,
`scripts/prepublish.mjs`) and its eval runner, removes every folder and file it
created under the system temp folder before its process ends: on success, on a refusal
(exit `1`), on wrong usage (exit `2`), on a thrown error and when it is interrupted by
SIGINT or SIGTERM. Every name it chooses there begins with `ivk-`, so a person can find
what a killed process left.
*My call:* "created" covers what the process makes itself and what a program it starts
for its own work makes, such as `git`. What a project's own checks, run by `verify`, or
the agent under test in an eval leave there is theirs.
*My call:* the one folder handed to the caller is the copy of the owner's files that an
owner step keeps when it cannot put them back itself; the step prints its path and the
commands that restore from it.
*My call:* the prefix covers only names ivk itself chooses, not those a program it
starts chooses.
*My call:* nothing can clean up after SIGKILL or a machine that stops. For a verify tree,
the detached watcher that removes the tree once its parent is gone stays and is the
accepted way. An eval workspace the system will not let go of (`EBUSY`, `EPERM`) after
retries stays, and the runner names it. Both are stated limits, and no later run sweeps
what an earlier one left.
*My call:* the test suite's own folders are not in this constraint: removing them is a
convention for the repository's tests in `CLAUDE.md`, not a promise of the tool.
