# Delta: intent-format

## MODIFIED Outcomes

### Outcome: Canonical capabilities keep their validation risk
`validate` checks a canonical capability at `low`, the least any change asks, because it was
checked at its change's risk when it was archived. `--risk` overrides that.

### Outcome: The merged intent is what is validated
For a delta file, `validate` also applies it and checks the merged intent at the change's risk.

## REMOVED Outcomes

### Outcome: Stored risk never falls
Archive stores no risk on a capability any more (`stored-risk`).
