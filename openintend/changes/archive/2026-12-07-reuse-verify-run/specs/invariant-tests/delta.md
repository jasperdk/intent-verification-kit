# Spec delta: invariant-tests

## MODIFIED Criteria

### Criterion: Archive publishes only what was approved, verified and reviewed
Serves: Nothing unverified is published
For generated sequences, `archive` SHALL succeed only when the intent gate is open,
at high effective risk the latest review accepted exactly the intent and spec as they
then are, and either the latest verify run passed on that intent and spec with no
file edited since, in which case archive runs no check, or the checks pass when
archive runs them on the intent and spec as they then are.

#### Scenario: Archive attempted at every point of a sequence
- GIVEN a generated sequence of workflow steps with an archive attempted at a generated point
- WHEN the reference model says a condition is not met
- THEN archive exits `1`, and when the model says all are met it exits `0`
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`

#### Scenario: What is published is what was approved
- GIVEN a sequence whose archive succeeds
- WHEN the canonical `intent.md` and `spec.md` are read
- THEN they equal the merged intent and spec of the change as they were at its last approval and its last passing run
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`

#### Scenario: Archive on an earlier run, and on its own
- GIVEN a change accepted on a passing run
- WHEN it is archived with a check that would fail now, and again after an edit to its design
- THEN the first archive succeeds without recording a run, and the second records the run it makes and succeeds or is refused as that run passes or fails
- CHECK: `npx vitest run tests/invariants/archive-sequences.test.ts`
- CHECK: `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run|archive: it runs the checks when the last run failed"`

## ADDED Assumptions

### Assumption: The model's checked state is the files a sequence edits
The generated sequences edit only files of the change itself. The reference model
therefore counts an edit to `design.md`, `tasks.md` or `progress.md`, with the intent
and the spec, as what makes a run a run of other files. Files outside the change are
covered by the tests of `check-reuse`, not by the generated sequences.
