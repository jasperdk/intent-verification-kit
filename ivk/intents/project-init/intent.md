# Project init

## Intent

A project adopts Intent Verification Kit today by reading the README and creating files by hand:
the `openintend/` folder, `config.yaml`, an empty ledger, and whatever it tells its
agents. Nothing tells an agent in that project what the rules are, so the first thing
an adopter has to do is write their own version of this repository's `CLAUDE.md`.
That is the largest step between installing the tool and a first change, and each
adopter does it differently.

Success is that one command turns any repository into a working Intent Verification Kit project:
the files the CLI needs, and instructions an agent reads that state the process rules
and how to work on a change. A person who has just installed Intent Verification Kit can run it,
then `ivk new`, without opening the README.

## Domain Context

- **Project:** a folder that contains `openintend/config.yaml`.
- **Project files:** what the CLI needs to run: `openintend/config.yaml`,
  `openintend/ledger.jsonl`, `openintend/intents/` and `openintend/changes/`.
- **Agent instructions file:** the file a harness gives its agent at the start of a
  session, `AGENTS.md` at the project root.
- **Instructions block:** the text Intent Verification Kit writes into the agent instructions
  file, between two marker lines, so that it can find and replace its own text and
  leave the rest alone.
- **Process rules:** the rules an agent never breaks, as the `process-hooks` intent
  defines them.
- **Installed hooks:** what `process-hooks` puts in place to check the process rules.

## Outcomes

### Outcome: One command creates a project
`openintend init`, run in a folder that is not yet a project, creates the project
files with a `config.yaml` that holds `version: 1` and the default risk, and says
what it created. Afterwards `openintend validate` exits `0` and `openintend new`
works. `--risk <class>` sets the default risk. *My call:* it creates the project in
the current folder and does not look upwards for a git root; inside an existing
project's subfolder it refuses and names that project.

### Outcome: Agents are told the rules
`init` writes the instructions block into `AGENTS.md`, creating the file when it does
not exist. The block states the process rules, that the gate is checked before
implementing, the commands an agent runs on a change (`gate`, `validate`, `verify`,
`loop`, `block`, `archive`), which commands are the owner's, and that
`openintend instructions <artefact>` prints how to write each file. It names no
person and nothing specific to this repository. *My call:* only `AGENTS.md` is
written; when a `CLAUDE.md` exists that does not mention `AGENTS.md`, `init` says so
and prints the one line that points to it, and does not edit `CLAUDE.md`.

### Outcome: Running it again is safe
Run in a folder that is already a project, `init` creates what is missing, replaces
its own instructions block when the text of this version differs, changes nothing
else and says what it did, or that nothing needed doing. It never overwrites
`config.yaml`, the ledger, an intent or a change, and never touches text outside its
markers.

### Outcome: It shows what it will do
`init --dry-run` lists each file it would create or change and writes nothing.
`--json` prints the same list as data, with or without `--dry-run`.

### Outcome: It names the next steps
After it has written, `init` prints what to do next: open a first change with
`openintend new`, and install the hooks with the command `process-hooks` provides.
When the project's `.gitattributes` has no line that keeps `openintend/**` at `lf`
line endings, it prints that line and why approvals need it. *My call:* `init` does
not install hooks and does not edit `.gitattributes`; it names both, so that each
file changed outside `openintend/` and `AGENTS.md` is the person's own step.

### Outcome: The README documents it
The Install section of `README.md` uses `init` in place of the commands that create
the files by hand, the command has its own page under `docs/` with its options, output
and exit codes, the README's command table links to that page, and the list of what is
not built yet no longer lists it.

## Constraints

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`.

### Constraint: Nothing existing is lost
`init` never deletes a file and never changes one it did not create, apart from its
own instructions block. A file it cannot read or a block whose markers are damaged
(one marker without the other) is reported and left as it is, exit `2`.

### Constraint: The block and the tool agree
The instructions block is built from the same source as the text
`openintend instructions` prints and the rules the hooks check, so that an agent is
not told one thing and held to another. A test fails when the block names a command
the CLI does not have.

### Constraint: Existing commands behave as before
No existing command changes its options, output or exit codes.

## Out of Scope

- Installing hooks or a CI workflow: that is `process-hooks`.
- Harness-specific skills, slash commands or prompt files (the `shape`, `apply`,
  `measure` and `archive` skills of the original design).
- Instructions files other than `AGENTS.md` (`CLAUDE.md`, `GEMINI.md`, Cursor rules).
- Letting a project replace the text of the instructions block or the templates; a
  later change about project-level guidance.
- Converting a project that uses another spec tool.
- Publishing the package to a registry.

## Ethical Considerations

The block is read by agents as instruction, so text Intent Verification Kit writes into a
person's repository changes how every agent there behaves. It must say only what the
tool enforces or the process requires, be visibly marked as Intent Verification Kit's, and be
shown before it is written (`--dry-run`). The harm to avoid is false assurance: a
block that tells an owner's agents "never record an approval" reads as protection,
but it is text an agent can ignore. The block and the README therefore say that the
instructions bind only a cooperating agent and that the hooks and the CI guard are
what check the rules.
