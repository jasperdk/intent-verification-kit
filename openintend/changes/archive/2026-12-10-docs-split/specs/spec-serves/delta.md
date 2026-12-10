# Spec delta: spec-serves

## MODIFIED Constraint Checks

### Constraint: The project's conventions
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`
- CHECK: none (that the parser and validator stay pure and that the documentation (README.md or the page under docs/ that covers it) describes the rule is read in review)
