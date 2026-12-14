# Fidelity: check-evidence

Verified: run 2 at 2026-12-08T07:28:32.438Z, 21 of 21 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| check-evidence | outcome | A run records each check it ran | Each run records what every check did | passed | yes |  |
| check-evidence | outcome | A run records how many tests a check ran, where that can be known | A test selection's count is recorded, and only a selection's | passed | yes |  |
| check-evidence | outcome | A check that selects no test fails | A selection that ran no test fails | passed | yes |  |
| check-evidence | outcome | The owner sees removed items where they read the result | Removed items are rows of the report | passed | yes |  |
| check-evidence | outcome | The owner sees dropped and replaced checks | Dropped checks and lower counts are shown | passed | yes |  |
| check-evidence | outcome | The ledger counts what a change removed | The ledger counts removed items | passed | yes |  |
| check-evidence | outcome | Tools can read the same evidence | The JSON outputs carry the evidence | passed | yes |  |
| check-evidence | criterion | Each run records what every check did | A run with a selection and another check | passed | yes |  |
| check-evidence | scenario | A run with a selection and another check | `npx vitest run tests/verify/evidence.test.ts -t "verify records each check"` | passed | yes | new |
| check-evidence | criterion | A test selection's count is recorded, and only a selection's | Counting a selection, No report, A vitest command that is no selection | passed | yes |  |
| check-evidence | scenario | Counting a selection | `npx vitest run tests/verify/evidence.test.ts -t "a selection is run with the json reporter writing outside the project"` | passed | yes | new |
| check-evidence | scenario | No report | `npx vitest run tests/verify/evidence.test.ts -t "a selection without a readable report"` | passed | yes | new |
| check-evidence | scenario | A vitest command that is no selection | `npx vitest run tests/verify/evidence.test.ts -t "a command that mentions vitest but is no selection"` | passed | yes | new |
| check-evidence | criterion | A selection that ran no test fails | Status no tests, Verify and archive refuse it | passed | yes |  |
| check-evidence | scenario | Status no tests | `npx vitest run tests/verify/evidence.test.ts -t "a selection that ran no test has the status no tests"` | passed | yes | new |
| check-evidence | scenario | Verify and archive refuse it | `npx vitest run tests/verify/evidence.test.ts -t "verify fails a selection that ran no test\|archive refuses a change whose selection ran no test"` | passed | yes | new |
| check-evidence | criterion | Removed items are rows of the report | A removed criterion and scenario, A removed constraint check, Nothing removed | passed | yes |  |
| check-evidence | scenario | A removed criterion and scenario | `npx vitest run tests/verify/evidence.test.ts -t "the report has a row for every removed item"` | passed | yes | new |
| check-evidence | scenario | A removed constraint check | `npx vitest run tests/verify/evidence.test.ts -t "a removed constraint check is a removed item"` | passed | yes | new |
| check-evidence | scenario | Nothing removed | `npx vitest run tests/verify/evidence.test.ts -t "a report in which nothing was removed says so"` | passed | yes | new |
| check-evidence | criterion | Dropped checks and lower counts are shown | A replaced check, Fewer tests, Only runs with results count | passed | yes |  |
| check-evidence | scenario | A replaced check | `npx vitest run tests/verify/evidence.test.ts -t "the report lists a check an earlier run ran"` | passed | yes | new |
| check-evidence | scenario | Fewer tests | `npx vitest run tests/verify/evidence.test.ts -t "the report shows both numbers"` | passed | yes | new |
| check-evidence | scenario | Only runs with results count | `npx vitest run tests/verify/evidence.test.ts -t "dropped and fewer are read only from runs that recorded results"` | passed | yes | new |
| check-evidence | criterion | The ledger counts removed items | Archive and ledger, Key order | passed | yes |  |
| check-evidence | scenario | Archive and ledger | `npx vitest run tests/verify/evidence.test.ts -t "the ledger shows the removed count"` | passed | yes | new |
| check-evidence | scenario | Key order | `npx vitest run tests/verify/evidence.test.ts -t "an archive line with the removed key round-trips"` | passed | yes | new |
| check-evidence | criterion | The JSON outputs carry the evidence | Status and verify JSON | passed | yes |  |
| check-evidence | scenario | Status and verify JSON | `npx vitest run tests/verify/evidence.test.ts -t "status --json carries\|the report has a row for every removed item\|the report lists a check an earlier run ran"` | passed | yes | new |
| check-evidence | constraint | No new step for a person | `npx vitest run tests/verify/evidence.test.ts -t "a removed item asks nobody for an acceptance\|a high change whose only change is a removal"` | passed | yes | new |
| check-evidence | constraint | Only the no-tests rule changes what is accepted | A selection that ran no test fails | passed | yes |  |
| check-evidence | constraint | A check that is not a test selection behaves as before | A test selection's count is recorded, and only a selection's | passed | yes |  |
| check-evidence | constraint | The record holds no output of a check | Each run records what every check did | passed | yes |  |
| check-evidence | constraint | Existing records stay valid | `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed\|the ledger shows the removed count\|an archive line with the removed key round-trips"`, `npx vitest run tests/verify/record.test.ts`, `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"` | passed | yes | new |
| check-evidence | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/archive/verified.test.ts -t "a change without flow: 2 archives as before"` | passed | yes | new |
| check-evidence | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | yes | new |
| check-evidence | assumption | How tests are counted |  |  | yes |  |
| check-evidence | assumption | A report that cannot be read |  |  | yes |  |
| check-evidence | assumption | The run before |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verify/evidence.test.ts -t "verify records each check"` | passed | 0 | 1054 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection is run with the json reporter writing outside the project"` | passed | 0 | 946 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection without a readable report"` | passed | 0 | 1074 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a command that mentions vitest but is no selection"` | passed | 0 | 878 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection that ran no test has the status no tests"` | passed | 0 | 922 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "verify fails a selection that ran no test\|archive refuses a change whose selection ran no test"` | passed | 0 | 969 ms | 2 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report has a row for every removed item"` | passed | 0 | 1026 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a removed constraint check is a removed item"` | passed | 0 | 912 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a report in which nothing was removed says so"` | passed | 0 | 955 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report lists a check an earlier run ran"` | passed | 0 | 969 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report shows both numbers"` | passed | 0 | 931 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "dropped and fewer are read only from runs that recorded results"` | passed | 0 | 845 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the ledger shows the removed count"` | passed | 0 | 940 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "an archive line with the removed key round-trips"` | passed | 0 | 927 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "status --json carries\|the report has a row for every removed item\|the report lists a check an earlier run ran"` | passed | 0 | 1022 ms | 3 |
| `npx vitest run tests/verify/evidence.test.ts -t "a removed item asks nobody for an acceptance\|a high change whose only change is a removal"` | passed | 0 | 977 ms | 2 |
| `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed\|the ledger shows the removed count\|an archive line with the removed key round-trips"` | passed | 0 | 971 ms | 3 |
| `npx vitest run tests/verify/record.test.ts` | passed | 0 | 911 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"` | passed | 0 | 922 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a change without flow: 2 archives as before"` | passed | 0 | 937 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 907 ms | 1 |

## Dropped checks

None.

## Failures

None.
