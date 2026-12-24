# Spec delta: test-runners

## ADDED Criteria

### Criterion: An affected run finds a runner's test files
Serves: A runner names its test files
A runner setting MAY hold `test_files`, a list of path patterns, and `verify.vitest_test_files` MAY name the built-in Vitest runner's. A file under `verify.test_paths` that the patterns match SHALL be a test file of that runner, of the first such runner in order, Vitest first. Without `verify.vitest_test_files`, Vitest's test files SHALL be found by its fixed naming rule. An affected run SHALL run each such file that no canonical check names as `<prefix> <file>` with the runner's `report` added, with the reason `no check names this test file`. A `test_files` or `verify.vitest_test_files` that is not a list of path patterns SHALL be a broken project file (exit `2`).

#### Scenario: An unnamed pytest file runs
- GIVEN a project declaring pytest with `test_files: ["tests/**/test_*.py"]`, a test file one check names, a test file no check names and a helper under `verify.test_paths`
- WHEN an affected run runs after a change
- THEN the unnamed test file runs as a pytest run with its report, the named file runs only as its check selects it, and the helper does not run
- CHECK: `npx vitest run tests/verify-affected/runner-files.test.ts -t "an unnamed test file of a declared runner runs"`

#### Scenario: Vitest test files named by patterns
- GIVEN a project with `verify.vitest_test_files: ["tests/**/*.unit.ts"]`, a `.unit.ts` file and a `.test.ts` file under `verify.test_paths`, neither named by a check
- WHEN an affected run runs after a change, with the key and without it
- THEN with the key only the `.unit.ts` file runs as a Vitest run; without it only the `.test.ts` file does
- CHECK: `npx vitest run tests/verify-affected/runner-files.test.ts -t "vitest test files follow vitest_test_files"`

#### Scenario: Two runners match one file
- GIVEN two declared runners whose `test_files` both match a file no check names, and a file that Vitest's patterns and a declared runner's both match
- WHEN an affected run runs after a change
- THEN each file runs once: the first with the first declared runner in order, the second with Vitest
- CHECK: `npx vitest run tests/verify-affected/runner-files.test.ts -t "the first runner in order takes a file"`

#### Scenario: A wrong test_files
- GIVEN a runner setting whose `test_files`, or a `verify.vitest_test_files`, is not a list or holds an invalid pattern
- WHEN `verify --affected` or `validate` reads it
- THEN it is a broken project file, exit `2`, before any check runs
- CHECK: `npx vitest run tests/verify-affected/runner-files.test.ts -t "a wrong test_files is a broken project file"`

### Criterion: A runner without test files keeps the notice
Serves: A runner without test files keeps today's notice
A declared runner without `test_files` SHALL NOT be an error; the affected run SHALL print its one line that test files of that runner which no check names are not found, and SHALL print no such line for a runner with `test_files`.

#### Scenario: One runner with the key, one without
- GIVEN two declared runners, one with `test_files` and one without
- WHEN an affected run runs after a change
- THEN the run is not refused, and the line names only the runner without the key
- CHECK: `npx vitest run tests/verify-affected/runner-files.test.ts -t "only a runner without test_files is named as not found"`

### Criterion: The key is documented
Serves: The documentation names the key
`docs/commands/verify.md`, `docs/file-formats.md` and the README SHALL describe `test_files` and `verify.vitest_test_files`, and the pytest example SHALL declare it.

#### Scenario: The documentation is read
- GIVEN the README and the pages
- WHEN they are read
- THEN each describes `test_files`, and the pytest example's setting holds it
- CHECK: `npx vitest run tests/verify-affected/runner-files.test.ts -t "test_files is documented"`

## ADDED Constraint Checks

### Constraint: verify.test_paths keeps its meaning
- CHECK: `npx vitest run tests/verify-affected/runner-files.test.ts -t "a replay takes the same test side with test_files declared"`

### Constraint: No runner-specific code
- CHECK: `npx vitest run tests/verify-affected/runner-files.test.ts -t "no declared runner is named in the code"`
