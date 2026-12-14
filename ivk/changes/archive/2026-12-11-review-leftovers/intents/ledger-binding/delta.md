# Delta: ledger-binding

## MODIFIED Constraints

### Constraint: Archive and verdict decide as before
The hashes, the chain and the check change nothing in what `archive` and `verdict`
accept and refuse, or in their exit codes. A failing check does not block them. What
`archive` refuses on a branch that archived before the default branch moved is said by
`lasting-decisions`.
