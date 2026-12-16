# Delta: guard-coverage

## MODIFIED Outcomes

### Outcome: The ledger line matches the archive
When a pull request archives a change, the guard works out the facts from its files and from the base branch, ledger included, such as risk, counts, acceptance, decisions, moves and contexts, and fails when the ledger line differs. Every fact is compared in both directions: a fact the line holds that the archive does not give is a finding, and so is a fact the archive gives that the line lacks. A change that corrects an archived one passes when its line holds what its archive gives, whether the corrected change was archived on the base branch or earlier in the same pull request. When the facts cannot be worked out, the guard fails and says why; it never compares only the facts it could work out. A base ledger that cannot be read is such a case; a project with no ledger yet has no archived change. *My call (recommended):* the guard works the facts out as `archive` does, from the base ledger followed by the lines of the archives before it in the same pull request, and says it cannot when `archive` would stop. The other direction, working the facts out whatever stopped `archive`, would compare the line with facts `archive` never writes.

## ADDED Outcomes

### Outcome: A queued archive is judged with the base ledger
When a pull request queues an archive, the guard judges the change with the base branch's ledger too, as it judges an archive made in the pull request, so a queued correction is judged as `archive` judges it.
