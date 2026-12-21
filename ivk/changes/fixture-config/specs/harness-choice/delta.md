# Spec delta: harness-choice

## ADDED Criteria

### Criterion: A fixture's config is not the project's
Serves: A fixture's settings are its own
The tool-call hooks SHALL let an agent's file edit of any `ivk/config.yaml` other than the project's own through, inside the project and in a temporary folder, whatever it does to the harness choice, the owners, the coverage rule or the risk policy. The guard SHALL report no finding for a committed `ivk/config.yaml` other than the project's that differs from it, and the gates of the project SHALL read only the project's own `config.yaml`.

#### Scenario: A fixture with weaker settings
- GIVEN a project, a temporary fixture repository and a committed fixture inside the project
- WHEN an agent's file edit drops a harness, widens an exemption and weakens the risk policy in each fixture's `config.yaml`, and a pull request commits the second
- THEN each edit passes, the guard reports nothing for the fixture, and the project's gates are what they were
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a fixture's config.yaml is not the project's"`

### Criterion: A shell write passes only where it writes to an absolute fixture path
Serves: A shell write to an absolute fixture path passes
In every harness that shares the rules, a shell command of a writer the rules know that writes, overwrites, edits in place, moves, links, copies, removes or checks out a file SHALL be judged by each place it writes, a folder destination counting as that folder joined with each source's file name. A place whose file is not named `config.yaml` SHALL stay outside this rule. A write to a place named `config.yaml` SHALL pass only when the place is given by an absolute path that resolves, symlinks resolved, outside the project's own `ivk/config.yaml`. Such a write by a relative path, and a destination the hook cannot tell, SHALL get the refusal of today with a line naming an absolute path as a way that passes.

#### Scenario: Shell writes to a fixture by an absolute path
- GIVEN a project and a fixture repository in a temporary folder and inside the project
- WHEN an agent's shell command writes, edits in place, copies to and removes the fixture's `config.yaml` by its absolute path, in each harness and each shell tool
- THEN each passes, and so does a relative write to a file of another name
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a fixture's config.yaml by an absolute path passes"`

#### Scenario: A folder destination that is the project's
- GIVEN a project and a fixture whose `config.yaml` has an absolute path outside the project
- WHEN an agent's shell command moves, links or copies the fixture's `config.yaml` into the project's `ivk/` folder, as a folder argument or through an option that names the target folder
- THEN each is refused as today, naming the project's `config.yaml`
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a folder destination that lands on the project's config.yaml is refused"`

#### Scenario: A path the hook cannot place
- GIVEN a project and a fixture repository
- WHEN the fixture's `config.yaml` is written by a relative path, also in a call that follows another call that changed the shell's folder, or through a variable, a pattern or a nested shell
- THEN each is refused as today, and the refusal names the file edit and an absolute path
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml the hook cannot place is refused"`

#### Scenario: A call inside a fixture
- GIVEN a project with a committed fixture that has its own `ivk/` folder
- WHEN a call runs with the fixture as its folder and writes the project's `config.yaml` by its absolute path, and edits the project's file
- THEN the project stays the project: the shell write is refused and the file edit is judged by the project's rules
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a call inside a fixture does not make the fixture the project"`

### Criterion: The documentation says what a test may do
Serves: The documentation says what a test may do
`docs/hooks.md` and the README SHALL say that the `config.yaml` rule covers the project's own file only, that a test builds a fixture with other settings by writing the fixture's `config.yaml` at run time in a temporary folder or as a committed file, that a shell write to a fixture passes only by an absolute path, and that the hook does not see a program that writes the project's own `config.yaml` or a symlink a program makes or swaps, which the guard reports once committed.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN a reader looks for what a test may write
- THEN both say the rule covers the project's own `config.yaml`, how a test builds a fixture with other settings, that a shell write passes only by an absolute path, and what the hook does not see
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

### Constraint: The project is the one the file-edit rules use
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the shell rule and the file-edit rules read the same project folder"`

## MODIFIED Assumptions

### Assumption: Shell writes to config.yaml are refused
A shell command's result cannot be told, as for a hook file, so the hook refuses the writers it knows when a place they write is the project's own `ivk/config.yaml`, is given by a relative path, or cannot be told, and says to make the change as a file edit, which it judges by its text, or to give an absolute path. A write to an absolute path outside the project's file is a fixture's, which governs only itself. ivk's own commands pass.
