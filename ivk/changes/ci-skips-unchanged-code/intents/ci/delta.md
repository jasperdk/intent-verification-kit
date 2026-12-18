# Delta: ci

## ADDED Outcomes

### Outcome: A pull request that changes no code skips the suite
When every path a pull request changes against its merge base is a `change.yaml`, `design.md`, `tasks.md`, `issues.yaml`, `progress.md` or a file under `intents/`, `specs/` or `contexts/` of an open change, or lines appended to `ivk/ledger.jsonl`, CI runs `validate`, `ledger --check`, the guard and the tests that read this repository's `ivk/` folder, and skips the rest of the suite and the canonical `verify`. It is still code when it removes a file of a change that has an approval on the base branch, or alters that change's `intents/`, `contexts/` or `change.yaml` beyond added approvals, reviews or acceptances: an approved change makes its capabilities' failing checks pending. *My call:* one rule, shown as "owner record" when only approvals, reviews, acceptances or ledger lines change, else "draft". Everything else, documentation-only included, is "code" and runs as today. A push to `main` is decided likewise against its first parent.

### Outcome: The tests that read ivk/ are chosen by a rule
They are chosen by a rule, not a list; a test fails when a test file reaches this repository's root outside it.

### Outcome: The required checks still report
On an owner record or a draft, `verify`, `replay` and `guard` run; no path filter skips one. The closing pull request states the duration of `verify` for both, before and after, from real runs.

### Outcome: The run says what it skipped
The `verify` job's summary and a notice name the class, the path that made it code, and the skipped steps.

### Outcome: Doubt runs everything
The class is decided by plain git and a script read from the base branch, never by a file of the pull request. When the changed paths cannot be read, or that script fails, every step runs.

## MODIFIED Constraints

### Constraint: No check is skipped unseen
In a run of code, every canonical check is answered from the suite's results or run, and a check CI cannot place fails the run. A run of an owner record or a draft answers no canonical check and says so: it changes no code, test, canonical spec or approved change's scope, so the base branch's answers stand.

## ADDED Constraints

### Constraint: The archive job is unchanged
`archive.yml` and `scripts/archive-job.mjs` stay with the open change `archive-keeps-main-green`. A merge that queues a change is code: `queued.yaml` is not among the files above.

### Constraint: Only the owner changes the workflow
The build changes `.github/workflows/ci.yml`, a `force_high` zone, and adds the deciding script to the zones, so the change is at `high` risk and its build waits for the owner's approval.
