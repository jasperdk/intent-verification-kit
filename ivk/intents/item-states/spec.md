# Spec: item-states

## Criteria

### Criterion: Each item of a current-format capability has an id that a rename keeps
Serves: Every item has an id
Each outcome, constraint and criterion of a canonical capability whose intent is in the current format SHALL have an id: `O<n>`, `C<n>` or `R<n>`, written in full as `<capability>#O<n>`. Without an `items.yaml` the ids SHALL follow the order of the items in the canonical files; `ivk archive` SHALL write `ivk/intents/<capability>/items.yaml` whenever that order would no longer give each item its id, and keep it once it exists. `ivk show <capability>` SHALL print each id beside its item. A `MODIFIED` item with an `Id: <id>` line SHALL change the item with that id under its new name, and `Serves:` SHALL accept an id in place of a name. An old-format capability SHALL have no ids.

#### Scenario: Ids follow the order of the items
- GIVEN a canonical capability in the current format with two outcomes, a constraint and a criterion, and no `items.yaml`
- WHEN `ivk show <capability>` runs
- THEN it prints `O1`, `O2`, `C1` and `R1` beside the items in their order
- CHECK: `npx vitest run tests/items/ids.test.ts -t "show prints the id of each item, in the order of the canonical files"`

#### Scenario: A rename keeps the id
- GIVEN a change whose intent delta modifies outcome `O1` under a new name with an `Id: O1` line
- WHEN it is verified and archived
- THEN the canonical intent holds the new name without the `Id:` line, and `ivk show` prints `O1` beside it
- CHECK: `npx vitest run tests/items/ids.test.ts -t "a rename by Id keeps the id"`

#### Scenario: Serves names an id
- GIVEN a spec whose criterion says `Serves: O1`
- WHEN `ivk validate` runs and the change is outlined
- THEN there is no error and the criterion serves the outcome with that id
- CHECK: `npx vitest run tests/items/ids.test.ts -t "Serves may name an outcome by its id"`

#### Scenario: An old-format capability
- GIVEN a canonical intent in the old format
- WHEN its ids are read
- THEN there are none
- CHECK: `npx vitest run tests/items/ids.test.ts -t "an old-format capability has no ids"`

#### Scenario: A removal writes items.yaml
- GIVEN a capability with two outcomes and no `items.yaml`
- WHEN an archive removes the first outcome, named under `items.remove`
- THEN `items.yaml` is written, `O1` is `removed` and the other outcome keeps `O2`
- CHECK: `npx vitest run tests/items/ids.test.ts -t "archive writes items.yaml when the order no longer gives the ids"`

### Criterion: Each item shows its state
Serves: Every item has a state
`ivk show` SHALL print each item's state (`active`, `superseded` or `removed`; an item of an open change is `proposed`), and `ivk status <change>` SHALL print one `Items:` line naming the ids the change proposes, revises, supersedes and removes.

#### Scenario: show prints the state
- GIVEN a capability with an active outcome and a superseded one
- WHEN `ivk show <capability>` runs
- THEN the active outcome is marked `active` and the superseded one is listed as `superseded` with its successor
- CHECK: `npx vitest run tests/items/states.test.ts -t "show prints the state of each item"`

#### Scenario: status names what the change does
- GIVEN a change that adds an outcome, revises one, supersedes one and removes one
- WHEN `ivk status <change>` runs
- THEN it prints `Items: proposes 1; revises <id>; supersedes <id>; removes <id>`
- CHECK: `npx vitest run tests/items/states.test.ts -t "status names the items the change proposes, revises, supersedes and removes"`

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

### Criterion: A supersede or removal of an intent item is named in change.yaml and shown at approve
Serves: The owner decides whether an intent item's promise changed, No promise changes unseen
A `MODIFIED` outcome or constraint with a `Supersedes: <id>` line SHALL supersede the item with that id, and a `REMOVED` one SHALL remove it, only when `change.yaml` names the id under `items.supersede` or `items.remove`. `items:` SHALL be part of what the owner approves, an empty key hashing as before. `ivk validate`, `ivk verify` and `ivk archive` SHALL refuse `item-unnamed`, `item-not-active` and `item-named-unused`. The approve summary SHALL print one line for each item the change supersedes or removes, with the successor, and for each other outcome or constraint whose promise changed a `Revises` line with the old and the new text.

#### Scenario: An unnamed supersede
- GIVEN a change whose delta supersedes `O1` and whose `change.yaml` does not name it
- WHEN `ivk validate` and `ivk archive` run
- THEN both refuse with `item-unnamed` and nothing is published
- CHECK: `npx vitest run tests/items/supersede.test.ts -t "a supersede or removal not named in change.yaml is refused"`

#### Scenario: A named id that does not fit
- GIVEN a `change.yaml` that names an id that is not active and one that no item of the change supersedes
- WHEN `ivk validate` runs
- THEN it reports `item-not-active` and `item-named-unused`
- CHECK: `npx vitest run tests/items/supersede.test.ts -t "validate reports a named id that is not active or not used"`

