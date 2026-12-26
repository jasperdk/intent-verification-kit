# `ivk new <id> [--risk <class>] [--implementer <who>] [--capability <path>]... [--corrects <change>]... [--max-rounds <n>] [--no-guide]`

Starts a change in `ivk/changes/<id>/` and prints the files it created, one per
line. When the change names no capability, it adds a line saying so: `ivk validate`
reports such a change as `change-empty` until it has one, and the line says how to add
one (write `intents/<capability>/intent.md` in the change, or remove the change and run
`ivk new <id> --capability <capability>`).
After the files, when another open change touches one of the change's capabilities, it prints
the [changes in flight](status.md#changes-in-flight), the list `ivk status <id>` gives: read it
before writing the intent. It prints nothing more when there are none.

- `change.yaml` with `id`, `risk` (default: `default_risk` on the default branch; see
  [The default class](#the-default-class)), `flow: 2`,
  `loop.max_rounds` (the round budget: `--max-rounds <n>`, otherwise `loop.max_rounds`
  in `config.yaml`, otherwise `3`), `red: required` (the change is bound to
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
- At risk `high` the built-in templates also hold the two headings of
  [a security promise](../intents-and-specs.md#a-security-promise): `## What Is Protected` and `## What Is Not Protected`
  after Constraints in an `intent.md`, and `## REPLACED What Is Protected` and
  `## REPLACED What Is Not Protected` at the end of a `delta.md`. Each has a comment:
  fill in both when the change promises that something is protected, delete both when
  it does not. Left empty, `validate` reports them. Below `high` the templates hold
  neither, and a project's own template is written as the project has it.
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

## The default class

Without `--risk`, `new` writes the class from `default_risk` on the default branch
(`origin/HEAD`), as the checkout's git has it: nothing is fetched, so a copy that is behind
gives the class it still names. The checkout's own `ivk/config.yaml` sets the class only
where there is no default branch (no git repository, no remote, or no `origin/HEAD`). So a
branch that edits `default_risk` does not change the class of the changes it creates, as it
does not move [the gates](../workflow.md#the-risk-policy).

- The class is still written as `risk:` in `change.yaml`: the owner reads it when approving
  the intent, and a later change of `default_risk` does not move it.
- A default branch whose config leaves `default_risk` out, or that holds no
  `ivk/config.yaml`, reads `standard`.
- A `default_risk` on the default branch that is no class, or an `ivk/config.yaml` there that
  is no YAML or no mapping, exits `2` and writes nothing:
  `default_risk in ivk/config.yaml on the default branch cannot be read`. Give the class
  with `--risk`.
- `--risk <class>` is written as typed, whatever the default.
- The project sections the intent template gets are still read from the checkout's risk
  policy, at the class written.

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

When standard input and standard output are both a terminal, `new` helps the person
choose the capabilities the change touches, then leads them through each complete
`intent.md` it writes, one question at a time, and probes their answers. The questions
and probes are fixed text in Intent Verification Kit: no model is asked and nothing goes
over the network.

1. **Capabilities.** Without `--capability`, `new` first lists the project's canonical
   capabilities by context, each with its line from `ivk/README.md` (the context's
   purpose beside its name, then `Not in a context:`), so you choose the capabilities
   the change touches from what the project has.
   - It asks which of them the change touches: names separated by commas, or nothing
     for none. A name that is not in the list is explained and asked again.
   - It then asks whether the change is (also) a new capability, and proposes the
     change ID as its name when no capability has it: answer `yes` to take it, give
     another name, or leave it empty for none. An invalid name is explained and asked
     again (at most three times).
   - Each existing capability chosen gets its template as with `--capability` (a
     `delta.md` asks nothing more); a new one gets the dialogue below. When you choose
     none, the change names no capability and `new` says so after the file paths.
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
   At risk `high`, after the constraints, `new` asks for the two lists of a security
   promise, each answer one line: "What does this change promise to protect? Name the
   first asset, file or path. Leave it empty when it promises no protection.", then
   "What is the next asset, file or path it protects? Leave it empty when there is no
   other." until an empty answer; then "What does it not protect? Name the first limit
   of the promise." and "What is the next thing it does not protect? Leave it empty
   when there is no other.". Each answer is written as given, as a list line under its
   element. An empty first answer writes neither heading. When you name what is
   protected and no limit, `new` says that `ivk validate` will report What Is Not
   Protected as an empty list, and fills nothing in. These answers get no follow-ups
   and no probes. A `delta.md` gets no questions: its template asks instead.
4. **Follow-ups.** After a non-empty answer, fixed follow-up questions ask you to look
   further: "How would we know this is met?" after an outcome, "What must never
   happen?" after a constraint, and "Who is affected?" under Ethical Considerations.
   They never suggest an answer.
5. **Probes.** After an element's or an item's answer and its follow-ups, `new` asks
   further where the answers leave something open, for as long as you add something:
   - a vague or unmeasurable word (from a fixed list: `fast`, `easy`, `better`,
     `robust`, `many`, `soon` and others) gets `"<word>": what would someone measure
     or see that shows it, and how much is enough?`, the reply's own vague words
     included;
   - an outcome whose answers name only results seen after the merge (every sentence
     holds a word of a fixed list: `adoption`, `fewer`, `tickets`, `incidents`,
     `over time` and others) is challenged to say what a check or a person could see in
     the closing pull request; a sentence with a checkable result beside it is enough;
   - the counter-case ("When should this not happen, or not hold?") and what you would
     refuse ("What would you refuse, even if someone asked for it?"), as the risk
     requires.

   The depth follows the change's risk:

   | Risk | Counter-case | What you would refuse |
   |---|---|---|
   | `low` | never | never |
   | `standard` | each outcome | once, under Out of Scope, answered or not |
   | `high` | each outcome and constraint | each outcome and constraint |

   Vague words and after-the-merge results are probed at every risk. A probe never
   suggests an answer. Raising two answers that cannot both hold, and putting an
   assumption back as a question, is left to an agent (`ivk instructions elicit`).

How answers become the file:

| You type | What happens |
|---|---|
| An answer | Written as given, under the element or item it answers. A follow-up's or a probe's answer becomes its own paragraph after the answer it follows. The tool adds only headings and the names you gave; it does not reword or add content. |
| Several lines | One answer. An empty line ends it; surrounding whitespace is trimmed. |
| An empty answer | Skips the question; to a probe, it ends the probing of that element or item. The element keeps the template's text. After the file paths, `new` prints `Still empty, required at risk <risk>: <elements>`, the required elements that got no answer. An unanswered Outcomes keeps the template's placeholder `### Outcome: <name>`, which `validate` reports as `empty-item` until it is renamed and written. |
| `/done` | An answer of only `/done` ends the dialogue: the file is written from the answers so far, every element not reached keeps the template's text, and no other capability is asked about. Any other answer, a plain `done` included, is an answer. |
| Ctrl+C, or end of input | Stops the dialogue. Nothing is written and no change folder is created; `new` prints `Interrupted: nothing was written` and exits `1`. |

When the answers hold more words than the owner reads before approving (800, the
limit `validate` warns above: see [the intent budget](../intents-and-specs.md)), `new`
says so before it writes and names the longest elements. It shortens nothing: replace
an answer with a shorter one of your own in the file before it is approved.

Every check that can refuse `new` (the ID, the options, an ID already used) runs
before the first question, so you never answer questions for a change that is then
refused.

The dialogue does not run:

- when standard input or standard output is not a terminal (agents, scripts and CI);
- with `--no-guide`;
- for a capability that gets a `delta.md`.

In those cases `new` asks nothing and writes the same files and output as before; only a
change that names no capability gets the line that says so.

An agent that starts a change for a person runs the same dialogue itself:
`ivk instructions elicit` tells it how (see `instructions`). It also proposes the
capabilities the request touches and says why, and probes further than the fixed lists.
