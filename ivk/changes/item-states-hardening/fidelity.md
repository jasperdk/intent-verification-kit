# Fidelity: item-states-hardening

Verified: run 3 at 2026-12-16T13:22:52.604Z, 33 of 33 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| item-states | outcome | Every item has an id | Each item of a current-format capability has an id that a rename keeps | passed |  |  |  |
| item-states | outcome | Every item has a state | Each item shows its state | passed |  |  |  |
| item-states | outcome | What never counts as drastic is decided by the tool | A change that keeps an item's promise is a revision without a question | passed | yes |  |  |
| item-states | outcome | The owner decides whether an intent item's promise changed | A supersede or removal of an intent item is named in change.yaml and shown at approve | passed |  |  |  |
| item-states | outcome | A criterion follows what it serves | A criterion follows the item it serves | passed |  |  |  |
| item-states | outcome | A superseded item stays readable | An ended item is shown by its id | passed |  |  |  |
| item-states | outcome | The documentation describes ids and states | The documentation describes ids and states | passed |  |  |  |
| item-states | outcome | A supersede closes the gate of an open change that names the item | A supersede of a bound item closes the gate even with the same name and text | passed | yes |  |  |
| item-states | outcome | A Serves line names only its own capability's items | A Serves id of another capability is reported | passed | yes |  |  |
| item-states | outcome | Only a criterion leaves lines out of its promise | An intent item's promise keeps every line | passed | yes |  |  |
| item-states | criterion | Each item of a current-format capability has an id that a rename keeps | Ids follow the order of the items, A rename keeps the id, Serves names an id, An old-format capability, A removal writes items.yaml | passed |  |  |  |
| item-states | scenario | Ids follow the order of the items | `npx vitest run tests/items/ids.test.ts -t "show prints the id of each item, in the order of the canonical files"` | passed |  | regression | regression |
| item-states | scenario | A rename keeps the id | `npx vitest run tests/items/ids.test.ts -t "a rename by Id keeps the id"` | passed |  | regression | regression |
| item-states | scenario | Serves names an id | `npx vitest run tests/items/ids.test.ts -t "Serves may name an outcome by its id"` | passed |  | regression | regression |
| item-states | scenario | An old-format capability | `npx vitest run tests/items/ids.test.ts -t "an old-format capability has no ids"` | passed |  | regression | regression |
| item-states | scenario | A removal writes items.yaml | `npx vitest run tests/items/ids.test.ts -t "archive writes items.yaml when the order no longer gives the ids"` | passed |  | regression | regression |
| item-states | criterion | Each item shows its state | show prints the state, status names what the change does | passed |  |  |  |
| item-states | scenario | show prints the state | `npx vitest run tests/items/states.test.ts -t "show prints the state of each item"` | passed |  | regression | regression |
| item-states | scenario | status names what the change does | `npx vitest run tests/items/states.test.ts -t "status names the items the change proposes, revises, supersedes and removes"` | passed |  | regression | regression |
| item-states | criterion | A change that keeps an item's promise is a revision without a question | Rename, whitespace and checks, Carried words | passed | yes |  |  |
| item-states | scenario | Rename, whitespace and checks | `npx vitest run tests/items/promise.test.ts -t "a rename, whitespace and a changed check keep the promise"` | passed |  | regression | regression |
| item-states | scenario | Carried words | `npx vitest run tests/items/promise.test.ts -t "words carried from another archive do not change the promise"` | passed |  | regression | regression |
| item-states | criterion | A supersede or removal of an intent item is named in change.yaml and shown at approve | An unnamed supersede, A named id that does not fit, items is approved, The approve summary | passed |  |  |  |
| item-states | scenario | An unnamed supersede | `npx vitest run tests/items/supersede.test.ts -t "a supersede or removal not named in change.yaml is refused"` | passed |  | regression | regression |
| item-states | scenario | A named id that does not fit | `npx vitest run tests/items/supersede.test.ts -t "validate reports a named id that is not active or not used"` | passed |  | regression | regression |
| item-states | scenario | items is approved | `npx vitest run tests/items/supersede.test.ts -t "items in change.yaml are part of what the owner approves"` | passed |  | regression | regression |
| item-states | scenario | The approve summary | `npx vitest run tests/items/supersede.test.ts -t "the approve summary shows each supersede, removal and revision"` | passed |  | regression | regression |
| item-states | criterion | A criterion follows the item it serves | Serves changes, Its outcome is superseded, Fidelity lists criteria | passed |  |  |  |
| item-states | scenario | Serves changes | `npx vitest run tests/items/criteria.test.ts -t "a criterion that serves another item is superseded"` | passed |  | regression | regression |
| item-states | scenario | Its outcome is superseded | `npx vitest run tests/items/criteria.test.ts -t "a criterion whose outcome is superseded is superseded"` | passed |  | regression | regression |
| item-states | scenario | Fidelity lists criteria | `npx vitest run tests/items/criteria.test.ts -t "the fidelity report lists revised and superseded criteria"` | passed |  | regression | regression |
| item-states | criterion | An ended item is shown by its id | A superseded outcome, A later archive keeps it | passed |  |  |  |
| item-states | scenario | A superseded outcome | `npx vitest run tests/items/readable.test.ts -t "show prints a superseded item by its id"` | passed |  | regression | regression |
| item-states | scenario | A later archive keeps it | `npx vitest run tests/items/readable.test.ts -t "a later archive keeps the entries of ended items"` | passed |  | regression | regression |
| item-states | criterion | The documentation describes ids and states | The pages | passed |  |  |  |
| item-states | scenario | The pages | `npx vitest run tests/items/docs.test.ts -t "the README and the pages describe ids and states"` | passed |  | regression | regression |
| item-states | criterion | A supersede of a bound item closes the gate even with the same name and text | Superseded under the same name and text, Superseded under another text | passed | yes |  |  |
| item-states | scenario | Superseded under the same name and text | `npx vitest run tests/items/gates.test.ts -t "a supersede under the same name and text closes the gate of a change that names the item"` | passed | yes | new | run 1 |
| item-states | scenario | Superseded under another text | `npx vitest run tests/items/gates.test.ts -t "a supersede under another text names its successor in the gate reason"` | passed | yes | new | run 1 |
| item-states | criterion | A Serves id of another capability is reported | Another capability's id, The own capability's id | passed | yes |  |  |
| item-states | scenario | Another capability's id | `npx vitest run tests/items/ids.test.ts -t "Serves with another capability's id is reported, not read as a local item"` | passed | yes | new | run 1 |
| item-states | scenario | The own capability's id | `npx vitest run tests/items/ids.test.ts -t "Serves with the own capability's id serves that item"` | passed | yes | baseline | baseline |
| item-states | criterion | An intent item's promise keeps every line | An outcome whose check-like line changed, A criterion whose check changed | passed | yes |  |  |
| item-states | scenario | An outcome whose check-like line changed | `npx vitest run tests/items/promise.test.ts -t "an outcome's check-like and Serves-like lines are part of its promise"` | passed | yes | new | run 1 |
| item-states | scenario | A criterion whose check changed | `npx vitest run tests/items/promise.test.ts -t "a criterion's check lines stay out of its promise"` | passed | yes | baseline | baseline |
| item-states | constraint | No promise changes unseen | A supersede or removal of an intent item is named in change.yaml and shown at approve, `npx vitest run tests/items/supersede.test.ts -t "the approve summary shows each supersede, removal and revision"` | passed |  | regression | regression |
| item-states | constraint | Ids and states change only through archive | `npx vitest run tests/items/protect.test.ts -t "the guard accepts the items.yaml an archive writes and flags one no archive writes"` | passed |  | regression | regression |
| item-states | constraint | Ids are never reused | `npx vitest run tests/items/ids.test.ts -t "a new item never gets the id of an ended one"` | passed |  | regression | regression |
| item-states | constraint | Introducing ids decides nothing again | `npx vitest run tests/items/gates.test.ts -t "an archive that writes items.yaml closes no unrelated gate"`, `npx vitest run tests/items/gates.test.ts -t "superseding an item another change names closes its gate"` | passed |  | regression | regression |
| item-states | constraint | Decisions keep their records | `npx vitest run tests/items/decisions.test.ts -t "decision ids are kept beside the records, which stay unchanged"` | passed |  | regression | regression |
| item-states | constraint | Records only grow | An ended item is shown by its id, `npx vitest run tests/items/readable.test.ts -t "a later archive keeps the entries of ended items"` | passed |  | regression | regression |
| item-states | constraint | Nothing new for a person to do | `npx vitest run tests/items/person.test.ts -t "no command or option is added"` | passed |  | regression | regression |
| item-states | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed |  | regression | regression |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: item-states#R3 "A change that keeps an item's promise is a revision without a question"

