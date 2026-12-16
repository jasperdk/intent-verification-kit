# Delta: approved-archive

## ADDED Outcomes

### Outcome: What the archive command refuses, the guard fails
For every change a pull request archives or queues, the guard fails, with or without the label, when `ivk archive` would refuse it on the base branch, and names the refusal. A queued change is judged as `archive --queue` judges it, so a missing acceptance the archive job waits for is no finding. Today the guard repeats only the gates. *My call (recommended):* this holds in general, not only for the gates: also for what a change corrects, its decision records, its items and the other rules `archive` applies before it publishes, because an archive those rules would stop is not one the workflow allows, whoever approved the change. Left out are the refusals that depend on what only the agent's machine knows: running the checks, the state of the working tree and the moment it ran. The guard runs no check. The cost: a pull request that relaxes one of these rules cannot also archive on the relaxed rule, since the guard comes from the base branch; the relaxation is merged first.
