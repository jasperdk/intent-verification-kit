# Spec delta: scenario-classes

## MODIFIED Criteria

### Criterion: Each item gets exactly one class
Serves: Every item of a change has a class
For every scenario and every constraint check entry of the merged spec of a `flow: 2` change, `classifyItems` SHALL return exactly one entry with the class `regression` when its text (its `CHECK` lines included, its `BASELINE` lines left out) is the same as the canonical item's, `baseline` when it is not and holds a `BASELINE` line, and `new` otherwise.

#### Scenario: A capability without a canonical spec
- GIVEN a change that brings a complete intent and spec for a new capability
- WHEN its items are classed
- THEN every scenario and constraint check entry is `new`, once each
- CHECK: `npx vitest run tests/change/classes.test.ts -t "without a canonical spec every item is new"`

#### Scenario: An unchanged item is a regression, a changed check is not
- GIVEN a change whose spec delta modifies a criterion, keeps one scenario as it is in the canonical spec and changes the `CHECK` line of another
- WHEN its items are classed
- THEN the kept scenario and the untouched constraint check are `regression` and the scenario with the changed check is `new`
- CHECK: `npx vitest run tests/change/classes.test.ts -t "unchanged item is a regression|changed CHECK line makes"`

#### Scenario: A declared baseline
- GIVEN a changed scenario and a changed constraint check entry that each hold `- BASELINE: <reason>`
- WHEN the items are classed
- THEN both are `baseline` with their reason
- CHECK: `npx vitest run tests/change/classes.test.ts -t "BASELINE line makes a changed item a baseline"`

#### Scenario: A published baseline line
- GIVEN a canonical spec whose scenario holds a `BASELINE` line, and a change that keeps that scenario as it is
- WHEN the items are classed
- THEN the scenario is `regression`
- CHECK: `npx vitest run tests/change/classes.test.ts -t "canonical BASELINE line keeps"`
