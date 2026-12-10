# Spec delta: test-runners

## MODIFIED Constraint Checks

### Constraint: A wrong runner setting is a broken project file
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "is a broken project file"`
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a broken runner setting is exit 2 before any check runs"`
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "validate reports a broken runner setting"`
