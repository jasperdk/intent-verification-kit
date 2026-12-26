# ci-narrowed-runs

## Intent

The owner wrote on issue #776 on 24 December 2026 (`ci-cost` quotes the whole): "If there are too many tests then prioritize which to keep in the ci run. Also only run test on code that changes. If there is a need for a more complete an extensive test run then schedule a full once pr day. The full test run must take more than 60 minutes".

On 26 December 2026 the owner took the recommended answers (through the orchestrator): a push to `main` is not narrowed; a pull request's CI may run an affected selection, with the overrides that needs; a changed kept-out test runs.

Success: a narrowed pull request run ends in under ten minutes, running only the tests its changes can affect, and a full run still answers every check.

## Domain Context

- **Narrowed run:** a pull request run whose `verify` job runs only the tests the changed files can affect.
- **Full run:** the whole suite, the invariant tests and the canonical `verify`, with every canonical check answered.
- **Affected rule:** the rule of the approved change `verify-affected`, which says what a changed path can affect.
- **Kept-out list:** the test files a narrowed run does not run unless the pull request changed them, each with its reason.

## Outcomes

### Outcome: A pull request runs the tests its changes can affect
A pull request of code gets a narrowed run, chosen by the affected rule that the local run uses. A changed file no rule matches, a change to a rule or to the kept-out list, and anything that cannot be read make it a full run. A test file that changed runs, also one on the kept-out list (the owner's decision, 26 December 2026).

### Outcome: Tests kept out are named with a reason
Where the affected tests alone would pass ten minutes, tests go on the kept-out list. The closing pull request names each entry and why it can wait for a full run; the list may be empty.

### Outcome: A full run every day
A scheduled run on `main` is a full run, once a day. A failed one names the failed checks and the commits since the last pass. It takes no more than 60 minutes and fails past that (confirmed by the owner, 24 December 2026).

### Outcome: A run says what it left out
A narrowed run's summary names the changed paths and the checks it selected and left out, with their count, and never reads as a full pass. The closing pull request states the job minutes per pull request run, before and after, and names at least three narrowed pull request runs, each under ten minutes.

## Constraints

### Constraint: The base branch decides
The affected rule and the kept-out list are read from the base branch, never from the pull request, so no pull request takes its own failing test out.

### Constraint: A push to main stays a full run
A push to `main` is never narrowed: it runs every step, as `ci`'s outcome "Doubt runs everything" says.

### Constraint: Other checks are unchanged
The guard, the replay, `validate`, the ledger check and the `review` status run on every pull request as before, and the archive job runs the whole suite as its evidence.

### Constraint: The owner makes every workflow edit
The scheduled run and any other edit under `.github/workflows/` reach the owner as a patch on the issue, its effect on job minutes named first.

### Constraint: Approved text in the way
Two approved texts of `verify-affected` forbid a narrowed run: the constraint "CI stays the full run", and that `--affected` with `--results` is exit `2`. This change is built only after the owner has changed both (`ivk override`) and `verify-affected` is built. This change's delta drops the sentence of `ci`'s Out of Scope that excludes a narrower selection.

## Out of Scope

Making tests take less time, which is `ci-cost`. The archive job's own runs of the suite. What a contributor runs locally, which is `verify-affected`'s. Which pull requests count as an owner record or a draft. Splitting the suite over parallel jobs.

## Ethical Considerations

The people affected are the owner and reviewers, who read a green pull request run as evidence, and the agents who wait on it.

A green narrowed run still proves that the guard, the replay, `validate` and the ledger check hold, and that every test the affected rule selects passed. It no longer proves that the whole suite passes or that every canonical check holds: a check left out is unanswered until a full run. Every push to `main` gets a full run, so a failure the narrowed run missed is seen minutes after the merge, on `main`, as is a failing test on the kept-out list. A kept-out test file that a pull request changes runs in that pull request; otherwise a weakened kept-out test would merge with no run of it. Its test still does not run when only the code it tests changed.

The harm to avoid is a green read as more than it is, and a wrong rule that leaves out the test that would have failed. So doubt runs everything, the run says what it left out, and the base branch decides. Nobody is measured or named.
