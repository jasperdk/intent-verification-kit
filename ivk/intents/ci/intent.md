# CI

## Intent

On every pull request and every push to `main`, this repository's CI runs the whole test suite and then `openintend verify`, which runs the checks of every canonical spec. All of those checks but one are selections from the same test suite, so the tests they name run twice in one job. In a run on 2026-12-07 the suite took 5 minutes 49 seconds and `verify` another 2 minutes 15 seconds: about a quarter of the job repeated work it had just done. The share grows with every archived change, because each one adds checks. Agents wait on that job before a pull request can be reviewed, so the repeat is paid on every round of every change.

What the second pass is for is real: it shows that every command a canonical spec names still exists and still passes, so the code has not drifted from what was archived. Success is that CI still answers that question for every canonical check, and no test runs twice to answer it. A person reading a green run can rely on it exactly as much as today, or more.

## Domain Context

- **CI:** the checks GitHub runs for this repository on a pull request and on a push to `main`.
- **The suite:** every test under `tests/`, as `npm test` runs it.
- **Canonical check:** a `CHECK` command of a `spec.md` under `openintend/intents/`.
- **Test selection:** a canonical check that does nothing but run tests of the suite, chosen by file, by name, or both.
- **Other check:** a canonical check that is not a test selection, such as a script.
- **Pending capability:** a capability whose check fails while an open `flow: 2` change with an open `intent` gate touches it; today that does not fail project-wide `verify`.

## Outcomes

### Outcome: No test runs twice in one CI run
In one run of CI, a test of the suite is executed once on the code being checked, whether
or not canonical checks select it. On a pull request the `replay` job also runs the checks
of the changes it replays, on the code as it was before they were built. That answers
another question, so it does not count as running a test twice.

### Outcome: CI still fails when a canonical check would fail
A CI run fails when a canonical check that is a test selection selects a test that failed, and when an other check exits non-zero or times out, and the output names the capability and the command, as `openintend verify` does today.

### Outcome: A check that selects no test fails CI
A canonical check whose test selection matches no test of the suite, for instance after a test was renamed or a file removed, fails the run and is named. Today such a command can exit `0` and pass.

### Outcome: The time saved is visible
The pull request that makes the change states the duration of CI before and after, from real runs.

## Constraints

### Constraint: The CLI behaves as before for its users
`openintend verify` with and without a change, `archive` and every other command accept, refuse, run and write what they do today. Anything added to the CLI for this is an addition that changes no existing output or exit code.

### Constraint: Pending capabilities do not fail CI
A failing check of a pending capability is reported as pending and does not fail the run, as today.

### Constraint: No check is skipped unseen
Every canonical check is either answered from the suite's results or run. A check CI cannot place in either group fails the run; it is never passed by default.

### Constraint: The local rule is unchanged
Before saying a task is done, an agent still runs build, test, `validate` and `verify` locally, and each still exits `0` in this repository.

### Constraint: No new runtime dependency
The package's runtime dependencies stay `commander` and `yaml`.

### Constraint: The documents say what CI does
The documentation (`README.md` and the page under `docs/` that describes CI) and
`CLAUDE.md` describe what CI runs after the change.

## Out of Scope

Making the suite itself faster. Checks of one spec that overlap each other when `ivk verify` runs them locally; they are written in canonical specs and are a choice made there. The run `archive` makes of a change's checks, which the open change `reuse-verify-run` is about. Pipelines of projects that adopt Intent Verification Kit: this is about this repository's own CI, though a small addition to the CLI that other projects could use the same way is welcome.

## Ethical Considerations

The people affected are the owner and the agents who read a green CI run as evidence that the archived behaviour still holds. The harm to avoid is a weaker green: saving two minutes by no longer checking what the canonical specs promise, or by passing a check that was never matched to a result. That is why a check that selects nothing, or that cannot be placed, fails the run. Nobody is measured or named by this change.
