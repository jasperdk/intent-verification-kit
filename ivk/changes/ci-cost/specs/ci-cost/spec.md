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
Serves: Tests that take long take less, A changed test checks what it checked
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

### Criterion: The page states the saving from real runs
Serves: The saving is stated from real runs, A pull request run ends in under ten minutes
The page that describes CI SHALL state, before and after, the median job minutes of a code run first, then the median test step and the ten test files that took longest with their seconds. The before SHALL be the last twenty code runs on `main` before the pull request's commit, each named with its link. It SHALL name at least three pull request runs of this change, each a code run, each with its link and its time from its start to the end of its last job, and each SHALL have ended in under ten minutes.

#### Scenario: Before and after
- GIVEN the page that describes CI
- WHEN its section on what the suite costs is read
- THEN it gives the job minutes of a code run before the test step, both before and after, the twenty runs on `main` the before comes from, and the ten test files that took longest before and after
- CHECK: `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page states the saving from real runs, the job minutes first"`

#### Scenario: Under ten minutes, and exactly ten
- GIVEN the pull request runs the page names
- WHEN their times are read
- THEN there are at least three, each under ten minutes: 9 min 59 s counts and 10 min 0 s does not
- CHECK: `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page names three pull request runs that ended in under ten minutes"`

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

### Assumption: The runs the page names are of the commit that changed the tests
The figures need real runs of the pull request, and writing them into the page makes a new commit. The page names runs of the last commit that changed code or tests; commits after it change only the page and the change's own files. The pull request's description names the runs of its head commit, which the intent asks for.

### Assumption: Faster means less repeated work
A test is made to take less only by not doing the same work twice, or by doing it side by side: the commands, cases and assertions stay. Where that does not bring a pull request run under ten minutes, the worker stops and says how far it got, as the intent says.

### Assumption: Side by side within one job is not a split over jobs
The intent rules out splitting the suite over parallel jobs, because that lowers wall time and not job minutes. Judging the harnesses side by side inside the one job uses cores the job already pays for: it lowers the job's minutes and its wall time together.
