# Spec delta: ivk

## ADDED Criteria

### Criterion: A run leaves the temp folder as it found it
Serves: No temporary folder is left behind
Each command, script and eval runner entry that creates anything under the system temp
folder SHALL remove it before its process ends, on every way out: exit `0`, `1` and `2`,
a thrown error, SIGINT and SIGTERM. A signal SHALL still end the process non-zero once
the removal is done. Everything it creates there SHALL be named `ivk-…`. The only folder
left on purpose is an owner step's copy of the owner's files, whose path the step prints.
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

#### Scenario: The scripts and the eval runner
- GIVEN `scripts/archive-job.mjs` on a queued change it archives and one it refuses, `scripts/prepublish.mjs` stopped by a failing step, and the eval runner's task check and tool setup
- WHEN each runs with `TMPDIR` pointed at an empty folder
- THEN the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the archive job, prepublish and the eval runner leave nothing"`

#### Scenario: Every creator is covered and named ivk-
- GIVEN the files under `src/`, `adapters/`, `scripts/` and `evals/src/`
- WHEN they are searched for code that creates under the system temp folder
- THEN each such file is in the list the tests above cover, and every name it creates begins with `ivk-`, so a new creator fails until it is tested
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every file that creates under the temp folder is covered and names it ivk-"`

#### Scenario: The documentation states the promise and its limit
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN they say that a run removes what it created in the temp folder, name the owner step's copy as the one folder left on purpose, and say that a process killed with SIGKILL, or a machine that stops, can leave `ivk-` folders behind
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the documentation states the promise and its limit"`
