# `ivk instructions <artefact> [--json]`

Prints what an artefact is for, what a good one contains, the rules `validate` and the
gates apply to it, and its template. `artefact` is `intent`, `delta`, `spec`,
`design`, `tasks`, `fidelity`, `loop` or `elicit`. The `intent` and `delta` templates are the ones
`ivk new` writes (at risk `high` it adds the two headings of
[a security promise](../intents-and-specs.md#a-security-promise), which the rules name), `spec` is the one the agent fills in after the intent is
approved, `design` the one it fills in when the change calls for a design, and `tasks`
the one it fills in if it splits the work, with
`<capability>` or `<id>` in place of the name. `fidelity`
shows the report `ivk verify` writes. A project may replace a template and add
its own instructions: see [Project guidance](#project-guidance). It writes nothing.

```
$ ivk instructions spec
A spec says how the agent will show that an approved intent is met: ...

A good one contains:
- A title "# Spec: <capability>".
...

Rules:
- Every Serves: name exists in the intent (unknown-serves); ...
...

Template:

# Spec: <capability>
...
```

The `spec` rules explain `Serves:`, `CHECK:` lines, `CHECK: none (<reason>)` under
Constraint Checks (a scenario may not use `none`) and Assumptions, and say not to
remove or weaken a check to get a pass. The `delta` rules
name every operation, for intent and spec deltas, and every `delta-*` issue code
`validate` reports. The `intent` and `delta` rules state
[how long an intent may be](../intents-and-specs.md#the-length-of-an-intent). An unknown artefact, or running outside a project, exits `2`.

`loop` is not a file: `ivk instructions loop` prints the contract for an agent
that works on a change in a loop, the same text for every harness. It has no
template, and its list is headed `Each round:`.

```
$ ivk instructions loop
The contract for an agent that works on a change in a loop, whatever runs the loop. ...

Each round:
- Read progress.md, if the change has one, and fidelity.md: ...
- Do one piece of work.
- Run "ivk verify <change>".
- Note what you did in progress.md, when the change has one.

Rules:
- The spec is yours and may change, but a check exists to show that an outcome or a constraint holds. Do not remove or weaken a check to get a pass.
- When you think you are done, or want to stop, run "ivk loop <change>". Exit 1 means keep working: ...
- Run "ivk block <change> --reason <text>" ... and stop, when a check and the intent conflict, ...
...
```

`elicit` is not a file either: `ivk instructions elicit` tells an agent how to
lead a person through the intent of a change they start through it. Its list, headed
`The questions, in order:`, is the guided dialogue of `new`, rendered from the same
questions and follow-ups. Its rules tell the agent to:

- before the first question, read the capabilities in `ivk/README.md`, propose those
  the request touches, each with the words of the request that make it relevant, or a
  name for a new one, and create the change only with the capabilities the user
  confirms;
- ask one question at a time and wait for each answer;
- probe the answers with the dialogue's probes (vague words, results seen only after
  the merge, the counter-case and what the user would refuse, at the depth the risk
  asks), and further than the terminal can: raise two answers that cannot both hold,
  put an assumption back as a question; an empty answer ends an item's probing, and it
  stops when the user has nothing more;
- past 800 words of answers, say so and let the user shorten with their own words,
  writing no wording the user did not give;
- write `intent.md` only from the user's answers, as given;
- ask instead of filling a gap;
- not ask again what the user's own words in the request already answer, and say
  which words it used;
- create the change with `ivk new <id> --no-guide`, so the command itself asks
  nothing;
- leave approving the intent to the user.

`--json` prints `{ "artefact", "purpose", "contains", "rules", "template",
"templateSource", "project" }` in that order; `contains` and `rules` are lists of
strings, and `template` is `""` for `loop` and `elicit`. `templateSource` is
`"built-in"`, the path of the project template (`"ivk/templates/intent.md"`), or
`null` for `loop` and `elicit`, which have no template. `project` is `null`, or
`{ "path", "text" }` of the project instructions, the text as the file holds it.

## Project guidance

A project can change what its agents are told without forking the tool, with two
folders of Markdown under `ivk/`. `new` and `init` never write into them, and
the built-in text stays in the tool: it changes with the version you install.

| Folder | Holds | Artefacts |
|---|---|---|
| `ivk/templates/` | `<artefact>.md`: a template that replaces the built-in one | `intent`, `delta`, `spec`, `design`, `tasks` |
| `ivk/instructions/` | `<artefact>.md`: the project's own rules, printed after the built-in ones | all eight: `intent`, `delta`, `spec`, `design`, `tasks`, `fidelity`, `loop`, `elicit` |

- **A project template** is shown by `instructions <artefact>` in place of the built-in
  one, under the heading `Template (ivk/templates/<artefact>.md):`. The plain
  `Template:` heading always means the built-in template. `new` writes the project's
  `intent.md` or `delta.md` template for a capability, with every `<capability>`
  replaced by the capability's name and nothing else changed (see
  [`new`](new.md#project-templates)). `fidelity` cannot be replaced: `verify` writes
  that report.
- **Project instructions** are printed after the built-in rules and before the
  template, under `Project instructions (ivk/instructions/<artefact>.md):`, with
  the file's text as written (trailing blank lines left out). They add and never
  replace: the rules the tool enforces are always shown, and still decide.

```
$ ivk instructions spec
...
Rules:
- Every Serves: name exists in the intent (unknown-serves); ...

Project instructions (ivk/instructions/spec.md):

Name the endpoint in every criterion.

Template (ivk/templates/spec.md):

# Spec: <capability>
...
```

A project template cannot remove a rule: a change written from a template that leaves
out a section its risk requires is refused by `validate`, as any other. `validate`
also checks both folders (`guidance-unknown-file`, `template-unreadable`; see
[`validate`](validate.md)). HTML comments in a template are not skipped by the
parsers, so an example heading inside one is fenced, as in the built-in templates.
The two folders are not guarded by the hooks or the guard; a project that wants a
pull request touching them to need an approved change lists them under `force_high`
in `config.yaml`.
