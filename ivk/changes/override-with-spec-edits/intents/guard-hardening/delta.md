# Delta: guard-hardening

## ADDED Outcomes

### Outcome: An override can bring the spec edit it calls for
An owner's override of one approved file of an intent-driven change may share its pull request with edits to that change's companion files: files under `specs/`, `design.md` and `tasks.md`, and no other. The label covers the intent gate this closes only when the override alone closes it: with the companion files as on the base branch, the gate is closed for the same reason. So an override that leaves intent and spec disagreeing, and the spec edit that makes them agree again, land in one pull request that passes every required check. The agent hands the spec edit to the owner, who pushes it to the override's branch; an agent's push there ends the owner's step as today. `docs/commands/guard.md` and `docs/ci.md` say so.

## ADDED Constraints

### Constraint: The label covers nothing more
Beside an override, the guard still fails what it fails today, with or without the label: a second approved file of the change changed, its approvals or reviews changed, a file of the change other than the companion files, a file outside that change's folder that the label does not cover today, and a gate the companion files close or help close. Companion files that change the capabilities the change touches, or its effective risk, are no override's companions. Without the label, an edit of an approved file fails as today. *My call:* a change of the earlier workflow, whose other gates count those files, gets no companions; the guard reads the flow from the base branch, since the override may be of `change.yaml`.

### Constraint: Intent and spec still agree both ways
`ivk validate` keeps refusing a spec that serves an item the intent no longer has, and an intent item no spec criterion serves. The fix is the shared pull request, never a looser `validate`.
