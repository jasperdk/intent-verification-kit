# Spec delta: ivk

## ADDED Criteria

### Criterion: A run leaves the temp folder as it found it
Serves: No temporary folder is left behind
Each command, script and eval runner entry that creates anything under the system temp
folder SHALL remove it before its process ends, on every way out: exit `0`, `1` and `2`,
a thrown error, SIGINT and SIGTERM. A signal SHALL still end the process non-zero at once,
also while it waits for a check, and its detached watcher SHALL remove what it held as it
ends. Every name it chooses there SHALL begin with one of ivk's own
prefixes, kept in one list, each `ivk-` and a word. The only folder left on purpose is
an owner step's copy of the owner's files, named `ivk-before-`, which is not in the list,
and whose path the step prints. An eval workspace the system will not let go of after
retries is left for the sweep, and the runner prints its path.
The tests run each process with `TMPDIR` pointed at a new, empty folder and read that
folder after the process has ended.

#### Scenario: The guard, every way out
- GIVEN a repository whose pull request the guard passes, one it fails, one that moves an item, and a call with a wrong argument
- WHEN `ivk guard` runs on each with `TMPDIR` pointed at an empty folder
- THEN it exits `0`, `1` and `2` as before, and the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: guard passes, fails, moves an item and is misused, and leaves nothing"`

#### Scenario: Verify, every way out
- GIVEN a change whose checks pass, one whose check fails, a test-report folder to read and a call with a wrong argument
- WHEN `ivk verify`, `ivk verify --results` and `ivk verify --replay` run on them with `TMPDIR` pointed at an empty folder
- THEN each exits as before, and the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: verify passes, fails, reads reports, replays and is misused, and leaves nothing"`
- BASELINE: #625 moved verify's report folders onto src/temp.ts (one root, one watcher: the item also counts 1 watcher for 71 checks), and a replay's tree had its own watcher before; this change adds the sweep and the touch, which the sweep items check

#### Scenario: A thrown error
- GIVEN a command made to throw after it created its temporary folder
- WHEN it runs with `TMPDIR` pointed at an empty folder
- THEN it ends with the error and the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a thrown error after the folder was made leaves nothing"`
- BASELINE: #625 (src/temp.ts) made a process remove its root at exit, also after an uncaught error; this change keeps that and adds the sweep, which other items check

#### Scenario: Interrupted
- GIVEN `ivk verify` and `ivk guard`, each stopped by a check or a `git` call that waits
- WHEN SIGINT is sent to one run and SIGTERM to another while it waits
- THEN each process ends non-zero, and the `TMPDIR` folder is empty once it has ended
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"`

#### Scenario: Killed
- GIVEN `ivk verify --replay` waiting in a check inside its verify tree
- WHEN the process is killed with SIGKILL
- THEN the detached watcher removes the tree within a few seconds, and nothing else of the run is left in the `TMPDIR` folder
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a verify killed with SIGKILL is cleaned up by its watcher"`
- BASELINE: a replay's tree has had its detached watcher since verify --replay was built, and #625 gave the process root one; this change keeps both

#### Scenario: Owner steps
- GIVEN an owner step that publishes, one that is refused, and one that cannot put the owner's files back
- WHEN each runs with `TMPDIR` pointed at an empty folder and a fake `git` and `gh`
- THEN after the first two the folder is empty, and after the third it holds only the `ivk-before-` folder whose path the step printed
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: owner steps leave nothing but the copy they print"`
- BASELINE: #625 moved the owner step onto src/temp.ts and kept only the printed ivk-before- copy; this change keeps that copy out of the sweep, which the owner's-copy item checks

#### Scenario: The scripts
- GIVEN `scripts/archive-job.mjs` on a queued change it archives and one it refuses, and `scripts/prepublish.mjs` stopped by a failing step
- WHEN each runs with `TMPDIR` pointed at an empty folder
- THEN the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the archive job and prepublish leave nothing"`

#### Scenario: The eval runner, every entry point
- GIVEN the eval runner's `check-tasks`, `guards`, a `run` with the fake adapter that is scored, its `posthoc`, a `narrow` run with the fake adapter, and a run with the claude-code adapter against a stub `claude` command
- WHEN each runs with `TMPDIR` pointed at an empty folder
- THEN the folder is empty afterwards: the workspaces, the shared tools, the scoring and check folders and the adapter's home are gone
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every eval runner entry point leaves nothing"`
- BASELINE: #625 moved every eval runner entry point onto src/temp.ts; this change renames their folders to ivk- (checked by the every-creator item) and adds the sweep

