# Temporary folders

Some ivk commands make folders in the system's temporary folder (`TMPDIR`, `TMP` or
`TEMP`): `verify` writes each test selection's report there and checks out a replay
there, `guard` checks out the base branch there, and an owner step builds its commit there.
So do this repository's scripts (`scripts/prepublish.mjs`, `scripts/archive-job.mjs`) and
its eval runner.

## The promise

Every ivk command removes what it created in the temp folder before its process ends:
when it succeeds, when it refuses (exit `1`), on wrong usage (exit `2`) and on a thrown
error. That includes what a program it starts for its own work, such as `git`, makes
there. What a project's own checks, which `verify` runs, or the agent under test in an eval
leave there is theirs.

When SIGINT or SIGTERM ends a command, it ends at once, also while it waits for a check,
and with a non-zero exit. The command adds no signal listener of its own, because none
would run while a check runs. Instead, a small watcher process is started once per run,
beside the command. It removes what the command held as soon as the command has ended.

Names ivk chooses there begin with one of its own prefixes, kept in one list in
`src/temp.ts`: `ivk-run-`, `ivk-replay-`, `ivk-guard-`, `ivk-bench-`, `ivk-moved-`,
`ivk-owner-`, `ivk-report-`, `ivk-release-`, `ivk-archive-`, `ivk-eval-`, `ivk-scope-` (CI's
class step, `scripts/ci-scope.mjs`) and `ivk-pack-` (the pack command, `scripts/pack.mjs`). A command's
folders sit in one folder per run, `ivk-run-<random>`; a replay's checkout is
`ivk-replay-<random>`.

## The one folder left on purpose

An owner step (`approve`, `accept`, `verdict`, `override`) puts the owner's files back
after it opened its pull request. When it cannot, it keeps a copy of them in a folder whose name
begins with `ivk-before-`, and prints its path and the commands that restore from it. That is
the one folder left on purpose. Its prefix is not in the list, so it is never swept: remove
it yourself once the files are back.

## What can still be left

- A process killed with SIGKILL, or a machine that stops, can leave `ivk-` folders. For
  a run's folder and a replay's checkout, the watcher removes them right after a SIGKILL.
  It does not survive a machine that stops.
- An eval workspace the system will not let go of (`EBUSY`, `EPERM`) after retries is
  left. The run is still recorded, and the runner prints the workspace's path.
- The archive job (`scripts/archive-job.mjs`) is changed only by the repository owner.
  Until its fix is applied, it leaves one empty `ivk-archive-commit-` folder per run.

- `npm publish` and `npm run pack` can still leave a `node-compile-cache` folder: the user's
  own npm writes it before the release check (`scripts/prepublish.mjs`) or the pack command
  (`scripts/pack.mjs`) starts. Both start their own npm runs without that cache, but the npm
  that runs them is not ivk's, and the sweep never takes that name.

Each of the `ivk-` folders above stays until the next sweep that reaches it.

## The sweep

Every command, script and eval runner entry that creates a temporary folder sweeps
the temp folder once, just before it creates its first temporary folder. It removes
entries that meet all of these:

- the entry is directly in the temp folder;
- its name begins with a prefix from the list;
- it is owned by the current user (where the system reports no owner, as on Windows,
  the user's own temp folder counts as theirs);
- its own modification time is older than 24 hours.

It never follows a link: a link with such a name is left alone, and a link inside a
folder it removes is removed as a link, never entered. A run that holds a folder
touches it every ten minutes, from its watcher, so a long run's folder is never swept.

The sweep looks at no more than 1,000 entries and stops after 500 milliseconds; the rest
is left for the next run. What it cannot remove it leaves, with its age as it was, for a
later run. It never fails a command and never changes its exit code, its output or its
error output. Hooks and commands that create no temporary folder never sweep: a hook
call, `status`, `validate` and the other commands that only read leave the temp folder
alone. Nor does the sweep take the test suite's folders (`ivk-test-run-`), the owner
step's copy or any name outside the list.