#### Scenario: items is approved
- GIVEN an approved change
- WHEN `items:` is added empty, and then with an id
- THEN the gate stays open for the empty key and is stale for the id
- CHECK: `npx vitest run tests/items/supersede.test.ts -t "items in change.yaml are part of what the owner approves"`

#### Scenario: The approve summary
- GIVEN a change that supersedes one outcome, removes a constraint and rewords another outcome
- WHEN its approval summary is shown
- THEN it holds a `Supersedes` line with the successor, a `Removes` line, and a `Revises` line with the old and the new text
- CHECK: `npx vitest run tests/items/supersede.test.ts -t "the approve summary shows each supersede, removal and revision"`

### Criterion: A criterion follows the item it serves
Serves: A criterion follows what it serves
A `MODIFIED` criterion whose `Serves:` names another item than its canonical one, or that serves an item the change supersedes, SHALL be superseded by the archive without a `Supersedes:` line; a criterion with a `Supersedes: <id>` line SHALL supersede that criterion without a name in `change.yaml`. The fidelity report SHALL list each criterion the change revises or supersedes.

#### Scenario: Serves changes
- GIVEN a change whose spec delta modifies criterion `R1` to serve another outcome
- WHEN it is archived
- THEN `R1` is `superseded` and the criterion has a new id
- CHECK: `npx vitest run tests/items/criteria.test.ts -t "a criterion that serves another item is superseded"`

#### Scenario: Its outcome is superseded
- GIVEN a change that supersedes an outcome a canonical criterion serves
- WHEN it is archived
- THEN that criterion is `superseded` too
- CHECK: `npx vitest run tests/items/criteria.test.ts -t "a criterion whose outcome is superseded is superseded"`

#### Scenario: Fidelity lists criteria
- GIVEN a change that revises one criterion and supersedes another
- WHEN it is verified
- THEN its fidelity report lists both, with their ids
- CHECK: `npx vitest run tests/items/criteria.test.ts -t "the fidelity report lists revised and superseded criteria"`

### Criterion: An ended item is shown by its id
Serves: A superseded item stays readable, Records only grow
`items.yaml` SHALL keep the last text of each superseded or removed item, and `ivk show <capability>#<id>` SHALL print an item by its id with its state, its text, the change that ended it and its successor; later archives SHALL keep those entries as they are.

#### Scenario: A superseded outcome
- GIVEN an archive that superseded `O1`
- WHEN `ivk show <capability>#O1` runs
- THEN it prints `superseded`, its last text, the change and the successor's id
- CHECK: `npx vitest run tests/items/readable.test.ts -t "show prints a superseded item by its id"`

#### Scenario: A later archive keeps it
- GIVEN a capability with a removed item in `items.yaml`
- WHEN another change is archived for the capability
- THEN the removed item's entry is unchanged
- CHECK: `npx vitest run tests/items/readable.test.ts -t "a later archive keeps the entries of ended items"`

### Criterion: The documentation describes ids and states
Serves: The documentation describes ids and states
The README, `docs/intents-and-specs.md`, `docs/file-formats.md` and `docs/commands/show.md` SHALL describe ids, the four states, what counts as a drastic change and how a change supersedes an item.

#### Scenario: The pages
- GIVEN the repository
- WHEN the pages are read
- THEN each names `items.yaml`, `Supersedes:`, `items.supersede` and the four states
- CHECK: `npx vitest run tests/items/docs.test.ts -t "the README and the pages describe ids and states"`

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

## Constraint Checks

### Constraint: No promise changes unseen
- CHECK: `npx vitest run tests/items/supersede.test.ts -t "the approve summary shows each supersede, removal and revision"`

### Constraint: Ids and states change only through archive
- CHECK: `npx vitest run tests/items/protect.test.ts -t "the guard accepts the items.yaml an archive writes and flags one no archive writes"`

### Constraint: Ids are never reused
- CHECK: `npx vitest run tests/items/ids.test.ts -t "a new item never gets the id of an ended one"`

### Constraint: Introducing ids decides nothing again
- CHECK: `npx vitest run tests/items/gates.test.ts -t "an archive that writes items.yaml closes no unrelated gate"`
- CHECK: `npx vitest run tests/items/gates.test.ts -t "superseding an item another change names closes its gate"`

### Constraint: Decisions keep their records
- CHECK: `npx vitest run tests/items/decisions.test.ts -t "decision ids are kept beside the records, which stay unchanged"`

### Constraint: Records only grow
- CHECK: `npx vitest run tests/items/readable.test.ts -t "a later archive keeps the entries of ended items"`

### Constraint: Nothing new for a person to do
- CHECK: `npx vitest run tests/items/person.test.ts -t "no command or option is added"`
- BASELINE: no command or option existed for ids before this change; the check keeps it so

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"`
- BASELINE: the dependencies were commander and yaml before this change; the check keeps them so
