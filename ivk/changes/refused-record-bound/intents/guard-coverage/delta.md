# Delta: guard-coverage

## ADDED Outcomes

### Outcome: The job's refusal record is the job's
A change's `refused.yaml` is written only by the archive job, on the default branch. When a pull request adds, alters or removes it, the guard reports a finding. As with the ledger and the archive that the job writes, the label `owner-step` does not cover that finding. `ivk status` and the next run of the archive job therefore read only what the job recorded. `docs/commands/guard.md`, `docs/ci.md` and `docs/file-formats.md` say so, and so do the README and CLAUDE.md where they list what the guard fails.

## ADDED Constraints

### Constraint: The job's own moves still pass
When `ivk archive` moves the record with its change folder, in a pull request or in the archive job's commit, that is no finding. Dropping a change folder as a whole is judged as it is today. Re-queuing a change needs no edit to the record and gets no new finding. *My call:* the record has no hand-edit path for the owner either; a record stops counting once the change is queued again, which is the one way past it.
