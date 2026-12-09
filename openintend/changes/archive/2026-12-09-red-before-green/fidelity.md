# Fidelity: red-before-green

Verified: run 4 at 2026-12-09T14:53:31.457Z, 30 of 30 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| red-before-green | outcome | The agent can record a red run | A red run runs the new and baseline items and records what each did | passed | yes |  |  |
| red-before-green | outcome | A new check that passes before the code is a finding | A check that does not do what its class says is named | passed | yes |  |  |
| red-before-green | outcome | A bound change is not verified or archived without red | A bound change needs every new item seen red to verify, open the archive gate and archive | passed | yes |  |  |
| red-before-green | outcome | An edit after red takes the red away | Red is bound to the item's text and CHECK lines | passed | yes |  |  |
| red-before-green | outcome | status and loop name red as the step before the code | status and loop name the red run before the code | passed | yes |  |  |
| red-before-green | outcome | The owner reads red where they read the result | The fidelity report and the ledger show red | passed | yes |  |  |
| red-before-green | outcome | The guard table shows what the rule catches | The guard rows the rule stops are caught by the CLI | passed | yes |  |  |
| red-before-green | criterion | A red run runs the new and baseline items and records what each did | Every new item fails and every baseline passes, A red run writes no fidelity report, Wrong usage, Nothing to show red | passed | yes |  |  |
| red-before-green | scenario | Every new item fails and every baseline passes | `npx vitest run tests/verify/red.test.ts -t "a red run records each item"` | passed | yes | new | - |
| red-before-green | scenario | A red run writes no fidelity report | `npx vitest run tests/verify/red.test.ts -t "a red run writes no fidelity report"` | passed | yes | new | - |
| red-before-green | scenario | Wrong usage | `npx vitest run tests/verify/red.test.ts -t "red is wrong usage with list, results or no change"` | passed | yes | new | - |
| red-before-green | scenario | Nothing to show red | `npx vitest run tests/verify/red.test.ts -t "a red run with nothing to run records nothing"` | passed | yes | new | - |
| red-before-green | criterion | A check that does not do what its class says is named | A new check passes before the code, A timed-out check and a selection that ran no test are not red, A baseline that fails | passed | yes |  |  |
| red-before-green | scenario | A new check passes before the code | `npx vitest run tests/verify/red.test.ts -t "a new check that passes is a finding"` | passed | yes | new | - |
| red-before-green | scenario | A timed-out check and a selection that ran no test are not red | `npx vitest run tests/verify/red.test.ts -t "timed out and no tests are not red"` | passed | yes | new | - |
| red-before-green | scenario | A baseline that fails | `npx vitest run tests/verify/red.test.ts -t "a failing baseline is a finding"` | passed | yes | new | - |
| red-before-green | criterion | A bound change needs every new item seen red to verify, open the archive gate and archive | verify of a bound change without red, verify after red, The archive gate and archive, A bound change with red archives, new writes the mark, An unknown value, The mark is part of the approval | passed | yes |  |  |
| red-before-green | scenario | verify of a bound change without red | `npx vitest run tests/verify/red.test.ts -t "verify of a bound change without red exits 1"` | passed | yes | new | - |
| red-before-green | scenario | verify after red | `npx vitest run tests/verify/red.test.ts -t "verify after red passes"` | passed | yes | new | - |
| red-before-green | scenario | The archive gate and archive | `npx vitest run tests/verify/red.test.ts -t "archive gate and archive refuse without red"` | passed | yes | new | - |
| red-before-green | scenario | A bound change with red archives | `npx vitest run tests/verify/red.test.ts -t "a bound change with red archives"` | passed | yes | new | - |
| red-before-green | scenario | new writes the mark | `npx vitest run tests/commands/new.test.ts -t "new binds the change to red before green"` | passed | yes | new | - |
| red-before-green | scenario | An unknown value | `npx vitest run tests/commands/validate.test.ts -t "an unknown red value is an error"` | passed | yes | new | - |
| red-before-green | scenario | The mark is part of the approval | `npx vitest run tests/change/hashes.test.ts -t "the red mark is part of the approval"` | passed | yes | new | - |
| red-before-green | criterion | Red is bound to the item's text and CHECK lines | A command edited after red, A BASELINE line does not change the hash, A new item turned baseline after red | passed | yes |  |  |
| red-before-green | scenario | A command edited after red | `npx vitest run tests/verify/red.test.ts -t "an edit after red makes it stale"` | passed | yes | new | - |
| red-before-green | scenario | A BASELINE line does not change the hash | `npx vitest run tests/change/classes.test.ts -t "item hash leaves BASELINE lines out"` | passed | yes | new | - |
| red-before-green | scenario | A new item turned baseline after red | `npx vitest run tests/verify/red.test.ts -t "a new item turned baseline is counted"` | passed | yes | new | - |
| red-before-green | criterion | status and loop name the red run before the code | status and loop, instructions | passed | yes |  |  |
| red-before-green | scenario | status and loop | `npx vitest run tests/verify/red.test.ts -t "status and loop name the red run"` | passed | yes | new | - |
| red-before-green | scenario | instructions | `npx vitest run tests/commands/instructions.test.ts -t "spec and loop instructions name the red run"` | passed | yes | new | - |
| red-before-green | criterion | The fidelity report and the ledger show red | The Red column, The ledger, show and status | passed | yes |  |  |
| red-before-green | scenario | The Red column | `npx vitest run tests/verify/red.test.ts -t "fidelity shows the red column"` | passed | yes | new | - |
| red-before-green | scenario | The ledger | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed | yes | new | - |
| red-before-green | scenario | show and status | `npx vitest run tests/verify/red.test.ts -t "show and status carry red"` | passed | yes | new | - |
| red-before-green | criterion | The guard rows the rule stops are caught by the CLI | The table and the observed layers agree | passed | yes |  |  |
| red-before-green | scenario | The table and the observed layers agree | `npx vitest run tests/evals/guards.test.ts` | passed | yes | new | - |
| red-before-green | constraint | Regressions and baselines never need a failing run | `npx vitest run tests/verify/red.test.ts -t "regressions and baselines need no red"` | passed | yes | new | - |
| red-before-green | constraint | A red run is never a passing run | `npx vitest run tests/verify/red.test.ts -t "a red run is never the passing run"` | passed | yes | new | - |
| red-before-green | constraint | Unbound changes behave as before | `npx vitest run tests/verify/red.test.ts -t "an unbound change needs no red"` | passed | yes | new | - |
| red-before-green | constraint | The rule binds at every risk | `npx vitest run tests/verify/red.test.ts -t "the rule binds at every risk"` | passed | yes | new | - |
| red-before-green | constraint | Existing records stay valid | `npx vitest run tests/verify/red.test.ts -t "runs without kind read as before"`, `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed | yes | new | - |
| red-before-green | constraint | No new step for a person | `npx vitest run tests/verify/red.test.ts -t "red adds no owner step"` | passed | yes | new | - |
| red-before-green | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | yes | baseline | - |
| red-before-green | assumption | A red run needs a check to run |  |  | yes |  |  |
| red-before-green | assumption | Red runs are left out of the run counts |  |  | yes |  |  |
| red-before-green | assumption | A stale red is any red run that holds the item with another hash |  |  | yes |  |  |
| red-before-green | assumption | The next-step note names what to do with a stale red |  |  | yes |  |  |

## Baselines

- red-before-green / constraint / No new runtime dependency: the runtime dependencies were commander and yaml before this change; the check shows this change adds none

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verify/red.test.ts -t "a red run records each item"` | passed | 0 | 1826 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run writes no fidelity report"` | passed | 0 | 1200 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "red is wrong usage with list, results or no change"` | passed | 0 | 1556 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run with nothing to run records nothing"` | passed | 0 | 1692 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a new check that passes is a finding"` | passed | 0 | 1769 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "timed out and no tests are not red"` | passed | 0 | 1523 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a failing baseline is a finding"` | passed | 0 | 1186 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "verify of a bound change without red exits 1"` | passed | 0 | 1644 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "verify after red passes"` | passed | 0 | 1405 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "archive gate and archive refuse without red"` | passed | 0 | 1475 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a bound change with red archives"` | passed | 0 | 1424 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "new binds the change to red before green"` | passed | 0 | 3362 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "an unknown red value is an error"` | passed | 0 | 4143 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts -t "the red mark is part of the approval"` | passed | 0 | 3454 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "an edit after red makes it stale"` | passed | 0 | 3593 ms | 1 |
| `npx vitest run tests/change/classes.test.ts -t "item hash leaves BASELINE lines out"` | passed | 0 | 2689 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a new item turned baseline is counted"` | passed | 0 | 2626 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "status and loop name the red run"` | passed | 0 | 4777 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "spec and loop instructions name the red run"` | passed | 0 | 2382 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "fidelity shows the red column"` | passed | 0 | 2991 ms | 1 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed | 0 | 2758 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "show and status carry red"` | passed | 0 | 4599 ms | 1 |
| `npx vitest run tests/evals/guards.test.ts` | passed | 0 | 39316 ms | 23 |
| `npx vitest run tests/verify/red.test.ts -t "regressions and baselines need no red"` | passed | 0 | 2888 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run is never the passing run"` | passed | 0 | 3952 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "an unbound change needs no red"` | passed | 0 | 3194 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "the rule binds at every risk"` | passed | 0 | 2838 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "runs without kind read as before"` | passed | 0 | 2624 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "red adds no owner step"` | passed | 0 | 5346 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 2476 ms | 1 |

## Dropped checks

- `node -e "const d=Object.keys(require('./package.json').dependencies).sort().join(',');if(d!=='commander,yaml'){console.error(d);process.exit(1)}"`: last run in run 2, passed

## Failures

None.
