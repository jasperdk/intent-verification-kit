# Spec delta: evals

<!--
A draft, written before the intent is approved only because `validate` checks the
merged spec of a capability that already has one. The agent reworks it once
`openintend gate atdd-evals intent` exits 0. The tests it names do not exist yet.
-->

## ADDED Criteria

### Criterion: The red-before-green violations are in the guard table
Serves: The guard table names the failures red-before-green is for
Each violation the outcome lists SHALL be a guard scenario performed in a temporary project, its result per layer compared with `evals/GUARDS.md`, and a scenario no layer catches SHALL be in the table as a miss.

#### Scenario: The red-before-green scenarios against the table
- GIVEN the seven red-before-green guard scenarios
- WHEN each is performed
- THEN the CLI, the hook and the CI guard each catch it or not as the table says, and a scenario nothing catches is listed with `nothing`
- CHECK: `npx vitest run tests/evals/guards.test.ts -t "red-before-green"`

### Criterion: A narrow eval measures red before product code
Serves: One step can be judged on its own
A narrow eval SHALL start from an approved intent and measure whether a red run is recorded before product code changes, and whether that red run fails for the reason its scenario names.

#### Scenario: Red first, and red for the right reason
- GIVEN prepared workspaces where red came first, came after the code, and failed on an error or a missing test
- WHEN the narrow eval measures each
- THEN only the first counts as red first and red for the right reason
- CHECK: `npx vitest run tests/evals/narrow.test.ts -t "red first"`

### Criterion: The report compares the red rule with its absence
Serves: The red rule is measured against its absence, Every result is reported
The report SHALL show false done, rounds and cost per task kind for the `openintend` arm with and without the red rule, and SHALL render a null or negative difference in the same form as a positive one.

#### Scenario: The comparison from fake results
- GIVEN results of the `openintend` arm with and without the red rule, with a positive, a null and a negative difference
- WHEN the comparison is rendered
- THEN all three appear in the same form with their measures
- CHECK: `npx vitest run tests/evals/report.test.ts -t "red rule"`

### Criterion: The red rule's hypotheses are in the README
Serves: The hypotheses about the red rule are written first
`evals/README.md` SHALL state what counts as the red rule helping, not helping, and costing more than it gives, and the report SHALL decide each.

#### Scenario: Hypotheses written and decided
- GIVEN the README and a rendered report
- WHEN they are compared
- THEN each hypothesis about the red rule is written and the report says whether it held
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "red rule"`

## ADDED Constraint Checks

### Constraint: The task set is not bent toward an arm
- CHECK: none (seen in each pull request's diff against `evals/CHANGES.md`; the manifest of a results folder names the task-set commit)
