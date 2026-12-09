# project-guidance

## Intent

What an agent is told about each file is compiled into the tool: the templates `new`
writes and the text `openintend instructions` prints. A team that wants its intents to
name a rollout plan, or its agents to be told a house rule when they write a spec, has
to fork the tool to say so.

This capability lets a project replace a template and add its own rules to the
instructions, with two folders of Markdown under `openintend/`. Success is that a team
changes what its agents are told without forking, that an agent and a reader can
always tell the tool's text from the project's, and that the rules the tool enforces
are still shown and still decide.

## Domain Context

- **Artefact:** a kind of file or step `openintend instructions` knows: `intent`,
  `delta`, `spec`, `design`, `tasks`, `fidelity`, `loop` and `elicit`.
- **Built-in template:** the template the tool has for an artefact: for `intent`,
  `delta`, `spec`, `design` and `tasks`, the text `instructions` shows under
  "Template", and for `intent` and `delta` the file `new` writes.
- **Project template:** `openintend/templates/<artefact>.md` in a project, for one of
  those five artefacts.
- **Built-in rules:** what `instructions <artefact>` prints today: what the artefact is
  for, what a good one contains, and its rules.
- **Project instructions:** `openintend/instructions/<artefact>.md` in a project, for
  any artefact.
- **Source:** where a piece of the printed guidance came from: the tool, or the path of
  a project file.

## Outcomes

### Outcome: A project can replace a template
When a project template exists, `openintend new` writes it in place of the built-in
template for that artefact, at a terminal and with `--no-guide`, and
`openintend instructions <artefact>` shows it under "Template". *My call:* `new`
replaces `<capability>` in a project template with the capability's name, as it does in
the built-in one; nothing else in the file is changed. At a terminal, `new` asks only
the questions for elements the project template has a heading for, so no answer is
asked for that the file has no place to keep. *My call:* `fidelity` cannot be
replaced: the tool writes that report from verify runs.

### Outcome: A project can add to the instructions
When project instructions exist, `openintend instructions <artefact>` prints them after
the built-in rules, under a heading that names the file. *My call:* they add and do not
replace, so the rules the tool enforces are always shown.

### Outcome: The source of every part is shown
`openintend instructions <artefact>` names the project file a template or the project
instructions came from in the heading above them; a template under the plain
`Template:` heading, as printed today, is the built-in one. `--json` gives the source
of the template and the project instructions as separate keys. An agent can tell the tool's text from the
project's without reading the folders.

### Outcome: validate checks the project's files
`openintend validate` reports, as errors with the file's path and line:
a project template for `intent`, `delta` or `spec` that the parser for that artefact
cannot read as one (a section that artefact does not have, or text it cannot place);
and a file in either folder whose name is not an artefact that folder accepts.
*My call:* a template's placeholder text is not an error, only its structure is
checked; `design` and `tasks` templates have no parser and are accepted as written.

### Outcome: The documentation describes the two folders
The documentation names both folders, which artefacts each accepts, how the
instructions mark project text, and what `validate` checks in them.

## Constraints

### Constraint: Without the folders nothing changes
In a project that has neither folder, every command prints and writes exactly what it
does today, `--json` included apart from the added source keys.

### Constraint: The built-in guidance stays in the tool
The built-in templates and rules stay in the code and change with the version of the
tool. No command copies them into a project: `new` and `init` write nothing into
either folder.

### Constraint: validate still decides
A change written from a project template is validated as any other: a template that
leaves out a section the change's risk requires gives a change that `validate` refuses,
as it would today. A project file never removes or weakens a rule, a gate or a check.

### Constraint: instructions only reads
`openintend instructions` reads the two folders and writes nothing, as today.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`, and nothing under `src/` names a
harness.

## Out of Scope

The text of the decision prompts (`approve`, `accept`, `verdict`): it comes from the
files by design. Custom artefact kinds. The wording of the questions `new` asks at a
terminal: project instructions for `elicit` are printed by `instructions elicit`, but
the guided dialogue asks the built-in questions, skipping only those the template has
no heading for. *My call:* guarding the two folders in the hook or the CI
guard, which would touch `force_high` zones and make this change high risk; a project
that wants a pull request touching them to need an approved change lists them under
`force_high` in its `config.yaml`. A setting in `config.yaml` that moves the folders.

## Ethical Considerations

Project text is shown to agents beside the tool's rules. Marking its source keeps a
house rule from passing as a rule the tool enforces.
