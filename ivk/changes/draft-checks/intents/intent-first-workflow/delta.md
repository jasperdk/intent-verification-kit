# Delta: intent-first-workflow

## MODIFIED Outcomes

### Outcome: A spec is checked against its intent
`validate` reports a criterion that serves nothing or serves a name the intent does
not have, an outcome no criterion serves at `standard` and `high`, a criterion
without a scenario, a scenario without a check, and a constraint that is neither
served by a criterion nor listed under Constraint Checks. One exception, the draft
state: while an open change has no spec file of its own (`spec.md` or `delta.md`
under `specs/<capability>/`) for a capability, `validate` reports no outcome and no
constraint that the change adds or modifies there as unserved, so an intent alone can
be reviewed and approved, for a delta as for a new capability. The draft state of that
capability ends when the change writes the spec file; from then on every rule above
applies as today. *My call:* the draft state is read from the files, with no key in
`change.yaml`: that file is approved by hash, so a key there would have to stay after
the approval or close the gate when removed.

## ADDED Constraints

### Constraint: The draft state ends before a build counts
The `intent` gate requires what it requires today, and `approve` still refuses an
intent that does not validate. `verify`, `verify --red` and `archive` still refuse a
change whose own spec does not cover an outcome or a constraint it adds or modifies,
and `status` still names writing the spec as the agent's step once the gate is open.
Canonical specs are checked as today.
