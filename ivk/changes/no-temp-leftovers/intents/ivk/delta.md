# Delta: ivk

## ADDED Constraints

### Constraint: No temporary folder is left behind
Every `ivk` command, and the repository's scripts (`scripts/archive-job.mjs`,
`scripts/prepublish.mjs`) and its eval runner, removes every folder and file it
created under the system temp folder before its process ends: on success, on a refusal
(exit `1`), on wrong usage (exit `2`), on a thrown error and when it is interrupted by
SIGINT or SIGTERM. What a killed process left, ivk removes later: at the start of each
of these that creates a temporary folder, it sweeps its own leftovers older than a day.
The sweep never fails a run, slows it noticeably or changes its exit code or output.
*My call:* "created" covers what the process makes and what a program it starts for its
own work makes, such as `git`. What a project's own checks, run by `verify`, or the
agent under test in an eval leave there is theirs.
*My call:* ivk's names are its own prefixes, kept in one list: `ivk-` and a word. The
sweep takes only entries directly under the temp folder with one of them, owned by the
current user and last modified (the entry's own modification time) more than 24 hours
ago; it never follows a link. A run that holds a folder longer touches it at least hourly. Hooks do not sweep. A failure to remove
is ignored, and the test suite's folders and a project's own are never swept.
*My call:* the one folder handed to the caller is the copy of the owner's files that an
owner step keeps when it cannot put them back itself. It is named `ivk-before-`, which is
not in the list, so it is never swept; the step prints its path and the commands that
restore from it.
*My call:* SIGKILL and a machine that stops leave folders until the next sweep; for a
verify tree the detached watcher still removes it at once. An eval workspace the system
will not let go of (`EBUSY`, `EPERM`) after retries stays until the sweep, and the
runner names it.
*My call:* the test suite's own folders are not in this constraint: removing them is a
convention for the repository's tests in `CLAUDE.md`, not a promise of the tool.
