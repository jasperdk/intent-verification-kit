# Fidelity: item-states

Verified: run 4 at 2026-12-15T10:16:12.818Z, 26 of 26 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| item-states | outcome | Every item has an id | Each item of a current-format capability has an id that a rename keeps | passed | yes |  |  |
| item-states | outcome | Every item has a state | Each item shows its state | passed | yes |  |  |
| item-states | outcome | What never counts as drastic is decided by the tool | A change that keeps an item's promise is a revision without a question | passed | yes |  |  |
| item-states | outcome | The owner decides whether an intent item's promise changed | A supersede or removal of an intent item is named in change.yaml and shown at approve | passed | yes |  |  |
| item-states | outcome | A criterion follows what it serves | A criterion follows the item it serves | passed | yes |  |  |
| item-states | outcome | A superseded item stays readable | An ended item is shown by its id | passed | yes |  |  |
| item-states | outcome | The documentation describes ids and states | The documentation describes ids and states | passed | yes |  |  |
| item-states | criterion | Each item of a current-format capability has an id that a rename keeps | Ids follow the order of the items, A rename keeps the id, Serves names an id, An old-format capability, A removal writes items.yaml | passed | yes |  |  |
| item-states | scenario | Ids follow the order of the items | `npx vitest run tests/items/ids.test.ts -t "show prints the id of each item, in the order of the canonical files"` | passed | yes | new | run 2 |
| item-states | scenario | A rename keeps the id | `npx vitest run tests/items/ids.test.ts -t "a rename by Id keeps the id"` | passed | yes | new | run 2 |
| item-states | scenario | Serves names an id | `npx vitest run tests/items/ids.test.ts -t "Serves may name an outcome by its id"` | passed | yes | new | run 2 |
| item-states | scenario | An old-format capability | `npx vitest run tests/items/ids.test.ts -t "an old-format capability has no ids"` | passed | yes | new | run 2 |
| item-states | scenario | A removal writes items.yaml | `npx vitest run tests/items/ids.test.ts -t "archive writes items.yaml when the order no longer gives the ids"` | passed | yes | new | run 2 |
| item-states | criterion | Each item shows its state | show prints the state, status names what the change does | passed | yes |  |  |
| item-states | scenario | show prints the state | `npx vitest run tests/items/states.test.ts -t "show prints the state of each item"` | passed | yes | new | run 2 |
| item-states | scenario | status names what the change does | `npx vitest run tests/items/states.test.ts -t "status names the items the change proposes, revises, supersedes and removes"` | passed | yes | new | run 2 |
| item-states | criterion | A change that keeps an item's promise is a revision without a question | Rename, whitespace and checks, Carried words | passed | yes |  |  |
| item-states | scenario | Rename, whitespace and checks | `npx vitest run tests/items/promise.test.ts -t "a rename, whitespace and a changed check keep the promise"` | passed | yes | new | run 2 |
| item-states | scenario | Carried words | `npx vitest run tests/items/promise.test.ts -t "words carried from another archive do not change the promise"` | passed | yes | new | run 2 |
| item-states | criterion | A supersede or removal of an intent item is named in change.yaml and shown at approve | An unnamed supersede, A named id that does not fit, items is approved, The approve summary | passed | yes |  |  |
| item-states | scenario | An unnamed supersede | `npx vitest run tests/items/supersede.test.ts -t "a supersede or removal not named in change.yaml is refused"` | passed | yes | new | run 2 |
| item-states | scenario | A named id that does not fit | `npx vitest run tests/items/supersede.test.ts -t "validate reports a named id that is not active or not used"` | passed | yes | new | run 2 |
| item-states | scenario | items is approved | `npx vitest run tests/items/supersede.test.ts -t "items in change.yaml are part of what the owner approves"` | passed | yes | new | run 2 |
| item-states | scenario | The approve summary | `npx vitest run tests/items/supersede.test.ts -t "the approve summary shows each supersede, removal and revision"` | passed | yes | new | run 2 |
| item-states | criterion | A criterion follows the item it serves | Serves changes, Its outcome is superseded, Fidelity lists criteria | passed | yes |  |  |
| item-states | scenario | Serves changes | `npx vitest run tests/items/criteria.test.ts -t "a criterion that serves another item is superseded"` | passed | yes | new | run 2 |
| item-states | scenario | Its outcome is superseded | `npx vitest run tests/items/criteria.test.ts -t "a criterion whose outcome is superseded is superseded"` | passed | yes | new | run 2 |
| item-states | scenario | Fidelity lists criteria | `npx vitest run tests/items/criteria.test.ts -t "the fidelity report lists revised and superseded criteria"` | passed | yes | new | run 2 |
| item-states | criterion | An ended item is shown by its id | A superseded outcome, A later archive keeps it | passed | yes |  |  |
| item-states | scenario | A superseded outcome | `npx vitest run tests/items/readable.test.ts -t "show prints a superseded item by its id"` | passed | yes | new | run 2 |
| item-states | scenario | A later archive keeps it | `npx vitest run tests/items/readable.test.ts -t "a later archive keeps the entries of ended items"` | passed | yes | new | run 2 |
| item-states | criterion | The documentation describes ids and states | The pages | passed | yes |  |  |
| item-states | scenario | The pages | `npx vitest run tests/items/docs.test.ts -t "the README and the pages describe ids and states"` | passed | yes | new | run 2 |
| item-states | constraint | No promise changes unseen | A supersede or removal of an intent item is named in change.yaml and shown at approve, `npx vitest run tests/items/supersede.test.ts -t "the approve summary shows each supersede, removal and revision"` | passed | yes | new | run 2 |
| item-states | constraint | Ids and states change only through archive | `npx vitest run tests/items/protect.test.ts -t "the guard accepts the items.yaml an archive writes and flags one no archive writes"` | passed | yes | new | run 2 |
| item-states | constraint | Ids are never reused | `npx vitest run tests/items/ids.test.ts -t "a new item never gets the id of an ended one"` | passed | yes | new | run 2 |
| item-states | constraint | Introducing ids decides nothing again | `npx vitest run tests/items/gates.test.ts -t "an archive that writes items.yaml closes no unrelated gate"`, `npx vitest run tests/items/gates.test.ts -t "superseding an item another change names closes its gate"` | passed | yes | new | run 2 |
| item-states | constraint | Decisions keep their records | `npx vitest run tests/items/decisions.test.ts -t "decision ids are kept beside the records, which stay unchanged"` | passed | yes | new | run 2 |
| item-states | constraint | Records only grow | An ended item is shown by its id, `npx vitest run tests/items/readable.test.ts -t "a later archive keeps the entries of ended items"` | passed | yes | new | run 2 |
| item-states | constraint | Nothing new for a person to do | `npx vitest run tests/items/person.test.ts -t "no command or option is added"` | passed | yes | baseline | baseline |
| item-states | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed | yes | baseline | baseline |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- item-states / constraint / Nothing new for a person to do: no command or option existed for ids before this change; the check keeps it so
- item-states / constraint / No new runtime dependency: the dependencies were commander and yaml before this change; the check keeps them so

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/items/ids.test.ts -t "show prints the id of each item, in the order of the canonical files"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "a rename by Id keeps the id"` | passed | 0 | 1403 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "Serves may name an outcome by its id"` | passed | 0 | 1306 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "an old-format capability has no ids"` | passed | 0 | 1241 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "archive writes items.yaml when the order no longer gives the ids"` | passed | 0 | 1631 ms | 1 |
| `npx vitest run tests/items/states.test.ts -t "show prints the state of each item"` | passed | 0 | 1496 ms | 1 |
| `npx vitest run tests/items/states.test.ts -t "status names the items the change proposes, revises, supersedes and removes"` | passed | 0 | 736 ms | 1 |
| `npx vitest run tests/items/promise.test.ts -t "a rename, whitespace and a changed check keep the promise"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/items/promise.test.ts -t "words carried from another archive do not change the promise"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/items/supersede.test.ts -t "a supersede or removal not named in change.yaml is refused"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/items/supersede.test.ts -t "validate reports a named id that is not active or not used"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/items/supersede.test.ts -t "items in change.yaml are part of what the owner approves"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/items/supersede.test.ts -t "the approve summary shows each supersede, removal and revision"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/items/criteria.test.ts -t "a criterion that serves another item is superseded"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/items/criteria.test.ts -t "a criterion whose outcome is superseded is superseded"` | passed | 0 | 731 ms | 1 |
| `npx vitest run tests/items/criteria.test.ts -t "the fidelity report lists revised and superseded criteria"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/items/readable.test.ts -t "show prints a superseded item by its id"` | passed | 0 | 739 ms | 1 |
| `npx vitest run tests/items/readable.test.ts -t "a later archive keeps the entries of ended items"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/items/docs.test.ts -t "the README and the pages describe ids and states"` | passed | 0 | 602 ms | 1 |
| `npx vitest run tests/items/protect.test.ts -t "the guard accepts the items.yaml an archive writes and flags one no archive writes"` | passed | 0 | 795 ms | 1 |
| `npx vitest run tests/items/ids.test.ts -t "a new item never gets the id of an ended one"` | passed | 0 | 794 ms | 1 |
| `npx vitest run tests/items/gates.test.ts -t "an archive that writes items.yaml closes no unrelated gate"` | passed | 0 | 759 ms | 1 |
| `npx vitest run tests/items/gates.test.ts -t "superseding an item another change names closes its gate"` | passed | 0 | 762 ms | 1 |
| `npx vitest run tests/items/decisions.test.ts -t "decision ids are kept beside the records, which stay unchanged"` | passed | 0 | 815 ms | 1 |
| `npx vitest run tests/items/person.test.ts -t "no command or option is added"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed | 0 | 623 ms | 1 |

## Dropped checks

None.

## Failures

None.
