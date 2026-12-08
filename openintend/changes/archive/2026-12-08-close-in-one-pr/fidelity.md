# Fidelity: close-in-one-pr

Verified: run 3 at 2026-12-08T20:41:35.970Z, 28 of 28 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| close-in-one-pr | outcome | The closing pull request holds the archive | The instructions say the closing pull request archives | passed | yes |  |
| close-in-one-pr | outcome | An approval survives an unrelated archive | An approval of a delta binds only its named items | passed | yes |  |
| close-in-one-pr | outcome | A named item is still bound | A moved named item closes the gate and is named | passed | yes |  |
| close-in-one-pr | outcome | An unmerged archive can be taken back | An unmerged archive is taken back by one command | passed | yes |  |
| close-in-one-pr | outcome | A merged archive is never taken back | A merged archive is refused | passed | yes |  |
| close-in-one-pr | outcome | A branch that archived can follow main | A branch that archived follows main with the CLI alone | passed | yes |  |
| close-in-one-pr | outcome | An intent holds only what can be checked before the merge | The intent instructions keep outcomes checkable before the merge | passed | yes |  |
| close-in-one-pr | criterion | The instructions say the closing pull request archives | The loop contract, README and CLAUDE.md | passed | yes |  |
| close-in-one-pr | scenario | The loop contract | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions loop says the closing pull request ends with its archive"` | passed | yes | new |
| close-in-one-pr | scenario | README and CLAUDE.md | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "README and CLAUDE.md say the closing pull request"` | passed | yes | new |
| close-in-one-pr | criterion | An approval of a delta binds only its named items | Another archive adds an unrelated constraint, Another archive made by the CLI, seen by the guard, A replaced section is no named item, An approval recorded before bindings existed, The approval records the binding | passed | yes |  |
| close-in-one-pr | scenario | Another archive adds an unrelated constraint | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | yes | new |
| close-in-one-pr | scenario | Another archive made by the CLI, seen by the guard | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"` | passed | yes | new |
| close-in-one-pr | scenario | A replaced section is no named item | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"` | passed | yes | new |
| close-in-one-pr | scenario | An approval recorded before bindings existed | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"` | passed | yes | new |
| close-in-one-pr | scenario | The approval records the binding | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"` | passed | yes | new |
| close-in-one-pr | criterion | A moved named item closes the gate and is named | Altered, Removed, Added under the same name, matched case-insensitively, The guard reports it, An old approval closes on a named item too | passed | yes |  |
| close-in-one-pr | scenario | Altered | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"` | passed | yes | new |
| close-in-one-pr | scenario | Removed | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"` | passed | yes | new |
| close-in-one-pr | scenario | Added under the same name, matched case-insensitively | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"` | passed | yes | new |
| close-in-one-pr | scenario | The guard reports it | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "the guard reports a gate closed by a named item"` | passed | yes | new |
| close-in-one-pr | scenario | An old approval closes on a named item too | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"` | passed | yes | new |
| close-in-one-pr | criterion | An unmerged archive is taken back by one command | Committed on the branch, Not committed yet, The record archive keeps, Two archives, taken back in order, Nothing to take back, or wrong usage | passed | yes |  |
| close-in-one-pr | scenario | Committed on the branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"` | passed | yes | new |
| close-in-one-pr | scenario | Not committed yet | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"` | passed | yes | new |
| close-in-one-pr | scenario | The record archive keeps | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"` | passed | yes | new |
| close-in-one-pr | scenario | Two archives, taken back in order | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"` | passed | yes | new |
| close-in-one-pr | scenario | Nothing to take back, or wrong usage | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived\|--undo with --fresh is wrong usage"` | passed | yes | new |
| close-in-one-pr | criterion | A merged archive is refused | The archive is on the default branch, No default branch | passed | yes |  |
| close-in-one-pr | scenario | The archive is on the default branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"` | passed | yes | new |
| close-in-one-pr | scenario | No default branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back\|outside git nothing is taken back"` | passed | yes | new |
| close-in-one-pr | criterion | A branch that archived follows main with the CLI alone | Main archived an unrelated change meanwhile | passed | yes |  |
| close-in-one-pr | scenario | Main archived an unrelated change meanwhile | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"` | passed | yes | new |
| close-in-one-pr | criterion | The intent instructions keep outcomes checkable before the merge | Both instructions | passed | yes |  |
| close-in-one-pr | scenario | Both instructions | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"` | passed | yes | new |
| close-in-one-pr | constraint | No new step for a person | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | yes | new |
| close-in-one-pr | constraint | Recorded approvals keep their state | `npx vitest run tests/close-in-one-pr/self.test.ts`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"`, `npx vitest run tests/self.test.ts` | passed | yes | new |
| close-in-one-pr | constraint | Records on the default branch only grow | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed | yes | new |
| close-in-one-pr | constraint | The rules for the agent stay | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed | yes | new |
| close-in-one-pr | constraint | A new capability is bound as today | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"`, `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed | yes | new |
| close-in-one-pr | assumption | A replaced section binds nothing |  |  | yes |  |
| close-in-one-pr | assumption | The default branch is the local origin/HEAD, not fetched |  |  | yes |  |
| close-in-one-pr | assumption | Only the last ledger line is taken back |  |  | yes |  |
| close-in-one-pr | assumption | The verify run archive made stays with the change |  |  | yes |  |
| close-in-one-pr | assumption | An old approval's base is found in git history |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions loop says the closing pull request ends with its archive"` | passed | 0 | 575 ms | 1 |
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "README and CLAUDE.md say the closing pull request"` | passed | 0 | 591 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 838 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"` | passed | 0 | 731 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"` | passed | 0 | 741 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"` | passed | 0 | 626 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"` | passed | 0 | 851 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"` | passed | 0 | 1929 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "the guard reports a gate closed by a named item"` | passed | 0 | 2215 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"` | passed | 0 | 1186 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"` | passed | 0 | 1302 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"` | passed | 0 | 1208 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"` | passed | 0 | 856 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"` | passed | 0 | 1158 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived\|--undo with --fresh is wrong usage"` | passed | 0 | 1034 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"` | passed | 0 | 1325 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back\|outside git nothing is taken back"` | passed | 0 | 912 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"` | passed | 0 | 1262 ms | 1 |
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/close-in-one-pr/self.test.ts` | passed | 0 | 665 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"` | passed | 0 | 1036 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 973 ms | 3 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed | 0 | 1395 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed | 0 | 923 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"` | passed | 0 | 1086 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed | 0 | 1203 ms | 1 |

## Dropped checks

None.

## Failures

None.
