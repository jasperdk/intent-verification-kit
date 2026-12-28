# Spec: ci-cost

## Criteria

### Criterion: A run's summary names the ten test files that took longest
Serves: Tests that take long take less
A run of the suite SHALL append to the run's summary, where the run names a summary file, the ten test files that took longest, longest first, each with its seconds to one decimal, and the number of test files the run held. A run of fewer than ten files SHALL list them all. Where no summary file is named, or it cannot be written, nothing SHALL be written and the run SHALL not fail for it.

#### Scenario: Exactly ten files, and eleven
- GIVEN a run of ten test files, and one of eleven
- WHEN the summary is written
- THEN the first lists all ten, longest first, and the second leaves out the one that took least
- CHECK: `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: the summary lists the ten test files that took longest"`
- REPLAY: none (what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there)

#### Scenario: Fewer than ten files
- GIVEN a run of three test files, and a run of none
- WHEN the summary is written
- THEN the three are listed with their seconds, and the run of none writes nothing
- CHECK: `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: a run of fewer than ten files lists them all"`
- REPLAY: none (what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there)

#### Scenario: Only where a summary is asked for
- GIVEN a run that names a summary file that holds text, a run that names none, and a run that names one in a folder that does not exist
- WHEN each ends
- THEN the first adds the list after the text that was there, and the other two write nothing and do not fail
- CHECK: `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: the summary is written only where the run names a summary file"`
- REPLAY: none (what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there)

#### Scenario: A run of the suite
- GIVEN the suite's own configuration and a summary file
- WHEN two test files are run as `npm test` runs them
- THEN the summary names both files with their seconds
- CHECK: `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: a run of the suite writes the summary"`

### Criterion: The corpus of shell commands is judged once per build, harness by harness
Serves: Tests that take long take less, The suite takes less, with no test checking less, A changed test checks what it checked
The tests of the hook's shell rules SHALL judge every command of the corpus and of the everyday set for every harness and every working folder, as before. The present rules SHALL judge them once, and the tests that read those answers SHALL share them. The harnesses SHALL be judged side by side, no more at a time than the machine has cores, and their answers put together SHALL be the answers of one judge: the same commands, the same refusals and the same counts. A harness judged twice, parts that differ in their number of commands, and a harness the judge does not know SHALL be a failure, never a silent merge.

#### Scenario: The same answers
- GIVEN a sample of the corpus with the whole everyday set, holding refused and allowed commands
- WHEN it is judged by one judge, and harness by harness one, two and four at a time
- THEN the refusals and the counts of every harness and folder are the same each way
- CHECK: `npx vitest run tests/ci-cost/corpus.test.ts -t "ci-cost: judging harness by harness gives the answers of one judge"`
- REPLAY: none (what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there)

#### Scenario: One judgement by the present rules
- GIVEN the tests of the hook's shell rules
- WHEN they are read
- THEN one place judges the corpus and the everyday set by the present rules, the two tests that need those answers read them from it, the recorded commit is still judged, and no test is skipped
- CHECK: `npx vitest run tests/ci-cost/corpus.test.ts -t "ci-cost: the present rules judge the corpus once for the tests that read it"`
- REPLAY: none (what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there)

### Criterion: A start of the CLI loads only the command it runs
Serves: Tests that take long take less, The suite takes less, with no test checking less
A start of the CLI SHALL load the code of the command it runs, and of the commands that code itself uses, and of no other command; `--version` and `--help` SHALL load the code of no command. Every command SHALL keep its arguments, options, output and exit codes. Where the code of the command a hook runs cannot be loaded, the hook SHALL refuse the call with exit 2 and say that the hook failed, as before; another command whose code cannot be loaded SHALL fail with exit 1 and the error, as before.

#### Scenario: Version and help
- GIVEN a project
- WHEN `ivk --version`, `ivk --help` and `ivk gate --help` are run
- THEN each exits 0 and loads the code of no command
- CHECK: `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: --version and --help load the code of no command"`

#### Scenario: One command
- GIVEN a project with an open change
- WHEN `gate`, `status`, `validate`, `ledger` and `hook claude-code pre-tool-use` are run
- THEN each loads its own command's code, of the other commands only those its code imports, and nothing that neither its code nor `--version` loads
- CHECK: `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: a command loads the code of no other command"`

#### Scenario: Code that cannot load
- GIVEN a build whose `hook` command's code throws when it is loaded, and one whose `gate` command's code does
- WHEN the hook is asked about a call, and `gate` is run
- THEN the hook refuses with exit 2 and says it failed, not a rule, and `gate` fails with exit 1 and the error and prints nothing on stdout
- CHECK: `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: a hook whose command cannot load refuses the call, exit 2"`
- BASELINE: on the default branch a build whose command code cannot load fails this way; the check keeps it so when the code is loaded later

