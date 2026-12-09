# Spec delta: ledger-binding

## MODIFIED Criteria

### Criterion: The README documents the keys, the check and its limit
Serves: The README states what the check proves
The documentation (the page of `openintend ledger` and `docs/file-formats.md`, linked from `README.md`) SHALL document `content` and `prev`, `ledger --check` and how to add it to a
project's CI, the figures per risk class, and that the chain is evidence against a
later edit only when something the editor cannot reach runs the check.

#### Scenario: The README
- GIVEN `docs/commands/ledger.md` and `docs/file-formats.md`
- WHEN they are read
- THEN they hold the command heading, both keys, a CI step for a project, the class figures and the limit
- CHECK: `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"`
