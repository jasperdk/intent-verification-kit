# Spec: test-runners

## Criteria

### Criterion: JUnit XML reports are read as test reports
Serves: JUnit XML reports are read
`openintend verify --results <path>` SHALL read a JUnit XML report, given as a file
or as `*.xml` files in a folder beside `*.json` reports, when a declared runner writes
JUnit, taking each `<testcase>` as a test with its name, its file and how it ended,
and SHALL treat a file it cannot read as JUnit XML as a broken report (exit `2`).

#### Scenario: A pytest report names each test, its file and its status
- GIVEN a report pytest writes with the `xunit1` family, holding a passed, a failed, a skipped test and a test with captured output
- WHEN it is read
- THEN each test has its file, its class, its name and passed, failed or skipped, and no file failed to load
- CHECK: `npx vitest run tests/verify/junit.test.ts -t "a pytest report"`

#### Scenario: Nested suites, errors and entities
- GIVEN suites nested in suites, a testcase with an `<error>`, a testcase with no file, and names with entities and character references
- WHEN the report is read
- THEN the error is a failed test, the file comes from the nearest suite that has one or is absent, the class is not part of the name, and the text is decoded
- CHECK: `npx vitest run tests/verify/junit.test.ts -t "an error is a failed test|the classname is never part of the name|comments, processing instructions"`

#### Scenario: A suite that failed to load
- GIVEN a suite with an `<error>` or `<failure>` of its own
- WHEN the report is read
- THEN it is a file that failed to load, with the first line of its message
- CHECK: `npx vitest run tests/verify/junit.test.ts -t "a suite with an error or failure of its own"`

#### Scenario: Text that is not a JUnit report
- GIVEN a DOCTYPE, an unclosed element, an unknown entity, another root, a testcase without a name, text after the root, an empty file or JSON
- WHEN it is read as JUnit XML
- THEN it is not a test report, and `verify --results` given such a file exits `2` naming it
- CHECK: `npx vitest run tests/verify/junit.test.ts -t "is not a test report"`
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a single .xml file is read as JUnit"`

#### Scenario: A folder of JSON and XML reports
- GIVEN a folder with a JSON report, a JUnit report and a text file
- WHEN it is read with a JUnit runner declared, and without one
- THEN the first reads both reports in name order and passes the text file over; the second reads only the JSON report
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a folder: "`

### Criterion: A declared runner's checks are test selections
Serves: A project can declare its own test runners
A check whose words start with the `prefix` of a runner declared in
`verify.test_runners` SHALL be read as a selection of that runner, its file filters
and at most one of its `name_option`s with a pattern, matched as its `name_match`
says, and `verify --results` SHALL answer it from the reports of the runner's
`report_format`; a check that has the runner's `name` as a word or starts with its
prefix and cannot be read SHALL be unplaceable and fail without being run.

#### Scenario: The setting is read after the built-in runner
- GIVEN a `config.yaml` with a pytest entry, and one with a mocha entry that sets every field
- WHEN the runners are read
- THEN they are the built-in Vitest runner followed by the declared one, with `name_option` `[]` and `name_match` `regex` by default
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "declared runners are read after the built-in one"`

#### Scenario: Selections of a declared runner
- GIVEN the commands `python -m pytest`, `python -m pytest tests/test_auth.py`, a quoted filter, and `npx mocha` with a `-g` or `--grep=` pattern
- WHEN they are placed
- THEN each is a selection with its filters and pattern, a substring pattern marked as such
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "is a selection of a declared runner|a declared name option is read|a long name option may be written with ="`

#### Scenario: Commands of a declared runner that cannot be read
- GIVEN pytest with `-k`, another option, a `::` node id, a `:line` filter, `pytest` without the prefix, a shell operator or a variable, and mocha with an expression, a second pattern, a short option with `=` or no pattern
- WHEN they are placed
- THEN each is unplaceable with its reason
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "is unplaceable"`

#### Scenario: A substring pattern and a test without a file
- GIVEN a substring pattern with a dot, and a test without a file
- WHEN they are matched
- THEN the name is matched case-insensitively and literally, never the file; a test without a file is selected only by a selection without filters
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "a substring pattern matches the name|a test without a file is selected only"`

#### Scenario: verify --results answers a pytest check from its JUnit report
- GIVEN a pytest setting, a canonical check `python -m pytest tests/test_auth.py`, a JUnit report and a Vitest JSON report
- WHEN `verify --results` runs, from the module and through the built binary
- THEN the check is answered and not run, and only the other check runs
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "verify --results answers a pytest selection|verify --results with a pytest setting, through the built binary"`

#### Scenario: Each selection is answered from its own runner's format
- GIVEN a Vitest JSON report and a pytest JUnit report whose file paths both hold `tests/`
- WHEN a pytest and a Vitest selection are answered
- THEN each sees only the tests of its own format
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a selection is answered only from reports in its"`

### Criterion: A change run counts a declared runner's tests
Serves: A change run counts the tests of a declared runner's checks
In `verify <change>` and `archive`, a selection of a declared runner SHALL be run with
the runner's `report` words added, `{file}` a path in a temporary folder outside the
project, and the tests it ran counted from that report; a selection that exits `0`
having run no test SHALL have the status `no tests` and not pass.

#### Scenario: A pytest selection with its report added
- GIVEN a pytest selection and a runner that writes a JUnit report of two passed tests and one skipped
- WHEN the change's checks run
- THEN the command run ends with `-o junit_family=xunit1 "--junitxml=<file>"` outside the project and the check passed with 2 tests
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection runs with its report added"`

#### Scenario: A selection that ran no test
- GIVEN a pytest selection that writes a report with no test that ran, and one that writes no report
- WHEN the change's checks run
- THEN the first is `no tests` with 0 tests; the second is judged by its exit code with no count
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection that ran no test"`

