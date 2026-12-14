# harness-choice

## Intent

The package ships one adapter, and `hooks install`, `hooks status`, `skills install` and
`init` act for every adapter it ships. Once it also ships adapters for Codex, opencode and
Pi, every project would get four harnesses' files and be told that hooks are missing for
agents nobody there runs.

Success: a project names the harnesses its agents run and gets files, reports and notes for
those only. A project that names none keeps exactly what it has today. The choice can never
be an agent's quiet way to drop a check.

## Domain Context

- **Harness:** the program that runs an agent and its tool calls, such as Claude Code.
- **Adapter:** the package's folder for one harness, `adapters/<name>/`.
- **Chosen harnesses:** the harnesses a project says its agents run.
- **Harness file:** a file an adapter writes into a project: hook configuration or a skill file.

## Outcomes

### Outcome: A project names its harnesses
The project's `ivk/config.yaml` can list the chosen harnesses by adapter name, and
`ivk hooks install --harness <name>` (repeatable) adds a name to it. `validate` reports a
name the package has no adapter for. *My call (recommended):* the choice lives in
`config.yaml`, not on each machine, so a teammate and CI see the same one.

### Outcome: Only chosen harnesses are acted on
`hooks install`, `hooks status`, `skills install`, `skills status`, the notes `init` prints
and the hook warnings of `validate` cover the chosen harnesses and no other. `hooks status`
names the chosen harnesses and says that every other one relies on the pre-push hook and the
CI guard.

### Outcome: No choice means what a project has today
A project whose `config.yaml` names no harness gets what it gets now: Claude Code's hooks,
skill and notes, with the same output and exit codes. *My call (recommended):* not "every
adapter", so that updating the tool adds no file to a project that did not ask.

### Outcome: A file two harnesses share is written once
When two chosen harnesses read the same file, such as a skill under `.agents/skills/`, it is
written once and listed once, naming both.

### Outcome: The documentation says how to choose
The hooks page, the pages of the commands above and the file-format page describe the choice,
its default and what it does not cover.

## Constraints

### Constraint: Dropping a harness is never quiet
The tool-call hooks refuse an agent's edit that removes a chosen harness from `config.yaml`,
and the guard reports a branch that does, as both do for a removed hook. Harness files that
exist in a project stay protected whether or not their harness is still chosen.

### Constraint: Nothing under src/ names a harness
The default and every harness name come from the adapters and the project's config.

### Constraint: Install never deletes
A harness that is no longer chosen keeps its files until a person removes them.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`.

## Out of Scope

The adapters for Codex, opencode and Pi themselves; each is its own change. Finding out which
harnesses are installed on a machine. Settings outside the project.

## Ethical Considerations

It affects adopters and their teammates. The harm is a false sense of cover: a teammate runs a
harness nobody chose and no hook stops their agent. `hooks status` therefore says which
harnesses are chosen and what the others rely on, and the CI guard stays the check that binds
whatever the harness.
