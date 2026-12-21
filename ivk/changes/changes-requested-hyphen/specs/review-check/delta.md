# Spec delta: review-check

## ADDED Constraint Checks

### Constraint: The owner applies the reading
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`
- BASELINE: the script is already a zone; the check keeps it one, so a change to it stays at high risk and the owner applies it
