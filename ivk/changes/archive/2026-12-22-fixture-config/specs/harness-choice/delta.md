# Spec delta: harness-choice

## ADDED Criteria

### Criterion: A fixture's config is not the project's
Serves: A fixture's settings are its own
The tool-call hooks SHALL let an agent's file edit of any `ivk/config.yaml` but the project's own through, whatever it does to the harness choice, the owners, the coverage rule or the risk policy. The guard SHALL report no finding for a committed fixture's `config.yaml`, and the project's gates SHALL read only the project's own.

#### Scenario: A fixture with weaker settings
- GIVEN a project, a fixture in the system temporary folder and a committed fixture inside the project
- WHEN an agent's file edit drops a harness, widens an exemption and weakens the risk policy in each fixture's `config.yaml`, and a pull request commits the second
- THEN each edit passes, the guard reports nothing for the fixture, and the project's gates are what they were
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a fixture's config.yaml is not the project's"`
- BASELINE: the hooks judge a file edit of the project's own `ivk/config.yaml` only, and the guard and the gates read only that file; this change keeps that and the documentation states it

### Criterion: Only a shell write inside the temporary folder passes
Serves: A shell write inside the temporary folder passes
In every harness that shares the rules, a shell command of a writer the rules know SHALL pass the `config.yaml` rule only when every place named `config.yaml`, in any case, that it writes, edits, removes or checks out, every move's or copy's source and every link's original, a folder destination joined with each source's file name, and every other word of the command that names a `config.yaml`, is given by an absolute path inside the system temporary folder the hook's process reports, real path resolved, and is not the same file as the project's `config.yaml` by identity. Every other place such a command writes, removes or checks out SHALL meet the same test and hold no folder with the project's `config.yaml` in it, and an option the rule cannot place (a target folder, a script file) SHALL leave the command refused. The case SHALL hold only on a command line whose other commands make no link, move or copy and run no program the rule cannot read, and whose commands set no `PATH`. A place whose identity cannot be told SHALL count as the same. Every other such write SHALL get today's refusal, with an added line naming this case.

#### Scenario: Writes inside the temporary folder
- GIVEN a project and a fixture in the system temporary folder
- WHEN an agent's shell command writes, edits in place, copies within the temporary folder, moves within it and removes the fixture's `config.yaml` by its absolute path, in each harness and each shell tool
- THEN each passes
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml inside the temporary folder passes"`

#### Scenario: Writes outside it keep today's refusal
- GIVEN a project, a committed fixture inside it and another checkout of the same repository
- WHEN an agent's shell command writes the committed fixture's or the other checkout's `config.yaml` by its absolute path, a fixture's by a relative path, or through `~`, `$HOME`, a variable or a pattern
- THEN each is refused with today's reason and the added line
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml outside the temporary folder keeps today's refusal"`

#### Scenario: The project's file reached from inside the temporary folder
- GIVEN a project inside the system temporary folder, and a fixture there
- WHEN an agent's shell command writes the project's `config.yaml` by its absolute path, writes a hard link to it or a path through a symlinked folder, links or moves it into the fixture, or copies, moves or links into the fixture a `config.yaml` from outside the temporary folder
- THEN each is refused with today's reason
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the project's config.yaml reached from inside the temporary folder is refused"`

#### Scenario: A link or move earlier on the same command line
- GIVEN a project, outside the system temporary folder or inside it, and a fixture in that folder
- WHEN one command line makes a link, moves or copies with a writer the hook knows, or runs a program, an interpreter's code or an archive the rule cannot read, and also writes a fixture's `config.yaml` in the temporary folder
- THEN the line is refused with today's reason and the added line, as the default branch refuses it
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a link or move earlier on the same command line keeps the fixture case refused"`

### Criterion: The documentation says what a test may do
Serves: The documentation says what a test may do
`docs/hooks.md` and the README SHALL say how a test builds a fixture with other settings, the one shell case that passes, and the limits the hook does not see: programs, links made or swapped by programs or between calls, writes of a whole folder that holds the project's `config.yaml`, and a file edit of another checkout's or clone's `config.yaml`.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN a reader looks for what a test may write
- THEN both say how a test builds a fixture, name the temporary-folder case and list the four limits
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

### Constraint: Nothing else that main refuses passes
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "no shell write outside the temporary-folder case that the default branch refuses passes"`

## MODIFIED Assumptions

### Assumption: Shell writes to config.yaml are refused
A shell command's result cannot be told, as for a hook file, so the hook refuses the writers it knows when they name `ivk/config.yaml`, and says to make the change as a file edit, which it judges by its text. The one exception is a write whose every place lies inside the system temporary folder by an absolute path and is not the project's file: there a fixture is written, which governs only itself. ivk's own commands pass.
