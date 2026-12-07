# Spec: project-init

## Criteria

### Criterion: Init creates the project files
Serves: One command creates a project
`openintend init`, run in a folder that is not a project, SHALL create
`openintend/config.yaml` (holding `version: 1` and the default risk),
`openintend/ledger.jsonl`, `openintend/intents/` and `openintend/changes/`, and SHALL
print one line per file or folder it created.

#### Scenario: A folder becomes a project
- GIVEN a folder without `openintend/config.yaml`
- WHEN `openintend init` runs there
- THEN the project files exist, `config.yaml` holds `version: 1` and `default_risk: standard`, and each is listed as created
- CHECK: `npx vitest run tests/commands/init.test.ts -t "creates the project files in a folder that is not a project"`

#### Scenario: The project works afterwards
- GIVEN a folder `init` has just run in
- WHEN `openintend validate` and `openintend new first` run
- THEN `validate` exits `0` and `new` creates the change
- CHECK: `npx vitest run tests/commands/init.test.ts -t "validate exits 0 and new works after init"`

#### Scenario: The built CLI runs it where no project exists
- GIVEN a folder that is not a project
- WHEN the built binary runs `init`
- THEN it exits `0` and the folder is a project
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the built CLI runs init outside a project"`

### Criterion: The default risk can be set
Serves: One command creates a project
`--risk <class>` SHALL set `default_risk` in the `config.yaml` that `init` creates. A
class other than `low`, `standard` or `high` MUST exit `2` and write nothing.

#### Scenario: A risk class is given
- GIVEN a folder that is not a project
- WHEN `openintend init --risk high` runs
- THEN `config.yaml` holds `default_risk: high`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "init --risk sets the default risk"`

#### Scenario: An unknown risk class
- GIVEN a folder that is not a project
- WHEN `openintend init --risk severe` runs
- THEN it exits `2` and the folder is unchanged
- CHECK: `npx vitest run tests/commands/init.test.ts -t "an unknown risk exits 2 and writes nothing"`

### Criterion: The project is created in the current folder
Serves: One command creates a project
`init` SHALL create the project in the current folder and MUST NOT look upwards for a
git root. In a subfolder of an existing project it SHALL refuse with exit `1`, name
that project and write nothing.

#### Scenario: A subfolder of a git repository
- GIVEN a folder below a git root, neither of them a project
- WHEN `openintend init` runs in the subfolder
- THEN the project is created in the subfolder and nothing is written at the git root
- CHECK: `npx vitest run tests/commands/init.test.ts -t "creates the project in the current folder, not at a git root above"`

#### Scenario: A subfolder of a project
- GIVEN a subfolder of an existing project
- WHEN `openintend init` runs there
- THEN it exits `1`, names the project's folder and writes nothing
- CHECK: `npx vitest run tests/commands/init.test.ts -t "refuses in a subfolder of an existing project and names it"`

### Criterion: Init writes the instructions block into AGENTS.md
Serves: Agents are told the rules
`init` SHALL write the instructions block, between its two marker lines, into
`AGENTS.md` at the project root, creating the file when it does not exist and adding
the block after the existing text when it does.

#### Scenario: No AGENTS.md yet
- GIVEN a folder without `AGENTS.md`
- WHEN `openintend init` runs
- THEN `AGENTS.md` holds the block between the two marker lines
- CHECK: `npx vitest run tests/commands/init.test.ts -t "writes the instructions block into a new AGENTS.md"`

#### Scenario: AGENTS.md has text of its own
- GIVEN an `AGENTS.md` without the markers
- WHEN `openintend init` runs
- THEN the file starts with its earlier text, byte for byte, and ends with the block
- CHECK: `npx vitest run tests/commands/init.test.ts -t "adds the block to an existing AGENTS.md and keeps its text"`

### Criterion: The block states the rules and the commands
Serves: Agents are told the rules
The instructions block SHALL state the process rules, that the gate is checked before
implementing, the commands an agent runs on a change (`gate`, `validate`, `verify`,
`loop`, `block`, `archive`), which commands are the owner's, and that
`openintend instructions <artefact>` prints how to write each file. It MUST name no
person and nothing specific to this repository, MUST say that it is OpenIntend's, and
MUST say that it binds only a cooperating agent and that the hooks and the CI guard
are what check the rules.

#### Scenario: The rules and the gate
- GIVEN the block
- WHEN it is read
- THEN it states each process rule and that `openintend gate <change> intent` must exit `0` before implementing
- CHECK: `npx vitest run tests/agent-instructions.test.ts -t "the block states the process rules and the gate check"`

#### Scenario: The commands of an agent and of the owner
- GIVEN the block
- WHEN it is read
- THEN it names `gate`, `validate`, `verify`, `loop`, `block` and `archive` as the agent's, `approve`, `accept` and `verdict` as the owner's, and `openintend instructions <artefact>` with every artefact
- CHECK: `npx vitest run tests/agent-instructions.test.ts -t "the block names the agent's commands, the owner's commands and the instructions command"`

#### Scenario: Nothing of this repository
- GIVEN the block
- WHEN it is read
- THEN it names no person, no path or script of the OpenIntend repository and no `CLAUDE.md`
- CHECK: `npx vitest run tests/agent-instructions.test.ts -t "the block names no person and nothing specific to this repository"`

#### Scenario: Marked and honest about what it is
- GIVEN the block
- WHEN it is read
- THEN it says OpenIntend wrote it, and that the instructions bind only a cooperating agent while the hooks and the CI guard check the rules
- CHECK: `npx vitest run tests/agent-instructions.test.ts -t "the block is marked as OpenIntend's and says what checks the rules"`

### Criterion: A CLAUDE.md that does not point to AGENTS.md is named
Serves: Agents are told the rules
When a `CLAUDE.md` exists at the project root that does not mention `AGENTS.md`,
`init` SHALL say so and print the one line that points to it, and MUST NOT edit
`CLAUDE.md`. It writes no instructions file other than `AGENTS.md`.

#### Scenario: CLAUDE.md without a pointer
- GIVEN a `CLAUDE.md` that does not mention `AGENTS.md`
- WHEN `openintend init` runs
- THEN the output names `CLAUDE.md` and prints the line `@AGENTS.md`, and `CLAUDE.md` is unchanged
- CHECK: `npx vitest run tests/commands/init.test.ts -t "says when CLAUDE.md does not mention AGENTS.md and does not edit it"`

#### Scenario: CLAUDE.md with a pointer
- GIVEN a `CLAUDE.md` that mentions `AGENTS.md`
- WHEN `openintend init` runs
- THEN the output says nothing about `CLAUDE.md`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "says nothing about a CLAUDE.md that mentions AGENTS.md"`

