# Delta: test-runners

## ADDED Outcomes

### Outcome: A runner names its test files
A project may name a runner's test files with `test_files`, a list of path patterns, by one rule for every runner, the built-in Vitest runner included. A file under `verify.test_paths` that matches is a test file of that runner. When no canonical check names such a file, an affected run (`ivk verify --affected`) runs it as `<prefix> <file>` with the runner's `report`. Without the key, Vitest keeps its fixed naming rule. The key names test files only: how a check selects tests does not change. *My call:* a declared runner holds the key in its setting, and Vitest's patterns go in `verify.vitest_test_files`, since the built-in runner has no setting. A file that two runners' patterns both match belongs to the first in order, Vitest first, as a check does.

### Outcome: A runner without test files keeps today's notice
A declared runner without `test_files` is not an error. The affected run keeps its one line saying that test files of that runner which no check names are not found.

### Outcome: The documentation names the key
`docs/commands/verify.md`, `docs/file-formats.md` and the README describe `test_files`. The pytest example declares it.

## ADDED Constraints

### Constraint: verify.test_paths keeps its meaning
`verify.test_paths` stays the test side of a replay. `test_files` only picks test files out of it and changes nothing a replay does.

### Constraint: No runner-specific code
`test_files` works the same for every runner. No runner but the built-in Vitest is named in the code. pytest is the documented and tested example.
