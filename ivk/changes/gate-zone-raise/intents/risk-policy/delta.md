# Delta: risk-policy

## MODIFIED Outcomes

### Outcome: The intent approval is a setting per class
`risk.<class>.intent` is `person` or `policy`, read at the change's governing class: the highest of its own risk, `default_risk` and the stored risk of every capability it touches. At `policy` the `intent` gate opens once the change validates, and `status`, `gate`, `loop` and `archive` follow it. A zone raise is the guard's: `gate` cannot know which paths a change will touch, so a pull request that touches a `force_high` zone needs a covering change of risk `high`, and the guard reports one without it. *My call:* where the policy opens the gate of a change whose own `risk` is below `high` in a project with zones, whatever its governing class, `gate` says that a zone path needs a change of risk `high`. *My call:* no named presets; the documentation shows the lights-off map as an example, and `high` is handed over only by naming it.

## MODIFIED Constraints

### Constraint: The default is today
Without an intent rule every command, record and guard result is as before, with two exceptions: the hook refuses an edit that weakens the policy, and *My call:* the acceptance rule is read from the default branch, so a checkout whose `acceptance` differs from it gets the default branch's answer. This repository keeps `person` at every class.