### Criterion: A second run changes only what is missing or out of date
Serves: Running it again is safe, Nothing existing is lost
Run in a folder that is already a project, `init` SHALL create what is missing,
replace its own block when its text differs from this version's, and say what it did
or that nothing needed doing. It MUST NOT overwrite `config.yaml`, the ledger, an
intent or a change, MUST NOT delete a file, and MUST NOT touch text outside its
markers.

#### Scenario: Nothing to do
- GIVEN a folder `init` has run in
- WHEN `openintend init` runs again
- THEN no file changes and the output says nothing needed doing
- CHECK: `npx vitest run tests/commands/init.test.ts -t "a second run changes nothing and says so"`

#### Scenario: An existing project with files of its own
- GIVEN a project with its own `config.yaml`, a ledger with lines, a canonical intent and an open change, but no `AGENTS.md`
- WHEN `openintend init --risk low` runs
- THEN every existing file is unchanged, only the missing ones are created, and the output says the risk was not applied
- CHECK: `npx vitest run tests/commands/init.test.ts -t "creates what is missing in an existing project and overwrites nothing"`

#### Scenario: The block is out of date
- GIVEN an `AGENTS.md` with text before and after a block whose text differs from this version's
- WHEN `openintend init` runs
- THEN the block is replaced and the text before and after it is unchanged, byte for byte
- CHECK: `npx vitest run tests/commands/init.test.ts -t "replaces its own block when the text differs and keeps text outside the markers"`

