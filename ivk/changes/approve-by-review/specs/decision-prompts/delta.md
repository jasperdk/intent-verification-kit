# Spec delta: decision-prompts

## ADDED Constraint Checks

### Constraint: A person's act still needs a terminal
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: owner steps still refuse without a terminal with the route on"`

### Constraint: Agents still never record a decision
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: no command records an approval by review"`
