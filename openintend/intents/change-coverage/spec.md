# Spec: change-coverage

## Criteria

### Criterion: Uncovered changed items are found
Serves: Verify refuses a change with an uncovered changed item
`uncoveredItems` SHALL return every outcome and constraint that a `flow: 2` change adds or modifies and that the change's own spec does not cover, and nothing else.

#### Scenario: A modified outcome and the canonical spec
- GIVEN a change whose intent delta modifies an outcome, and no spec in the change
- WHEN the uncovered items are asked for
- THEN the outcome is listed, although the canonical spec has a criterion that serves it
- CHECK: `npx vitest run tests/change/coverage.test.ts -t "served only by the canonical spec is uncovered|criterion for another outcome does not cover"`

#### Scenario: Covered by the change's own spec
- GIVEN the same change with a spec delta that adds or modifies a criterion serving the outcome, or a complete spec.md
- WHEN the uncovered items are asked for
- THEN none is listed
- CHECK: `npx vitest run tests/change/coverage.test.ts -t "covered by a criterion the spec delta|complete spec.md in the change covers"`

#### Scenario: A new capability
- GIVEN a change that brings a complete intent.md for a capability without a canonical intent
- WHEN the uncovered items are asked for
- THEN every outcome and constraint of that intent that the change's spec does not cover is listed
- CHECK: `npx vitest run tests/change/coverage.test.ts -t "a new capability"`

#### Scenario: Constraints
- GIVEN a change that adds or modifies a constraint
- WHEN the uncovered items are asked for
- THEN the constraint is listed unless the change's own spec covers it
- CHECK: `npx vitest run tests/change/coverage.test.ts -t "constraint"`

### Criterion: Verify refuses before running
Serves: Verify refuses a change with an uncovered changed item
`openintend verify <change>` SHALL exit `1` for a change with an uncovered changed item, run no check and write neither `fidelity.md` nor `verify.yaml`.

#### Scenario: Only the canonical spec serves the modified outcome
- GIVEN a change that modifies an outcome and has no spec of its own
- WHEN verify runs
- THEN it exits 1, the runner is never called and the project's files are as before
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "only the canonical spec serves is refused|intent and no spec is refused"`

### Criterion: The refusal names each item and the place for its spec
Serves: The refusal names what is missing
The refusal SHALL hold one line per uncovered changed item with its capability, its kind and its name, and the file in the change where the spec for it belongs.

#### Scenario: One line per item
- GIVEN a change with an uncovered outcome, and one with an uncovered constraint
- WHEN the refusals are built
- THEN each line names capability, kind and name, and points at the change's specs folder
- CHECK: `npx vitest run tests/change/coverage.test.ts -t "the refusals name|the refusal points at spec.md"`

### Criterion: Archive refuses before running
Serves: Archive refuses the same change
`openintend archive <change>` SHALL refuse a change with an uncovered changed item among its preflight refusals: no check runs and nothing is written or published.

#### Scenario: Archive of the same change
- GIVEN an approved change that modifies an outcome and has no spec of its own
- WHEN archive runs
- THEN it exits 1 with the item's line, nothing is written and the canonical intent is unchanged
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "only the canonical spec serves is refused before anything runs"`

### Criterion: Status sends the implementer to the spec
Serves: Status names the spec as the next step
For a change whose intent gate is open and that has an uncovered changed item or no spec, `openintend status <change>` SHALL give `write the spec for what the change alters, then openintend verify <change>` as the implementer's next step, with the uncovered items in the note.

#### Scenario: The rule in the next-step table
- GIVEN a status input with uncovered items, and one without a spec
- WHEN the next step is computed
- THEN it is writing the spec, for the implementer
- CHECK: `npx vitest run tests/status.test.ts -t "4. no spec|4b. a changed item"`

#### Scenario: Through the command
- GIVEN an approved change that modifies an outcome and has no spec of its own
- WHEN status is asked, and again after a spec delta covers the outcome
- THEN the next step is first writing the spec and then `openintend verify`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "the next step is writing the spec|walked from approval to archive"`

## Constraint Checks

### Constraint: Changes that alter no outcome or constraint are unaffected
- CHECK: `npx vitest run tests/change/coverage.test.ts tests/commands/verify.test.ts -t "only changes the spec|removed outcome and a replaced element"`

### Constraint: Unchanged items keep their canonical checks
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec"`

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/commands/ledger.test.ts tests/walkthrough.test.ts`

### Constraint: Changes without `flow: 2` are unaffected
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "an old-flow change is refused"`

## Assumptions

### Assumption: A criterion that serves a constraint covers it
The intent's Domain Context says a changed constraint is covered when the change's own spec holds a constraint check for it. The spec format also lets a criterion serve a constraint, and `validate` accepts that as covering it. A criterion of the change's own spec that serves a changed constraint therefore counts as covering it: it is a check written for the change, which is what the intent asks for.

### Assumption: A complete intent.md makes every item a changed item
The intent defines this for a capability without a canonical intent. A complete `intent.md` over an old-format canonical intent is treated the same way: nothing shows which items it changed.

### Assumption: The rule holds at risk low
`validate` does not require a criterion for every outcome at risk `low`. The intent names no exception by risk, so a changed outcome needs a serving criterion at `low` too.
