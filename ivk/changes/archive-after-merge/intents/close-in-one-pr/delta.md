# Delta: close-in-one-pr

## REPLACED Intent

A change is finished when it is archived: only then are its intent and spec the canonical ones and its line in the ledger. Today the closing pull request archives, so it holds a ledger line chained to the last line of `main`, the project README and canonical files as they are on `main` when it was cut. Two such pull requests always conflict: after one merges, the other takes its archive back, merges `main`, verifies, archives again and needs a fresh review. On 15 December 2026 that cost about fifteen extra rounds.

Success is that merging the closing pull request still finishes the change, while no pull request holds anything that depends on another one merging first. The pull request carries the code, the spec and a passing verify run; the archive is written after the merge, one at a time, by the same tool and the same rules. The owner approves and reviews as today and is asked nothing more.

## MODIFIED Outcomes

### Outcome: The closing pull request queues the archive
Supersedes: O1
`ivk archive <change> --queue` runs every check `archive` runs and writes nothing it publishes: it records that the change is ready to be archived after the merge. When the owner's acceptance is the only thing missing, it queues all the same; the job leaves the change queued, without failing, until the acceptance is on the default branch. `ivk instructions loop`, `README.md` and `CLAUDE.md` say that the closing pull request ends with it.

## ADDED Outcomes

### Outcome: The guard judges a queued archive from the pull request alone
For a pull request that queues an archive, the guard archives the change on a copy of the base branch and reports every finding it reports today for an archive in a pull request, including what the owner's decisions do not cover.

### Outcome: Two closing pull requests do not conflict
Two pull requests cut from the same commit that each queue the archive of a different change can both be merged without either being changed, when neither change alters a capability the other publishes.

### Outcome: Main archives what was queued, in merge order
After a merge to the default branch, a CI job archives every queued change, one at a time in the order they were merged, with `ivk archive` built from the default branch as it was before that merge. Before it pushes, it runs the guard and `ivk ledger --check` on each archive commit, and pushes no archive that either fails.

### Outcome: A refused archive is reported, not lost
When the job cannot archive a queued change, the change stays open and queued, the job records the reason on the default branch, still pushes the other archives, fails and names the reason, and `ivk status <change>` shows that reason and the agent's next step.

## ADDED Constraints

### Constraint: The pull request holds no ledger line
A pull request that queues an archive adds no ledger line, archive folder, canonical file or project README change for that change. The ledger, the canonical files and the README are written only on the default branch, by the job.

### Constraint: The code of a pull request never runs with write access
The job that pushes to the default branch runs no code of the merged pull request; checks that need that code run in a job without write access, and the archiving job reads their results.

### Constraint: The chain is unchanged
The ledger keeps its format and its chain: each line still carries the hash of the line before it, and `ivk ledger --check` reads lines written before this change as before.

## REPLACED Out of Scope

A merge queue: GitHub offers none for a repository owned by a person. A ledger line without its chain, chained later: it would need a new ledger format and still a writer after the merge. Archiving in the closing pull request stays possible by hand, for a project without CI. Changes without `flow: 2`. A CI guard finding for a closing pull request that neither archives nor queues: the instructions say it, as before.

## REPLACED Ethical Considerations

The person affected is the owner, whose approval and acceptance are the only decisions a person makes about a change. Today the owner reviews the archive itself; after this change the owner reviews what will be archived, and a job writes it. The harm to avoid is a job with write access to `main` that publishes something nobody approved, or that runs code a pull request brought in. Three things limit that: the guard proves before the merge what the archive will publish, the job runs only the tool from before the merge, and it runs the guard on its own commit before pushing. The job needs a credential that may push to `main`; the owner gives it once, and can take it back.
