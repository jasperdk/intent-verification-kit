# Spec delta: naming

## MODIFIED Criteria

### Criterion: The CLI says intent-driven
Serves: The workflow is named after the method, Behaviour does not change
Every message and help text that said "intent-first" SHALL say "intent-driven" instead: the message for a change of the earlier workflow, the help of `new` and `approve`, and every other command's output.

#### Scenario: The refusal of an old change
- GIVEN a change without `flow: 2`
- WHEN a command is run on it
- THEN the message tells the owner to start an intent-driven change
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"`

#### Scenario: The help
- GIVEN the help of `new` and `approve`
- WHEN it is printed
- THEN it speaks of an intent-driven change, and nowhere of "intent-first"
- CHECK: `npx vitest run tests/help.test.ts -t "new and approve help speak of an intent-driven change"`
- CHECK: `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"`
- BASELINE: the help has said intent-driven since `intent-driven-naming`

## MODIFIED Constraint Checks

### Constraint: Every approval still holds
- CHECK: `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts`
- BASELINE: the pinned hashes are older than this change, which only drops the tests of the removed digests from the check
