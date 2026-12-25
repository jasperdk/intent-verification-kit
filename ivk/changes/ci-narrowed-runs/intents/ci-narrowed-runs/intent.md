# ci-narrowed-runs

## Intent

The owner wrote on issue #776 on 24 December 2026 (`ci-cost` quotes the whole): "If there are too many tests then prioritize which to keep in the ci run. Also only run test on code that changes. If there is a need for a more complete an extensive test run then schedule a full once pr day. The full test run must take more than 60 minutes".

Success: a pull request run runs only the tests its changes can affect, and a full run still answers every check.

## Domain Context

- **Narrowed run:** a pull request run whose `verify` job runs only the tests the changed files can affect.
- **Full run:** the whole suite, the invariant tests and the canonical `verify`, with every canonical check answered.
- **Affected rule:** the rule of the approved change `verify-affected`, which says what a changed path can affect.
- **Kept-out list:** the test files a narrowed run does not run unless the pull request changed them, each with its reason.

## Outcomes

### Outcome: A pull request runs the tests its changes can affect
A pull request of code gets a narrowed run, chosen by the affected rule that the local run uses. A changed file no rule matches, a change to a rule or to the kept-out list, and anything that cannot be read make it a full run. A test file that changed runs, also one on the kept-out list (*my call*).

### Outcome: Tests kept out are named with a reason
Where the affected tests alone would pass ten minutes, tests go on the kept-out list. The closing pull request names each entry and why it can wait for a full run; the list may be empty.

### Outcome: A full run every day
A scheduled run on `main` is a full run, once a day. A failed one names the failed checks and the commits since the last pass. It takes no more than 60 minutes and fails past that (confirmed by the owner, 24 December 2026).

### Outcome: A push to main stays a full run
*My call, open:* a push to `main` runs everything, as `ci-main-full-run` says, so a check left out is answered minutes after the merge.

### Outcome: A run says what it left out
A narrowed run's summary names the changed paths and the checks it selected and left out, with their count, and never reads as a full pass. The closing pull request states the job minutes per pull request run, before and after.

## Constraints

### Constraint: The base branch decides
The affected rule and the kept-out list are read from the base branch, never from the pull request, so no pull request takes its own failing test out.

### Constraint: Other checks are unchanged
The guard, the replay, `validate`, the ledger check and the `review` status run on every pull request as before, and the archive job runs the whole suite as its evidence, unchanged.

### Constraint: The owner makes every workflow edit
The scheduled run and any other edit under `.github/workflows/` reach the owner as a patch on the issue, its effect on job minutes named first.

### Constraint: Approved text in the way
Three approved texts forbid a narrowed run: of `verify-affected`, the constraint "CI stays the full run" and, where the build needs it, that `--affected` with `--results` is exit `2`; of `ci-main-full-run`, the sentence of its Out of Scope for `ci` that excludes a narrower test selection for a run of code. This change is built only after the owner has changed each (`ivk override`) and `verify-affected` is built.

## Out of Scope

Making tests take less time, which is `ci-cost`. The archive job's own runs of the suite. What a contributor runs locally, which is `verify-affected`'s. Which pull requests count as an owner record or a draft. Splitting the suite over parallel jobs.

## Ethical Considerations

The people affected are the owner and reviewers, who read a green pull request run as evidence, and the agents who wait on it.

A green narrowed run still proves that the guard, the replay, `validate` and the ledger check hold, and that every test the affected rule selects passed. It no longer proves that the whole suite passes or that every canonical check holds: a check left out is unanswered until a full run. With a full run on every push to `main`, a failure the narrowed run missed is seen minutes after the merge, on `main`. If that run is narrowed too, it is seen at the next daily run: up to a day late, with every merge of that day a suspect. A test on the kept-out list is in that second case either way unless a push to `main` runs it. A kept-out test file that a pull request changes runs in that pull request; otherwise a weakened kept-out test would merge with no run of it. Its test still does not run when only the code it tests changed.

The harm to avoid is a green read as more than it is, and a wrong rule that leaves out the test that would have failed. So doubt runs everything, the run says what it left out, and the base branch decides. Nobody is measured or named.
