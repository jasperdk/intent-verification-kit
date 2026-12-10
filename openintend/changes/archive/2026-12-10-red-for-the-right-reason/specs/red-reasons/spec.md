# Spec: red-reasons

## Criteria

### Criterion: A command that could not run is an error, not red
Serves: A command that could not run is not red, Other commands are judged by their exit code
In a red run, a check of a new item that exits `126` or `127`, or that was never started, SHALL be an error and not red, and the red run SHALL name the item, the command, the reason and the last lines of the command's output. A check that is not a test selection and exits with any other code than `0`, `126` or `127` SHALL be red, as before.

#### Scenario: Exit 127, not found
- GIVEN a new item whose check exits 127
- WHEN the agent records a red run
- THEN the item is not red, the run exits 1 and names the item, the command, "not found or not executable" and the end of the output
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "exit 127 is not red"`

#### Scenario: Exit 126, not executable
- GIVEN a new item whose check exits 126
- WHEN the agent records a red run
- THEN the item is not red and the reason is "not found or not executable"
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "exit 126 is not red"`

#### Scenario: The exit codes next to the limits are red
- GIVEN new items whose checks exit 1, 125 and 128
- WHEN the agent records a red run
- THEN every one of them is red
- BASELINE: any failed check of this kind counts as red already; the check guards that the narrowing keeps it red
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "exits next to 126 and 127 are red"`

#### Scenario: A command missing from the shell
- GIVEN a new item whose check names a program that does not exist, run through the real shell
- WHEN the agent records a red run
- THEN the item is not red and the run names the reason and the shell's own message
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a missing program in the shell is not red"`

### Criterion: A test selection is red only when a test failed and every file loaded
Serves: A test selection is red only when a test failed, An error is never read as red
In a red run, a test selection SHALL be red only when its report lists at least one failed test and no file that failed to load. A file failed to load when none of its tests ran and the report marks it failed or gives a message. A selection whose report lists a load failure SHALL be an error naming the file and the first line of its message; one whose report cannot be read SHALL be an error saying so; one whose tests ran with none failing SHALL say that tests ran but none failed; one whose report lists no test that ran SHALL say it ran no test.

#### Scenario: A failed test is red
- GIVEN a new item whose selection's report lists a failed test
- WHEN the agent records a red run
- THEN the item is red
- BASELINE: any failed check of this kind counts as red already; the check guards that the narrowing keeps it red
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a failed test is red"`

#### Scenario: A file that did not load
- GIVEN a new item whose selection's report lists a test file that failed to load with "Cannot find module"
- WHEN the agent records a red run
- THEN the item is not red, and the run names the file, the first line of the message and the end of the output
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a load failure is not red"`

#### Scenario: A failed test beside a file that did not load
- GIVEN a selection whose report lists a failed test in one file and a load failure in another
- WHEN the agent records a red run
- THEN the item is not red, for the load failure
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a load failure beside a failed test is not red"`

#### Scenario: A module pytest could not collect
- GIVEN a new item whose pytest selection's report lists a collection error, alone or beside a failed test
- WHEN the agent records a red run
- THEN the item is not red, for the load failure, and the run names the file
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a pytest collection error is not red"`

#### Scenario: A file with a message whose test failed
- GIVEN a selection whose report lists a file with a message and a failed test in it, as Jest writes one
- WHEN the agent records a red run
- THEN the item is red
- BASELINE: any failed check of this kind counts as red already; the check guards that the narrowing keeps it red
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a file message beside a failed test is red"`

#### Scenario: An unreadable report
- GIVEN a selection that fails and leaves a report that is not JSON, or none
- WHEN the agent records a red run
- THEN the item is not red and the run says the report could not be read
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "an unreadable report is not red"`

#### Scenario: Tests ran and none failed
- GIVEN a selection that exits 1 though its report lists only passed tests
- WHEN the agent records a red run
- THEN the item is not red and the run says tests ran but none failed
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "no failed test is not red"`

