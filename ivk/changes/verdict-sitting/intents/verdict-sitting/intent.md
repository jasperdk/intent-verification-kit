# verdict-sitting

## Intent

The verdict is how the owner says whether a change did what was asked, once it is in use.
Here 59 changes are archived and none has a verdict. Nothing reminds the owner, and
recording several takes one pull request each, each waiting for the one before.

Success: the owner sees which changes are waiting for a verdict where they already look,
and records several in one sitting with one pull request. Nothing blocks, and nothing is
asked of anyone who does not want it.

## Domain Context

- **Verdict:** the owner's judgement of an archived change in use: met, partly or missed.
- **Waiting for a verdict:** an archived change that has been in use for a while and has none.
- **Sitting:** one run of a command at a terminal in which the owner answers several questions.

## Outcomes

### Outcome: Waiting changes are named
The overview of `ivk status` ends with the changes waiting for a verdict, oldest first, with the command that records one. *My call (recommended):* in use for at least 7 days, and at most 5 named, with a count of the rest.

### Outcome: Several verdicts in one sitting
`ivk verdict --all` asks about each waiting change in turn, as `ivk verdict` asks about one, and offers to skip it. *My call (recommended):* the same 7 days as above, so the list and the sitting agree.

### Outcome: One pull request for the sitting
The verdicts of one sitting are published together: one commit and one pull request, as `approve --all` does for approvals. A sitting where nothing was recorded publishes nothing.

## Constraints

### Constraint: Nothing waits for a verdict
No gate, exit code or other command depends on a verdict or on this list. `status` exits as it does today.

### Constraint: A verdict is still only the owner's
The rules for one verdict hold for each verdict of a sitting: an interactive terminal, numbered choices, nothing preselected, no name recorded, and the hook and the guard refuse it to an agent as today. The ledger line is the same.

### Constraint: Only the owner is reminded
The list is for the owner. An agent that reads `status` is not told to act on it.

## Out of Scope

Reminders outside the tool, such as e-mail or issues. Verdicts for changes archived before verdicts existed are offered like any other, with no special handling. Changing what a verdict means or how `ledger` counts it.

## Ethical Considerations

It affects only the owner. The risk is nagging: a list that never goes away turns into noise, so it stays short, waits a week, and every change can be skipped. A verdict given to clear a list is worth less than none, so nothing ever forces one.
