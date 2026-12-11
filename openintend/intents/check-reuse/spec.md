# Spec: check-reuse

## Criteria

### Criterion: Archive publishes on the latest passing run without running a check
Serves: Archive reuses a passing run of the same checked state
When the latest run of a `flow: 2` change passed on the current merged intent and
spec and the checked state it recorded is the checked state now, `openintend archive`
SHALL run no check, record no run and publish on that run.

#### Scenario: Nothing changed since a passing verify
- GIVEN an approved change with a passing run and no file changed since
- WHEN `archive` runs with a runner under which every check would fail
- THEN the runner is never called, the change is archived and the spec is published
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed"`

#### Scenario: A run records its checked state
- GIVEN a change whose checks leave the project's files as they were
- WHEN `verify` records the run
- THEN the run holds one hash of the files, and the same files give the same hash
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a run records the checked state it was made of"`
- CHECK: `npx vitest run tests/verify/state.test.ts`

### Criterion: Archive runs the checks when the run is not of the files as they are
Serves: Archive runs the checks when the checked state differs
When the latest run failed, records no checked state, was made of another intent or
spec, or of a checked state other than the present one, `archive` SHALL run every
check as `verify` does, record the run with `by: archive` and publish only if it
passes.

#### Scenario: A file changed, added or removed
- GIVEN a passing run and a file outside the change that was changed, added or removed since
- WHEN `archive` runs
- THEN both checks are called and the change is published on the run archive made
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when a file was"`

#### Scenario: The design or the spec of the change edited
- GIVEN a passing run and an edit to the change's `design.md` or its spec since
- WHEN `archive` runs
- THEN the checks are called
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when the design of the change was edited|archive runs the checks when the spec was edited"`

#### Scenario: A run that recorded no checked state
- GIVEN a run whose checks changed a file while they ran
- WHEN the run is recorded and the change is archived
- THEN the run has no checked state and `archive` runs the checks
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a run whose checks changed a file records no checked state"`

#### Scenario: Any generated sequence of steps
- GIVEN a generated sequence of edits, approvals, runs, reviews and archives
- WHEN an archive is attempted at any point
- THEN it reuses the last run exactly when the reference model says it can, and otherwise records a run of its own
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`

### Criterion: The record names the run a change was published on
Serves: The record says which run was published on
`archive` SHALL say in its output whether it ran the checks, write the number of the
run as `published:` in `verify.yaml`, and write `run` and `run_by` on the ledger line.

#### Scenario: A reused run and a run archive made
- GIVEN one change archived on a reused run and one archived with `--fresh`
- WHEN the output, `verify.yaml`, the ledger line and `--json` are read
- THEN the first names run 1 made by `verify`, the second run 2 made by `archive`
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a reused run is the run the record names|archive --json says whether the run was reused|archive reuses a passing run when no file has changed"`
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a standard change archives"`

#### Scenario: The ledger line keeps its key order
- GIVEN archive lines with and without the run keys
- WHEN they are read and written again
- THEN each is byte for byte what it was, with `run` and `run_by` last
- CHECK: `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"`

#### Scenario: The walkthrough shows it
- GIVEN the README walkthrough, replayed command by command
- WHEN the agent archives after a passing verify
- THEN the line the README shows is printed and the ledger line names run 2, made by `verify`
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: An option runs the checks again
Serves: The owner can ask for a fresh run
`openintend archive <change> --fresh` SHALL run every check whatever the earlier runs
say, and refuse when one fails.

#### Scenario: Fresh although the run could be reused
- GIVEN a passing run and no file changed since
- WHEN `archive --fresh` runs with passing checks, and with a failing check
- THEN the checks are called; the first is published on the run archive made, the second is refused and names no published run
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "archive --fresh"`

## Constraint Checks

### Constraint: What is published is what was verified
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "while the checks run"`
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when"`
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`

### Constraint: A review still binds to its run
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a high change is reused after its review|a high change without a review is refused"`
- CHECK: `npx vitest run tests/invariants/gate-sequences.test.ts`

### Constraint: Reuse never hides a failure
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a failed latest run"`

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`
- CHECK: `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"`
- CHECK: `npx vitest run tests/verify/record.test.ts`

### Constraint: Changes without `flow: 2` are unaffected
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"`

## Assumptions

### Assumption: What the checked state leaves out
The intent says the checked state is everything a check command could read. Three
things are left out, because with them no run could ever be reused. `.git` and
`node_modules`, at any depth: they change without the project changing, and a check
that installs or commits is out of what a hash of files can vouch for. And the
workflow's own records in the change's folder: `change.yaml`, `verify.yaml`,
`fidelity.md`, `loop.yaml` and `reviews/`. A run writes two of them, and an approval or
a review after the run writes the others; the intent says a review still binds to its
run, which needs the run to survive the review being recorded. What `change.yaml`
holds that matters is covered by the approval, by hash.

### Assumption: A run of files that changed under it records no state
When the files differ before and after the checks, there is no one state the run was
made of. The run is recorded without `state` and is never reused. A project whose
checks rewrite a file with other bytes on every run therefore gets no reuse; it gets
today's behaviour.

### Assumption: Only the latest run is looked at
The intent says a passing run older than a failed one is not reused. A passing run
older than another passing run is not reused either: the latest run is the one the
gates, `status` and `review` already read.

### Assumption: The published run is written into verify.yaml
The intent asks that `verify.yaml` shows the run the change was published on. It is
written as one key, `published:`, beside `runs:`, just before the folder moves to the
archive. Runs themselves are not rewritten.

### Assumption: The option is named --fresh
The intent asks for an option and leaves its name open.

### Assumption: The invariant tests change with the rule
The reference model of `tests/invariants/` said that archive always runs the checks.
The owner chose, when asked on 2026-12-06, to update the model, its tests and the
`invariant-tests` spec inside this change; that capability's intent is not altered.
