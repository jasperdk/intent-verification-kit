# task-planning

## Intent

An intent-first change asks a person to approve the intent and nothing else. The
agent derives the spec, and the checks decide whether the work is right. The task
list is left over from the earlier workflow, where a person approved it: `new` still
writes a `tasks.md` and a `progress.md` into every change, `status` still counts
tasks done, and the documentation still describes tasks as a step every change goes
through. No gate, check or archive of an intent-first change reads either file.

So an agent working alone on a small change fills in a plan nobody approves and
nothing verifies, because the tool and its documentation present it as required.

This capability makes the task list a choice. An agent that works on a change alone
plans however it likes. A task list is written when the work is to be split: across
several pull requests, or across workers that run in parallel and must not touch the
same files. It succeeds when a change without a task list goes from `new` to
`archive` with nothing missing and nothing reported as missing, and a change that has
one works as it does today.

## Domain Context

- **Intent-first change:** a change with `flow: 2` in `change.yaml`.
- **Governed change:** a change without `flow: 2`. Its `tasks.md` is approved by a
  person and is part of its plan.
- **Task list:** `tasks.md` in a change folder: numbered tasks, each small enough for
  one pull request, with the files it owns.
- **Progress file:** `progress.md` in a change folder: one line per task done.
- **Task issues:** the GitHub issues `scripts/task-issues.mjs` writes, one per task
  of a task list, which an orchestrator hands to workers.

## Outcomes

### Outcome: A change needs no task list
An intent-first change that has neither a task list nor a progress file can be
validated, approved, verified, reviewed and archived, and no command reports either
file as missing.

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
The README, the tool's own explanations and this repository's agent instructions say
that a task list is optional for an intent-first change, when one is worth writing,
and that tasks are not a step of the workflow.

## Constraints

### Constraint: Governed changes are unaffected
A change without `flow: 2` keeps its task list as an approved file: its digests,
gates, commands and report are exactly as they were.

### Constraint: Nothing about approval changes
No gate, digest, approval, review, verify run or ledger line of any change is
computed differently. The task list of an intent-first change was not approved
before and is not approved now.

### Constraint: Changes that have a task list keep working
An open intent-first change that already has a task list and a progress file behaves
as it did, and so do the archived changes that contain them.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`.

## Out of Scope

- Making `design.md` optional. It is also unapproved in an intent-first change, but
  whether an agent should always leave a design behind is a separate question.
- Another way to split work across workers. The task list and the task issues stay
  the only one.
- The intents of other open changes that say `new` creates a task list and a
  progress file. They are approved files of those changes and are revised there.
- The governed workflow, which is due to be removed by a later change.

## Ethical Considerations

A task list shows a person how the work will be cut up before it starts. In an
intent-first change nobody approves it, so removing the requirement takes away no
checkpoint a person had. What it does remove is a habit that made the plan visible
in the repository. The intent a person approved, the spec, and the checks that ran
remain the record of what was asked for and what was shown; the documentation must
not suggest that a change without a task list was planned or reviewed any less.
