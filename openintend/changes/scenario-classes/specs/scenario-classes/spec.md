# Spec: scenario-classes

## Criteria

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

### Criterion: A baseline is declared with a reason, on a changed item
Serves: A baseline is declared in the spec with a reason
`openintend validate` SHALL report, as errors with the line of the `BASELINE` line, a `BASELINE` line with no reason (`baseline-without-reason`), one in an item that is otherwise unchanged from the canonical spec and not the canonical item's own (`baseline-on-regression`), one outside a scenario or constraint check entry (`baseline-misplaced`) and a second one in one item (`baseline-repeated`), in a complete `spec.md` and in a `delta.md`.

#### Scenario: Errors in a complete spec
- GIVEN a `flow: 2` change whose `spec.md` has a `BASELINE:` line without a reason, one under a criterion's own text and two in one scenario
- WHEN validate runs
- THEN it exits 1 and names each code with the line of its `BASELINE` line
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "baseline without a reason|misplaced and repeated baselines"`

#### Scenario: A baseline on an unchanged item, in a delta
- GIVEN a change whose spec delta modifies a criterion and adds a `BASELINE` line to a scenario that is otherwise the canonical one
- WHEN validate runs
- THEN it exits 1 with `baseline-on-regression` at the line of that `BASELINE` line in `delta.md`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "baseline on an unchanged item"`

#### Scenario: A valid baseline
- GIVEN a change whose new scenario holds `- BASELINE: <reason>`
- WHEN validate runs
- THEN it exits 0
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a baseline with a reason on a new item is valid"`

### Criterion: The fidelity report shows the classes and the reasons
Serves: The owner sees the class where they read the result
`fidelity.md` SHALL have a `Class` column that holds the class of every scenario row and of every constraint row that has a constraint check entry, and a `## Baselines` section that lists each baseline with its capability, item and reason, or `None.`

#### Scenario: Rows and baselines
- GIVEN a change with a new scenario, a baseline scenario and a regression constraint check
- WHEN its fidelity report is rendered
- THEN each of those rows shows its class and the baseline's reason is listed under `## Baselines`
- CHECK: `npx vitest run tests/verify/report.test.ts -t "fidelity shows the class|fidelity lists each baseline"`

### Criterion: show and status carry the classes
Serves: The owner sees the class where they read the result
`openintend show <change>` SHALL mark each scenario and constraint of a `flow: 2` change with its class and a baseline with its reason, in text and in `--json`; `openintend status <change> --json` SHALL list every item with its class, and its text form SHALL count the classes.

#### Scenario: show
- GIVEN a change with a new scenario and a baseline constraint check
- WHEN `show <change>` and `show <change> --json` run
- THEN the text marks `[new]` and `[baseline: <reason>]` and the JSON carries `class` and `reason`
- CHECK: `npx vitest run tests/commands/show.test.ts -t "show marks the class"`

#### Scenario: status
- GIVEN the same change
- WHEN `status <change> --json` and `status <change>` run
- THEN the JSON holds a `classes` entry per item and the text holds `Classes: 1 new, 1 baseline, 0 regression`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "status carries the classes"`

### Criterion: The ledger counts baselines
Serves: The ledger counts the baselines of a change
The archive line of a `flow: 2` change SHALL have a `baselines` key with the number of baseline items among the items it added or modified, and `openintend ledger` SHALL show it.

#### Scenario: Archive and ledger
- GIVEN a verified change with one baseline scenario
- WHEN it is archived and the ledger is shown
- THEN the archive line says `"baselines":1` and the ledger row says `baselines 1`, in text and JSON
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "archive line counts the baselines"`
- CHECK: `npx vitest run tests/commands/ledger.test.ts -t "ledger shows the baselines"`

### Criterion: A first archive can adopt existing tests
Serves: A capability archived for the first time can adopt existing tests
For a capability with no canonical spec, an item with a `BASELINE` line SHALL be valid and classed `baseline`, and the change SHALL verify and archive.

#### Scenario: Adopting a passing test
- GIVEN a change for a new capability whose scenario points at a test that passes and holds `- BASELINE: <reason>`
- WHEN it is validated, verified and archived
- THEN each exits 0, the scenario's class is `baseline` and the canonical spec keeps the line
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a first archive adopts a passing test as a baseline"`

## Constraint Checks

### Constraint: Classes change no gate
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "any mix of classes verifies and archives"`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"`

### Constraint: A spec without a baseline behaves as before
- CHECK: `npx vitest run tests/commands/verify.test.ts tests/archive/verified.test.ts tests/commands/validate.test.ts`
- BASELINE: verify, archive and validate of specs without a BASELINE line were tested before this change; these tests must keep passing unchanged in what they accept and refuse

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/commands/ledger.test.ts -t "a line without baselines shows -"`
- CHECK: `npx vitest run tests/ledger.test.ts`

### Constraint: Changes without `flow: 2` are unaffected
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a change without flow 2 ignores BASELINE lines"`

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"`
- BASELINE: nothing here adds a step for a person; the test passed before the classes were built, and shows the next steps stay verify then archive with baselines present

## Assumptions

### Assumption: Baseline lines stay in the canonical spec
`archive` publishes the merged spec unchanged, `BASELINE` lines included. In a canonical spec the line is a record; for the next change the item is a regression either way, and an unchanged copy of the line is not reported. The intent leaves this open (#212 lists it as an open decision).

### Assumption: A baseline is not a reason for a review
The accept gate is unchanged at every risk; the baselines are counted and shown, not reviewed. The intent's constraints "Classes change no gate" and "No new step for a person" imply this; #212 lists it as an open decision.

### Assumption: Baseline errors stop verify and archive
`verify` and `archive` validate first, so a `BASELINE` line without a reason stops them as any validation error does. A spec without a `BASELINE` line validates as before.
