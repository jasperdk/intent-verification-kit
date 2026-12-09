# Fidelity: results-formats

Verified: run 2 at 2026-12-09T12:52:36.812Z, 30 of 30 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| test-runners | outcome | JUnit XML reports are read | JUnit XML reports are read as test reports | passed | yes |  |
| test-runners | outcome | A project can declare its own test runners | A declared runner's checks are test selections | passed | yes |  |
| test-runners | outcome | A change run counts the tests of a declared runner's checks | A change run counts a declared runner's tests | passed | yes |  |
| test-runners | outcome | The rules that make reuse safe stay | The safety rules hold for every runner and format | passed | yes |  |
| test-runners | outcome | The README documents the formats and the setting | The README documents the formats and the setting | passed | yes |  |
| test-runners | criterion | JUnit XML reports are read as test reports | A pytest report names each test, its file and its status, Nested suites, errors and entities, A suite that failed to load, Text that is not a JUnit report, A folder of JSON and XML reports | passed | yes |  |
| test-runners | scenario | A pytest report names each test, its file and its status | `npx vitest run tests/verify/junit.test.ts -t "a pytest report"` | passed | yes | new |
| test-runners | scenario | Nested suites, errors and entities | `npx vitest run tests/verify/junit.test.ts -t "an error is a failed test\|the classname is never part of the name\|comments, processing instructions"` | passed | yes | new |
| test-runners | scenario | A suite that failed to load | `npx vitest run tests/verify/junit.test.ts -t "a suite with an error or failure of its own"` | passed | yes | new |
| test-runners | scenario | Text that is not a JUnit report | `npx vitest run tests/verify/junit.test.ts -t "is not a test report"`, `npx vitest run tests/verify/test-runners.test.ts -t "a single .xml file is read as JUnit"` | passed | yes | new |
| test-runners | scenario | A folder of JSON and XML reports | `npx vitest run tests/verify/test-runners.test.ts -t "a folder: "` | passed | yes | new |
| test-runners | criterion | A declared runner's checks are test selections | The setting is read after the built-in runner, Selections of a declared runner, Commands of a declared runner that cannot be read, A substring pattern and a test without a file, verify --results answers a pytest check from its JUnit report, Each selection is answered from its own runner's format | passed | yes |  |
| test-runners | scenario | The setting is read after the built-in runner | `npx vitest run tests/verify/runners.test.ts -t "declared runners are read after the built-in one"` | passed | yes | new |
| test-runners | scenario | Selections of a declared runner | `npx vitest run tests/verify/runners.test.ts -t "is a selection of a declared runner\|a declared name option is read\|a long name option may be written with ="` | passed | yes | new |
| test-runners | scenario | Commands of a declared runner that cannot be read | `npx vitest run tests/verify/runners.test.ts -t "is unplaceable"` | passed | yes | new |
| test-runners | scenario | A substring pattern and a test without a file | `npx vitest run tests/verify/runners.test.ts -t "a substring pattern matches the name\|a test without a file is selected only"` | passed | yes | new |
| test-runners | scenario | verify --results answers a pytest check from its JUnit report | `npx vitest run tests/verify/test-runners.test.ts -t "verify --results answers a pytest selection\|verify --results with a pytest setting, through the built binary"` | passed | yes | new |
| test-runners | scenario | Each selection is answered from its own runner's format | `npx vitest run tests/verify/test-runners.test.ts -t "a selection is answered only from reports in its"` | passed | yes | new |
| test-runners | criterion | A change run counts a declared runner's tests | A pytest selection with its report added, A selection that ran no test, verify and archive fail it | passed | yes |  |
| test-runners | scenario | A pytest selection with its report added | `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection runs with its report added"` | passed | yes | new |
| test-runners | scenario | A selection that ran no test | `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection that ran no test"` | passed | yes | new |
| test-runners | scenario | verify and archive fail it | `npx vitest run tests/verify/test-runners.test.ts -t "verify <change> and archive read the setting"` | passed | yes | new |
| test-runners | criterion | The safety rules hold for every runner and format | Failures, skips, load errors and duplicates in JUnit reports, A file filter over tests without a file, An unplaceable pytest check and a failed test anywhere | passed | yes |  |
| test-runners | scenario | Failures, skips, load errors and duplicates in JUnit reports | `npx vitest run tests/verify/test-runners.test.ts -t "the safety rules hold for JUnit reports"` | passed | yes | new |
| test-runners | scenario | A file filter over tests without a file | `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file"` | passed | yes | new |
| test-runners | scenario | An unplaceable pytest check and a failed test anywhere | `npx vitest run tests/verify/test-runners.test.ts -t "verify --results fails a pytest command it cannot place"` | passed | yes | new |
| test-runners | criterion | The README documents the formats and the setting | The documentation is read | passed | yes |  |
| test-runners | scenario | The documentation is read | `npx vitest run tests/verify/test-runners.test.ts -t "the documentation describes the report formats"` | passed | yes | new |
| test-runners | constraint | A Vitest project without a setting is unaffected | `npx vitest run tests/verify/runners.test.ts -t "a project without a setting has only the built-in Vitest runner\|the built-in runner is unchanged by declared ones\|report words are added"`, `npx vitest run tests/verify/test-runners.test.ts -t "a Vitest project without a setting reads no .xml file"`, `npx vitest run tests/verify/selection.test.ts tests/verify/results.test.ts`, `npx vitest run tests/verify/evidence.test.ts -t "a selection\|verify records each check\|archive refuses a change whose selection ran no test"`, `npx vitest run tests/commands/verify.test.ts -t "results: "` | passed | yes | new |
| test-runners | constraint | No check is passed by default | The safety rules hold for every runner and format, `npx vitest run tests/verify/runners.test.ts -t "is unplaceable"`, `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file\|verify --results fails a pytest command it cannot place"` | passed | yes | new |
| test-runners | constraint | A wrong runner setting is a broken project file | `npx vitest run tests/verify/runners.test.ts -t "is a broken project file"`, `npx vitest run tests/verify/test-runners.test.ts -t "a broken runner setting is exit 2 before any check runs"`, `npx vitest run tests/verify/runners.test.ts -t "validate reports a broken runner setting"` | passed | yes | new |
| test-runners | constraint | Existing records stay valid | `npx vitest run tests/verify/record.test.ts`, `npx vitest run tests/verify/test-runners.test.ts -t "verify <change> and archive read the setting"` | passed | yes | new |
| test-runners | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | yes | new |
| test-runners | assumption | A selection is answered only from reports of its runner's format |  |  | yes |  |
| test-runners | assumption | XML files are read only when a runner writes JUnit |  |  | yes |  |
| test-runners | assumption | A test without a file makes a filtered selection fail |  |  | yes |  |
| test-runners | assumption | Short options with = are read only for Vitest |  |  | yes |  |
| test-runners | assumption | Substring patterns with parentheses cannot be placed |  |  | yes |  |
| test-runners | assumption | An entry with an unknown key is a broken project file |  |  | yes |  |
| test-runners | assumption | How the report words are quoted |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verify/junit.test.ts -t "a pytest report"` | passed | 0 | 1026 ms | 1 |
| `npx vitest run tests/verify/junit.test.ts -t "an error is a failed test\|the classname is never part of the name\|comments, processing instructions"` | passed | 0 | 1136 ms | 3 |
| `npx vitest run tests/verify/junit.test.ts -t "a suite with an error or failure of its own"` | passed | 0 | 842 ms | 1 |
| `npx vitest run tests/verify/junit.test.ts -t "is not a test report"` | passed | 0 | 1202 ms | 11 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a single .xml file is read as JUnit"` | passed | 0 | 1358 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a folder: "` | passed | 0 | 1271 ms | 1 |
| `npx vitest run tests/verify/runners.test.ts -t "declared runners are read after the built-in one"` | passed | 0 | 1373 ms | 1 |
| `npx vitest run tests/verify/runners.test.ts -t "is a selection of a declared runner\|a declared name option is read\|a long name option may be written with ="` | passed | 0 | 1134 ms | 5 |
| `npx vitest run tests/verify/runners.test.ts -t "is unplaceable"` | passed | 0 | 1505 ms | 14 |
| `npx vitest run tests/verify/runners.test.ts -t "a substring pattern matches the name\|a test without a file is selected only"` | passed | 0 | 1122 ms | 2 |
| `npx vitest run tests/verify/test-runners.test.ts -t "verify --results answers a pytest selection\|verify --results with a pytest setting, through the built binary"` | passed | 0 | 2675 ms | 2 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a selection is answered only from reports in its"` | passed | 0 | 1836 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection runs with its report added"` | passed | 0 | 1751 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection that ran no test"` | passed | 0 | 1550 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "verify <change> and archive read the setting"` | passed | 0 | 1863 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "the safety rules hold for JUnit reports"` | passed | 0 | 1178 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file"` | passed | 0 | 1274 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "verify --results fails a pytest command it cannot place"` | passed | 0 | 1197 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "the documentation describes the report formats"` | passed | 0 | 1096 ms | 1 |
| `npx vitest run tests/verify/runners.test.ts -t "a project without a setting has only the built-in Vitest runner\|the built-in runner is unchanged by declared ones\|report words are added"` | passed | 0 | 988 ms | 3 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a Vitest project without a setting reads no .xml file"` | passed | 0 | 936 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts tests/verify/results.test.ts` | passed | 0 | 6830 ms | 48 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection\|verify records each check\|archive refuses a change whose selection ran no test"` | passed | 0 | 1239 ms | 6 |
| `npx vitest run tests/commands/verify.test.ts -t "results: "` | passed | 0 | 1615 ms | 12 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file\|verify --results fails a pytest command it cannot place"` | passed | 0 | 1157 ms | 2 |
| `npx vitest run tests/verify/runners.test.ts -t "is a broken project file"` | passed | 0 | 1175 ms | 17 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a broken runner setting is exit 2 before any check runs"` | passed | 0 | 1155 ms | 1 |
| `npx vitest run tests/verify/runners.test.ts -t "validate reports a broken runner setting"` | passed | 0 | 1136 ms | 1 |
| `npx vitest run tests/verify/record.test.ts` | passed | 0 | 1274 ms | 8 |
| `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 1214 ms | 1 |

## Dropped checks

None.

## Failures

None.
