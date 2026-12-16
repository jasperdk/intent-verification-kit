# change-authoring

## Intent

Starting a change by copying files by hand and remembering their shapes, and finding
out where a change stands by asking each gate in turn, make the workflow easy to get
wrong and hard for an agent to drive. This capability gives authors four
read-or-scaffold commands: `new` starts a change, `status` says where it stands and
what is next, `instructions` gives the guidance for an artefact, and `show` outlines
an intent. It succeeds when a person or an agent can go from an idea to an intent
ready for approval, and from any point to the next step, without reading another
change to find out how.

## Domain Context

- **Open change:** a folder under `openintend/changes/` that is not in `archive/`.
- **Artefact:** a kind of file or guidance that `instructions` explains: `intent`,
  `delta`, `spec`, `design`, `tasks`, `fidelity`, `loop` and `elicit`.
- **Next step:** the single action that moves a change forward, and whether it belongs
  to the owner or to whoever is doing the work.
- **Outline:** the items of an intent by name only: outcomes and constraints, with
  the criteria and scenarios of the spec, for an intent-driven capability; criteria with
  their scenarios, then constraints, for an old-format one.

## Outcomes

### Outcome: A change can be started with one command
`new <id>` creates an open change: `change.yaml` with `flow: 2` and, for each
`--capability`, a delta template when the capability has a canonical intent in the
intent-driven format, and a complete intent template otherwise.
*My call:* the old criterion also had `new` write `design.md`, `tasks.md` and
`progress.md`; `task-planning` removed that, so this outcome says what `new` does now
and leaves the absence of those files to `task-planning`.

### Outcome: Starting never overwrites
`new` refuses an ID that is already an open change, has been archived, or is not a
valid ID, and writes nothing when it refuses.

### Outcome: A fresh change is not yet valid
The tool's own templates, as `new` writes them, fail `validate` until they are filled
in, so that an unfilled one cannot be approved by accident. A project's own template
(`project-guidance`) is validated as any other text.

### Outcome: Status says where a change stands and what is next
`status <change>` shows each gate of the change with its state, the owner's latest
decision on it, and exactly one next step with whose it is.
*My call:* the old criterion listed the earlier workflow's report scores and tasks
done; those lines now depend on the kind of change and are said by
`governed-workflow` and `task-planning`.

### Outcome: Status lists open changes
`status` with no change lists every open change with its risk and next step, or says
there are none.

### Outcome: Instructions come from the tool
`instructions <artefact>` prints what the artefact is for, what a good one contains,
the rules `validate`, `verify` or the gates apply to it, and its template.

### Outcome: An intent can be seen in outline
`show <capability>` prints the outline of a canonical intent, and `show <change>` the
outline of each merged intent in a change, with added, modified and removed items
marked.

### Outcome: Agents can read every answer
`status`, `instructions` and `show` support `--json` with a stable key order, and all
four commands exit `2` outside a project or for an unknown change, capability or
artefact.

### Outcome: A rule set starts from a rule-set template
`new <id> --capability rules`, and `--capability rules/<context>` for a context the project has, writes a rule-set template: the title, `## Intent` and `## Constraints` with one constraint to fill, and no other section. At a terminal it asks only for the intent and the rules. Unfilled, it fails `validate` like the other templates; filled in, it passes with no error about its sections. The rules documentation, and the project README when no purpose is written yet, name this command as the way to start a rule set.

## Constraints

### Constraint: Read or scaffold only
`status`, `instructions` and `show` write nothing. `new` only creates files in a
folder that did not exist. None of them records an approval, an acceptance, a review,
a verdict or a ledger line.

### Constraint: Guidance lives in the code
The tool's own templates and instructions are part of the CLI, not copies in each
repository, so they change with the version of the tool. A project can replace a
template and add instructions of its own (`project-guidance`).

### Constraint: Plain files and existing dependencies
No new runtime dependency.

### Constraint: Runtime
Node 26 or later.

## Out of Scope

The questions `new` asks at a terminal (`guided-intent`), whether a change has a design
or a task list (`task-planning`), and what `status` says about loops, rounds and
blocks (`loops`). What the intent and spec formats require: `validate` and the
formats belong to `intent-format` and `intent-first-workflow`. Opening a pull request
for a new change.

## Ethical Considerations

`status` tells people and agents what to do next, so a wrong answer sends work the
wrong way. It never presents an owner's decision as something the implementer may do:
approvals, acceptances, reviews and verdicts are always shown as the owner's. Its
wording says what the gates report, not that a person has read anything.

`new` records an implementer as `human` or `agent:<name>`. It does not ask for or
store a person's name.
