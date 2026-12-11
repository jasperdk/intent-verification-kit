# Spec: project-init

## Criteria

### Criterion: init creates the project files
Serves: One command creates a project
`openintend init`, in a folder that is not a project, SHALL create
`openintend/config.yaml` with `version: 1` and the default risk, an empty
`openintend/ledger.jsonl`, `openintend/intents/` and `openintend/changes/`, and SHALL
print each file it created.

#### Scenario: A new project validates and takes a change
- GIVEN an empty folder
- WHEN `openintend init` runs, then `openintend validate` and `openintend new first --no-guide`
- THEN init exits 0 and lists the files, validate exits 0 and new exits 0
- CHECK: `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"`

#### Scenario: The risk option sets the default risk
- GIVEN an empty folder
- WHEN `openintend init --risk high` runs
- THEN config.yaml holds `default_risk: high`; with `--risk extreme` init exits 2 and writes nothing
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"`

#### Scenario: Inside another project
- GIVEN a subfolder of an existing project
- WHEN `openintend init` runs there
- THEN it exits 1, names the project's folder and writes nothing
- CHECK: `npx vitest run tests/commands/init.test.ts -t "inside another project"`

### Criterion: init writes the instructions block
Serves: Agents are told the rules
`init` SHALL write its instructions block, between two marker lines, into `AGENTS.md`,
creating the file when it does not exist. The block SHALL state the four process
rules, the gate check, the agent's commands, the owner's commands, and
`openintend instructions <artefact>`, and SHALL name no person and nothing of this
repository.

#### Scenario: The block states the rules and commands
- GIVEN an empty folder
- WHEN `openintend init` runs
- THEN AGENTS.md holds the block with the rules, `gate`, `validate`, `verify`, `loop`, `block`, `archive`, the owner's commands and `openintend instructions`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"`

#### Scenario: The block names nobody
- GIVEN the block of this version
- WHEN it is searched for the repository's name, its owner, CLAUDE.md, scripts/ and the GitHub host
- THEN none appears
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the block names nobody"`

#### Scenario: A CLAUDE.md that does not point to AGENTS.md
- GIVEN a folder whose CLAUDE.md does not mention AGENTS.md
- WHEN `openintend init` runs
- THEN it prints the line `@AGENTS.md` and leaves CLAUDE.md byte for byte as it was; with a CLAUDE.md that mentions AGENTS.md it prints no such note
- CHECK: `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"`

#### Scenario: Instruction-file notes come from the shipped adapters
- GIVEN the package's `adapters/claude-code/init.json`, and a folder of adapters with another harness's `init.json`
- WHEN `init` runs with each
- THEN the note and line it prints come from the adapter's file, the package ships `adapters/`, a broken `init.json` ends the run with exit 2 and nothing written, and no file under `src/` names a harness
- CHECK: `npx vitest run tests/commands/init.test.ts -t "instruction-file notes come from the shipped adapters"`
- CHECK: `npx vitest run tests/loop/no-harness.test.ts`

### Criterion: init is safe to run again
Serves: Running it again is safe, Nothing existing is lost
In a folder that is already a project, `init` SHALL create only what is missing,
replace its block only when its text differs from this version's, keep every byte
outside its markers, never overwrite `config.yaml`, the ledger, an intent or a change,
and say what it did or that nothing needed doing.

#### Scenario: A second run does nothing
- GIVEN a folder where `ivk init` has run
- WHEN it runs again
- THEN it exits 0, says nothing needed doing, and no file changed
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"`

#### Scenario: An existing project keeps its files
- GIVEN a project with its own config.yaml, a ledger line, an intent and a change, and no AGENTS.md
- WHEN `ivk init --risk high` runs
- THEN those files are unchanged, AGENTS.md is created and a note says --risk was not applied
- BASELINE: only the name in this text changes; the behaviour is the one from before the rename
- CHECK: `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"`

#### Scenario: An outdated block is replaced and the rest is kept
- GIVEN an AGENTS.md with text before and after an Intent Verification Kit block whose text is old
- WHEN `ivk init` runs
- THEN the block is the current one and the text outside the markers is byte for byte the same
- CHECK: `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"`

#### Scenario: An AGENTS.md without a block
- GIVEN an AGENTS.md with the project's own text and no markers
- WHEN `ivk init` runs
- THEN the block is appended and the existing text is kept as it was
- CHECK: `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"`

### Criterion: init shows what it will do
Serves: It shows what it will do
`init --dry-run` SHALL list each file it would create or change and write nothing;
`--json` SHALL print the same list as data, with or without `--dry-run`.

#### Scenario: A dry run writes nothing
- GIVEN an empty folder
- WHEN `openintend init --dry-run` runs
- THEN it lists config.yaml, the ledger, both folders and AGENTS.md as files it would create, and the folder is still empty
- CHECK: `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"`

#### Scenario: JSON lists the same files
- GIVEN an empty folder
- WHEN `openintend init --json --dry-run` runs, then `openintend init --json`
- THEN both print the same files with their action, and the second has written them
- CHECK: `npx vitest run tests/commands/init.test.ts -t "json lists the same files"`

### Criterion: init names the next steps
Serves: It names the next steps
After writing, `init` SHALL print the next steps: `openintend new` and the hook
installer when the CLI has one (or that hooks are not in this version). When
`.gitattributes` has no line keeping `openintend/**` at `lf`, it SHALL print that line
and why, and SHALL edit neither `.gitattributes` nor install hooks.

