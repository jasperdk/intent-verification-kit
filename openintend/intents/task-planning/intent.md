# task-planning

## Intent

An intent-driven change asks a person to approve the intent and nothing else. The
agent derives the spec, and the checks decide whether the work is right. The task
list and the design are left over from the earlier workflow, where a person approved
both. No gate, check or archive of an intent-driven change reads either one.

The task list is already a choice: an agent that works on a change alone plans
however it likes, and writes a task list when the work is to be split across several
pull requests, or across workers that run in parallel and must not touch the same
files.

The design is not yet a choice. `new` still writes a `design.md` into every change,
and the documentation still describes it as a file every change has. So an agent
working on a small change fills in a design nobody approves and nothing verifies, or
leaves the untouched template behind, because the tool and its documentation present
it as required.

This capability makes both a choice. Whether a design is worth writing depends on the
size of the change and on its risk: a change that touches several modules, adds an
interface, a file format or an exit code, or carries decisions a reader would
otherwise have to guess, gets one; so does a change at high risk unless it is
trivial; a small change does not need one. The agent decides, from guidance the tool
and the documentation give. It succeeds when a change with neither a task list nor a
design goes from `new` to `archive` with nothing missing and nothing reported as
missing, and a change that has either works as it does today.

## Domain Context

- **Intent-driven change:** a change with `flow: 2` in `change.yaml`.
- **Governed change:** a change without `flow: 2`. Its `design.md` and `tasks.md` are
  approved by a person and are part of its plan.
- **Task list:** `tasks.md` in a change folder: numbered tasks, each small enough for
  one pull request, with the files it owns.
- **Progress file:** `progress.md` in a change folder: one line per task done.
- **Task issues:** the GitHub issues `scripts/task-issues.mjs` writes, one per task
  of a task list, which an orchestrator hands to workers.
- **Design:** `design.md` in a change folder: how the change will meet its intents.
  The approach, the modules and files it touches, the interfaces between them, and
  the decisions a reader would otherwise have to guess.
- **Risk:** the `risk` of a change in `change.yaml`: `low`, `standard` or `high`.

## Outcomes

### Outcome: A change needs no task list
An intent-driven change that has neither a task list nor a progress file can be
validated, approved, verified, accepted where an acceptance is asked, and archived,
and no command reports either file as missing.

### Outcome: A new change starts without one
A change made by `new` holds no task list and no progress file. An agent that decides
to split the work writes them itself, and the tool still gives the template and the
explanation of the task list when asked.

### Outcome: Status reports tasks only where there are tasks
`status` of a change without a progress file says nothing about tasks done, so a
change that was never split is not shown as having done none of its tasks. A change
with a progress file shows the count as it does today.

### Outcome: Splitting the work still works
A change that has a task list gets its task issues exactly as today. Asking for task
issues of a change without one is refused with a message that says the change has no
task list, not that the change does not exist.

### Outcome: The documentation presents tasks as a choice
The documentation (`README.md` and the pages under `docs/`), the tool's own
explanations and this repository's agent instructions say that a task list is optional
for an intent-driven change, when one is worth writing, and that tasks are not a step
of the workflow.

### Outcome: A change needs no design
An intent-driven change that has no design can be validated, approved, verified,
accepted where an acceptance is asked, and archived, at any risk, and no command
reports the file as missing.

### Outcome: A new change starts without a design
A change made by `new` holds no design. An agent that decides the change needs one
writes it itself, and the tool still gives the template and the explanation of the
design when asked.

### Outcome: The guidance says when a design is worth writing
The tool's explanation of the design, the documentation (`README.md` and the pages
under `docs/`) and this repository's agent instructions say that a design is optional
for an intent-driven change and name what decides it: the size of the change and its
risk. They say that where a change has a design and a task description differs from
it, the design wins, and that a change without a design is built from its intent and
spec.

## Constraints

### Constraint: Governed changes are unaffected
A change without `flow: 2` keeps its design and its task list as approved files: its
digests, gates, commands and report are exactly as they were.

### Constraint: Nothing about approval changes
No gate, digest, approval, acceptance, verify run or ledger line of any change is
computed differently. Neither the task list nor the design of an intent-driven change
was approved before, and neither is approved now. Nothing is refused because of a
change's risk that was not refused before: risk is guidance for whether to write a
design, not a rule the tool enforces.

### Constraint: Changes that have a task list keep working
An open intent-driven change that already has a task list and a progress file behaves
as it did, and so do the archived changes that contain them.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`.

### Constraint: Changes that have a design keep working
An open intent-driven change that already has a design behaves as it did, and so do
the archived changes that contain one. A design, where there is one, is still not an
approved file, and editing it closes no gate.

## Out of Scope

- Requiring a design at any risk, or refusing a step because a design is missing or
  is still the untouched template. Whether to write one is the agent's decision.
- Measuring the size of a change. The tool does not count files, lines or modules;
  size is judged by the agent from the guidance.
- An option of `new` that writes the design template. An agent that wants the
  template asks `instructions design` for it.
- Another way to split work across workers. The task list and the task issues stay
  the only one.
- The intents of other open changes that say `new` creates a design, a task list or
  a progress file. They are approved files of those changes and are revised there.
- The untouched design templates that open changes already hold. They stay until the
  change they belong to is worked on.
- The governed workflow, which is due to be removed by a later change.

## Ethical Considerations

A task list shows a person how the work will be cut up before it starts, and a
design shows how it will be built. In an intent-driven change nobody approves either,
so removing the requirement takes away no checkpoint a person had. What it does
remove is a habit that made the plan visible in the repository. The intent a person
approved, the spec, and the checks that ran remain the record of what was asked for
and what was shown; the documentation must not suggest that a change without a task
list or a design was planned or reviewed any less.

Leaving the decision to the agent means a large or high-risk change can arrive with
no design. A person who reviews such a change then has the intent, the spec, the
checks and the code to read, and nothing that explains the approach. The guidance
must therefore be plain about when a design is expected, so that its absence on a
large or high-risk change is something a reviewer can point at.
