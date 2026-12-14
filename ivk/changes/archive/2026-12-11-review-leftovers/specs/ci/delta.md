# Spec delta: ci

## MODIFIED Criteria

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
