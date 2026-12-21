# Spec delta: harness-choice

## ADDED Criteria

### Criterion: A fixture's config is not the project's
Serves: A fixture's settings are its own
The tool-call hooks SHALL let an agent's file edit of any `ivk/config.yaml` that is not a protected config through, inside the project and in a temporary folder, whatever it does to the harness choice, the owners, the coverage rule or the risk policy. The guard SHALL report no finding for a committed `ivk/config.yaml` other than the project's that differs from it, and the gates of the project SHALL read only the project's own `config.yaml`.

#### Scenario: A fixture with weaker settings
- GIVEN a project, a temporary fixture repository and a committed fixture inside the project
- WHEN an agent's file edit drops a harness, widens an exemption and weakens the risk policy in each fixture's `config.yaml`, and a pull request commits the second
- THEN each edit passes, the guard reports nothing for the fixture, and the project's gates are what they were
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a fixture's config.yaml is not the project's"`

### Criterion: A shell write passes only where it writes to an absolute fixture path
Serves: A shell write to an absolute fixture path passes
In every harness that shares the rules, a shell command of a writer the rules know SHALL be judged by each place it affects: each place it writes, overwrites, edits in place, removes or checks out, the source of a move and the original of a link, a folder destination counting as that folder joined with each source's file name. A place whose file is not named `config.yaml`, in any case, SHALL stay outside this rule. A place named `config.yaml` SHALL pass only when it is given by an absolute path and is not the same file as a protected config, judged by the identity of the file or of its nearest existing folder with the rest of the path. A relative path to such a place, and a place the hook cannot tell (a variable, `~` or `$HOME`, a pattern, a nested shell), SHALL get the refusal of today; where the place is not a protected config, the refusal SHALL also name an absolute path to the fixture as a way that passes.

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

#### Scenario: The project's file as a source or behind another name
- GIVEN a project, a fixture outside it, and a fixture path that is already a hard link to the project's `config.yaml`
- WHEN an agent's shell command hard-links or symlinks the project's `config.yaml` into the fixture, moves or removes it by its absolute path, writes the existing hard link by its absolute path, or writes the project's file through a symlinked folder or a name that differs only in case
- THEN each is refused, naming the project's `config.yaml`, and the refusal suggests no absolute path
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the project's config.yaml as a source or behind another name is refused"`

#### Scenario: A path the hook cannot place
- GIVEN a project and a fixture repository
- WHEN the fixture's `config.yaml` is written by a relative path, also in a call that follows another call that changed the shell's folder, or through a variable, `~`, `$HOME`, a pattern or a nested shell
- THEN each is refused as today, and the refusal names the file edit and an absolute path to the fixture
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml the hook cannot place is refused"`

#### Scenario: Another checkout of the repository
- GIVEN a project in a git repository with a second checkout (worktree) of the same repository
- WHEN an agent's shell command writes the second checkout's `ivk/config.yaml` by its absolute path
- THEN it is refused, naming that file as a protected config
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "another checkout's config.yaml is protected"`

#### Scenario: A call inside a fixture
- GIVEN a project with a committed fixture that has its own `ivk/` folder and the harness files of each harness that shares the rules
- WHEN, in each harness, a call runs with the fixture as its folder and writes the project's `config.yaml` by its absolute path, and edits the project's file
- THEN the shell write is refused in each harness, naming the project's `config.yaml` as a protected config, and the file edit is judged by the rules of the project folder that harness uses
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a call inside a fixture does not unprotect the project's config.yaml"`

### Criterion: The documentation says what a test may do
Serves: The documentation says what a test may do
`docs/hooks.md` and the README SHALL say which files are protected configs, that a test builds a fixture with other settings by writing the fixture's `config.yaml` at run time in a temporary folder or as a committed file, that a shell write to a fixture passes only by an absolute path, and that the hook does not see a program that writes a protected config, a symlink a program makes or swaps, or a known writer that copies, syncs, moves, removes or checks out a whole folder that holds a protected config, which the guard reports once committed.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN a reader looks for what a test may write
- THEN both name the protected configs, how a test builds a fixture with other settings, that a shell write passes only by an absolute path, and the three things the hook does not see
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
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "every shell write to a protected config the default branch refuses is still refused"`

### Constraint: Every harness protects the same configs
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "every harness protects the same configs from its own project folder"`

## MODIFIED Assumptions

### Assumption: Shell writes to config.yaml are refused
A shell command's result cannot be told, as for a hook file, so the hook refuses the writers it knows when a place named `config.yaml` they affect is a protected config by the file's identity, is given by a relative path, or cannot be told, and says to make the change as a file edit, which it judges by its text, or, for a fixture, to give an absolute path. A place given by an absolute path that is no protected config is a fixture's, which governs only itself. ivk's own commands pass.
