# Delta: close-in-one-pr

## ADDED Outcomes

### Outcome: The job checks the whole project after each archive
After each archive commit and before it pushes, the job runs `ivk validate` over the whole project, every other open change included, and every check of the canonical specs on that commit. *My call:* the test reports the job reads today are of the commit before the archives, and a test may read the files an archive writes, so they answer no check of the archive commit; the tests run again on the archive commits, in a job without the credential, and the canonical checks are answered from those reports.

### Outcome: No archive turns the default branch red
An archive commit on which `validate` reports an error or a canonical check fails is not pushed, and its change stays queued; the archives before it are still pushed. The job never pushes a commit on which `validate` reports an error or a canonical check fails. A check that already fails before the archive refuses no change: the changes wait, and the job names the check as the default branch's.

### Outcome: The refusal says who acts
The job fails and names the failing check or the other change and its error. For a failing check, the refusal names the test and the implementer's next step: correct the change in a new pull request and queue it again. `ivk status <change>` shows it, as for any refusal.

### Outcome: An archive waits for an open change it breaks
When the archive only makes `validate` report an error in another open change, the archived change stays queued without being queued again, `ivk status` of both changes names the other one, the error and that its owner corrects it, and the first run after the correction is on the default branch archives the change. *My call:* the archive waits; going ahead would push a red default branch, and the archive is not what is wrong.

### Outcome: The guard warns in the queuing pull request
For a pull request that queues an archive, the guard archives the change on a copy of the pull request's project and runs `validate` on it; each error the archive causes in another open change is a notice naming that change and the error, and does not fail the guard. *My call:* a notice, not a finding: the job waits anyway, and the other change may not be the pull request author's. The guard runs no test, so a check that fails only after the archive shows first in the job.

## ADDED Constraints

### Constraint: Only the owner changes the job
The build changes `.github/workflows/archive.yml` and `scripts/archive-job.mjs`. The guard fails any pull request that changes them, and `force_high` covers the workflow, so the change is at `high` risk and the pull request that changes the job is the owner's step.
