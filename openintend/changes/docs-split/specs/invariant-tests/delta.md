# Spec delta: invariant-tests

## MODIFIED Assumptions

### Assumption: The list lives beside the tests
"In one place" is read as one file, `tests/invariants/INVARIANTS.md`, with a pointer
from the development notes (`docs/development.md`, linked from the README). The
documentation's other pages describe the product to its users and are not the place
for a list of test rules.

## MODIFIED Constraint Checks

### Constraint: The model is not a copy of the code
- CHECK: `npx vitest run tests/invariants/model-independence.test.ts`
