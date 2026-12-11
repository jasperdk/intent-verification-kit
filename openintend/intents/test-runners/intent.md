# Test runners

## Intent

`ivk verify --results <path>` answers a project's canonical test checks from the reports its CI test run already wrote, so no test runs twice. `ivk verify <change>` and `archive` count the tests a check ran, so a check that selects no test fails instead of passing. Both work only for checks of the form `npx vitest run …` and only with the JSON report Vitest and Jest write. A project in another language can write Intent Verification Kit checks, but its CI runs every selected test twice, and its checks that select nothing pass with exit `0`, which is the weakness the `check-evidence` capability closed for Vitest.

Success is that a project using another test runner gets both: CI that answers its checks from the test reports it already writes, and a change run that fails a check selecting no test. A project using Vitest that changes nothing gets exactly what it gets today.

## Domain Context

- **Test runner:** the program a project runs its tests with, such as Vitest, Jest, pytest or Go's `go test`.
- **Test report:** a file a test runner writes that names each test, its file where known, and how it ended.
- **JUnit XML:** the test report format most test runners in most languages can write: `<testsuite>` elements holding one `<testcase>` per test, with a `<failure>`, `<error>` or `<skipped>` child when the test did not pass.
- **Test selection:** a check that Intent Verification Kit can read as a run of some tests of the suite, chosen by file, by name, or both. Today only `npx vitest run [filter…] [-t <pattern>]`.
- **Runner setting:** an entry in `openintend/config.yaml` that tells Intent Verification Kit how a test runner's selections are written: the words a selection starts with, how a name pattern is given and matched, and how to make the runner write a report.
- **Built-in runner:** Vitest, as `verify` reads it today; it needs no runner setting.
- **Unplaceable check:** a check that looks like a selection for a runner Intent Verification Kit knows but that it cannot read as one; `verify --results` fails it without running it.

## Outcomes

### Outcome: JUnit XML reports are read
`verify --results` reads JUnit XML reports as well as Vitest and Jest JSON reports, from a single file or from a folder that holds either or both, and answers test selections from them under the rules it applies today. *My call:* JUnit XML, because most test runners in most languages can write it.

### Outcome: A project can declare its own test runners
A project can add runner settings to `config.yaml`. A check that starts with the words of a runner setting is a test selection of that runner: its file filters and its name pattern are read as the setting says, and `verify --results` answers it from the reports. A check that starts with those words and cannot be read as a selection is unplaceable and fails, as a Vitest command that cannot be placed fails today. *My call:* runner settings are added to the built-in Vitest runner; they do not replace it.

### Outcome: A change run counts the tests of a declared runner's checks
In `verify <change>` and `archive`, a test selection of a declared runner is run with that runner's report added, as a Vitest selection is run with its JSON report today. The number of tests it ran is recorded, and a selection that exits `0` having run no test has the status `no tests` and does not pass. *My call:* this is part of the change, not only `verify --results`, because the `check-evidence` capability says a test selection that ran no test does not pass; a command `verify --results` reads as a selection is one `verify <change>` must count too.

### Outcome: The rules that make reuse safe stay
For every runner and every report format: a selection that selects no test fails, a test that appears in more than one report fails the run, a failed test or a file that failed to load anywhere in the reports fails the run, and a check that is not a test selection is run as written.

### Outcome: The README documents the formats and the setting
`README.md` describes the report formats `verify --results` reads, the runner setting with every field, and one worked example for a runner other than Vitest, from its `config.yaml` entry to the CI step. *My call:* the example uses pytest, which writes JUnit XML with an option of its own and needs no plugin.

## Constraints

### Constraint: A Vitest project without a setting is unaffected
A project whose `config.yaml` has no runner setting gets exactly today's results, output and exit codes from `verify`, `verify --results`, `verify <change>` and `archive`, for every check.

### Constraint: No check is passed by default
A declared runner never makes a check pass that was not answered from a report or run. A check that cannot be placed fails; a selection with a file filter whose report gives no file for its tests cannot be answered and fails, saying why.

### Constraint: A wrong runner setting is a broken project file
A runner setting Intent Verification Kit cannot use is reported as a broken project file (exit `2`) by the command that reads it, before any check runs.

### Constraint: Existing records stay valid
`verify.yaml` files, fidelity reports, canonical specs and ledger lines written before this change are read as before. A run does not record which runner a check belonged to.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`. XML is read with Node's own modules or a small reader in the source.

## Out of Scope

Running tests in parallel. Reports that do not name each test. Report formats other than JUnit XML and the Vitest/Jest JSON report, such as TAP or TRX. Matching a runner's own selection language beyond file filters and one name pattern, such as pytest's `-k` expressions with `and`/`or`/`not` or Go's per-level `-run` patterns: such a check is unplaceable. Checks that need a pipe or a second program to write their report, such as `go test` through `go-junit-report`. Changing this repository's own CI, which uses Vitest.

## Ethical Considerations

The people affected are owners and agents who read a green CI run or a passing change run as evidence that a check still holds. The harm to avoid is a weaker green: a check counted as answered because Intent Verification Kit read a runner's selection differently from how the runner would run it. That is why anything that cannot be read exactly fails instead of passing, why a failed test anywhere in the reports still fails the run whatever the selections say, and why a selection that selects nothing fails for every runner. Nobody is measured or named by this change.