#### Scenario: A failed selection that ran no test
- GIVEN a selection that exits 1 and whose report lists no test and no load failure
- WHEN the agent records a red run
- THEN the item is not red and the run says it ran no test
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a failed selection without tests is not red"`

### Criterion: The red run records why a check did not count
Serves: The red run says why a check did not count, Existing records stay valid
On a red run, each check under `results:` of `verify.yaml` that belongs to a new item and is not red SHALL carry `not_red:` with one of `passed`, `timed out`, `no tests`, `no failed test`, `not runnable`, `load failure`, `no report`; a red check and a check run only for a baseline SHALL carry none. `verify.yaml` SHALL be refused when `not_red` is on a run that is not a red run or has another value. The fidelity report's `Red` column SHALL say `error` for a new item whose failing checks all failed as errors, and `no red` as before for one never seen failing. A red run recorded without `not_red` SHALL be read as it was recorded.

#### Scenario: The reasons are recorded
- GIVEN a red run with a red check, a check that exits 127 and a baseline check
- WHEN `verify.yaml` is read
- THEN only the check that exited 127 has `not_red: not runnable`
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "not_red is recorded only for a new check that is not red"`

#### Scenario: A reason where it does not belong
- GIVEN a `verify.yaml` whose passing run, or whose red run with an unknown value, carries `not_red`
- WHEN any command reads it
- THEN the file is refused and the fault is named
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "not_red is refused outside a red run or with an unknown value"`

#### Scenario: The Red column says error
- GIVEN a new item whose only red run ended in a load failure and a new item whose check passed in it
- WHEN the fidelity report is written
- THEN the rows say `error` and `no red`, and the line under the table says what `error` means
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "the red column says error"`

#### Scenario: An old red run
- GIVEN a red run recorded before reasons existed, with a failed check and `red: true`
- WHEN the change is verified
- THEN the item counts as seen red
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a red run without reasons is read as recorded"`

### Criterion: The README says what counts as red
Serves: The README says what counts as red
The README and the `verify` page SHALL say what counts as red and what is an error, for a test selection and for any other command, that a command which is not a test selection is judged by its exit code alone, and that a red check is still only a failed test, not proof.

#### Scenario: The README
- GIVEN the README and `docs/commands/verify.md`
- WHEN they are read
- THEN both name the errors (not found or not executable, a load failure, an unreadable report) and say any other command is judged by its exit code
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "the README says what counts as red"`

### Criterion: Passing runs are judged as before
Serves: Passing runs are unchanged
A passing run SHALL give the same status, output and exit code for every check as before, and carry no `not_red`.

#### Scenario: A load failure in a passing run
- GIVEN a change whose selection fails with a load failure and a command that exits 127
- WHEN the agent runs verify
- THEN both are `failed` as before, the output is unchanged and no check carries `not_red`
- BASELINE: a passing run judged these checks by status already; the check guards that the change keeps it so
- CHECK: `npx vitest run tests/verify/red-reasons.test.ts -t "a passing run is judged as before"`

## Constraint Checks

### Constraint: No new runtime dependency
- BASELINE: the runtime dependencies are commander and yaml already; this change adds none
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`

## Assumptions

### Assumption: A command that never started is not runnable
The intent names exit codes `126` and `127`. A command the shell could not start at all ends `failed` without an exit code; it did not reach the behaviour either, and "an error is never read as red" decides it: it is `not runnable`.

### Assumption: A JUnit suite error is a load failure unless a test of its file ran
A JUnit report marks a suite that failed to load with an `error` or `failure` of its own. It is a load failure when no test of the same file ran; a suite without a file counts as a load failure, so that what cannot be placed is an error, not red.

### Assumption: A pytest collection error is a load failure
pytest reports a module it could not import or parse as a testcase with an `error` whose message is `collection failure`, not as a suite error. None of the module's tests ran, so it is a load failure. Any other `error` of a testcase, such as a fixture that raised, is in a module that loaded, so the test counts as failed.
