# Delta: risk-zones

## MODIFIED Outcomes

### Outcome: The zones of a project are read and checked
`force_high` in `config.yaml` is a list of path patterns that Intent Verification Kit reads. `ivk validate` reports a value that is not a list of patterns as an error, and a pattern that matches no file of the project as a warning.

### Outcome: A pull request that touches a zone needs a change at high risk
The guard reports a finding for each zone path in a pull request that has no covering change. The finding names the path, the zone it matched and what to do: raise the change's risk to `high`, which the owner approves. *My call:* the guard decides this from the diff against the base branch and the changes on the branch, because Intent Verification Kit has no record of which files a change touched; a pull request with a covering change passes for all its zone paths.

## MODIFIED Constraints

### Constraint: No new runtime dependency
Pattern matching uses Node's own modules or Intent Verification Kit's own code. The runtime dependencies stay `commander` and `yaml`.
