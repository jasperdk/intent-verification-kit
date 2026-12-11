# Spec delta: check-reuse

## MODIFIED Constraint Checks

### Constraint: Changes without `flow: 2` are unaffected
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"`