## Baselines

- item-states / scenario / The own capability's id: `servedNames` already reads `<capability>#O2` as `O2`; this change only stops it reading another capability's prefix the same way
- item-states / scenario / A criterion whose check changed: `promiseOf` already leaves a criterion's `CHECK:` lines out; this change keeps that while outcomes and constraints keep such lines

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/items/ids.test.ts -t "show prints the id of each item, in the order of the canonical files"` | passed | 0 | 1835 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "a rename by Id keeps the id"` | passed | 0 | 2291 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "Serves may name an outcome by its id"` | passed | 0 | 1627 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "an old-format capability has no ids"` | passed | 0 | 1209 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "archive writes items.yaml when the order no longer gives the ids"` | passed | 0 | 1050 ms | 1 |
| `npx vitest run tests/items/states.test.ts -t "show prints the state of each item"` | passed | 0 | 917 ms | 1 |
| `npx vitest run tests/items/states.test.ts -t "status names the items the change proposes, revises, supersedes and removes"` | passed | 0 | 772 ms | 1 |
| `npx vitest run tests/items/promise.test.ts -t "a rename, whitespace and a changed check keep the promise"` | passed | 0 | 804 ms | 1 |
| `npx vitest run tests/items/promise.test.ts -t "words carried from another archive do not change the promise"` | passed | 0 | 797 ms | 1 |
| `npx vitest run tests/items/supersede.test.ts -t "a supersede or removal not named in change.yaml is refused"` | passed | 0 | 819 ms | 1 |
| `npx vitest run tests/items/supersede.test.ts -t "validate reports a named id that is not active or not used"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/items/supersede.test.ts -t "items in change.yaml are part of what the owner approves"` | passed | 0 | 751 ms | 1 |
| `npx vitest run tests/items/supersede.test.ts -t "the approve summary shows each supersede, removal and revision"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/items/criteria.test.ts -t "a criterion that serves another item is superseded"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/items/criteria.test.ts -t "a criterion whose outcome is superseded is superseded"` | passed | 0 | 742 ms | 1 |
| `npx vitest run tests/items/criteria.test.ts -t "the fidelity report lists revised and superseded criteria"` | passed | 0 | 758 ms | 1 |
| `npx vitest run tests/items/readable.test.ts -t "show prints a superseded item by its id"` | passed | 0 | 767 ms | 1 |
| `npx vitest run tests/items/readable.test.ts -t "a later archive keeps the entries of ended items"` | passed | 0 | 816 ms | 1 |
| `npx vitest run tests/items/docs.test.ts -t "the README and the pages describe ids and states"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/items/gates.test.ts -t "a supersede under the same name and text closes the gate of a change that names the item"` | passed | 0 | 810 ms | 1 |
| `npx vitest run tests/items/gates.test.ts -t "a supersede under another text names its successor in the gate reason"` | passed | 0 | 851 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "Serves with another capability's id is reported, not read as a local item"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "Serves with the own capability's id serves that item"` | passed | 0 | 1075 ms | 1 |
| `npx vitest run tests/items/promise.test.ts -t "an outcome's check-like and Serves-like lines are part of its promise"` | passed | 0 | 930 ms | 1 |
| `npx vitest run tests/items/promise.test.ts -t "a criterion's check lines stay out of its promise"` | passed | 0 | 1187 ms | 1 |
| `npx vitest run tests/items/protect.test.ts -t "the guard accepts the items.yaml an archive writes and flags one no archive writes"` | passed | 0 | 1997 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "a new item never gets the id of an ended one"` | passed | 0 | 1370 ms | 1 |
| `npx vitest run tests/items/gates.test.ts -t "an archive that writes items.yaml closes no unrelated gate"` | passed | 0 | 1093 ms | 1 |
| `npx vitest run tests/items/gates.test.ts -t "superseding an item another change names closes its gate"` | passed | 0 | 1114 ms | 1 |
| `npx vitest run tests/items/decisions.test.ts -t "decision ids are kept beside the records, which stay unchanged"` | passed | 0 | 1010 ms | 1 |
| `npx vitest run tests/items/person.test.ts -t "no command or option is added"` | passed | 0 | 1053 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed | 0 | 809 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 1830 ms | 1 |

## Dropped checks

None.

## Failures

None.
