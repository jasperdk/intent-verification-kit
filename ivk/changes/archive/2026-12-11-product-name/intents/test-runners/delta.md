# Delta: test-runners

## REPLACED Intent

`ivk verify --results <path>` answers a project's canonical test checks from the reports its CI test run already wrote, so no test runs twice. `ivk verify <change>` and `archive` count the tests a check ran, so a check that selects no test fails instead of passing. Both work only for checks of the form `npx vitest run …` and only with the JSON report Vitest and Jest write. A project in another language can write Intent Verification Kit checks, but its CI runs every selected test twice, and its checks that select nothing pass with exit `0`, which is the weakness the `check-evidence` capability closed for Vitest.

Success is that a project using another test runner gets both: CI that answers its checks from the test reports it already writes, and a change run that fails a check selecting no test. A project using Vitest that changes nothing gets exactly what it gets today.

## REPLACED Domain Context

- **Test runner:** the program a project runs its tests with, such as Vitest, Jest, pytest or Go's `go test`.
- **Test report:** a file a test runner writes that names each test, its file where known, and how it ended.
- **JUnit XML:** the test report format most test runners in most languages can write: `<testsuite>` elements holding one `<testcase>` per test, with a `<failure>`, `<error>` or `<skipped>` child when the test did not pass.
- **Test selection:** a check that Intent Verification Kit can read as a run of some tests of the suite, chosen by file, by name, or both. Today only `npx vitest run [filter…] [-t <pattern>]`.
- **Runner setting:** an entry in `openintend/config.yaml` that tells Intent Verification Kit how a test runner's selections are written: the words a selection starts with, how a name pattern is given and matched, and how to make the runner write a report.
- **Built-in runner:** Vitest, as `verify` reads it today; it needs no runner setting.
- **Unplaceable check:** a check that looks like a selection for a runner Intent Verification Kit knows but that it cannot read as one; `verify --results` fails it without running it.

## MODIFIED Constraints

### Constraint: A wrong runner setting is a broken project file
A runner setting Intent Verification Kit cannot use is reported as a broken project file (exit `2`) by the command that reads it, before any check runs.

## REPLACED Ethical Considerations

The people affected are owners and agents who read a green CI run or a passing change run as evidence that a check still holds. The harm to avoid is a weaker green: a check counted as answered because Intent Verification Kit read a runner's selection differently from how the runner would run it. That is why anything that cannot be read exactly fails instead of passing, why a failed test anywhere in the reports still fails the run whatever the selections say, and why a selection that selects nothing fails for every runner. Nobody is measured or named by this change.
