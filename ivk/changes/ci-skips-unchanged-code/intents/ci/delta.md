# Delta: ci

## ADDED Outcomes

### Outcome: A pull request that changes no code skips the suite
When every path a pull request changes against its merge base is a `change.yaml`, `design.md`, `tasks.md`, `issues.yaml`, `progress.md` or a file under `intents/`, `specs/` or `contexts/` of an open change, or lines appended to `ivk/ledger.jsonl`, CI runs `validate`, `ledger --check`, the guard and the tests that read this repository's `ivk/` folder, and skips the rest of the suite and the canonical `verify`. *My call:* one rule, shown as "owner record" when only approvals, reviews, acceptances or ledger lines change, else "draft". Every other pull request, documentation-only included, is "code" and runs as today. A push to `main` is decided the same way against its first parent.

### Outcome: The tests that read ivk/ are chosen by a rule
Those tests are chosen by a rule, not a list, and a test fails when a test file reaches this repository's root outside that rule.

### Outcome: The required checks still report
On an owner record or a draft, `verify`, `replay` and `guard` run and pass or fail by their steps; no path filter skips one. The closing pull request states the duration of `verify` for both, before and after, from real runs.

### Outcome: The run says what it skipped
The `verify` job writes, in its summary and as a notice, the class it found, the path that made a pull request code, and the steps it skipped.

### Outcome: Doubt runs everything
The class is decided from the changed paths against the merge base, by plain git and a script read from the base branch, never by a file of the pull request. When those paths cannot be read, or that script fails, every step runs.

## MODIFIED Constraints

### Constraint: No check is skipped unseen
In a run of code, every canonical check is answered from the suite's results or run, and a check CI cannot place fails the run. A run of an owner record or a draft answers no canonical check and says so: it changes no code, test or canonical spec, so the base branch's answers stand.

## ADDED Constraints

### Constraint: The archive job is unchanged
This change leaves `archive.yml` and `scripts/archive-job.mjs` to the open change `archive-keeps-main-green`. A merge that queues nothing starts no test there; one that queues a change is code, as `queued.yaml` is not among the files above.

### Constraint: Only the owner changes the workflow
The build changes `.github/workflows/ci.yml`, a `force_high` zone, and adds the deciding script to the zones, so the change is at `high` risk and its build waits for the owner's approval.
