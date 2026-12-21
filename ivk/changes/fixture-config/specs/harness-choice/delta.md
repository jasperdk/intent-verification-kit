# Spec delta: harness-choice

## ADDED Criteria

### Criterion: A fixture's config is not the project's
Serves: A fixture's settings are its own
The tool-call hooks SHALL let an agent's file edit of a fixture repository's `ivk/config.yaml` through, in a temporary folder and under the project's tests, whatever it does to the harness choice, the coverage rule or the risk policy. The guard SHALL report no finding for a committed fixture's `config.yaml` that differs from the project's, and the gates of the project SHALL read only the project's own `config.yaml`.

#### Scenario: A fixture with weaker settings
- GIVEN a project, a temporary fixture repository and a committed fixture under the project's tests
- WHEN an agent's file edit drops a harness, widens an exemption and weakens the risk policy in each fixture's `config.yaml`, and a pull request commits the second
- THEN each edit passes, the guard reports nothing for the fixture, and the project's gates are what they were
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a fixture's config.yaml is not the project's"`

### Criterion: A shell write the hook places elsewhere passes
Serves: A shell write the hook places elsewhere passes
In every harness that shares the rules, a shell command that writes, overwrites, edits in place, removes or checks out a path ending in `ivk/config.yaml` SHALL pass when the hook places the path, symlinks resolved, outside the project's own `config.yaml`: an absolute path, or a relative path read against the hook's working folder with nothing on the line that changes the folder it is read from. A path the hook cannot place for certain SHALL get the refusal of today with a line naming an absolute path as a way that passes.

#### Scenario: Shell writes to a fixture
- GIVEN a project and a fixture repository in a temporary folder and under the project's tests
- WHEN an agent's shell command writes the fixture's `config.yaml` by an absolute path, and by a relative path from the project folder, in each harness and each shell tool
- THEN each passes
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a fixture's config.yaml passes"`

#### Scenario: A path the hook cannot place
- GIVEN a project and a fixture repository
- WHEN the relative path follows a `cd` or `pushd`, sits in a subshell, follows an option that names a folder, or is given through a variable or a pattern
- THEN each is refused as today, and the refusal names the file edit and an absolute path
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml the hook cannot place is refused"`

### Criterion: The documentation says what a test may do
Serves: The documentation says what a test may do
`docs/hooks.md` and the README SHALL say that the `config.yaml` rule covers the project's own file only, that a test builds a fixture with other settings by writing the fixture's `config.yaml` at run time in a temporary folder or as a committed file, and that the hook does not see a program that writes the project's own `config.yaml`, which the guard reports once committed and a test never does.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN a reader looks for what a test may write
- THEN both say the rule covers the project's own `config.yaml`, how a test builds a fixture with other settings, and what a program that writes the project's file meets
- CHECK: `npx vitest run tests/docs.test.ts -t "the hooks page and the README say what a test may write in a fixture's config.yaml"`

## MODIFIED Criteria

### Criterion: The hooks refuse dropping a harness
Serves: Dropping a harness is never quiet
The tool-call hooks SHALL refuse an agent's edit of the project's own `ivk/config.yaml` that leaves a harness out of the choice that was in it, counting no choice as the default, and SHALL fail closed on an edit whose result they cannot read, including a shell command that writes the file or may write it. Adding or reordering harnesses, and other edits of the file, SHALL pass.

#### Scenario: An edit that drops a harness
- GIVEN a project that chose Claude Code and Codex, and a project that names no harness
- WHEN an agent's edit leaves out Codex, removes the key, names Codex alone in the second project, adds a harness or changes another key
- THEN the first three are refused naming the dropped harness and the others pass, also through Claude Code's own hook input
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook refuses an edit that drops a chosen harness"`

#### Scenario: An edit the hook cannot read
- GIVEN a project that chose Claude Code
- WHEN an agent's edit leaves config.yaml unparsable, its result cannot be told, or a shell command edits, overwrites, removes or checks out the file
- THEN each is refused, while reading the file and running ivk init pass
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook fails closed on a config.yaml edit it cannot read"`

## ADDED Constraint Checks

### Constraint: The project's own config stays as protected
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "every shell write to the project's config.yaml the default branch refuses is still refused"`

## MODIFIED Assumptions

### Assumption: Shell writes to config.yaml are refused
A shell command's result cannot be told, as for a hook file, so the hook refuses the writers it knows when they name the project's own `ivk/config.yaml`, or a path it cannot place outside it, and says to make the change as a file edit, which it judges by its text, or to give an absolute path. A path the hook places elsewhere is a fixture's, which governs only itself. ivk's own commands pass.