### Criterion: Init shows what it will do
Serves: It shows what it will do
`init --dry-run` SHALL list each file it would create or change, show the block it
would write, and write nothing. `--json` SHALL print the same list as data, with or
without `--dry-run`.

#### Scenario: A dry run
- GIVEN a folder that is not a project
- WHEN `openintend init --dry-run` runs
- THEN it lists every file it would create, prints the block, and the folder is unchanged
- CHECK: `npx vitest run tests/commands/init.test.ts -t "init --dry-run lists what it would do, shows the block and writes nothing"`

#### Scenario: The list as data
- GIVEN a folder that is not a project
- WHEN `openintend init --dry-run --json` and then `openintend init --json` run
- THEN both print the same actions as JSON; the first writes nothing and the second writes them
- CHECK: `npx vitest run tests/commands/init.test.ts -t "init --json prints the list as data, with and without --dry-run"`

### Criterion: Init names the next steps
Serves: It names the next steps
After it has written, `init` SHALL print what to do next: open a first change with
`openintend new`, and install the hooks with `openintend hooks install`. When
`.gitattributes` has no line that keeps `openintend/**` at `lf` line endings, it
SHALL print that line and why approvals need it. It MUST NOT install hooks and MUST
NOT edit `.gitattributes`.

#### Scenario: After writing
- GIVEN a folder that is not a project
- WHEN `openintend init` runs
- THEN the output names `openintend new` and `openintend hooks install` as the next steps, and no hook configuration is written
- CHECK: `npx vitest run tests/commands/init.test.ts -t "prints the next steps after writing: new and the hooks command"`

#### Scenario: No line-ending rule
- GIVEN a project without `.gitattributes`, or with one that has no `openintend/** text eol=lf` line
- WHEN `openintend init` runs
- THEN the output prints `openintend/** text eol=lf` and says approvals are hashes of file content, and `.gitattributes` is not created or changed
- CHECK: `npx vitest run tests/commands/init.test.ts -t "prints the .gitattributes line when it is missing and does not edit .gitattributes"`

