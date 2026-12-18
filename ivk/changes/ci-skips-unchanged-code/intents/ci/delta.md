# Delta: ci

## ADDED Outcomes

### Outcome: A pull request that changes no code skips the suite
A pull request is an "owner record" when it only adds approval, review or acceptance entries to a `change.yaml` or appends lines to `ivk/ledger.jsonl`. It is a "draft" when every changed path is in the folder of an open change approved neither on the base branch nor in the pull request, except `queued.yaml`, `refused.yaml`, `verify.yaml`, `fidelity.md` and `loop.yaml`. Both run `validate`, `ledger --check`, the guard and the tests that read this repository's `ivk/`, and skip the rest of the suite and the canonical `verify`. Everything else is "code" and runs as today, documentation-only and any edit of an approved change included, and so is every pull request while the base branch's `ivk/config.yaml` lets a policy open an intent gate. *My call:* a change no person or policy approved makes no canonical check pending.

### Outcome: The tests that read ivk/ are chosen by a rule
They are chosen by a rule, not a list; a test fails when a test file reaches this repository's root outside it.

### Outcome: The required checks still report
For both, `verify`, `replay` and `guard` run; no path filter skips one. The closing pull request states `verify`'s duration for both, before and after, from real runs.

### Outcome: The run says what it skipped
The `verify` job's summary and a notice name the class, what made it code, and the skipped steps.

### Outcome: Doubt runs everything
The class is decided by plain git and a script read from the base branch, never by a file of the pull request. A push to `main` is decided against `main` before the push, and is code when that commit is unknown or no ancestor. When the paths or the config cannot be read, or that script fails, everything runs.

## MODIFIED Constraints

### Constraint: No check is skipped unseen
In a run of code, every canonical check is answered from the suite's results or run, and a check CI cannot place fails the run. A run of an owner record or a draft answers no canonical check and says so. It changes no code, test, canonical file or approved change, so a full run would give the base branch's answers, save that an added approval may make a failing check pending.

## ADDED Constraints

### Constraint: The archive job is unchanged
The archive job stays with the open change `archive-keeps-main-green`; a merge that queues a change is code.

### Constraint: Only the owner changes the workflow
The build changes `.github/workflows/ci.yml`, a `force_high` zone, and adds the deciding script to the zones, so the change is at `high` risk.
