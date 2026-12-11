# Spec: ci

## Criteria

### Criterion: CI runs each test once
Serves: No test runs twice in one CI run
On the code being checked, CI SHALL run the suite once, minus the tests an other check runs itself, and SHALL answer every canonical test selection from the reports of those runs instead of starting it. A test that appears in more than one report SHALL fail the run. The checks the `replay` job runs on the code at red SHALL be a job of their own, whose runs are in none of those reports.

#### Scenario: The workflow runs each test in one place
- GIVEN this repository's CI workflow, its test configuration and the canonical specs
- WHEN the steps are read
- THEN the suite step leaves out exactly the tests the one other canonical check runs itself, both steps write reports to the same folder, the verify step answers from it, and the nested repository `verify` test is skipped there
- CHECK: `npx vitest run tests/ci.test.ts -t "each test runs once in CI"`
- BASELINE: CI has run this way since `ci-tests-once`

#### Scenario: The replay is a job of its own
- GIVEN this repository's CI workflow
- WHEN its jobs are read
- THEN one job replays, on pull requests only, and the job that runs the suite does not
- CHECK: `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"`
- CHECK: `npx vitest run tests/ci.test.ts -t "each test runs once in CI"`
- BASELINE: CI has replayed in a job of its own since `replay-red`; only this text did not mention it

#### Scenario: A selection is answered and not run
- GIVEN a canonical spec with a test selection and an other check, and a report holding the selected test
- WHEN `verify --results` runs
- THEN only the other check is started, and the selection passes from the report
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"`

#### Scenario: A test in two reports fails the run
- GIVEN two reports that hold the same test of the same file
- WHEN `verify --results` reads them
- THEN the run fails and the test is named
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"`

### Criterion: A selection selects what Vitest would
Serves: No test runs twice in one CI run, CI still fails when a canonical check would fail
A test selection SHALL select the tests Vitest would run for the same command: files whose path contains a filter, case-insensitively, and tests whose name, describe titles and title joined by ` > `, matches the pattern.

#### Scenario: Commands are read as shell words
- GIVEN commands with file filters, `-t` in its four spellings, single and double quotes, and escapes
- WHEN they are placed
- THEN each is a selection with those filters and that pattern
- CHECK: `npx vitest run tests/verify/selection.test.ts -t "placeCheck"`

#### Scenario: The selection agrees with Vitest
- GIVEN canonical commands of this repository, with a folder, a file, a pattern with alternatives and a nested describe
- WHEN the tests they select are compared with what `vitest list` lists for the same arguments
- THEN they are the same tests
- CHECK: `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"`

### Criterion: A failing check fails the run and is named
Serves: CI still fails when a canonical check would fail
`verify --results` SHALL fail when a selected test failed or its file failed to load, when an other check exits non-zero or times out, and when any test in the reports failed; the capability is named `failed` on stdout and the command, with the failed tests, on stderr.

#### Scenario: A selected test failed
- GIVEN a report in which a selected test failed
- WHEN `verify --results` runs
- THEN it exits 1, the capability is `failed`, and stderr names the command and the test
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"`

#### Scenario: A selected file failed to load
- GIVEN a report in which a selected file has a load error and no tests
- WHEN `verify --results` runs
- THEN the check fails
- CHECK: `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"`

#### Scenario: An other check fails or times out
- GIVEN an other check that exits 1 and one that times out
- WHEN `verify --results` runs
- THEN both are run and both fail the run, named as today
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"`

#### Scenario: A failed test no check selects
- GIVEN a report with a failed test that no canonical check selects
- WHEN `verify --results` runs
- THEN the run fails and the test is named
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"`

#### Scenario: The verify step runs after a failed suite
- GIVEN the CI workflow
- WHEN the suite step fails
- THEN the verify step still runs, so the failed check is named
- CHECK: `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"`

### Criterion: A selection that matches no test fails
Serves: A check that selects no test fails CI
A test selection that selects no test, or only skipped ones, SHALL fail and be named with `selects no test of the suite`.

#### Scenario: A renamed test
- GIVEN a canonical selection whose file or name pattern matches no test in the reports
- WHEN `verify --results` runs
- THEN it exits 1 and names the command
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"`

#### Scenario: Only skipped tests
- GIVEN a selection whose only matching test was skipped
- WHEN it is answered
- THEN it fails as selecting no test
- CHECK: `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"`

