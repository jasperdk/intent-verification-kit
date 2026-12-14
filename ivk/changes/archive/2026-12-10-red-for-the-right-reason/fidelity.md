# Fidelity: red-for-the-right-reason

Verified: run 10 at 2026-12-10T07:48:18.450Z, 19 of 19 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| red-reasons | outcome | A command that could not run is not red | A command that could not run is an error, not red | passed | yes |  |  |
| red-reasons | outcome | A test selection is red only when a test failed | A test selection is red only when a test failed and every file loaded | passed | yes |  |  |
| red-reasons | outcome | The red run says why a check did not count | The red run records why a check did not count | passed | yes |  |  |
| red-reasons | outcome | The README says what counts as red | The README says what counts as red | passed | yes |  |  |
| red-reasons | criterion | A command that could not run is an error, not red | Exit 127, not found, Exit 126, not executable, The exit codes next to the limits are red, A command missing from the shell | passed | yes |  |  |
| red-reasons | scenario | Exit 127, not found | `npx vitest run tests/verify/red-reasons.test.ts -t "exit 127 is not red"` | passed | yes | new | run 1 |
| red-reasons | scenario | Exit 126, not executable | `npx vitest run tests/verify/red-reasons.test.ts -t "exit 126 is not red"` | passed | yes | new | run 1 |
| red-reasons | scenario | The exit codes next to the limits are red | `npx vitest run tests/verify/red-reasons.test.ts -t "exits next to 126 and 127 are red"` | passed | yes | baseline | baseline |
| red-reasons | scenario | A command missing from the shell | `npx vitest run tests/verify/red-reasons.test.ts -t "a missing program in the shell is not red"` | passed | yes | new | run 1 |
| red-reasons | criterion | A test selection is red only when a test failed and every file loaded | A failed test is red, A file that did not load, A failed test beside a file that did not load, A module pytest could not collect, A file with a message whose test failed, An unreadable report, Tests ran and none failed, A failed selection that ran no test | passed | yes |  |  |
| red-reasons | scenario | A failed test is red | `npx vitest run tests/verify/red-reasons.test.ts -t "a failed test is red"` | passed | yes | baseline | baseline |
| red-reasons | scenario | A file that did not load | `npx vitest run tests/verify/red-reasons.test.ts -t "a load failure is not red"` | passed | yes | new | run 1 |
| red-reasons | scenario | A failed test beside a file that did not load | `npx vitest run tests/verify/red-reasons.test.ts -t "a load failure beside a failed test is not red"` | passed | yes | new | run 1 |
| red-reasons | scenario | A module pytest could not collect | `npx vitest run tests/verify/red-reasons.test.ts -t "a pytest collection error is not red"` | passed | yes | new | run 6 |
| red-reasons | scenario | A file with a message whose test failed | `npx vitest run tests/verify/red-reasons.test.ts -t "a file message beside a failed test is red"` | passed | yes | baseline | baseline |
| red-reasons | scenario | An unreadable report | `npx vitest run tests/verify/red-reasons.test.ts -t "an unreadable report is not red"` | passed | yes | new | run 1 |
| red-reasons | scenario | Tests ran and none failed | `npx vitest run tests/verify/red-reasons.test.ts -t "no failed test is not red"` | passed | yes | new | run 1 |
| red-reasons | scenario | A failed selection that ran no test | `npx vitest run tests/verify/red-reasons.test.ts -t "a failed selection without tests is not red"` | passed | yes | new | run 1 |
| red-reasons | criterion | The red run records why a check did not count | The reasons are recorded, A reason where it does not belong, The Red column says error, An old red run | passed | yes |  |  |
| red-reasons | scenario | The reasons are recorded | `npx vitest run tests/verify/red-reasons.test.ts -t "not_red is recorded only for a new check that is not red"` | passed | yes | new | run 1 |
| red-reasons | scenario | A reason where it does not belong | `npx vitest run tests/verify/red-reasons.test.ts -t "not_red is refused outside a red run or with an unknown value"` | passed | yes | new | run 1 |
| red-reasons | scenario | The Red column says error | `npx vitest run tests/verify/red-reasons.test.ts -t "the red column says error"` | passed | yes | new | run 1 |
| red-reasons | scenario | An old red run | `npx vitest run tests/verify/red-reasons.test.ts -t "a red run without reasons is read as recorded"` | passed | yes | new | run 1 |
| red-reasons | criterion | The README says what counts as red | The README | passed | yes |  |  |
| red-reasons | scenario | The README | `npx vitest run tests/verify/red-reasons.test.ts -t "the README says what counts as red"` | passed | yes | new | run 1 |
| red-reasons | criterion | Passing runs are judged as before | A load failure in a passing run | passed | yes |  |  |
| red-reasons | scenario | A load failure in a passing run | `npx vitest run tests/verify/red-reasons.test.ts -t "a passing run is judged as before"` | passed | yes | baseline | baseline |
| red-reasons | constraint | Other commands are judged by their exit code | A command that could not run is an error, not red | passed | yes |  |  |
| red-reasons | constraint | Passing runs are unchanged | Passing runs are judged as before | passed | yes |  |  |
| red-reasons | constraint | An error is never read as red | A test selection is red only when a test failed and every file loaded | passed | yes |  |  |
| red-reasons | constraint | Existing records stay valid | The red run records why a check did not count | passed | yes |  |  |
| red-reasons | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | yes | baseline | baseline |
| red-reasons | assumption | A command that never started is not runnable |  |  | yes |  |  |
| red-reasons | assumption | A JUnit suite error is a load failure unless a test of its file ran |  |  | yes |  |  |
| red-reasons | assumption | A pytest collection error is a load failure |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing.

## Baselines

- red-reasons / scenario / The exit codes next to the limits are red: any failed check of this kind counts as red already; the check guards that the narrowing keeps it red
- red-reasons / scenario / A failed test is red: any failed check of this kind counts as red already; the check guards that the narrowing keeps it red
- red-reasons / scenario / A file with a message whose test failed: any failed check of this kind counts as red already; the check guards that the narrowing keeps it red
- red-reasons / scenario / A load failure in a passing run: a passing run judged these checks by status already; the check guards that the change keeps it so
- red-reasons / constraint / No new runtime dependency: the runtime dependencies are commander and yaml already; this change adds none

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verify/red-reasons.test.ts -t "exit 127 is not red"` | passed | 0 | 800 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "exit 126 is not red"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "exits next to 126 and 127 are red"` | passed | 0 | 717 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a missing program in the shell is not red"` | passed | 0 | 882 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a failed test is red"` | passed | 0 | 822 ms | 2 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a load failure is not red"` | passed | 0 | 798 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a load failure beside a failed test is not red"` | passed | 0 | 883 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a pytest collection error is not red"` | passed | 0 | 979 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a file message beside a failed test is red"` | passed | 0 | 746 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "an unreadable report is not red"` | passed | 0 | 750 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "no failed test is not red"` | passed | 0 | 766 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a failed selection without tests is not red"` | passed | 0 | 811 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "not_red is recorded only for a new check that is not red"` | passed | 0 | 859 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "not_red is refused outside a red run or with an unknown value"` | passed | 0 | 715 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "the red column says error"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a red run without reasons is read as recorded"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "the README says what counts as red"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/verify/red-reasons.test.ts -t "a passing run is judged as before"` | passed | 0 | 771 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 742 ms | 1 |

## Dropped checks

None.

## Failures

None.
