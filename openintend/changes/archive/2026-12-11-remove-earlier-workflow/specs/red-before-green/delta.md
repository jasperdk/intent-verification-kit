# Spec delta: red-before-green

## MODIFIED Constraint Checks

### Constraint: Unbound changes behave as before
- CHECK: `npx vitest run tests/verify/red.test.ts -t "an unbound change needs no red"`
