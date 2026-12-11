# Spec delta: task-planning

## REMOVED Criteria

### Criterion: A governed change reads as before
The earlier workflow is removed.

## MODIFIED Constraint Checks

### Constraint: Nothing about approval changes
- CHECK: `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/load.test.ts`
- BASELINE: the approval of an intent-driven change is computed this way today; only the tests of the removed digests left the check

## REMOVED Assumptions

### Assumption: Governed status always shows the count
The earlier workflow is removed.
