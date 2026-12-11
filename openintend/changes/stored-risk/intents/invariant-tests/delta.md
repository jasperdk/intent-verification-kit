# Delta: invariant-tests

## MODIFIED Outcomes

### Outcome: Nothing unverified is published
For generated sequences, an archive succeeds only when the latest verify run passed
on exactly the intent and spec that were approved and, at high risk, reviewed. A
refused archive leaves the project's files as they were. The ledger only ever gains
lines, one per archived change, and a capability's stored risk goes down only when the
approved change states it.

## MODIFIED Constraints

### Constraint: Tests only
Nothing under `src/`, `bin/` or `scripts/` uses these tests. *My call:* I recommend
this over the old text, which no check can show, so each high-risk change here costs an
acceptance.