#### Scenario: verify and archive fail it
- GIVEN a change whose spec has a pytest selection and a pytest setting
- WHEN `verify <change>` runs with a runner that runs no test, then with one that runs three, then `archive --fresh` with one that runs none
- THEN the first fails naming `no tests`, the second passes recording 3 tests, and archive is refused naming `no tests`
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "verify <change> and archive read the setting"`

### Criterion: The safety rules hold for every runner and format
Serves: The rules that make reuse safe stay, No check is passed by default
For every runner and report format, a selection that selects no test SHALL fail, a
test in more than one report SHALL fail the run, a failed test or a file that failed
to load anywhere SHALL fail the run, a check that is not a selection SHALL be run as
written, and a selection with a file filter over reports that give no file for their
tests SHALL fail saying so.

#### Scenario: Failures, skips, load errors and duplicates in JUnit reports
- GIVEN JUnit reports with a failed test, a file of only skipped tests, a suite that failed to load and a test in two reports
- WHEN selections are answered and the run is judged
- THEN the selections fail naming the failed test, `selects no test of the suite` and the load error, the duplicate and every failure are listed
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "the safety rules hold for JUnit reports"`

#### Scenario: A file filter over tests without a file
- GIVEN a JUnit report in which one test has no file
- WHEN a selection with a file filter and one without are answered
- THEN the first fails with `the test reports give no file for their tests`, the second passes
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file"`

#### Scenario: An unplaceable pytest check and a failed test anywhere
- GIVEN a pytest check with `-k` and a report with a failed test no check selects
- WHEN `verify --results` runs
- THEN the check is not run and fails as unplaceable, the failed test is listed, and the run exits `1`; the other check still runs
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "verify --results fails a pytest command it cannot place"`

### Criterion: The README documents the formats and the setting
Serves: The README documents the formats and the setting
The user documentation SHALL describe the report formats `verify --results` reads,
every field of the runner setting, and a pytest example from its `config.yaml` entry
to the CI step.

#### Scenario: The documentation is read
- GIVEN the README and the user documentation beside it
- WHEN they are searched
- THEN they hold JUnit XML and the JSON report, `*.xml` and `*.json`, a row for each field, the pytest entry and the CI step
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "the documentation describes the report formats"`

## Constraint Checks

### Constraint: A Vitest project without a setting is unaffected
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "a project without a setting has only the built-in Vitest runner|the built-in runner is unchanged by declared ones|report words are added"`
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a Vitest project without a setting reads no .xml file"`
- CHECK: `npx vitest run tests/verify/selection.test.ts tests/verify/results.test.ts`
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a selection|verify records each check|archive refuses a change whose selection ran no test"`
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "results: "`

### Constraint: No check is passed by default
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "is unplaceable"`
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file|verify --results fails a pytest command it cannot place"`

### Constraint: A wrong runner setting is a broken project file
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "is a broken project file"`
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "a broken runner setting is exit 2 before any check runs"`
- CHECK: `npx vitest run tests/verify/runners.test.ts -t "validate reports a broken runner setting"`

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/verify/record.test.ts`
- CHECK: `npx vitest run tests/verify/test-runners.test.ts -t "verify <change> and archive read the setting"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"`

## Assumptions

### Assumption: A selection is answered only from reports of its runner's format
The intent has the reports answer every selection, but reports do not say which runner
wrote them, and file filters are matched as a part of a path. In a project with Vitest
and pytest tests both under `tests/`, `python -m pytest tests/` would otherwise be
answered by Vitest's tests, and pass when every pytest test was removed: the weaker
green the intent's ethical considerations name. So a Vitest selection is answered from
the JSON reports and a JUnit runner's selection from the XML reports. Failed tests,
load errors and duplicates still count across every report.

### Assumption: XML files are read only when a runner writes JUnit
The intent's first outcome reads JUnit XML; its first constraint gives a project
without a setting exactly today's results. A Vitest project that keeps a JUnit report
beside its JSON reports would otherwise see new duplicates or failures, and a single
`*.xml` file would change from "not a JSON test report" to read. Since only a JUnit
runner's selections are answered from XML (above), XML is read only when a declared
runner has `report_format: junit`.

### Assumption: A test without a file makes a filtered selection fail
The intent says a selection with a file filter whose report gives no file for its
tests fails, saying why. Reports do not say which tests a selection's runner wrote, so
a filtered selection fails with that message when any test (or failed suite) in the
reports of its format has no file, not only when all of them have none.

### Assumption: Short options with = are read only for Vitest
The design lets a name option be written `-k=x` only for a long option. Vitest reads
`-t=x` as `x`, and today's placement accepts it, so the built-in runner keeps it; for a
declared runner `-k=x` cannot be placed, since a runner built on argparse reads it as
`=x`.

### Assumption: Substring patterns with parentheses cannot be placed
The design makes a substring pattern with spaces, `and`, `or` or `not` unplaceable as
an expression of the runner's own language. Parentheses group such expressions (pytest's
`-k "test_(a)"` is an expression), so they cannot be placed either.

### Assumption: An entry with an unknown key is a broken project file
The design lists the fields and the errors; it does not name a misspelt key. A typo
such as `name_options` would silently drop the name option, and `namematch` would
match a substring pattern as a regular expression, which can select tests the runner
would not run. An unknown key is therefore a broken project file.

### Assumption: How the report words are quoted
The report words are added as the design says; `{file}` is replaced in its word and
the word is written in double quotes, as Vitest's `--outputFile.json` is today. Other
report words are written plain when they hold only plain characters and in single
quotes otherwise, so the runner receives them as written in `config.yaml`.
