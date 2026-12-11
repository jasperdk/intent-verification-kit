# Spec: check-evidence

## Criteria

### Criterion: Each run records what every check did
Serves: A run records each check it ran, The record holds no output of a check
Every run that `verify <change>` or `archive` records SHALL hold, under `results:`, one
entry per distinct check with its `command`, `status`, `exit_code`, `duration_ms` and
`tests`, and nothing a check printed.

#### Scenario: A run with a selection and another check
- GIVEN a change whose spec has a test selection and another command
- WHEN `verify` runs them
- THEN `verify.yaml` holds both results with every key, the report shows them in a table, and no output is recorded
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "verify records each check"`

### Criterion: A test selection's count is recorded, and only a selection's
Serves: A run records how many tests a check ran, where that can be known, A check that is not a test selection behaves as before
A check that Intent Verification Kit reads as a test selection SHALL be run with Vitest's json
reporter writing outside the project, and its result SHALL hold the number of tests
that ran. Any other check, and a selection whose report cannot be read, SHALL record
`tests: null`.

#### Scenario: Counting a selection
- GIVEN a selection and a plain command
- WHEN they are run
- THEN the selection is run with the json reporter writing to a temporary folder, its count is recorded, the plain command is run as written with no count
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a selection is run with the json reporter writing outside the project"`

#### Scenario: No report
- GIVEN a selection that writes no report
- WHEN it is run
- THEN it is judged by its exit code and its count is not known
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a selection without a readable report"`

#### Scenario: A vitest command that is no selection
- GIVEN a command that mentions vitest but has an option Intent Verification Kit does not read
- WHEN it is run
- THEN it is run exactly as written, by exit code, never counted
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a command that mentions vitest but is no selection"`

### Criterion: A selection that ran no test fails
Serves: A check that selects no test fails, Only the no-tests rule changes what is accepted
A test selection that exits `0` having run no test SHALL have the status `no tests`;
the run is not ok, `verify` and `archive` exit `1` and name the check and the reason.

#### Scenario: Status no tests
- GIVEN a selection whose report holds only skipped tests
- WHEN it is run
- THEN its status is `no tests` and its tail says it ran no test
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a selection that ran no test has the status no tests"`

#### Scenario: Verify and archive refuse it
- GIVEN a change whose selection runs no test
- WHEN `verify` and `archive` run
- THEN both exit 1 and name the check with `no tests`
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "verify fails a selection that ran no test|archive refuses a change whose selection ran no test"`

### Criterion: Removed items are rows of the report
Serves: The owner sees removed items where they read the result
`fidelity.md` SHALL have a row marked `removed` for every criterion, scenario and
constraint check of a canonical spec that the merged spec no longer holds, with the
checks it had, and a `Removed:` line that says `none` when nothing was removed.

#### Scenario: A removed criterion and scenario
- GIVEN a canonical spec with a criterion and a scenario the change no longer has
- WHEN `verify` runs
- THEN the report has a removed row for each with its checks and counts them
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "the report has a row for every removed item"`

#### Scenario: A removed constraint check
- GIVEN a canonical constraint check the change no longer has
- WHEN `verify` runs
- THEN the report has a removed constraint row
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a removed constraint check is a removed item"`

#### Scenario: Nothing removed
- GIVEN a change that removes nothing
- WHEN `verify` runs
- THEN the report says `Removed: none` and no check was dropped
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a report in which nothing was removed says so"`

### Criterion: Dropped checks and lower counts are shown
Serves: The owner sees dropped and replaced checks
`fidelity.md` SHALL list each command an earlier run ran and the latest did not, with
the last run that ran it and its status there, and SHALL show a check's earlier count
beside its count when it ran fewer tests than in the run before.

#### Scenario: A replaced check
- GIVEN a run with a check that the spec then replaces
- WHEN `verify` runs again
- THEN the report and `--json` list the old command, run 1 and how it ended
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "the report lists a check an earlier run ran"`

#### Scenario: Fewer tests
- GIVEN a selection that ran 5 tests, then 2
- WHEN `verify` runs the second time
- THEN the report shows `2 (5 in run 1)` and `--json` lists it
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "the report shows both numbers"`

#### Scenario: Only runs with results count
- GIVEN runs with and without results
- WHEN dropped checks and lower counts are found
- THEN runs without results are passed over
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "dropped and fewer are read only from runs that recorded results"`

### Criterion: The ledger counts removed items
Serves: The ledger counts what a change removed
The archive line SHALL hold `removed`, written last, and `openintend ledger` SHALL show
`removed <n>`, or `removed -` for a line without the key.

#### Scenario: Archive and ledger
- GIVEN an earlier archive line without the key and a change that removes three items
- WHEN the change is archived and `ledger` runs
- THEN the new line says `removed 3`, the old one `removed -`, and `--json` gives `3` and `null`
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "the ledger shows the removed count"`

#### Scenario: Key order
- GIVEN archive lines with and without the key
- WHEN they are read and written again
- THEN each is byte for byte what it was
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "an archive line with the removed key round-trips"`

### Criterion: The JSON outputs carry the evidence
Serves: Tools can read the same evidence
`verify <change> --json` and `status <change> --json` SHALL carry the latest run's
`results`, `removed`, `dropped` and `fewer_tests`.

#### Scenario: Status and verify JSON
- GIVEN a verified change that removes items
- WHEN `status --json` and `verify --json` run
- THEN both carry the results, removed items, dropped checks and lower counts
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "status --json carries|the report has a row for every removed item|the report lists a check an earlier run ran"`

## Constraint Checks

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a removed item asks nobody for an acceptance|a high change whose only change is a removal"`

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed|the ledger shows the removed count|an archive line with the removed key round-trips"`
- CHECK: `npx vitest run tests/verify/record.test.ts`
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`

### Constraint: Changes without `flow: 2` are unaffected
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"`

## Assumptions

### Assumption: How tests are counted
The intent counts tests for the runners Intent Verification Kit already reads, which is Vitest
through `npx vitest run`. The count comes from Vitest's own json report, written to a
temporary folder outside the project so the checked state does not change, with the
reporter options added on the command line for that run only. Tests reported
`passed` or `failed` ran; `skipped`, `pending` and `todo` did not.

### Assumption: A report that cannot be read
When a selection leaves no readable report, its count is not known and it is judged
by its exit code. Failing it would change what is accepted beyond the no-tests rule.

### Assumption: The run before
For lower counts the intent says "the run before". It is taken as the latest earlier
run of the change that recorded results and ran the same command with a known count,
so a run recorded before results existed is passed over rather than read as zero.