#### Scenario: The line-ending rule is there
- GIVEN a `.gitattributes` with the line `openintend/** text eol=lf`
- WHEN `openintend init` runs
- THEN the output does not mention `.gitattributes`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "says nothing about a .gitattributes that has the line"`

### Criterion: Damaged markers and unreadable files are reported
Serves: Nothing existing is lost
An `AGENTS.md` with one marker without the other, a marker twice, or the end marker
before the begin marker, and a file or folder `init` cannot read or that is not what
it must be, SHALL be reported with exit `2`. `init` then writes nothing at all.

#### Scenario: One marker without the other
- GIVEN an `AGENTS.md` with a begin marker and no end marker, an end marker alone, two begin markers, or the end before the begin
- WHEN `openintend init` runs
- THEN it exits `2`, names `AGENTS.md` and the damage, and no file is created or changed
- CHECK: `npx vitest run tests/commands/init.test.ts -t "a damaged block is reported with exit 2 and nothing is written"`

#### Scenario: A file it cannot read
- GIVEN an `AGENTS.md` that is a folder, or `openintend/intents` that is a file
- WHEN `openintend init` runs
- THEN it exits `2`, names the path, and no file is created or changed
- CHECK: `npx vitest run tests/commands/init.test.ts -t "a path it cannot read or use is reported with exit 2 and nothing is written"`

### Criterion: The block comes from the tool's own sources
Serves: The block and the tool agree
The instructions block SHALL be built from the data the CLI itself uses: the loop
rules are the text `openintend instructions loop` prints, the artefacts are the ones
`openintend instructions` accepts, and the owner's commands and the paths never edited
by hand are one list that a test holds the hook to. A test MUST fail when the block
names a command the CLI does not have.

#### Scenario: Every command in the block exists
- GIVEN the block and the commands the CLI registers
- WHEN each `openintend <command>` in the block is looked up
- THEN each is a registered command, and a block naming an unknown command is found
- CHECK: `npx vitest run tests/agent-instructions.test.ts -t "every command the block names is a command of the CLI"`

#### Scenario: The loop rules and the artefacts are the tool's
- GIVEN the block
- WHEN it is compared with `openintend instructions loop` and the artefact list
- THEN it holds every loop rule as printed and every artefact
- CHECK: `npx vitest run tests/agent-instructions.test.ts -t "the block holds the loop rules and artefacts that instructions prints"`

#### Scenario: The hook refuses what the block forbids
- GIVEN the owner's commands and the never-edited paths the block is built from
- WHEN each is given to the tool-call hook, in a project with an approved change
- THEN the hook refuses each
- CHECK: `npx vitest run tests/agent-instructions.test.ts -t "the hook refuses every owner command and every protected path the block names"`

### Criterion: The README documents init
Serves: The README documents it
`README.md` SHALL use `init` in its Install section in place of the commands that
create the files by hand, have an entry for the command with its options, output and
exit codes, and no longer list `init` under "Not built yet". It SHALL say that the
instructions bind only a cooperating agent.

#### Scenario: Install, the entry and Not built yet
- GIVEN `README.md`
- WHEN it is read
- THEN Install runs `openintend init` and no longer creates files by hand, the `openintend init` entry names `--risk`, `--dry-run`, `--json` and the exit codes, "Not built yet" lists installed agent skills without `init`, and the limit of the block is stated
- CHECK: `npx vitest run tests/commands/init.test.ts -t "the README documents init"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts`

### Constraint: Existing commands behave as before
- CHECK: `npx vitest run tests/cli.test.ts -t "every command but init is registered with the arguments and options it had"`
- CHECK: `npx vitest run tests/walkthrough.test.ts`

## Assumptions

### Assumption: The hooks command is named before it exists
The intent asks `init` to name the command `process-hooks` provides, and
`process-hooks` is not built. Its intent gives `openintend hooks install` as the
example, so `init` prints that name, with the words "when `openintend --help` lists
`hooks`", so that a person on a version without it is not sent to a command that
fails. The name is one constant; `process-hooks` changes it if it settles on another.
The check that fails on an unknown command covers the block, which does not name the
hooks command.

### Assumption: The line that points to AGENTS.md
The intent says `init` prints "the one line that points to it" for a `CLAUDE.md`.
The line is `@AGENTS.md`, the import line the harness that reads `CLAUDE.md`
understands. "Mentions" is taken literally: any occurrence of `AGENTS.md` in
`CLAUDE.md`.

### Assumption: Rules of the earlier workflow are left out of the block
`openintend new` only creates `flow: 2` changes, so a project that starts with `init`
has none of the earlier workflow. The block therefore states the rules for `flow: 2`
(approved files are `change.yaml` and `intents/`) and names `approve`, `accept` and
`verdict` as the owner's, without `fidelity --review`. The intent asks the block to
say only what the process requires.

### Assumption: The rules the hooks check
The hook's rules live in `scripts/claude-hook.mjs` until `process-hooks` moves them
into the package. Moving them is that change's work, so here the block is built from
one list in `src/` (the owner's commands and the paths never edited by hand), and a
test gives each entry to the hook and expects a refusal. That holds the two together
without rewriting the hook.

### Assumption: --risk on an existing project
`init` never overwrites `config.yaml`, so `--risk` in a folder that already has one
changes nothing. `init` says so in its output instead of refusing: the rest of the
run (missing files, the block) is still wanted.

### Assumption: Nothing is written when anything is wrong
The intent says a damaged block or an unreadable file is "reported and left as it
is, exit `2`". `init` then writes no other file either: a run that half-succeeds and
exits `2` would leave a person unsure what was done.

### Assumption: When notes and next steps are printed
The next steps are printed after `init` has written something, as the intent says.
The notes about `CLAUDE.md` and `.gitattributes` are printed on every run where they
apply, a dry run and a run with nothing to do included, since they stay true until
the person acts.

### Assumption: Empty folders
`openintend/intents/` and `openintend/changes/` are created as empty folders, which
git does not keep. The CLI works without them (`new` and `archive` create them), so
no placeholder file is written into them.

### Assumption: What counts as the line-ending rule
A `.gitattributes` line whose pattern is `openintend/**` and whose attributes include
`eol=lf`. Broader patterns that would also cover it (`* text eol=lf`) are not
recognised; the cost is one printed line the person can ignore.
