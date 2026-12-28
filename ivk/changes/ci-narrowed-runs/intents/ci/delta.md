# Delta: ci

## MODIFIED Outcomes

### Outcome: CI still fails when a canonical check would fail
A full run fails when a canonical check that is a test selection selects a test that failed, and when an other check exits non-zero or times out, and the output names the capability and the command, as `ivk verify` does. A narrowed run fails the same way for every check it selected. A check it left out neither passes nor fails: it is named as not run.

### Outcome: A pull request that changes no code skips the suite
A pull request is an "owner record" when it only adds approval, review or acceptance entries to a `change.yaml` or appends lines to `ivk/ledger.jsonl`. It is a "draft" when every changed path is in the folder of an open change whose intent gate is closed on the base branch and in the pull request, except `queued.yaml`, `refused.yaml`, `verify.yaml`, `fidelity.md` and `loop.yaml`. Both run `validate`, `ledger --check`, the guard and the tests that read this repository's `ivk/`, and skip the rest of the suite and the canonical `verify`. Everything else is "code", documentation-only and any edit of a change with an open gate included: a pull request of code gets a narrowed or a full run, as `ci-narrowed-runs` says. *My call:* a closed intent gate makes no canonical check pending.

## MODIFIED Constraints

### Constraint: No check is skipped unseen
In a full run, every canonical check is answered from the suite's results or run, and a check CI cannot place fails the run. A narrowed run answers the checks its changed files can affect and names every other check as not run; the next full run answers them. A run of an owner record or a draft answers no canonical check and says so. It changes no code, test, canonical file or change with an open gate, so a full run would give the base branch's answers, save that an added approval may make a failing check pending.

## REPLACED Out of Scope

Making the suite itself faster. Checks of one spec that overlap each other when `ivk verify` runs them locally; they are written in canonical specs and are a choice made there. The run `archive` makes of a change's checks. Pipelines of projects that adopt Intent Verification Kit: this is about this repository's own CI, though a small addition to the CLI that other projects could use the same way is welcome. Which pull requests count as an owner record or a draft. The `replay`, `guard` and `review` jobs, the archive job, and path filters or job conditions on any workflow. Re-running a run on `main` that was replaced.
