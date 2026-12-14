# Delta: ledger-binding

## MODIFIED Constraints

### Constraint: Only the CLI writes the ledger
The ledger is still written only by `archive` and `verdict`, and the check only reads. No command rewrites or repairs a line that is on the default branch. `archive` may move a branch's own lines, which are not there yet, behind the default branch's lines, and then changes only the hash each holds of the line before it.
