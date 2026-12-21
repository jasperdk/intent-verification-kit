# Delta: guard-hardening

## ADDED Outcomes

### Outcome: An override can bring the spec edit it calls for
An owner's override of one approved file of an intent-driven change may share its pull request with edits to that change's files no gate counts (files under `specs/`, `design.md`, `tasks.md`). The intent gate the override closes stays a finding the owner's label covers, as it is when the override stands alone. So an override that leaves intent and spec disagreeing, and the spec edit that makes them agree again, land in one pull request that passes every required check. `docs/commands/guard.md` and `docs/ci.md` say so.

## ADDED Constraints

### Constraint: The label covers nothing more
Beside an override, the guard still fails what it fails today, with or without the label: a second approved file of the change changed, its approvals or reviews changed, a file outside that change's folder that the label does not cover today, and every finding the spec edit causes on its own. Without the label, an edit of an approved file fails as today. *My call:* a change of the earlier workflow, whose other gates count those files, gets no such companions.

### Constraint: Intent and spec still agree both ways
`ivk validate` keeps refusing a spec that serves an item the intent no longer has, and an intent item no spec criterion serves. The fix is the shared pull request, never a looser `validate`.