### Criterion: The page states the saving from real runs
Serves: The saving is stated from real runs, The suite takes less, with no test checking less
The page that describes CI SHALL state, before and after, the median job minutes of a code run first, then the median test step and the ten test files that took longest with their seconds. The before SHALL be the last twenty code runs on `main` before the pull request's commit, each named with its link. It SHALL name at least three pull request runs with this change's tests, each a code run, each with its link and its time from its start to the end of its last job, and SHALL leave a run under ten minutes to `ci-narrowed-runs`.

#### Scenario: Before and after
- GIVEN the page that describes CI
- WHEN its section on what the suite costs is read
- THEN it gives the job minutes of a code run before the test step, both before and after, the twenty runs on `main` the before comes from, and the ten test files that took longest before and after
- CHECK: `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page states the saving from real runs, the job minutes first"`

#### Scenario: The runs with the changed tests
- GIVEN the pull request runs the page names
- WHEN they are read
- THEN there are at least three, each a code run with its link and its time in minutes and seconds, and the page leaves the ten minutes to `ci-narrowed-runs`
- CHECK: `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page names three pull request runs with their times"`

### Criterion: A workflow saving is named for the owner, not made
Serves: A workflow saving reaches the owner as a patch
The page SHALL say which workflow patch was handed to the owner on the issue, with its effect on job minutes first, then on wall time, and what it risks, or that the measuring found none.

#### Scenario: The patch is named
- GIVEN the page that describes CI
- WHEN its section on what the suite costs is read
- THEN it names the patch on the issue with its effect on job minutes before its effect on wall time and what it risks, or says that none was found
- CHECK: `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page names the workflow patch for the owner and its effect on job minutes"`

## Constraint Checks

### Constraint: Every check keeps what it holds
- CHECK: `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: the suite is every test file and no run is made narrower"`
- CHECK: `npx vitest run tests/ci.test.ts -t "the required jobs start on every pull request"`
- BASELINE: the default branch runs every test file, CI's test step is as the first check reads it, and the required jobs start on every pull request; the checks keep it so

### Constraint: Minutes decide, on the standard runner
- CHECK: `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: every job runs on the standard runner and the suite is not split over jobs"`
- BASELINE: every job runs on the standard runner and one job runs the suite on the default branch; the check keeps it so

### Constraint: It fits beside ci-main-full-run
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "a test that can read ivk/ is selected"`
- CHECK: `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"`
- BASELINE: the rule of ci-main-full-run selects every test file that can read ivk/ or reaches the repository's root on the default branch; it still does with the test files this change adds

### Constraint: No new dependency
- CHECK: `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: no dependency is added"`
- BASELINE: the dependencies are those of the default branch; the check pins the runtime and the development ones

## Assumptions

### Assumption: The summary is written by the test run itself
The intent asks for the list in the summary of a code run and forbids a workflow edit by the worker. So the run of the suite writes it, to the summary file GitHub names for the step (`GITHUB_STEP_SUMMARY`). Every run of the suite in CI writes one, also the narrow run of an owner record and the run of the invariant tests inside the verify step: each says how many test files it held, so the lists are told apart. A local run names no summary file and writes nothing.

### Assumption: The runs the page names are those with the changed tests
The figures need real runs of the pull request, and writing them into the page makes a new commit. The page names the pull request runs with the changed tests and two workers, of the commits before the figures were written; the one run with four workers is named with the workflow patch. The commits after them change the page, the change's own files, a check's wording and what `main` brought in a merge.

### Assumption: Faster means less repeated work
A test is made to take less only by not doing the same work twice, or by doing it side by side: the commands, cases and assertions stay.

### Assumption: The CLI's start is part of what the tests take
The intent asks that the test files that take longest take less, and is silent on the product's code. The suite starts the CLI as a process: 1958 times in the first 113 of its 326 test files (counted on 25 December 2026), and every start loaded the code of every command. Asked on issue #776 whether this change may make the CLI start faster, the owner answered "2: yes" (25 December 2026, passed on by the orchestrator). No constraint and nothing out of scope keeps such a change out: no test is changed by it, and a command does what it did.

### Assumption: Side by side within one job is not a split over jobs
The intent rules out splitting the suite over parallel jobs, because that lowers wall time and not job minutes. Judging the harnesses side by side inside the one job uses cores the job already pays for: it lowers the job's minutes and its wall time together.
