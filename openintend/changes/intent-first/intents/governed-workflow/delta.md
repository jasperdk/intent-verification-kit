# Delta: governed-workflow

## ADDED Constraints

### Constraint: Applies to changes without flow 2
This capability describes changes whose `change.yaml` has no `flow: 2`. A change with
`flow: 2` is gated, verified and archived as the intent-first workflow capability
describes.

## MODIFIED Constraints

### Constraint: All dials are Red
Gates treat every step of a governed change as Red. Amber, Green and per-agent dials
are not built and are not planned: an intent-first change is gated by its risk class
instead.

### Constraint: Existing records stay valid
Approvals and reviews recorded by the earlier commands keep working. For a change
without `flow: 2` no file format changes, and `gate` and `archive` are unchanged.
