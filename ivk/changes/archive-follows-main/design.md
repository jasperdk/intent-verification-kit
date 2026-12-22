# Design: archive-follows-main

The archive job follows a moving default branch inside one workflow run, at most three times,
and every failed run names a cause. The job's two files are the owner's: every edit to
`.github/workflows/archive.yml` and `scripts/archive-job.mjs` is in one patch the owner applies
(as for #682). This pull request holds the tests, this design and the documentation.

## Approach

A GitHub workflow cannot loop, so the bound is a fixed layout: **four attempts**, the first and
three follows, each the five jobs of today.

| Attempt | Jobs |
|---|---|
| 1 | `queued`, `results`, `prepare`, `retest`, `archive` |
| 2 to 4 | `queued_<n>`, `results_<n>`, `prepare_<n>`, `retest_<n>`, `archive_<n>` |
| last | `report` |

- `queued_<n>` checks out `main` as it is when the job starts, not `github.sha`, and gives its
  commit as the output `tip`; every other job of the attempt checks out that `tip`. So the
  first attempt starts on the tip of that moment too, and a run whose start commit is no longer
  the tip follows nothing for it.
- `archive_<n>` holds the deploy key as `archive` does today. Before it pushes, `push` fetches
  the branch: when it is past the attempt's tip, or `git push` is rejected and the branch has
  moved, it pushes nothing (no archive commit, no refusal record) and sets the job output
  `moved=true`. Attempt `n + 1` runs only on that output. Each attempt runs `prepare` and both
  test runs again on its own tip: no verdict, plan or tool of another attempt is read
  (artifact names carry the attempt number, and every verdict is checked against the commit
  it is for, the default branch's as well).
- An attempt with nothing to push (no archive commit and no refusal record: only changes that
  wait for an acceptance, or only failures of the job's own environment) does not follow, the
  owner's choice (option A, 22 Dec): following would cost an attempt and, on a busy branch, turn
  a run that exits `0` today into a give-up; the pending run of the newer push finds the same
  queue on the new tip.
- `archive_4` that finds the branch moved **gives up**: it pushes nothing, records no refusal,
  prints and writes to the step summary that it gave up on a moving default branch, the four
  tips it tested, the tip the branch moved to, and the changes queued there in archive order
  with the date of each queuing merge, and exits `1`.
- `report` runs `if: always()`, needs every job, and runs `node scripts/archive-job.mjs report`
  with `toJSON(needs)`. It names each job that failed (a timeout is a failure), was cancelled,
  or was skipped because a job it needs did not succeed, grouped by the job that failed first,
  and exits `1` when it named one. A job skipped by its own condition (nothing queued, no
  move) is not named.

The order is today's: oldest queuing merge first on the first-parent chain of the attempt's
tip. A change queued by the move has the newest queuing merge, so it comes after the others,
and a run that pushes nothing changes no queuing commit, so the next run starts with the
change queued longest.

## The script's interface

- `push` takes `--attempt <n>` (default `1`) and `--tested <sha,...>` (the tips of the earlier
  attempts). It writes the job outputs `moved` (`true` or `false`) and `tested` (the earlier
  tips and its own). Exit `0` when it followed (`moved=true`, attempt `1` to `3`), `1` when it
  gave up. The constant `MAX_FOLLOWS = 3` is the script's; the workflow has that many follows,
  and a test checks the two agree.
- `prepare` refuses to judge the default branch on a verdict of another commit: that is a
  default branch that is not sound, named with both commits. Its plan is unchanged: the
  queue a give-up names is computed by `push` at the give-up, on the new tip, in archive order
  with each change's queuing commit and its date.
- Each attempt runs the script from its own tip, the default branch as `queued_<n>` checked it
  out, not from the run's first commit. A change to the script merged during a run is used by
  the next attempt; the workflow file stays the one the run started with.
- `retest` writes the job it ran in (`GITHUB_JOB`) into the verdict. A verdict that marks a
  commit not sound and names no failing check and no `validate` error is reported as
  "the verdict of <commit> names no failure", with the job and step to read.
- `report --needs <json>`: above.
- Every non-zero exit the script makes itself (`usage`, refusals, kept changes, a red default
  branch, a give-up, an uncaught error) prints its cause and appends it to
  `$GITHUB_STEP_SUMMARY` when that is set. An exit by a signal writes nothing; `report` names
  that job.

## The workflow's parameters

The steps of attempts 2 to 4 are those of attempt 1 (YAML anchors and aliases, which GitHub
Actions reads). What differs per attempt (its number, its tip, the earlier tips, the plan's
hash) is a value of the job's `strategy.matrix`, one entry each, and the steps read it as
`${{ matrix.<name> }}`. Not job `env`: a job's environment reaches the test command, and
`tests/archive/test-conditions.ts` would rightly report it as a condition CI does not have.

## Cost

An attempt is two test runs one after the other (`results`, then `retest`), 20 to 30 minutes
here; a run that gives up has taken four attempts, about 1.5 to 2 hours. While merges come
faster than that, every run gives up and nothing is archived: the red runs are the signal.

## Out of scope

As in the intent. Also: changing the guard or the deploy key, and a record on `main` of a run
that gave up.

### Decision: Follows are fixed stages of one run
Applies to: project
Chosen: The archive workflow holds its first attempt and each follow as a fixed set of jobs (four attempts of five jobs, then a report job), with the per-attempt values in a one-entry job matrix and the steps shared by YAML aliases.
Reason: A workflow cannot loop; a fixed layout keeps the push credential in one job per attempt, and a matrix keeps the per-attempt values out of the environment the tests run in.
Rejected: A reusable workflow called once per attempt (a new file the guard does not protect would hold the credential's job); dispatching a new run per follow (a run that dispatches needs a credential that may start workflows, and the queue order would depend on GitHub's pending-run replacement); job-level env for the parameters (it reaches the tests).
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"`
