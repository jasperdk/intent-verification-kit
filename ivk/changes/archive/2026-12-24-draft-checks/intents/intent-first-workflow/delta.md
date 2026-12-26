# Delta: intent-first-workflow

## MODIFIED Outcomes

### Outcome: A spec is checked against its intent
`validate` reports a criterion that serves nothing or serves a name the intent does
not have, an outcome no criterion serves at `standard` and `high`, a criterion
without a scenario, a scenario without a check, and a constraint that is neither
served by a criterion nor listed under Constraint Checks. One exception, the intent-only
state: while an open change has no spec file of its own (under
`specs/<capability>/`) for a capability, `validate` reports no outcome and no
constraint that the change adds or modifies there as unserved, so an intent that adds
or modifies items can be reviewed and approved alone, for a delta as for a new
capability. A delta that removes an item the canonical spec serves or checks still
needs a spec delta that removes that criterion or check. The intent-only state of that
capability ends when the change writes the spec file; from then on every rule above
applies as today. *My call:* it is read from the files, not a key in `change.yaml`, which is approved by
hash.

## ADDED Constraints

### Constraint: The intent-only state ends before a build counts
The `intent` gate requires what it requires today, and `approve` still refuses an
intent that does not validate. Every command that runs, replays or publishes checks
(`verify`, `verify --red`, `verify --replay`, `archive`, `archive --queue` and the
archive job) still refuses a change whose own spec does not cover an outcome or a
constraint it adds or modifies. `status` still names writing the spec as the agent's
step once the gate is open, so `ivk loop` keeps the agent working.
Canonical specs are checked as today.
