# Fidelity: ci-tests-once

Verified: run 1 at 2026-12-07T11:59:08.333Z, 21 of 21 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| ci | outcome | No test runs twice in one CI run | CI runs each test once, A selection selects what Vitest would | passed | yes |
| ci | outcome | CI still fails when a canonical check would fail | A selection selects what Vitest would, A failing check fails the run and is named | passed | yes |
| ci | outcome | A check that selects no test fails CI | A selection that matches no test fails | passed | yes |
| ci | outcome | The time saved is visible | The documents say what CI runs | passed | yes |
| ci | criterion | CI runs each test once | The workflow runs each test in one place, A selection is answered and not run, A test in two reports fails the run | passed | yes |
| ci | scenario | The workflow runs each test in one place | `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | yes |
| ci | scenario | A selection is answered and not run | `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed | yes |
| ci | scenario | A test in two reports fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed | yes |
| ci | criterion | A selection selects what Vitest would | Commands are read as shell words, The selection agrees with Vitest | passed | yes |
| ci | scenario | Commands are read as shell words | `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed | yes |
| ci | scenario | The selection agrees with Vitest | `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed | yes |
| ci | criterion | A failing check fails the run and is named | A selected test failed, A selected file failed to load, An other check fails or times out, A failed test no check selects, The verify step runs after a failed suite | passed | yes |
| ci | scenario | A selected test failed | `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed | yes |
| ci | scenario | A selected file failed to load | `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed | yes |
| ci | scenario | An other check fails or times out | `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed | yes |
| ci | scenario | A failed test no check selects | `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed | yes |
| ci | scenario | The verify step runs after a failed suite | `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed | yes |
| ci | criterion | A selection that matches no test fails | A renamed test, Only skipped tests | passed | yes |
| ci | scenario | A renamed test | `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed | yes |
| ci | scenario | Only skipped tests | `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed | yes |
| ci | criterion | A check that cannot be placed fails | Unreadable vitest commands, An unplaceable check fails the run | passed | yes |
| ci | scenario | Unreadable vitest commands | `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed | yes |
| ci | scenario | An unplaceable check fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed | yes |
| ci | criterion | Pending capabilities stay pending | A pending selection | passed | yes |
| ci | scenario | A pending selection | `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed | yes |
| ci | criterion | Without the option verify is unchanged | Project and change verify as before, The option only without a change | passed | yes |
| ci | scenario | Project and change verify as before | `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed | yes |
| ci | scenario | The option only without a change | `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed | yes |
| ci | criterion | The local rule holds | The local configuration | passed | yes |
| ci | scenario | The local configuration | `npx vitest run tests/ci.test.ts -t "the local rule"` | passed | yes |
| ci | criterion | The documents say what CI runs | The documents, The time saved | passed | yes |
| ci | scenario | The documents | `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed | yes |
| ci | scenario | The time saved | `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed | yes |
| ci | constraint | The CLI behaves as before for its users | Without the option verify is unchanged | passed | yes |
| ci | constraint | Pending capabilities do not fail CI | Pending capabilities stay pending | passed | yes |
| ci | constraint | No check is skipped unseen | A check that cannot be placed fails | passed | yes |
| ci | constraint | The local rule is unchanged | The local rule holds | passed | yes |
| ci | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed | yes |
| ci | constraint | The documents say what CI does | The documents say what CI runs | passed | yes |
| ci | assumption | The invariant tests are run by their budget check, not by the suite step |  |  | yes |
| ci | assumption | The nested repository verify test is skipped in CI |  |  | yes |
| ci | assumption | Every failed test fails a run with --results |  |  | yes |

## Failures

None.
