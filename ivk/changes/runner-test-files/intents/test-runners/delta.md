# Delta: test-runners

## ADDED Outcomes

### Outcome: A declared runner names its test files
A runner setting may name its test files with `test_files`, a list of path patterns. A file under `verify.test_paths` that matches is a test file of that runner. When no canonical check names such a file, an affected run (`ivk verify --affected`) runs it as `<prefix> <file>` with the runner's `report`, as it runs such a Vitest file today. The key names test files only: how a check selects tests does not change. *My call:* a file that the `test_files` of two runners both match belongs to the first of them in order, as a check belongs to the first runner whose `prefix` starts it. *Open (#752, question 4):* whether a project may give the built-in Vitest runner patterns too, or Vitest keeps its fixed naming rule.

### Outcome: A runner without test files keeps today's notice
A declared runner without `test_files` is not an error. The affected run keeps its one line saying that test files of that runner which no check names are not found.

### Outcome: The documentation names the key
`docs/commands/verify.md`, `docs/file-formats.md` and the README describe `test_files`. The pytest example declares it.

## ADDED Constraints

### Constraint: verify.test_paths keeps its meaning
`verify.test_paths` stays the test side of a replay. `test_files` only picks test files out of it and changes nothing a replay does.

### Constraint: No runner-specific code
`test_files` works the same for every declared runner, and no runner is named in the code. pytest is the documented and tested example.
