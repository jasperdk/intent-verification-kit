# Spec delta: item-states

## MODIFIED Criteria

### Criterion: A change that keeps an item's promise is a revision without a question
Serves: What never counts as drastic is decided by the tool
An item's promise SHALL be its text without its heading and its `Id:` and `Supersedes:` lines, whitespace collapsed; a criterion's promise SHALL also be without its `Serves:`, `CHECK:`, `BASELINE:` and `REPLAY:` lines. A changed item whose promise equals the canonical one (which already holds what other archives carried in) SHALL be a revision that the approve summary does not list.

#### Scenario: Rename, whitespace and checks
- GIVEN a change that renames an outcome by `Id:`, rewraps a constraint and renames a test in a criterion's `CHECK:`
- WHEN the items are compared
- THEN each is a revision whose promise did not change, and the approve summary lists none of them
- CHECK: `npx vitest run tests/items/promise.test.ts -t "a rename, whitespace and a changed check keep the promise"`

#### Scenario: Carried words
- GIVEN a canonical outcome another archive reworded, and a change whose delta carries that rewording word for word
- WHEN the items are compared
- THEN the outcome's promise did not change
- CHECK: `npx vitest run tests/items/promise.test.ts -t "words carried from another archive do not change the promise"`

## ADDED Criteria

### Criterion: A supersede of a bound item closes the gate even with the same name and text
Serves: A supersede closes the gate of an open change that names the item
When an archive supersedes an outcome or a constraint that another open change's intent approval is bound to, `ivk gate <other> intent` SHALL exit 1 with `canonical changed: <capability>: <Kind> "<name>" superseded by <id>`, whether or not the successor keeps the item's name and text, and `ivk status <other>` SHALL show the same reason.

#### Scenario: Superseded under the same name and text
- GIVEN a canonical capability with outcome `O2`, a change `c1` approved to modify it, and a change `c2` that supersedes `O2` with an outcome of the same name and text, named under `items.supersede`
- WHEN `c2` is archived and `ivk gate c1 intent` runs
- THEN it exits 1 with `canonical changed: <capability>: Outcome "<name>" superseded by O3`
- CHECK: `npx vitest run tests/items/gates.test.ts -t "a supersede under the same name and text closes the gate of a change that names the item"`

#### Scenario: Superseded under another text
- GIVEN the same capability and `c1`, and a change `c2` that supersedes `O2` with another text under the same name
- WHEN `c2` is archived and `ivk gate c1 intent` runs
- THEN it exits 1 and the reason names `superseded by O3`, not only `altered`
- CHECK: `npx vitest run tests/items/gates.test.ts -t "a supersede under another text names its successor in the gate reason"`

### Criterion: A Serves id of another capability is reported
Serves: A Serves line names only its own capability's items
`ivk validate` SHALL report a `Serves:` part of the form `<other>#<id>`, where `<other>` is not the criterion's capability, as an error with the spec's line, and SHALL NOT count it as serving the item with that id in the criterion's own capability. A part of the form `<capability>#<id>` with the criterion's own capability SHALL serve that item, as `<id>` does.

#### Scenario: Another capability's id
- GIVEN a canonical capability `a` with outcome `O2`, and a change whose spec for `a` has a criterion `Serves: b#O2`
- WHEN `ivk validate` runs
- THEN it reports the part `b#O2` on the `Serves:` line and exits 1, and `a#O2` is not counted as served
- CHECK: `npx vitest run tests/items/ids.test.ts -t "Serves with another capability's id is reported, not read as a local item"`

#### Scenario: The own capability's id
- GIVEN the same capability and a criterion `Serves: a#O2`
- WHEN `ivk validate` runs
- THEN it reports nothing about the line and the criterion serves `O2`
- CHECK: `npx vitest run tests/items/ids.test.ts -t "Serves with the own capability's id serves that item"`
- BASELINE: `servedNames` already reads `<capability>#O2` as `O2`; this change only stops it reading another capability's prefix the same way

### Criterion: An intent item's promise keeps every line
Serves: Only a criterion leaves lines out of its promise
An outcome's or a constraint's promise SHALL keep every line of its text but its heading and its `Id:` and `Supersedes:` lines, whitespace collapsed, also a line that starts with `Serves:`, `- Check:`, `CHECK:`, `BASELINE:` or `REPLAY:`. A criterion's promise SHALL leave those lines out as before. `ivk approve` SHALL show an outcome or a constraint that differs only in such a line as a changed promise.

#### Scenario: An outcome whose check-like line changed
- GIVEN an active outcome whose text has a line `- Check: the owner reads the report`, and a change that modifies the outcome to `- Check: nobody reads the report` and nothing else
- WHEN the change's items are planned
- THEN the outcome is a revision whose promise changed
- CHECK: `npx vitest run tests/items/promise.test.ts -t "an outcome's check-like and Serves-like lines are part of its promise"`

#### Scenario: A criterion whose check changed
- GIVEN an active criterion, and a change that alters only its `CHECK:` lines
- WHEN the change's items are planned
- THEN the criterion is a revision whose promise did not change
- CHECK: `npx vitest run tests/items/promise.test.ts -t "a criterion's check lines stay out of its promise"`
- BASELINE: `promiseOf` already leaves a criterion's `CHECK:` lines out; this change keeps that while outcomes and constraints keep such lines
