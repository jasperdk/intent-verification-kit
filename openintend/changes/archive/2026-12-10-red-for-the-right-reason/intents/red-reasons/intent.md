# Red reasons

## Intent

The `red-before-green` capability makes a new item's checks be seen failing before the code exists, and counts any check that ended `failed` as red. That is too coarse. A command that was not found, a test file with a syntax error or an import of a module that does not exist yet all end `failed`, and none of them shows that the check tests the behaviour. Test-first practice asks for a test that fails for the right reason: an assertion about the behaviour, not a crash before any assertion ran.

Success is that a red run counts a check as red only when it failed for a reason that could be the missing behaviour, that a check which could not run is named in the red run with the end of its output and the reason, and that the owner can tell from the red run why a check did not count. It uses only what `verify` already learns from a check: its exit code, whether it was stopped, and, for a test selection, the test report `verify` already writes. Nothing here asks a person for anything new, and no check has to write anything it does not write today.

## Domain Context

- **Red run, red, seen red:** as the `red-before-green` capability defines them.
- **Test selection:** a check `verify` runs with a test report added and whose tests it counts (today `npx vitest run …`; with `results-formats`, also a selection of a declared runner).
- **Error:** a check of a new item that ended `failed` in a red run for a reason that shows the check did not reach the behaviour: the command could not be run, or its tests could not be loaded. An error is not red.
- **Failed test:** a test a test selection's report lists as failed.
- **Load failure:** a test file a test selection's report lists as having failed before its tests ran, such as a syntax error or a missing import.

## Outcomes

### Outcome: A command that could not run is not red
In a red run, a check that exits `126` (found but not executable) or `127` (not found) is an error, not red. The red run names the item, the command and the reason, with the end of the command's output.

### Outcome: A test selection is red only when a test failed
In a red run, a test selection is red only when its report lists at least one failed test and no load failure. A selection whose report lists a load failure, whose report cannot be read, or whose tests ran without any failing, is an error, and the red run names the file that did not load, or says the report could not be read.

### Outcome: The red run says why a check did not count
For each check of a new item that is not red, the red run's output and its record in `verify.yaml` say why, in one of a fixed set of reasons: passed, timed out, ran no test, tests ran but none failed, not found or not executable, a test file did not load, the report could not be read. The fidelity report's `Red` column shows `error` for an item whose only failures were errors, and `no red` as before for one that was never seen failing.

### Outcome: The README says what counts as red
The README's description of red runs lists what counts as red and what is an error, for a test selection and for any other command, and says that a command which is not a test selection is still judged by its exit code alone.

## Constraints

### Constraint: Other commands are judged by their exit code
A check that is not a test selection and exits with a code other than `0`, `126` or `127` is red, as under `red-before-green`. No check has to write a report or set anything for the CLI.

### Constraint: Passing runs are unchanged
Only red runs are judged differently. A passing run (`verify <change>`, `verify`, `verify --results`, `archive`) gives the same statuses, output and exit codes as before for every check.

### Constraint: An error is never read as red
Whatever `verify` cannot classify, such as a report it cannot read, is an error and does not count as red. Nothing makes a check red by default.

### Constraint: Existing records stay valid
`verify.yaml` files, fidelity reports and ledger lines written before this change are read as before. A red-run record without a reason is read as it was recorded.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

A report a check writes for the CLI (the `OPENINTEND_REPORT` file proposed in #215) and a project setting that requires one. Telling an assertion failure from a crash inside a test that did load and run: a test the report lists as failed is red, whatever made it fail. Reading a test runner's console output, JUnit or TAP beyond what `verify` already reads. Mapping tests to scenario names. Changing what `red-before-green` requires; this only narrows what counts as red.

## Ethical Considerations

The people affected are owners who read "seen red" as evidence that a check tests the new behaviour. The harm this reduces is a red that is a crash: a check that never reached the behaviour, counted as having shown it missing. The harm to avoid is the opposite claim: a red that this capability counts is still only a failed test, which can fail for a reason other than the missing behaviour, and the README must say so instead of calling it proof. Nobody is measured or named by this change.