#### Scenario: An eval run interrupted
- GIVEN a `run` with the fake adapter whose agent waits inside its workspace
- WHEN SIGINT is sent to one run and SIGTERM to another
- THEN each ends non-zero, and the workspace and the shared tools are gone from the `TMPDIR` folder
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval run stopped by SIGINT or SIGTERM leaves nothing"`
- BASELINE: #625 put the eval workspace and the shared tools in the process root, whose watcher removes them when the runner is ended by a signal

#### Scenario: An eval workspace that cannot be removed
- GIVEN a run whose workspace removal fails with `EBUSY` on every retry
- WHEN the run ends
- THEN the run is still recorded, the workspace is the only thing left in the `TMPDIR` folder, and the runner prints its path
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval workspace that cannot be removed is named"`

#### Scenario: Every creator is covered and named ivk-
- GIVEN the files under `src/`, `adapters/`, `scripts/` and `evals/src/`
- WHEN they are searched for code that creates under the system temp folder
- THEN each such file is in the list the tests above cover, and every name it chooses there begins with a prefix from ivk's list, which does not hold `ivk-before-`, so a new creator fails until it is tested
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every file that creates under the temp folder is covered and names it ivk-"`

#### Scenario: The documentation states the promise and its limit
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN they say that a run removes what it created in the temp folder, name the owner step's copy as the one folder left on purpose and never swept, say that a process killed with SIGKILL, a machine that stops, or an eval workspace the system will not let go of can leave `ivk-` folders until the next sweep, and say what the sweep takes and when it runs
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the documentation states the promise and its limit"`

### Criterion: ivk sweeps its own old leftovers
Serves: No temporary folder is left behind
At the start of each command, script and eval runner entry that creates a temporary
folder, before it creates one, ivk SHALL remove entries directly under the system temp
folder whose name begins with a prefix from its list, that are owned by the current user
(where the system reports no owner, the user's own temp folder counts as theirs) and
whose own modification time is more than 24 hours old. It SHALL not follow a link: a link
with such a name is left alone, and nothing a link inside a folder points at is removed.
A run that holds a folder SHALL touch it at least once an hour. The sweep SHALL look at
no more than 1,000 entries and stop after 500 milliseconds, leaving the rest for the
next run; it SHALL ignore what it cannot remove and SHALL not change the command's exit
code, output or error output. Hooks SHALL not sweep.

#### Scenario: An old leftover is removed
- GIVEN an `ivk-guard-` folder in the `TMPDIR` folder, owned by the user, last modified two days ago
- WHEN `ivk guard` runs
- THEN the folder is gone, and the guard's exit code and output are those of a run without it
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: an old ivk folder is removed"`

#### Scenario: A fresh folder and a long run are kept
- GIVEN an `ivk-guard-` folder last modified an hour ago, and a verify run that holds its tree for more than an hour with the clock moved on
- WHEN another command sweeps after a day has passed for the first and while the second still runs
- THEN the fresh folder stays, and the running verify's tree stays because the run touched it within the hour
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a fresh folder and the folder of a long run are kept"`

#### Scenario: Another user's or another name is kept
- GIVEN old entries owned by another user with an ivk prefix, and old entries of the user named `openintend-base-…`, `ivk-head-…` (a test's) and `my-tool-…`
- WHEN the sweep runs
- THEN all of them stay
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: another user's entry and another prefix are kept"`

#### Scenario: A link is not followed
- GIVEN an old link named `ivk-guard-…` that points at a folder outside the temp folder, and an old `ivk-guard-` folder holding a link to another folder
- WHEN the sweep runs
- THEN the first link and what it points at stay, the second folder is removed, and the folder its link pointed at and its files stay
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a link is not followed"`

#### Scenario: The owner's copy is kept
- GIVEN an `ivk-before-` folder an owner step left a week ago
- WHEN the sweep runs
- THEN the folder and the files in it stay
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: the owner step's copy is never swept"`

#### Scenario: A sweep that cannot remove something
- GIVEN an old ivk folder that cannot be removed, and more old ivk folders than the sweep looks at in one run
- WHEN `ivk verify` runs
- THEN it exits, prints and writes to error output as a run without them does, the sweep stops within its count and time, and the folders it did not reach are removed by later runs
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a failure to remove and a full temp folder do not change the command"`

#### Scenario: Hooks and read commands do not sweep
- GIVEN an old ivk folder
- WHEN a hook call and `ivk status` run
- THEN the folder is still there
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: hooks and commands that create no temp folder do not sweep"`
