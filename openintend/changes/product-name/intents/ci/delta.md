# Delta: ci

## REPLACED Intent

On every pull request and every push to `main`, this repository's CI runs the whole test suite and then `ivk verify`, which runs the checks of every canonical spec. All of those checks but one are selections from the same test suite, so the tests they name run twice in one job. In a run on 2026-12-07 the suite took 5 minutes 49 seconds and `verify` another 2 minutes 15 seconds: about a quarter of the job repeated work it had just done. The share grows with every archived change, because each one adds checks. Agents wait on that job before a pull request can be reviewed, so the repeat is paid on every round of every change.

What the second pass is for is real: it shows that every command a canonical spec names still exists and still passes, so the code has not drifted from what was archived. Success is that CI still answers that question for every canonical check, and no test runs twice to answer it. A person reading a green run can rely on it exactly as much as today, or more.

## MODIFIED Outcomes

### Outcome: CI still fails when a canonical check would fail
A CI run fails when a canonical check that is a test selection selects a test that failed, and when an other check exits non-zero or times out, and the output names the capability and the command, as `ivk verify` does today.

## MODIFIED Constraints

### Constraint: The CLI behaves as before for its users
`ivk verify` with and without a change, `archive` and every other command accept, refuse, run and write what they do today. Anything added to the CLI for this is an addition that changes no existing output or exit code.

## REPLACED Out of Scope

Making the suite itself faster. Checks of one spec that overlap each other when `ivk verify` runs them locally; they are written in canonical specs and are a choice made there. The run `archive` makes of a change's checks, which the open change `reuse-verify-run` is about. Pipelines of projects that adopt Intent Verification Kit: this is about this repository's own CI, though a small addition to the CLI that other projects could use the same way is welcome.
