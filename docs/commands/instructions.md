# `openintend instructions <artefact> [--json]`

Prints what an artefact is for, what a good one contains, the rules `validate` and the
gates apply to it, and its template. `artefact` is `intent`, `delta`, `spec`,
`design`, `tasks`, `fidelity`, `loop` or `elicit`. The `intent` and `delta` templates are the ones
`openintend new` writes, `spec` is the one the agent fills in after the intent is
approved, `design` the one it fills in when the change calls for a design, and `tasks`
the one it fills in if it splits the work, with
`<capability>` or `<id>` in place of the name. `fidelity`
shows the report `openintend verify` writes. It writes nothing.

```
$ openintend instructions spec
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
`validate` reports. An unknown artefact, or running outside a project, exits `2`.

`loop` is not a file: `openintend instructions loop` prints the contract for an agent
that works on a change in a loop, the same text for every harness. It has no
template, and its list is headed `Each round:`.

```
$ openintend instructions loop
The contract for an agent that works on a change in a loop, whatever runs the loop. ...

Each round:
- Read progress.md, if the change has one, and fidelity.md: ...
- Do one piece of work.
- Run "openintend verify <change>".
- Note what you did in progress.md, when the change has one.

Rules:
- The spec is yours and may change, but a check exists to show that an outcome or a constraint holds. Do not remove or weaken a check to get a pass.
- When you think you are done, or want to stop, run "openintend loop <change>". Exit 1 means keep working: ...
- Run "openintend block <change> --reason <text>" ... and stop, when a check and the intent conflict, ...
...
```

`elicit` is not a file either: `openintend instructions elicit` tells an agent how to
lead a person through the intent of a change they start through it. Its list, headed
`The questions, in order:`, is the guided dialogue of `new`, rendered from the same
questions and follow-ups. Its rules tell the agent to:

- ask one question at a time and wait for each answer;
- write `intent.md` only from the user's answers, as given;
- ask instead of filling a gap;
- not ask again what the user's own words in the request already answer, and say
  which words it used;
- create the change with `openintend new <id> --no-guide`, so the command itself asks
  nothing;
- leave approving the intent to the user.

`--json` prints `{ "artefact", "purpose", "contains", "rules", "template" }` in that
order; `contains` and `rules` are lists of strings, and `template` is `""` for `loop`
and `elicit`.
