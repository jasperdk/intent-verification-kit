# Spec delta: decision-prompts

## ADDED Constraint Checks

### Constraint: A person's act still needs a terminal
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: owner steps still refuse without a terminal with the route on"`
- BASELINE: approve, accept and verdict already refuse without a terminal; the route changes none of them, and the test holds that with the route on

### Constraint: Agents still never record a decision
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: no command records an approval by review"`
- BASELINE: no command records an approval by review before or after this change; the test keeps it so once the recording module exists
