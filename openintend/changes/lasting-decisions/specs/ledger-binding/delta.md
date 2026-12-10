# Spec delta: ledger-binding

## MODIFIED Criteria

### Criterion: Archive and verdict decide as before
Serves: Archive and verdict decide as before, Only the CLI writes the ledger
`archive` and `verdict` SHALL accept, refuse and exit as before whatever the check
finds, and only append, except that `archive` MAY move a branch's own lines behind the
default branch's and then changes only their `prev`.

#### Scenario: A broken chain
- GIVEN a ledger whose chain fails the check
- WHEN a change is archived and a verdict recorded, and a verdict asked for an unknown change
- THEN both succeed, the unknown change is refused with `1`, and the earlier bytes are unchanged
- CHECK: `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken|a verdict line carries prev"`
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts`

#### Scenario: A branch's own line is moved
- GIVEN a branch that archived a change and merged a default branch with newer lines
- WHEN the change is archived again
- THEN the default branch's lines are byte for byte as they are there, and of the branch's line only `prev` changed
- CHECK: `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"`
