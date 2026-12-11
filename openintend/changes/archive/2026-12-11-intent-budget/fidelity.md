# Fidelity: intent-budget

Verified: run 5 at 2026-12-11T00:03:45.526Z, 10 of 10 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| intent-budget | outcome | A long draft is reported to the agent | A draft over 800 words gets one warning | passed | yes |  |  |
| intent-budget | outcome | The warning says how to shorten it | The warning names the ways to shorten | passed | yes |  |  |
| intent-budget | outcome | The agent knows the limit before it writes | The instructions state the limit | passed | yes |  |  |
| intent-budget | criterion | A draft over 800 words gets one warning | Exactly at the limit, Two capabilities add up, A delta counts only what it changes, Text approve does not print in full is not counted, One file of the draft is validated | passed | yes |  |  |
| intent-budget | scenario | Exactly at the limit | `npx vitest run tests/intent-budget.test.ts -t "800 words is within the limit, 801 is over it"` | passed | yes | new | run 1, replayed |
| intent-budget | scenario | Two capabilities add up | `npx vitest run tests/intent-budget.test.ts -t "the words of all capabilities of a change are added up"` | passed | yes | new | run 1, replayed |
| intent-budget | scenario | A delta counts only what it changes | `npx vitest run tests/intent-budget.test.ts -t "a delta counts only the text it adds or alters"` | passed | yes | new | run 1, replayed |
| intent-budget | scenario | Text approve does not print in full is not counted | `npx vitest run tests/intent-budget.test.ts -t "only words approve prints are counted"` | passed | yes | new | run 1, replayed |
| intent-budget | scenario | One file of the draft is validated | `npx vitest run tests/intent-budget.test.ts -t "validating one intent file reports the whole change"` | passed | yes | new | run 1, replayed |
| intent-budget | criterion | The warning names the ways to shorten | The hint | passed | yes |  |  |
| intent-budget | scenario | The hint | `npx vitest run tests/intent-budget.test.ts -t "the hint names three ways to shorten and what must stay"` | passed | yes | new | run 1, replayed |
| intent-budget | criterion | The instructions state the limit | Both instructions | passed | yes |  |  |
| intent-budget | scenario | Both instructions | `npx vitest run tests/intent-budget.test.ts -t "instructions for intent and delta state the limit"` | passed | yes | new | run 1, replayed |
| intent-budget | criterion | The warning changes no decision | Over the limit and approved | passed | yes |  |  |
| intent-budget | scenario | Over the limit and approved | `npx vitest run tests/intent-budget.test.ts -t "a draft over the limit is approved like any other"` | passed | yes | new | run 1, replayed |
| intent-budget | criterion | Settled text gets no warning | Once approved, also when the gate has closed again, A canonical intent | passed | yes |  |  |
| intent-budget | scenario | Once approved, also when the gate has closed again | `npx vitest run tests/intent-budget.test.ts -t "an approved change gets no warning, nor when its gate closes"` | passed | yes | new | run 1, replayed |
| intent-budget | scenario | A canonical intent | `npx vitest run tests/intent-budget.test.ts -t "a canonical intent gets no warning"` | passed | yes | new | run 1, replayed |
| intent-budget | constraint | It never blocks | The warning changes no decision | passed | yes |  |  |
| intent-budget | constraint | Nothing is added for the owner | The warning changes no decision | passed | yes |  |  |
| intent-budget | constraint | Only text the agent can still change is counted | Settled text gets no warning | passed | yes |  |  |
| intent-budget | assumption | What a word is |  |  | yes |  |  |
| intent-budget | assumption | An altered item counts whole |  |  | yes |  |  |
| intent-budget | assumption | The warning stands on the change |  |  | yes |  |  |
| intent-budget | assumption | A draft that cannot be merged is not counted |  |  | yes |  |  |
| intent-budget | assumption | An approval recorded once is enough |  |  | yes |  |  |
| intent-budget | assumption | The limit is written once |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/intent-budget.test.ts -t "800 words is within the limit, 801 is over it"` | passed | 0 | 1908 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "the words of all capabilities of a change are added up"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "a delta counts only the text it adds or alters"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "only words approve prints are counted"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "validating one intent file reports the whole change"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "the hint names three ways to shorten and what must stay"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "instructions for intent and delta state the limit"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "a draft over the limit is approved like any other"` | passed | 0 | 767 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "an approved change gets no warning, nor when its gate closes"` | passed | 0 | 818 ms | 1 |
| `npx vitest run tests/intent-budget.test.ts -t "a canonical intent gets no warning"` | passed | 0 | 788 ms | 1 |

## Dropped checks

None.

## Failures

None.
