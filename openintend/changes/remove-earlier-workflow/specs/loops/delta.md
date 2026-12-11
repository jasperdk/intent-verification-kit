# Spec delta: loops

## MODIFIED Criteria

### Criterion: status shows the loop and writes nothing
Serves: status and loop agree
The change view of `ivk status` SHALL show the round, the budget when there is
one, and whether a block stands or the budget is spent; `--json` SHALL carry the same
as `loop`. `status` MUST NOT write any file.

#### Scenario: The loop line
- GIVEN a `flow: 2` change with and without a budget, before any round, with a standing block and with a spent budget
- WHEN status prints the change
- THEN the line reads `Loop: round <n> of <max>`, or without `of`, with `; blocked` or `; budget spent` when that is so, and the JSON holds `round`, `max_rounds`, `blocked` and `budget_spent`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "status shows the loop line|status --json has the loop state|the list shows a blocked change as the owner step|status writes nothing while a block stands"`
- BASELINE: status has shown the loop this way since `loops`; only the change without `flow: 2` left the check

#### Scenario: A blocked change in the list
- GIVEN a project with a blocked change
- WHEN status lists the changes
- THEN the change's next step is the owner's, to read the block
- CHECK: `npx vitest run tests/commands/status.test.ts -t "status shows the loop line|status --json has the loop state|the list shows a blocked change as the owner step|status writes nothing while a block stands"`
- BASELINE: status has shown the loop this way since `loops`; only the change without `flow: 2` left the check

#### Scenario: Status writes nothing
- GIVEN a change with a standing block
- WHEN status runs
- THEN every file of the project is as it was
- CHECK: `npx vitest run tests/commands/status.test.ts -t "status shows the loop line|status --json has the loop state|the list shows a blocked change as the owner step|status writes nothing while a block stands"`
- BASELINE: status has shown the loop this way since `loops`; only the change without `flow: 2` left the check