#### Scenario: Next steps after writing
- GIVEN an empty folder
- WHEN `openintend init` runs
- THEN it prints `openintend new` and a line about the hooks, and on a dry run no next steps
- CHECK: `npx vitest run tests/commands/init.test.ts -t "next steps after writing"`

#### Scenario: The hook installer is named when the CLI has one
- GIVEN the CLI reports a hooks command
- WHEN `init` runs
- THEN the next steps name `openintend hooks install`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"`

#### Scenario: The line-ending line
- GIVEN a folder without .gitattributes, and one whose .gitattributes has `openintend/** text eol=lf`
- WHEN `openintend init` runs in each
- THEN the first prints `openintend/** text eol=lf` with the reason and creates no .gitattributes; the second prints no such note
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the line-ending line"`

### Criterion: The README documents init
Serves: The README documents it
README.md SHALL use `init` in Install in place of the hand-made files and link `init`'s
row of its command table to the command's page, `docs/commands/init.md` SHALL give
its options, output and exit codes, and `docs/not-built-yet.md` SHALL no longer list it.

#### Scenario: README sections
- GIVEN README.md, `docs/commands/init.md` and `docs/not-built-yet.md`
- WHEN the README's Install and Commands sections and the two pages are read
- THEN Install runs `openintend init` and has no `mkdir -p openintend`, the command table links `docs/commands/init.md`, which names `--risk`, `--dry-run`, `--json` and exit codes, and "Not built yet" does not mention init
- CHECK: `npx vitest run tests/commands/init.test.ts -t "readme documents init"`

### Criterion: The block and the tool agree
Serves: The block and the tool agree
The block SHALL be rendered from the source `openintend instructions` uses, and every
command it names SHALL be a command of the CLI; the owner's commands it names SHALL be
refused by the project's hook and the agent's commands allowed.

#### Scenario: The block names only commands the CLI has
- GIVEN the block and the CLI's registered commands
- WHEN every `openintend <command>` in the block is looked up
- THEN each is a command of the CLI
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"`

#### Scenario: The block carries the instructions text
- GIVEN the block and `instructionsFor('loop')`
- WHEN they are compared
- THEN every loop rule and every artefact name appears in the block
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"`

#### Scenario: The hook agrees with the block
- GIVEN this repository's hook and the commands the block names
- WHEN each owner command and each agent command is given to the hook
- THEN the owner's are refused and the agent's allowed
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"`

#### Scenario: The hook refuses the paths the block forbids
- GIVEN a change with an approved intent, and the paths the block says are never edited
- WHEN this repository's hook is asked about an edit to each, and to the change's spec
- THEN each path is named in the block, the ledger, canonical intents, the archive and `loop.yaml` are refused by Rule 4, `change.yaml` and `intents/` by Rule 2, and the spec passes
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the hook refuses an edit to every path the block says is never edited"`

### Criterion: Damaged input is left alone
Serves: Nothing existing is lost
A file `init` cannot read, or a block with one marker and not the other, SHALL be
reported, left as it is, and end the run with exit 2, writing nothing.

#### Scenario: Damaged markers
- GIVEN an AGENTS.md with a begin marker and no end marker
- WHEN `openintend init` runs
- THEN it exits 2, names AGENTS.md, and no file is created or changed
- CHECK: `npx vitest run tests/commands/init.test.ts -t "damaged markers"`

#### Scenario: An unreadable AGENTS.md
- GIVEN an AGENTS.md without read permission
- WHEN `openintend init` runs
- THEN it exits 2 with "Cannot read AGENTS.md" and writes nothing
- CHECK: `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`

### Constraint: Existing commands behave as before
- CHECK: `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"`
- CHECK: `npx vitest run tests/commands/instructions.test.ts`

## Assumptions

### Assumption: Empty folders are enough
`openintend/intents/` and `openintend/changes/` are created as empty folders, without
placeholder files. The CLI creates them again when it needs them, so a clone that
lost them still works, and the intent names no placeholder.

### Assumption: What counts as the line-ending line
A `.gitattributes` line counts when its pattern is `openintend/**`, `openintend/**/*`,
`*` or `**` and it sets `eol=lf`. Other patterns could also cover the folder, but
these are the forms a person writes for it; any other leads to the note, which is
harmless.

### Assumption: The pointer line for CLAUDE.md
The one line `init` prints for CLAUDE.md is `@AGENTS.md`, Claude Code's way to import
another file, and a CLAUDE.md "mentions" AGENTS.md when its text contains `AGENTS.md`.

### Assumption: Refusal inside another project is exit 1
The intent says `init` refuses inside an existing project's subfolder; the CLI's
convention gives a workflow refusal exit 1.

### Assumption: A run writes all or nothing
Every problem is found before anything is written, so a run that exits 2 has written
nothing, and the person can fix the problem and run it again.

### Assumption: Harness text ships outside src/
A deviation, decided by the owner: the intent's note about a `CLAUDE.md` that does not
point to `AGENTS.md` names a harness, which the loops constraint "No harness code in
the product" forbids under `src/`. The text (the file, the note and the line
`@AGENTS.md`) is data in `adapters/claude-code/init.json`, beside the place the
`process-hooks` change ships its Claude Code adapter. `init` reads the `init.json` of
every folder under the package's `adapters/` and names no harness itself. The output
is what the intent asks for.
