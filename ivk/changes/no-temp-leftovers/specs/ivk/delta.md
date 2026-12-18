# Spec delta: ivk

## ADDED Criteria

### Criterion: A run leaves the temp folder as it found it
Serves: No temporary folder is left behind
Each command, script and eval runner entry that creates anything under the system temp
folder SHALL remove it before its process ends, on every way out: exit `0`, `1` and `2`,
a thrown error, SIGINT and SIGTERM. A signal SHALL still end the process non-zero once
the removal is done. Every name it chooses there SHALL begin with `ivk-`. The only folder
left on purpose is an owner step's copy of the owner's files, whose path the step prints.
An eval workspace the system will not let go of after retries is left as a stated limit,
and the runner prints its path.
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

#### Scenario: A thrown error
- GIVEN a command made to throw after it created its temporary folder
- WHEN it runs with `TMPDIR` pointed at an empty folder
- THEN it ends with the error and the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a thrown error after the folder was made leaves nothing"`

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

#### Scenario: Owner steps
- GIVEN an owner step that publishes, one that is refused, and one that cannot put the owner's files back
- WHEN each runs with `TMPDIR` pointed at an empty folder and a fake `git` and `gh`
- THEN after the first two the folder is empty, and after the third it holds only the `ivk-before-` folder whose path the step printed
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: owner steps leave nothing but the copy they print"`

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

#### Scenario: An eval run interrupted
- GIVEN a `run` with the fake adapter whose agent waits inside its workspace
- WHEN SIGINT is sent to one run and SIGTERM to another
- THEN each ends non-zero, and the workspace and the shared tools are gone from the `TMPDIR` folder
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval run stopped by SIGINT or SIGTERM leaves nothing"`

#### Scenario: An eval workspace that cannot be removed
- GIVEN a run whose workspace removal fails with `EBUSY` on every retry
- WHEN the run ends
- THEN the run is still recorded, the workspace is the only thing left in the `TMPDIR` folder, and the runner prints its path
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval workspace that cannot be removed is named"`

#### Scenario: Every creator is covered and named ivk-
- GIVEN the files under `src/`, `adapters/`, `scripts/` and `evals/src/`
- WHEN they are searched for code that creates under the system temp folder
- THEN each such file is in the list the tests above cover, and every name it chooses there begins with `ivk-`, so a new creator fails until it is tested
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every file that creates under the temp folder is covered and names it ivk-"`

#### Scenario: The documentation states the promise and its limit
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN they say that a run removes what it created in the temp folder, name the owner step's copy as the one folder left on purpose, and say that a process killed with SIGKILL, or a machine that stops, can leave `ivk-` folders behind, as can an eval workspace the system will not let go of
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the documentation states the promise and its limit"`
