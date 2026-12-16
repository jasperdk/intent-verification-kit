# `ivk new <id> [--risk <class>] [--implementer <who>] [--capability <path>]... [--corrects <change>]... [--max-rounds <n>] [--no-guide]`

Starts a change in `ivk/changes/<id>/` and prints the files it created, one per
line.

- `change.yaml` with `id`, `risk` (default: the project's `default_risk`), `flow: 2`,
  `loop.max_rounds` (the round budget: `--max-rounds <n>`, otherwise `loop.max_rounds`
  in `config.yaml`, otherwise `20`), `red: required` (the change is bound to
  [red before green](../intents-and-specs.md#red-before-green); no option turns it off),
  `implementer` (default `human`; otherwise `agent:<name>` with no space in the name,
  never a person's name), `created` (today's date), `corrects` when given, and
  `approvals: []`. Every value is written quoted, so an ID such as `123` or `true`
  stays a string.
- No `design.md`, `tasks.md` or `progress.md`: a design and a task list are optional.
  The agent writes a design when the change calls for one, and creates the task list
  and the progress file when it splits the work.
- For each `--capability`: `intents/<capability>/delta.md` when the capability has a
  canonical intent in the intent-driven format, otherwise a complete
  `intents/<capability>/intent.md`: for a new capability, and for one whose canonical
  intent is in the old format (`Success Criteria`), which a delta cannot apply to. A
  capability path may be nested (`billing/invoices`); repeating one creates it once. No
  segment may be `intent.md`, `delta.md`, `spec.md` or `capability.yaml`.
- For `--capability rules` (the project's [rule set](../rules.md)) and
  `--capability rules/<context>` (a context the project has) with no canonical rule set
  yet: a rule-set template, `# rules`, `## Intent` and `## Constraints` with one
  `### Constraint: <name>` to rename and fill, and no other section, whatever the
  project's own intent template holds. The guided dialogue asks only for the intent and
  the rules, and names what is left in `Still empty, required in a rule set: ...`.
- No `specs/` folder: the agent writes the spec once the intent is approved
  (`ivk instructions spec`).
- `--corrects <change>` (repeatable) names an archived change this one corrects. Each
  must have an archive line in the ledger; otherwise `new` exits `1` with
  `"<change>" is not an archived change` and writes nothing. Such a change has to show
  the fault before it is corrected: see
  [A correction reproduces the fault first](../intents-and-specs.md#a-correction-reproduces-the-fault-first).

## Project templates

When `ivk/templates/intent.md` or `ivk/templates/delta.md` exists, `new`
writes it in place of the built-in template, with and without the guided dialogue,
with every `<capability>` replaced by the capability's name and nothing else changed.
`new` writes nothing into `ivk/templates/` or `ivk/instructions/`. See
[Project guidance](instructions.md#project-guidance).

The templates hold guidance in HTML comments, which `validate` treats as empty, so a
fresh change fails `validate` (`empty-element` for an intent template, `delta-empty`
for a delta template) until the templates are filled in. The intent template carries
one `### Outcome: <name>` heading to rename. When the [risk policy](../workflow.md#the-risk-policy) requires project
sections at the change's risk (such as `Security`), the intent template ends with each as
an empty `##` heading after Ethical Considerations (a project's own template gets each it
has no heading for, at its end); the guided dialogue does not ask
about them and names them in `Still empty, required at risk <risk>: ...`. For a capability whose canonical intent
is in the old format, `validate` also reports `old-format-needs-complete-files` until
the change holds a complete `specs/<capability>/spec.md`.

`new` only creates a folder that did not exist. It exits `1` and writes nothing when
the ID is already an open change, has an archive line in the ledger, or has an archive
folder `ivk/changes/archive/<date>-<id>`. An invalid ID, risk, implementer,
capability path or `--corrects` ID exits `2` and writes nothing, and so does a
`--max-rounds`, or a `loop.max_rounds` in `config.yaml`, that is not a whole number
above zero. It records no
approval.

## The guided dialogue

When standard input and standard output are both a terminal, `new` leads the person
through each complete `intent.md` it writes, one question at a time. The questions
are fixed text in Intent Verification Kit: no model is asked and nothing goes over the network.

1. **Capability.** Without `--capability`, the first question asks for the
   capability's name.
   - An invalid name is explained and asked again (at most three times).
   - An empty name means no capability, as without the dialogue.
2. **Elements.** Each element of the intent template is asked about in the template's
   order. Each question names its element, says when the change's risk requires it,
   and shows where you are (`3/6 Outcomes (required at risk standard)`). With a
   project template (`ivk/templates/intent.md`) only the elements it has a
   `##` heading for are asked, and counted (`3/3`); the answers replace those
   sections' bodies, the headings stay as the template writes them, and the rest of
   the template is kept. A required element the template has no heading for gets
   no answer, is listed as still empty, and `validate` refuses the change. The
   questions themselves are always the built-in ones.
3. **Outcomes and constraints.** These are asked for one at a time: a name, then the
   text. An empty name ends the list.
4. **Follow-ups.** After a non-empty answer, fixed follow-up questions ask you to look
   further: "How would we know this is met?" after an outcome, "What must never
   happen?" after a constraint, and "Who is affected?" under Ethical Considerations.
   They never suggest an answer.

How answers become the file:

| You type | What happens |
|---|---|
| An answer | Written as given, under the element or item it answers. A follow-up's answer becomes its own paragraph after it. The tool adds only headings and the names you gave; it does not reword or add content. |
| Several lines | One answer. An empty line ends it; surrounding whitespace is trimmed. |
| An empty answer | Skips the question. The element keeps the template's text. After the file paths, `new` prints `Still empty, required at risk <risk>: <elements>`, the required elements that got no answer. An unanswered Outcomes keeps the template's placeholder `### Outcome: <name>`, which `validate` reports as `empty-item` until it is renamed and written. |
| Ctrl+C, or end of input | Stops the dialogue. Nothing is written and no change folder is created; `new` prints `Interrupted: nothing was written` and exits `1`. |

Every check that can refuse `new` (the ID, the options, an ID already used) runs
before the first question, so you never answer questions for a change that is then
refused.

The dialogue does not run:

- when standard input or standard output is not a terminal (agents, scripts and CI);
- with `--no-guide`;
- for a capability that gets a `delta.md`.

In those cases `new` asks nothing and writes the same files and output as before.

An agent that starts a change for a person runs the same dialogue itself:
`ivk instructions elicit` tells it how (see `instructions`).
