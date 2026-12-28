# Spec: harness-choice

## Criteria

### Criterion: The choice is a list in config.yaml
Serves: A project names its harnesses
A project SHALL name its chosen harnesses as a list of adapter names under `harnesses` in `ivk/config.yaml`, and the commands SHALL act on the adapters it names. `validate` SHALL report, as an error on the key's line, a value that is not a list of names and a name the package has no adapter for, naming the adapters it has. A command that acts on the choice SHALL refuse one it cannot read, with exit 2, and write nothing.

#### Scenario: The named adapter is the one acted on
- GIVEN a package with two adapters, one of them chosen by default, and a project that names the other
- WHEN the person installs the hooks
- THEN the named harness's hook is installed and the default one's is not
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the adapters named in config.yaml are the ones acted on"`

#### Scenario: A name the package has no adapter for
- GIVEN a project that names Claude Code and a harness the package has no adapter for
- WHEN the person validates the project
- THEN validate exits 1 with an error on the key's line that names the unknown harness and the adapters there are
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "validate reports a name the package has no adapter for"`

#### Scenario: A value that is not a list of names
- GIVEN a project whose harnesses value is a single word, a map, a list holding a number, or a list holding an empty name
- WHEN the person validates the project
- THEN each is an error on the key's line
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "validate refuses a value that is not a list of names"`

#### Scenario: A choice the commands cannot read
- GIVEN a project that names a harness the package has no adapter for
- WHEN the person installs or asks the status of the hooks or the skill
- THEN each command exits 2 naming the harness, and the project is unchanged
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a command that acts on the choice refuses one it cannot read and writes nothing"`

### Criterion: Only chosen harnesses are installed, reported and noted
Serves: Only chosen harnesses are acted on
`hooks install`, `hooks status`, `skills install`, `skills status`, the notes of `init` and the hook warnings of `validate` SHALL cover the chosen harnesses and no other.

#### Scenario: Hooks status
- GIVEN a package with two adapters and a project that chose one
- WHEN the person asks the status of the hooks, also as JSON
- THEN only the chosen harness's hook is listed
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status lists the hooks of chosen harnesses only"`

#### Scenario: Skills
- GIVEN a package with two adapters that both read skills and a project that chose one
- WHEN the person installs the skill and asks its status
- THEN only the chosen harness's skill file is written and listed
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "skills install and status cover chosen harnesses only"`

#### Scenario: Validate's hook warnings
- GIVEN a project that installed the hooks of its one chosen harness, and a harness it did not choose whose hook is not there
- WHEN the person validates the project, and again after the chosen harness's hook is removed
- THEN the first run warns about no hook, and the second warns about the chosen harness's hook
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "validate warns about the hooks of chosen harnesses only"`

#### Scenario: Init's notes
- GIVEN a project without CLAUDE.md that chose a harness other than Claude Code, and one that chose Claude Code
- WHEN the person runs init in each
- THEN only the second is told about CLAUDE.md
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "init notes only the instruction files of chosen harnesses"`

### Criterion: Hooks status names the choice
Serves: Only chosen harnesses are acted on
Where a project names harnesses, `hooks status` SHALL say which harnesses are chosen and that an agent of any other harness is checked only by the pre-push hook and the CI guard, and its JSON SHALL list the chosen harnesses.

#### Scenario: A project that chose Claude Code
- GIVEN a project that chose Claude Code and installed its hooks
- WHEN the person asks the status of the hooks, also as JSON
- THEN a line names the chosen harnesses and what the others rely on, and the JSON lists them
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status names the chosen harnesses and what the others rely on"`

### Criterion: No choice is the adapters' default
Serves: No choice means what a project has today, Nothing under src/ names a harness
A project whose config.yaml has no `harnesses`, an empty one or an empty list SHALL get the adapters that say they are chosen by default, which is Claude Code alone, with the output and exit codes of today. The default SHALL come from the adapters, not from the code under `src/`.

#### Scenario: The adapters say what the default is
- GIVEN the Claude Code adapter, and a package with two adapters of which the second says it is the default
- WHEN a project that names no harness installs the hooks
- THEN the Claude Code adapter says it is the default, and only the second adapter's hook is installed
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the default comes from the adapters"`

