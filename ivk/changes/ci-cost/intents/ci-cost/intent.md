# ci-cost

## Intent

The owner asked (issue #776): "You have to optimize the CI build so it runs faster and is spending fewer CI minutes in GitHub." On the two open points the owner answered on 23 December 2026: "Minutes matter more. Larger runner is not acceptable".

Measured over 1000 workflow runs of 21 to 23 December 2026: 3680 job minutes, each job rounded up to a minute as GitHub counts them. Installing and building take seconds, so a cache saves nothing. Three quarters of the minutes (2762) are jobs that run the suite: `verify` on a pull request and on `main`, and the archive job's `results` and `retest`. In a code run of `verify` the test step takes 496 of 566 seconds (medians). Ten of 325 test files take 46% of the test time, and `tests/hooks/hook-shell-spellings.test.ts` alone 12%.

So the lever is the suite: a cheaper suite makes every one of those jobs shorter and weakens no check. Success is a test step that takes a third less on the hosted runner, with every test still checking what it checks today. *My call:* the number.

## Domain Context

- **The suite:** every test under `tests/`, as `npm test` runs it.
- **Code run:** a run of the `verify` job of `.github/workflows/ci.yml` whose class is code, so it runs the whole suite.
- **Test step:** the step `npm test, without the invariant tests` of a code run.
- **Baseline:** the median test step of the last twenty code runs on `main` before the closing pull request's head commit, so tests that other changes add count on both sides. Measured for issue #776 it was 496 seconds, of 163 jobs.
- **Binding checks:** the guard, the replay, the canonical `verify`, the ledger check and the `review` status.

## Outcomes

### Outcome: The test step takes a third less
Over at least three code runs of the closing pull request's head commit, a re-run counted, the median test step is two thirds of the baseline or less: 330 seconds against the 496 measured for the issue.

### Outcome: The saving is stated from real runs
The closing pull request states, before and after, from real runs, the minutes first: the median job minutes of a code run of `verify`, the median test step, the median duration of the `verify` job, and the ten slowest test files with their seconds.

### Outcome: A run names the ten test files that took longest
The summary of a code run lists the ten test files that took longest, with their seconds, so a file whose time grows is seen in the run that shows it. *My call.*

### Outcome: A workflow saving reaches the owner as a patch
Where the measuring shows a saving that needs an edit under `.github/workflows/`, such as the number of test workers against the runner's cores, the worker hands the owner the patch on the issue, naming first its effect on job minutes, measured or estimated, then on wall time, and what it risks. A patch that lowers wall time and not the minutes is not proposed. The closing pull request holds no workflow edit of the worker's.

## Constraints

### Constraint: A changed test checks what it checked
A test that is changed keeps its cases and its assertions: no case is dropped, sampled or skipped, and a corpus a test judges is not made smaller. Every `CHECK` of a canonical spec still selects its tests, and they pass. The closing pull request lists each changed test file with what was changed and why it checks the same.

### Constraint: The binding checks keep what they hold
The guard, the replay, the canonical `verify`, the ledger check and the `review` status run on the same events and check the same things as before. No path filter, job condition or class is added that lets a run skip one.

### Constraint: It fits beside ci-main-full-run
`scripts/ci-scope.mjs`, what a push to `main` runs, and which tests an owner record or a draft runs stay with the open change `ci-main-full-run`. Where a test file is split or renamed, that change's rule still selects every file that can read `ivk/`.

### Constraint: CI stays the full run
A code run runs the whole suite, as the open change `verify-affected` keeps it. This change does not alter what a contributor runs locally before saying a task is done, and it makes no test run only in CI or only locally.

### Constraint: No new dependency
No runtime or development dependency is added.

## Out of Scope

The archive job: its `results` and `retest` jobs run the whole suite again after a merge (854 of the 3680 minutes) and gain from a cheaper suite, but changing what they run is a decision of its own. The `review` and `guard` runs: 732 short runs, about ten seconds each and counted as a minute. Splitting the suite over parallel jobs, which makes a run shorter and not cheaper: minutes decide. A larger runner, which the owner ruled out. How often a worker pushes to a pull request: a code pull request had 2.8 CI runs on average, and cancelled and failed runs were 19% of the pull requests' CI minutes. Dependency and build caches.

## Ethical Considerations

The people affected are the owner, who waits on CI and reads a green run as evidence, and the agents who wait on it each round. The harm to avoid is a faster suite that proves less: a test made quick by checking fewer cases would save minutes and weaken every green run after it, unseen. That is why a changed test must keep its cases, and why the pull request lists each one for the reviewer. Nobody is measured or named.
