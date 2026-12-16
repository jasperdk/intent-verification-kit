# Delta: guard-coverage

## MODIFIED Outcomes

### Outcome: The ledger line matches the archive
When a pull request archives a change, the guard works out the facts from its files and from the base branch, ledger included, such as risk, counts, acceptance and decisions, and fails when the ledger line differs. A change that corrects an archived one and records decisions passes when its line holds what its archive gives.