#### Scenario: An empty list
- GIVEN a project whose harnesses is an empty list, and one whose harnesses has no value
- WHEN the person validates it, installs the hooks and asks their status
- THEN validate reports nothing about the key, Claude Code's hooks are installed, and status names no choice
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "an empty list is no choice"`

#### Scenario: What a project without a choice gets
- GIVEN a project that names no harness
- WHEN the person installs the hooks and the skill, asks their status, and runs init in an empty folder
- THEN Claude Code's hooks and skill are installed, status lists them as current with no line about a choice and JSON with the keys of today, and init gives the CLAUDE.md note
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "without a choice the hooks, skill and notes are those of today"`
- BASELINE: a project without a choice gets Claude Code's hooks, skill and notes today; this change must keep exactly that

### Criterion: A shared file is written once
Serves: A file two harnesses share is written once
When two chosen harnesses read the same file, the file SHALL be written once with what both need and listed once, naming both. Two chosen harnesses that would write different text into one skill file SHALL be refused with exit 2, naming the file and both harnesses, and nothing SHALL be written.

#### Scenario: A shared hook file
- GIVEN two chosen harnesses whose hooks live in one file
- WHEN the person installs the hooks and asks their status
- THEN the file holds the hooks of both, and both are current
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a hook file two chosen harnesses share holds the hooks of both"`

#### Scenario: A shared skill file
- GIVEN three chosen harnesses, two of which read the skill from one file
- WHEN the person installs the skill and asks its status
- THEN the shared file is written and listed once, naming both harnesses in the order chosen, and the third has its own line
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a skill file two chosen harnesses share is written once and listed once"`

#### Scenario: Two harnesses that disagree on a shared file
- GIVEN two chosen harnesses that would write different text into one skill file
- WHEN the person installs the skill or asks its status
- THEN both exit 2 naming the file and both harnesses, and the project is unchanged
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "two chosen harnesses that disagree on a shared skill file are refused and nothing is written"`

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

### Criterion: The guard reports dropping a harness
Serves: Dropping a harness is never quiet
The guard SHALL report a pull request whose config.yaml drops a harness from the choice, as a finding only the owner's label turns into a notice. Adding a harness SHALL be no finding.

#### Scenario: A branch that drops a harness
- GIVEN a base branch that chose Claude Code and Codex
- WHEN a pull request leaves out Codex, with and without the owner's label, and when it adds a harness instead
- THEN without the label the guard fails naming Codex, with it the finding is a notice, and adding is no finding
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the guard reports a branch that drops a chosen harness"`

### Criterion: Harness files stay protected
Serves: Dropping a harness is never quiet
The hooks and the guard SHALL protect the hook files of every adapter the package ships, whether or not the project chose its harness.

#### Scenario: Claude Code's settings after Claude Code is no longer chosen
- GIVEN a project with Claude Code's hooks installed that chose another harness
- WHEN an agent edits or removes Claude Code's settings, and a pull request empties them
- THEN the hook refuses both and the guard reports the hook as removed
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the files of a harness that is not chosen stay protected"`
- BASELINE: the hooks and the guard protect every shipped adapter's files today; the choice must not narrow that

### Criterion: Install never deletes
Serves: Install never deletes
`hooks install` and `skills install` SHALL leave the files of a harness that is no longer chosen as they are.

#### Scenario: A harness taken out of the choice
- GIVEN a project that installed the hooks and the skill of two harnesses
- WHEN one is taken out of the choice and both installs run again
- THEN its hook file and skill file are unchanged
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "install leaves the files of a harness that is no longer chosen"`
- BASELINE: install deletes no harness's files today; acting only on the chosen ones must keep that

### Criterion: The documentation describes the choice
Serves: The documentation says how to choose
The hooks page, the pages of `hooks`, `skills`, `init` and `validate`, the file-format page and the README SHALL describe the `harnesses` key, its default and what it does not cover.

#### Scenario: The pages
- GIVEN the documentation
- WHEN a reader looks for the choice
- THEN each page names the key, the hooks page says what no choice means and what an unchosen harness relies on, and the file formats list the key
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the hooks page, the command pages and the file formats describe the choice"`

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
A redirect of the command to or from `/dev/null`, spelled exactly so, SHALL count as no place when that path is the null device: a character device, not a link, and not the project's `config.yaml`. Named as any other word of the command, under another spelling, or as another device file, it SHALL be a place like any other, and an input redirect from any other file SHALL leave the command as today. For this case the rule SHALL read a redirect that holds an `&` as one redirect, also where the shell reader splits it there: one that duplicates or closes a descriptor (`2>&1`, `>&2`, `2>&-`) names no place, and `&>` and `&>>` send both outputs to their target, which is a place. It SHALL read an `&` so only after an unquoted, unescaped `<` or `>` with a descriptor number or `-` after it, or as `&>` after words of the command with nothing but its target after it; a quoted or escaped word SHALL never count as a redirect, and every other `&` SHALL separate commands, as today, so no command hides behind a redirect from the rule that a line makes no link, move or copy beside the write.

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

