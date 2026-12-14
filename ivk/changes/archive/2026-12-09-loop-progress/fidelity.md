# Fidelity: loop-progress

Verified: run 3 at 2026-12-09T12:33:14.949Z, 23 of 23 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| loop-progress | outcome | A loop that makes no progress hands back to the owner | The same failing checks for the set number of rounds stop the loop, The owner is asked about a loop stopped for no progress | passed | yes |  |
| loop-progress | outcome | The stop ends when the runs change or the owner approves again | A stop for no progress ends when the runs change or the owner approves, The owner is asked about a loop stopped for no progress | passed | yes |  |
| loop-progress | outcome | A round records what was failing | A round records what was failing | passed | yes |  |
| loop-progress | outcome | The owner sees a loop that stopped for no progress | Status and the ledger show stops for no progress | passed | yes |  |
| loop-progress | outcome | The agent is told the rule | The agent is told the rule | passed | yes |  |
| loop-progress | criterion | The same failing checks for the set number of rounds stop the loop | Three rounds with the same failing checks, Exactly at the limit and one short of it, A round without a run does not count, The number of rounds is a project setting | passed | yes |  |
| loop-progress | scenario | Three rounds with the same failing checks | `npx vitest run tests/commands/loop-progress.test.ts -t "loop stops for no progress after three rounds and names the checks"` | passed | yes | new |
| loop-progress | scenario | Exactly at the limit and one short of it | `npx vitest run tests/loop/progress.test.ts -t "three rounds failing the same checks are no progress\|two rounds failing the same checks are not yet"` | passed | yes | new |
| loop-progress | scenario | A round without a run does not count | `npx vitest run tests/loop/progress.test.ts -t "a round without a run does not count"` | passed | yes | new |
| loop-progress | scenario | The number of rounds is a project setting | `npx vitest run tests/commands/loop-progress.test.ts -t "loop.no_progress_rounds sets the number of rounds"` | passed | yes | new |
| loop-progress | criterion | A stop for no progress ends when the runs change or the owner approves | Another set of failing checks, A passing run, The owner approves again, The same run asked again, The counting rule | passed | yes |  |
| loop-progress | scenario | Another set of failing checks | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run fails other checks"` | passed | yes | new |
| loop-progress | scenario | A passing run | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run passes"` | passed | yes | new |
| loop-progress | scenario | The owner approves again | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when the owner approves again"` | passed | yes | new |
| loop-progress | scenario | The same run asked again | `npx vitest run tests/commands/loop-progress.test.ts -t "the stop stands while the same checks fail"` | passed | yes | new |
| loop-progress | scenario | The counting rule | `npx vitest run tests/loop/progress.test.ts -t "another set of failing checks starts the count afresh\|another spec starts the count afresh\|a passing run is never no progress\|rounds before the owner's latest record do not count\|the latest run must still fail the same checks"` | passed | yes | new |
| loop-progress | criterion | A round records what was failing | A round holds the failing checks and the spec, Which checks failed, A file with failing and spec | passed | yes |  |
| loop-progress | scenario | A round holds the failing checks and the spec | `npx vitest run tests/commands/loop-progress.test.ts -t "loop records the failing checks and the spec in each round"` | passed | yes | new |
| loop-progress | scenario | Which checks failed | `npx vitest run tests/loop/progress.test.ts -t "failing checks are those that did not pass, once each"` | passed | yes | new |
| loop-progress | scenario | A file with failing and spec | `npx vitest run tests/loop/record.test.ts -t "a round may hold failing and spec"` | passed | yes | new |
| loop-progress | criterion | Status and the ledger show stops for no progress | Status and loop agree, The ledger counts the stops | passed | yes |  |
| loop-progress | scenario | Status and loop agree | `npx vitest run tests/commands/loop-progress.test.ts -t "status shows a stop for no progress"` | passed | yes | new |
| loop-progress | scenario | The ledger counts the stops | `npx vitest run tests/commands/loop-progress.test.ts -t "the archive line counts the stops for no progress"` | passed | yes | new |
| loop-progress | criterion | The agent is told the rule | Instructions and README | passed | yes |  |
| loop-progress | scenario | Instructions and README | `npx vitest run tests/commands/loop-progress.test.ts -t "instructions loop states the rule\|the README states the rule"` | passed | yes | new |
| loop-progress | criterion | The owner is asked about a loop stopped for no progress | Approve answers the stop | passed | yes |  |
| loop-progress | scenario | Approve answers the stop | `npx vitest run tests/commands/approve.test.ts -t "approve asks about a loop stopped for no progress"` | passed | yes | new |
| loop-progress | constraint | The four exits stay | The same failing checks for the set number of rounds stop the loop, Status and the ledger show stops for no progress | passed | yes |  |
| loop-progress | constraint | No progress is not a gate | `npx vitest run tests/commands/loop-progress.test.ts -t "gate, verify and archive do not read a stop for no progress"` | passed | yes | new |
| loop-progress | constraint | No progress is judged from recorded runs only | `npx vitest run tests/loop/progress.test.ts -t "only the recorded rounds and the latest run decide"` | passed | yes | new |
| loop-progress | constraint | The budget still holds | `npx vitest run tests/commands/loop-progress.test.ts -t "the budget still stops a loop whose failing checks change"` | passed | yes | new |
| loop-progress | constraint | Earlier records stay readable | `npx vitest run tests/loop/progress.test.ts -t "rounds recorded before failing was recorded never count"`, `npx vitest run tests/commands/loop-progress.test.ts -t "an earlier loop.yaml is read as before\|a ledger line without the count shows it as unknown"` | passed | yes | new |
| loop-progress | constraint | No new step for a person in a loop that moves | `npx vitest run tests/commands/loop-progress.test.ts -t "a loop whose failing checks change asks the owner nothing"` | passed | yes | new |
| loop-progress | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed | yes | new |
| loop-progress | assumption | A changed spec is movement |  |  | yes |  |
| loop-progress | assumption | A failed check is any status but passed |  |  | yes |  |
| loop-progress | assumption | The setting is read when the loop is asked |  |  | yes |  |
| loop-progress | assumption | The budget wins when both hold |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop stops for no progress after three rounds and names the checks"` | passed | 0 | 3068 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "three rounds failing the same checks are no progress\|two rounds failing the same checks are not yet"` | passed | 0 | 2817 ms | 2 |
| `npx vitest run tests/loop/progress.test.ts -t "a round without a run does not count"` | passed | 0 | 2807 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop.no_progress_rounds sets the number of rounds"` | passed | 0 | 3539 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run fails other checks"` | passed | 0 | 3114 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run passes"` | passed | 0 | 3463 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when the owner approves again"` | passed | 0 | 3638 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the stop stands while the same checks fail"` | passed | 0 | 3261 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "another set of failing checks starts the count afresh\|another spec starts the count afresh\|a passing run is never no progress\|rounds before the owner's latest record do not count\|the latest run must still fail the same checks"` | passed | 0 | 2556 ms | 5 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop records the failing checks and the spec in each round"` | passed | 0 | 3120 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "failing checks are those that did not pass, once each"` | passed | 0 | 2063 ms | 1 |
| `npx vitest run tests/loop/record.test.ts -t "a round may hold failing and spec"` | passed | 0 | 2270 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "status shows a stop for no progress"` | passed | 0 | 2672 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the archive line counts the stops for no progress"` | passed | 0 | 2596 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "instructions loop states the rule\|the README states the rule"` | passed | 0 | 2947 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "approve asks about a loop stopped for no progress"` | passed | 0 | 3427 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "gate, verify and archive do not read a stop for no progress"` | passed | 0 | 4000 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "only the recorded rounds and the latest run decide"` | passed | 0 | 3735 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the budget still stops a loop whose failing checks change"` | passed | 0 | 3866 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "rounds recorded before failing was recorded never count"` | passed | 0 | 3460 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "an earlier loop.yaml is read as before\|a ledger line without the count shows it as unknown"` | passed | 0 | 4296 ms | 2 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a loop whose failing checks change asks the owner nothing"` | passed | 0 | 4777 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed | 0 | 3450 ms | 1 |

## Dropped checks

None.

## Failures

None.
