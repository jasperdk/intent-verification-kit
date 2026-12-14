# Spec delta: guard-coverage

## ADDED Criteria

### Criterion: The word after a renamed program is the command
Serves: A renamed program is read by its place
When a package runner is given an address, the hook SHALL take the first word after the program as the command, also when the program has a name other than the tool's.

#### Scenario: A program under another name
- GIVEN each runner given an address and a program whose name is not the tool's
- WHEN an owner-only command is the next word
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"`

### Criterion: A bare dot is a path
Serves: A bare folder is an address
The hook SHALL count a package given as `.` or `..` as a path address.

#### Scenario: The current and the parent folder
- GIVEN each runner given `.` and `..` as the package
- WHEN an owner-only command follows
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"`

### Criterion: No filter of the machine runs on the head
Serves: The guard's git starts nothing else
The guard SHALL run git on the pull request's checkout so that no filter from the system's or the user's git configuration applies.

#### Scenario: A filter in the user's configuration
- GIVEN a git configuration outside the project that defines a filter which leaves a mark when it runs, and a pull request whose files ask for that filter
- WHEN the guard judges the pull request
- THEN the filter has left no mark
- CHECK: `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"`