#### Scenario: The null device beside a fixture write
- GIVEN a project and a fixture in the system temporary folder
- WHEN an agent's shell command writes, edits in place or removes the fixture's `config.yaml` and sends its output to `/dev/null` (`2>/dev/null`, `>/dev/null 2>&1`, `&>/dev/null`, through `tee`) or reads its input from `/dev/null`, in each harness and each shell tool; and when another command names `/dev/null` as a word (a copy's source, a second file of `tee`), spells it otherwise, redirects to another device file or to `&>` outside the temporary folder, or reads its input from another file
- THEN each of the first passes, and each of the others is refused with today's reason and the added line
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a redirect to or from /dev/null beside a fixture write passes"`

### Criterion: The documentation says what a test may do
Serves: The documentation says what a test may do
`docs/hooks.md` and the README SHALL say how a test builds a fixture with other settings, the one shell case that passes, and the limits the hook does not see: programs, links made or swapped by programs or between calls, writes of a whole folder that holds the project's `config.yaml`, and a file edit of another checkout's or clone's `config.yaml`. `docs/hooks.md` SHALL also say that a redirect to or from `/dev/null` may stand beside the write, and that no other device file may.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN a reader looks for what a test may write
- THEN both say how a test builds a fixture, name the temporary-folder case and list the four limits, and the hooks page says that only `/dev/null` may stand beside the write as a redirect
- CHECK: `npx vitest run tests/docs.test.ts -t "the hooks page and the README say what a test may write in a fixture's config.yaml"`

## Constraint Checks

### Constraint: Nothing under src/ names a harness
- CHECK: `npx vitest run tests/loop/no-harness.test.ts -t "no file under src/ names a harness or reads its environment"`
- BASELINE: no file under src/ names a harness today; the default and the names now come from the adapters and the config, and this keeps it so

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies: the runtime dependencies are commander and yaml only"`
- BASELINE: the runtime dependencies are commander and yaml today; this change adds none

### Constraint: Nothing else that main refuses passes
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "no shell write outside the temporary-folder case that the default branch refuses passes"`

## Assumptions

### Assumption: An empty list is no choice
The intent says a project that "names no harness" keeps what it has today. An empty list names none, so it gets the default; a project cannot turn every harness's hooks off by the choice, which keeps the choice from being a quiet way to drop the checks.

### Assumption: The hooks status line appears only with a choice
The outcome "No choice means what a project has today" asks for the same output, and the default's hook ids already name its harness. The line about what other harnesses rely on is printed, and the JSON key added, only where config.yaml names harnesses.

### Assumption: The guard finding is the owner's to waive
Choosing harnesses is the owner's setting, like the zones under force_high. Dropping one is reported as a finding the owner's label `owner-step` turns into a notice, as shrinking a zone is; an agent cannot add the label, so for agents the finding binds as a removed hook's does.

### Assumption: Shell writes to config.yaml are refused
A shell command's result cannot be told, as for a hook file, so the hook refuses the writers it knows when they name `ivk/config.yaml`, and says to make the change as a file edit, which it judges by its text. The one exception is a write whose every place lies inside the system temporary folder by an absolute path and is not the project's file: there a fixture is written, which governs only itself. ivk's own commands pass.

### Assumption: Unknown names count when judging a drop
The hook and the guard compare the names as written, without checking them against the package: a name a later version ships, or one misspelt, is still a harness the project chose, and removing it is still a drop.