### Criterion: A check that cannot be placed fails
Serves: No check is skipped unseen
A command with a word `vitest` that is not a test selection the CLI can read SHALL fail the run without being run, even in a pending capability; every other command SHALL be run.

#### Scenario: Unreadable vitest commands
- GIVEN commands with another option, a `:line` filter, a pipe, a variable, a glob or an invalid pattern, and one that runs vitest in another way
- WHEN they are placed
- THEN each is unplaceable with a reason
- CHECK: `npx vitest run tests/verify/selection.test.ts -t "unplaceable"`

#### Scenario: An unplaceable check fails the run
- GIVEN a canonical check `npx vitest run tests/a.test.ts --bail` in a capability an approved open change touches
- WHEN `verify --results` runs
- THEN it is not run, the capability is `failed`, and the run exits 1
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"`

### Criterion: Pending capabilities stay pending
Serves: Pending capabilities do not fail CI
A failing selection or other check of a capability that an approved open `flow: 2` change touches SHALL be `pending` and SHALL not fail the run.

#### Scenario: A pending selection
- GIVEN a canonical selection that matches no test, in a capability an approved open `flow: 2` change touches
- WHEN `verify --results` runs
- THEN the capability is `pending` and it exits 0
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"`

### Criterion: Without the option verify is unchanged
Serves: The CLI behaves as before for its users
`openintend verify` without `--results` SHALL accept, refuse, run and print what it did before; `--results` with a change SHALL be a usage error.

#### Scenario: Project and change verify as before
- GIVEN the existing tests of `verify`
- WHEN they run
- THEN they pass unchanged
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"`

#### Scenario: The option only without a change
- GIVEN `verify c1 --results r.json`, a missing path, and a file that is not a test report
- WHEN it runs
- THEN each exits 2 and nothing runs
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"`

### Criterion: The local rule holds
Serves: The local rule is unchanged
Without `IVK_TEST_RESULTS` and its old name `OPENINTEND_TEST_RESULTS`, `npm test` SHALL run every test, the nested repository `verify` test included, with no extra reporter, and `CLAUDE.md` SHALL still ask for build, test, `validate` and `verify`.

#### Scenario: The local configuration
- GIVEN `vitest.config.ts`, `package.json` and `CLAUDE.md`
- WHEN they are read without the variable set
- THEN no reporter or exclusion is added, the test script is `vitest run`, and the four commands are required
- CHECK: `npx vitest run tests/ci.test.ts -t "the local rule"`

### Criterion: The documents say what CI runs
Serves: The documents say what CI does, The time saved is visible
The documentation (`docs/ci.md`, linked from `README.md`) and `CLAUDE.md` SHALL describe the CI steps and `verify --results`, the page of `openintend verify` SHALL document the option, and `docs/ci.md` SHALL state CI's duration before and after this change, from named runs.

#### Scenario: The documents
- GIVEN `docs/ci.md`, the page of `openintend verify` and `CLAUDE.md`
- WHEN they are read
- THEN `docs/ci.md` and `CLAUDE.md` both name `--results` and the left-out invariant tests, and the page of `openintend verify` documents the option
- CHECK: `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"`

#### Scenario: The time saved
- GIVEN `docs/ci.md`
- WHEN it is read
- THEN it states a duration before and one after, each with the link of a real run
- CHECK: `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts`

## Assumptions

### Assumption: The invariant tests are run by their budget check, not by the suite step
The intent counts `budget.mjs` as the one other check, which must be run, and it times its own run of `tests/invariants`. Running those tests in the suite step as well would run them twice, so CI's suite step leaves that folder out and the report of the run inside `budget.mjs` answers the selections of it. The time budget is measured as before.

### Assumption: The nested repository verify test is skipped in CI
`project: this repository verifies` runs every canonical check from inside the suite. In CI the verify step answers the same question in the same job, so the test is skipped when `IVK_TEST_RESULTS`, or its old name `OPENINTEND_TEST_RESULTS`, is set. Locally it runs as before.

### Assumption: Every failed test fails a run with --results
Today `npm test` fails CI on any failed test, also one only a pending capability selects. With the invariant tests run inside `budget.mjs`, a failing invariant test in a pending capability would otherwise pass; so with `--results` any failed test in the reports fails the run, which keeps CI as strict as today.
