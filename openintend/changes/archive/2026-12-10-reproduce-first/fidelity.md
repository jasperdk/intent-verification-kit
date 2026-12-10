# Fidelity: reproduce-first

Verified: run 6 at 2026-12-10T19:31:47.450Z, 42 of 42 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| red-before-green | outcome | The agent can record a red run | A red run runs the new and baseline items and records what each did | passed |  |  |  |
| red-before-green | outcome | A new check that passes before the code is a finding | A check that does not do what its class says is named | passed |  |  |  |
| red-before-green | outcome | A bound change is not verified or archived without red | A bound change needs every new item seen red to verify, open the archive gate and archive | passed |  |  |  |
| red-before-green | outcome | An edit after red takes the red away | Red is bound to the item's text and CHECK lines | passed |  |  |  |
| red-before-green | outcome | status and loop name red as the step before the code | status and loop name the red run before the code | passed |  |  |  |
| red-before-green | outcome | The owner reads red where they read the result | The fidelity report and the ledger show red | passed |  |  |  |
| red-before-green | outcome | The guard table shows what the rule catches | The guard rows the rule stops are caught by the CLI | passed |  |  |  |
| red-before-green | outcome | A correcting change shows the fault | A correcting change needs one new item seen red | passed | yes |  |  |
| red-before-green | outcome | A correction that only removes needs no reproduction | A correction that only removes passes without a reproduction | passed | yes |  |  |
| red-before-green | outcome | The agent starts with the reproduction | The next step of a correcting change is the reproduction | passed | yes |  |  |
| red-before-green | criterion | A red run runs the new and baseline items and records what each did | Every new item fails and every baseline passes, A red run writes no fidelity report, Wrong usage, Nothing to show red | passed |  |  |  |
| red-before-green | scenario | Every new item fails and every baseline passes | `npx vitest run tests/verify/red.test.ts -t "a red run records each item"` | passed |  | regression | regression |
| red-before-green | scenario | A red run writes no fidelity report | `npx vitest run tests/verify/red.test.ts -t "a red run writes no fidelity report"` | passed |  | regression | regression |
| red-before-green | scenario | Wrong usage | `npx vitest run tests/verify/red.test.ts -t "red is wrong usage with list, results or no change"` | passed |  | regression | regression |
| red-before-green | scenario | Nothing to show red | `npx vitest run tests/verify/red.test.ts -t "a red run with nothing to run records nothing"` | passed |  | regression | regression |
| red-before-green | criterion | A check that does not do what its class says is named | A new check passes before the code, A timed-out check and a selection that ran no test are not red, A baseline that fails | passed |  |  |  |
| red-before-green | scenario | A new check passes before the code | `npx vitest run tests/verify/red.test.ts -t "a new check that passes is a finding"` | passed |  | regression | regression |
| red-before-green | scenario | A timed-out check and a selection that ran no test are not red | `npx vitest run tests/verify/red.test.ts -t "timed out and no tests are not red"` | passed |  | regression | regression |
| red-before-green | scenario | A baseline that fails | `npx vitest run tests/verify/red.test.ts -t "a failing baseline is a finding"` | passed |  | regression | regression |
| red-before-green | criterion | A bound change needs every new item seen red to verify, open the archive gate and archive | verify of a bound change without red, verify after red, The archive gate and archive, A bound change with red archives, new writes the mark, An unknown value, The mark is part of the approval | passed |  |  |  |
| red-before-green | scenario | verify of a bound change without red | `npx vitest run tests/verify/red.test.ts -t "verify of a bound change without red exits 1"` | passed |  | regression | regression |
| red-before-green | scenario | verify after red | `npx vitest run tests/verify/red.test.ts -t "verify after red passes"` | passed |  | regression | regression |
| red-before-green | scenario | The archive gate and archive | `npx vitest run tests/verify/red.test.ts -t "archive gate and archive refuse without red"` | passed |  | regression | regression |
| red-before-green | scenario | A bound change with red archives | `npx vitest run tests/verify/red.test.ts -t "a bound change with red archives"` | passed |  | regression | regression |
| red-before-green | scenario | new writes the mark | `npx vitest run tests/commands/new.test.ts -t "new binds the change to red before green"` | passed |  | regression | regression |
| red-before-green | scenario | An unknown value | `npx vitest run tests/commands/validate.test.ts -t "an unknown red value is an error"` | passed |  | regression | regression |
| red-before-green | scenario | The mark is part of the approval | `npx vitest run tests/change/hashes.test.ts -t "the red mark is part of the approval"` | passed |  | regression | regression |
| red-before-green | criterion | Red is bound to the item's text and CHECK lines | A command edited after red, A BASELINE line does not change the hash, A new item turned baseline after red | passed |  |  |  |
| red-before-green | scenario | A command edited after red | `npx vitest run tests/verify/red.test.ts -t "an edit after red makes it stale"` | passed |  | regression | regression |
| red-before-green | scenario | A BASELINE line does not change the hash | `npx vitest run tests/change/classes.test.ts -t "item hash leaves BASELINE lines out"` | passed |  | regression | regression |
| red-before-green | scenario | A new item turned baseline after red | `npx vitest run tests/verify/red.test.ts -t "a new item turned baseline is counted"` | passed |  | regression | regression |
| red-before-green | criterion | status and loop name the red run before the code | status and loop, instructions | passed |  |  |  |
| red-before-green | scenario | status and loop | `npx vitest run tests/verify/red.test.ts -t "status and loop name the red run"` | passed |  | regression | regression |
| red-before-green | scenario | instructions | `npx vitest run tests/commands/instructions.test.ts -t "spec and loop instructions name the red run"` | passed |  | regression | regression |
| red-before-green | criterion | The fidelity report and the ledger show red | The Red column, The ledger, show and status | passed |  |  |  |
| red-before-green | scenario | The Red column | `npx vitest run tests/verify/red.test.ts -t "fidelity shows the red column"` | passed |  | regression | regression |
| red-before-green | scenario | The ledger | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed |  | regression | regression |
| red-before-green | scenario | show and status | `npx vitest run tests/verify/red.test.ts -t "show and status carry red"` | passed |  | regression | regression |
| red-before-green | criterion | The guard rows the rule stops are caught by the CLI | The table and the observed layers agree | passed |  |  |  |
| red-before-green | scenario | The table and the observed layers agree | `npx vitest run tests/evals/guards.test.ts` | passed |  | regression | regression |
| red-before-green | criterion | A correcting change needs one new item seen red | Only baselines, A new item with nothing to run, One new item seen red, A new item still waiting for red, Where the reproduction stands, in JSON | passed | yes |  |  |
| red-before-green | scenario | Only baselines | `npx vitest run tests/verify/reproduction.test.ts -t "a correction with only baselines is refused"` | passed | yes | new | run 1, replayed |
| red-before-green | scenario | A new item with nothing to run | `npx vitest run tests/verify/reproduction.test.ts -t "an item without a command is no reproduction"` | passed | yes | new | run 1, replayed |
| red-before-green | scenario | One new item seen red | `npx vitest run tests/verify/reproduction.test.ts -t "a correction with a reproduction archives"` | passed | yes | baseline | baseline |
| red-before-green | scenario | A new item still waiting for red | `npx vitest run tests/verify/reproduction.test.ts -t "a missing red is named once"` | passed | yes | baseline | baseline |
| red-before-green | scenario | Where the reproduction stands, in JSON | `npx vitest run tests/verify/reproduction.test.ts -t "json says where the reproduction stands"` | passed | yes | new | run 1, replayed |
| red-before-green | criterion | A correction that only removes passes without a reproduction | One scenario of a criterion is dropped, A constraint is dropped with its check, Something is removed and something else changed | passed | yes |  |  |
| red-before-green | scenario | One scenario of a criterion is dropped | `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only removes archives"` | passed | yes | new | run 1, replayed |
| red-before-green | scenario | A constraint is dropped with its check | `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only drops a constraint archives"` | passed | yes | new | run 1, replayed |
| red-before-green | scenario | Something is removed and something else changed | `npx vitest run tests/verify/reproduction.test.ts -t "a removal beside another change needs a reproduction"` | passed | yes | new | run 1, replayed |
| red-before-green | criterion | The next step of a correcting change is the reproduction | Before the spec, with only baselines and with nothing to run, The spec instructions | passed | yes |  |  |
| red-before-green | scenario | Before the spec, with only baselines and with nothing to run | `npx vitest run tests/verify/reproduction.test.ts -t "status and loop name the reproduction first"` | passed | yes | new | run 1, replayed |
| red-before-green | scenario | The spec instructions | `npx vitest run tests/commands/instructions.test.ts -t "spec instructions start a correction with the reproduction"` | passed | yes | new | run 1, replayed |
| red-before-green | constraint | Regressions and baselines never need a failing run | `npx vitest run tests/verify/red.test.ts -t "regressions and baselines need no red"` | passed |  | regression | regression |
| red-before-green | constraint | A red run is never a passing run | `npx vitest run tests/verify/red.test.ts -t "a red run is never the passing run"` | passed |  | regression | regression |
| red-before-green | constraint | Unbound changes behave as before | `npx vitest run tests/verify/red.test.ts -t "an unbound change needs no red"` | passed |  | regression | regression |
| red-before-green | constraint | The rule binds at every risk | `npx vitest run tests/verify/red.test.ts -t "the rule binds at every risk"` | passed |  | regression | regression |
| red-before-green | constraint | Existing records stay valid | `npx vitest run tests/verify/red.test.ts -t "runs without kind read as before"`, `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed |  | regression | regression |
| red-before-green | constraint | No new step for a person | `npx vitest run tests/verify/red.test.ts -t "red adds no owner step"` | passed |  | regression | regression |
| red-before-green | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| red-before-green | constraint | Only bound correcting changes are asked for a reproduction | `npx vitest run tests/verify/reproduction.test.ts -t "no reproduction is asked without corrects or the red mark"` | passed | yes | baseline | baseline |
| red-before-green | constraint | A correction of the spec alone is bound too | `npx vitest run tests/verify/reproduction.test.ts -t "a correction of the spec alone needs a reproduction"` | passed | yes | new | run 1, replayed |
| red-before-green | assumption | A red run needs a check to run |  |  |  |  |  |
| red-before-green | assumption | Red runs are left out of the run counts |  |  |  |  |  |
| red-before-green | assumption | A stale red is any red run that holds the item with another hash |  |  |  |  |  |
| red-before-green | assumption | The next-step note names what to do with a stale red |  |  |  |  |  |
| red-before-green | assumption | One reproduction is enough for several corrected changes |  |  | yes |  |  |
| red-before-green | assumption | A complete intent.md adds or modifies every outcome and constraint in it |  |  | yes |  |  |
| red-before-green | assumption | A fault no command can show goes to the owner |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- red-before-green / scenario / One new item seen red: red before green already lets a change archive once its new items were seen red; the check shows the new refusal does not reach it
- red-before-green / scenario / A new item still waiting for red: red before green already names a new item without red; the check shows the two refusals never appear together
- red-before-green / constraint / Only bound correcting changes are asked for a reproduction: no change is asked for a reproduction before this one; the check shows that the others still are not

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verify/red.test.ts -t "a red run records each item"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run writes no fidelity report"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "red is wrong usage with list, results or no change"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run with nothing to run records nothing"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a new check that passes is a finding"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "timed out and no tests are not red"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a failing baseline is a finding"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "verify of a bound change without red exits 1"` | passed | 0 | 658 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "verify after red passes"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "archive gate and archive refuse without red"` | passed | 0 | 821 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a bound change with red archives"` | passed | 0 | 838 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "new binds the change to red before green"` | passed | 0 | 612 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "an unknown red value is an error"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts -t "the red mark is part of the approval"` | passed | 0 | 597 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "an edit after red makes it stale"` | passed | 0 | 829 ms | 1 |
| `npx vitest run tests/change/classes.test.ts -t "item hash leaves BASELINE lines out"` | passed | 0 | 602 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a new item turned baseline is counted"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "status and loop name the red run"` | passed | 0 | 1201 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "spec and loop instructions name the red run"` | passed | 0 | 609 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "fidelity shows the red column"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed | 0 | 605 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "show and status carry red"` | passed | 0 | 1176 ms | 1 |
| `npx vitest run tests/evals/guards.test.ts` | passed | 0 | 17348 ms | 24 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction with only baselines is refused"` | passed | 0 | 996 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "an item without a command is no reproduction"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction with a reproduction archives"` | passed | 0 | 1051 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a missing red is named once"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "json says where the reproduction stands"` | passed | 0 | 1382 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only removes archives"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only drops a constraint archives"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a removal beside another change needs a reproduction"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "status and loop name the reproduction first"` | passed | 0 | 1770 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "spec instructions start a correction with the reproduction"` | passed | 0 | 609 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "regressions and baselines need no red"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run is never the passing run"` | passed | 0 | 1130 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "an unbound change needs no red"` | passed | 0 | 949 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "the rule binds at every risk"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "runs without kind read as before"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "red adds no owner step"` | passed | 0 | 1512 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "no reproduction is asked without corrects or the red mark"` | passed | 0 | 1256 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction of the spec alone needs a reproduction"` | passed | 0 | 846 ms | 1 |

## Dropped checks

None.

## Failures

None.
