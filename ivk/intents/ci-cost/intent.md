# ci-cost

## Intent

The owner asked (issue #776): "You have to optimize the CI build so it runs faster and is spending fewer CI minutes in GitHub." On 23 December 2026: "Minutes matter more. Larger runner is not acceptable". On 24 December 2026, having read the first draft:

"2: the ci cost intent should be that ci runs should aim at be faster than 10 minutes in total. If some tests are slow then find a way to make them faster. If there are too many tests then prioritize which to keep in the ci run. Also only run test on code that changes. If there is a need for a more complete an extensive test run then schedule a full once pr day. The full test run must take more than 60 minutes"

These words are served by two changes, because one draft would pass the length an owner reads before approving. This one makes the tests that take long take less; it weakens no check and contradicts no approved text. The change `ci-narrowed-runs` carries the rest, the ten minutes included: running only the tests for the code that changed, choosing which tests stay in a pull request run, and the daily full run.

Measured over 1000 workflow runs of 21 to 23 December 2026: a pull request's code run took 9.8 minutes at the median and 13.0 at the 90th percentile; its test step took 496 of the `verify` job's 566 seconds; ten of 325 test files took 46% of the test time.

## Domain Context

- **The suite:** every test under `tests/`, as `npm test` runs it.
- **Pull request run:** the jobs CI starts for one push to a pull request; its time runs from its start to the end of its last job.
- **Code run:** a run of the `verify` job of `.github/workflows/ci.yml` whose class is code, so it runs the whole suite.
- **Test step:** the step `npm test, without the invariant tests` of a code run.

## Outcomes

### Outcome: The suite takes less, with no test checking less
The test files that took longest are made to take less without a test checking less: the corpus of the hook's shell rules is judged once, and a start of the CLI loads only the command it runs. The closing pull request names the pull request runs with its changed tests, each with its time from its start to the end of its last job. That a run ends in under ten minutes is not claimed here: it is `ci-narrowed-runs`'.

### Outcome: Tests that take long take less
The test files that take longest are changed to take less time. The summary of a code run names its ten test files that took longest, with their seconds, so a file whose time grows is seen in the run that shows it. *My call:* the summary.

### Outcome: The saving is stated from real runs
The closing pull request states, before and after, from real runs, the job minutes first: the median job minutes of a code run, then the median test step and the ten test files that took longest. The before is the last twenty code runs on `main` before the closing pull request's head commit.

### Outcome: A workflow saving reaches the owner as a patch
Where the measuring shows a saving that needs an edit under `.github/workflows/`, such as the number of test workers against the runner's cores, the worker hands the owner the patch on the issue, naming first its effect on job minutes, then on wall time, and what it risks. The closing pull request holds no workflow edit of the worker's.

## Constraints

### Constraint: A changed test checks what it checked
A test that is changed keeps its cases and its assertions: no case is dropped, sampled or skipped, and a corpus a test judges is not made smaller. Every `CHECK` of a canonical spec still selects its tests, and they pass. The closing pull request lists each changed test file with what was changed and why it checks the same.

### Constraint: Every check keeps what it holds
The guard, the replay, the canonical `verify`, the ledger check, the `review` status and the archive job run on the same events and check the same things as before. This change makes no run narrower and takes no test out of a run.

### Constraint: Minutes decide, on the standard runner
No larger runner. Nothing is proposed that lowers wall time and not job minutes, so the suite is not split over parallel jobs.

### Constraint: It fits beside ci-main-full-run
`scripts/ci-scope.mjs` and what a push to `main` runs stay with the open change `ci-main-full-run`. Where a test file is split or renamed, that change's rule still selects every file that can read `ivk/`.

### Constraint: No new dependency
No runtime or development dependency is added.

## Out of Scope

A pull request run that ends in under ten minutes, running only the tests for the code that changed, a list of tests kept out of a pull request run, and the daily full run: the change `ci-narrowed-runs`. What the archive job runs. The `review` and `guard` runs. How often a worker pushes to a pull request. Dependency and build caches, which measured at seconds. What a contributor runs locally, which is the open change `verify-affected`'s.

## Ethical Considerations

The people affected are the owner, who waits on CI and reads a green run as evidence, and the agents who wait on it each round. The harm to avoid is a suite that takes less time because it proves less: a test made quick by checking fewer cases would weaken every green run after it, unseen. That is why a changed test must keep its cases, and why the pull request lists each one for the reviewer. After this change a green run proves what it proves today. Nobody is measured or named.
