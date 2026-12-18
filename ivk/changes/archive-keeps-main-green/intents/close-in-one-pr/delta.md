# Delta: close-in-one-pr

## ADDED Outcomes

### Outcome: The job checks the whole project after each archive
After each archive commit and before it pushes, the job runs `ivk validate` over the whole project, every other open change included, and every check of the canonical specs on that commit. *My call:* the reports the job reads today are of the commit before the archives, and a test may read what an archive writes, so they answer no check of an archive commit; the tests run again on the archive commits, in a job without the credential.

### Outcome: No archive turns the default branch red
The job never pushes a commit on which `validate` reports an error or a canonical check fails. Such an archive is left out and its change stays queued. *My call:* the job archives the changes queued after it again on the last sound commit and tests them again, so one change never holds up the others. A check that already fails before the archives refuses no change: the changes wait, and the job names the check as the default branch's.

### Outcome: The refusal says who acts
The job fails naming the failing check or the other change and its error. For a failing check the refusal names the test and the implementer's step: correct the change in a new pull request and queue it again. `ivk status <change>` shows it.

### Outcome: An archive waits only for a correction that can come first
An error an archive causes in another open change is on a named item of that change the archive moves, or on a criterion serving one, or it is not. The first kind is corrected after the archive, as "A named item is still bound" says: the archive goes ahead, and `validate` reports that error as a warning naming the item, the archive and the other change owner's step, so the default branch stays valid. *My call:* a warning only for an item moved by an archive dated on or after that change's `created` date. The second kind can be corrected so that it validates before and after the archive: the archived change stays queued without being queued again, `ivk status` of both changes names the other, the error and that its owner corrects it, and the first run after the correction archives the change.

### Outcome: The guard warns in the queuing pull request
For a pull request that queues an archive, the guard archives the change on a copy of the pull request's project and runs `validate`; each error the archive causes in another open change is a notice naming that change, the error and its kind, and does not fail the guard. *My call:* a notice, as the job handles both kinds. The guard runs no test.

## ADDED Constraints

### Constraint: Only the owner changes the job
The build changes `.github/workflows/archive.yml` and `scripts/archive-job.mjs`. The guard fails any pull request that changes them, and `force_high` covers the workflow, so the change is at `high` risk and the pull request that changes the job is the owner's step.
