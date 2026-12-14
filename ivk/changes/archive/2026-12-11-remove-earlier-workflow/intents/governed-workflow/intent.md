# governed-workflow

## Intent

The earlier workflow, the one for changes whose `change.yaml` has no `flow: 2`, asked a
person for five approvals and a fidelity review. No new change has been opened in it
since the intent-driven workflow came, and no open change of this repository uses it.
While its code stays, every command carries two paths, the agent instructions explain
both, and the hook and the guard check both. Each is something to read, test and get
wrong, for a workflow nobody is in.

This capability says what is left of it: nothing that can be used, and everything that
was recorded. It succeeds when a person or an agent meets one workflow in every
command, message and page, when the decisions and scores recorded under the earlier
one can still be read as they were written, and when someone who still has such a
change is told in one message how to go on.

## Domain Context

- **Earlier workflow:** the workflow of a change whose `change.yaml` has no `flow: 2`:
  approvals of the steps `intent`, `design`, `tasks`, `fidelity` and `archive`, a
  fidelity report filled in by hand and a review recorded with `fidelity --review`.
  Other capabilities and archived changes also call it the governed workflow. Where
  another capability still names it, it names what this one says is gone.
- **Intent-driven change:** a change with `flow: 2`, described by
  `intent-first-workflow`.
- **Old change:** an open change without `flow: 2`.
- **Old records:** what the earlier workflow wrote: archived change folders with their
  approvals, reviews, reports and old-format intents and deltas, and the old ledger
  lines.
- **Old ledger line:** a line with `v` 1 or 2, or with no version, as the first line of
  this repository's ledger has.
- **Old format:** an intent file with Success Criteria and Validation, described by
  `intent-format`.

## Outcomes

### Outcome: No command offers the earlier workflow
The commands `fidelity` and `review` do not exist, with or without options, and no
command, option, help text or instruction offers an approval of a design, a task list,
a fidelity report or an archive. The steps `gate` knows are `intent`, `accept` and
`archive`.
*My call:* `gate <change> design` and `gate <change> tasks`, which answered as
`intent` so that older instructions held, are refused like any unknown step, with the
three steps named.

### Outcome: An old change is refused with one message
Every command that is given an old change refuses it with the same message and exit
code `2`, and records nothing. The message says that the earlier workflow is removed
and how to go on: keep what is needed of the old text, remove the change's folder, and
start an intent-driven change with `new`, under the same ID if wanted. `status` without
a change and `approve --all` name an old change with that message and go on with the
others, and `validate` reports it as an error.
*My call:* exit `2`, a project file the tool cannot use, so that `loop`, where `1`
means keep working, never tells an agent to go on.
*My call:* no command converts an old change. Its criteria and scenarios do not become
outcomes by rewriting headings, and there is none left here to convert.

### Outcome: Archived changes stay readable
A change archived under the earlier workflow is still known by its ID: `status` says
when it was archived, `verdict` takes a verdict on it and shows its criteria where it
shows them today, and `new --corrects` accepts it. Its folder stays in the archive as
it was written.

### Outcome: Old ledger lines stay readable
`ledger` lists the changes of old ledger lines with the scores they were recorded
with, in its text and its `--json`, and `ledger --check` accepts those lines as before.

### Outcome: The documentation describes one workflow
The documentation, the repository's agent instructions and the messages of the hook
and the guard describe the intent-driven workflow only. One page says what the earlier
workflow was, so far as a reader needs it to read the old records. The agent
instructions name one first step for every agent on a change: `status <change>`, then
the check of the `intent` gate.

### Outcome: The library reads the deltas the tool reads
The library's `parseDelta` and `checkDelta` read and check an intent-driven delta, of an
intent or of a spec, with the same result as `validate`. The library has no function
for the deltas of the earlier workflow.
*My call:* the two names stay and take the new meaning. The names that
`public-interfaces` lists then still hold, and nobody has to know that a second,
removed format existed.

## Constraints

### Constraint: No record is rewritten
No existing ledger line and no file in the archive is changed, moved or removed.

### Constraint: No open change is stranded
The earlier workflow is removed from this repository only while every open change in it
has `flow: 2`.

### Constraint: Intent-driven changes are unaffected
A change with `flow: 2` keeps its digests, gates, prompts, checks, report and ledger
line. An approval or acceptance recorded before this capability stays current.

### Constraint: The guards protect no less
The hook and the guard refuse for an intent-driven change all that they refused before,
and taking `flow: 2` out of an approved change still counts as closing its gate. They
still refuse an agent that writes `approvals:` or `reviews:` into any open change.
*My call:* the hook also keeps refusing the command lines `fidelity --review` and
`review`, because an older version of the tool may still be installed and run them.

### Constraint: No owner step is added
Nothing in this capability asks a person for a decision that was not asked before.

### Constraint: Plain files and existing dependencies
No runtime dependency is added.

## Out of Scope

What an old-format intent file is and how it is read, which `intent-format` describes.
Converting an old change or an old-format intent automatically. Making `flow: 2`
optional in `change.yaml`: it stays required, because it is what tells an intent-driven
change from an old one in the archive too. A file that collects a change's deviations
from its pull requests: assumptions in the spec and the report already hold them.
Rewording the passing mentions of the earlier workflow in other capabilities, which
are corrected when a change next touches them.

## Ethical Considerations

The old records hold decisions that named people made and scores they gave. Removing
the code must not make those decisions unreadable or change what they say, so the
records stay as written and the page about the earlier workflow says how to read them.
Their scores are shown as what they are, a judgement at the time, and are not compared
with the checks and verdicts of intent-driven changes.

Fewer approvals remain after this change, but none that anyone was still being asked:
every change already needed only a person's approval of its intent, and an acceptance
where something was unchecked. An old change is refused and never silently treated as
approved or as intent-driven, so a decision recorded for one kind of change never
stands for another.
