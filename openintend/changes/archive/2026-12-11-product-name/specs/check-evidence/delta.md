# Spec delta: check-evidence

## MODIFIED Criteria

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

## MODIFIED Assumptions

### Assumption: How tests are counted
The intent counts tests for the runners Intent Verification Kit already reads, which is Vitest
through `npx vitest run`. The count comes from Vitest's own json report, written to a
temporary folder outside the project so the checked state does not change, with the
reporter options added on the command line for that run only. Tests reported
`passed` or `failed` ran; `skipped`, `pending` and `todo` did not.
