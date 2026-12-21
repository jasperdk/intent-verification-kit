# Delta: close-in-one-pr

## ADDED Outcomes

### Outcome: A run follows a moving default branch
When the archive job is ready to push and the default branch has moved past the commit it tested, the same run goes on: it makes the archive commits again on the new tip for every change still queued there, each with its own pin and in queuing order, tests the new tip and each new commit as `retest` does, and pushes the sound ones. A change queued by the move joins the run after the others. Its output names each tip followed. *My call:* the move requires every check again on each commit made on the new tip, not narrowed by the paths the move changed, as a test may read any file; a verdict is reused only for a commit whose git tree equals one already tested.

### Outcome: Following is bounded and the run says when it gives up
A run follows the default branch at most three times after its first attempt. When the branch has moved again after the last follow, the run pushes nothing, records no refusal and leaves every change queued. It fails, saying that it gave up on a moving default branch, naming each tip it tested and the tip the branch moved to, and listing the queued changes in archive order, each with the date of its queuing merge. *My call:* three follows, so a run takes at most about four test runs of wall time; giving up fails the run, where today it exits `0`, so a held-up queue shows.

### Outcome: A stopped run names what failed
Every run of the archive job that exits non-zero names at least one cause in its output and in the run's step summary: a failing check, a `validate` error, a refusal, a step that did not run, or why it gave up. A default branch that is not sound before any archive is named with each failing check and error on it. When a verdict marks a commit not sound but names no check or error (no test report, or one it cannot read), the run says so and names the commit and the step whose output holds the reason. No run fails with an empty list.

### Outcome: Changes queued longest are archived first
Queued changes are archived in the order their queuing merges entered the default branch, across follows and across runs. A run that gives up, fails or is interrupted moves no change back in line, so the next run starts with the change queued longest. A left-out archive keeps today's rule for the changes after it.

### Outcome: The documentation says how a run follows the default branch
`docs/ci.md` (the archive job) says how a run follows a moving default branch, what it tests again, the bound, what a run that gives up prints, the order, and how a newer push's run relates to one under way, in place of today's paragraph. The README says it in brief where it describes the job.

## ADDED Constraints

### Constraint: A followed push keeps the default branch green
Every commit a run pushes, also after a follow, has a verdict from tests run on that commit and is pushed only when that verdict is sound, as `archive-keeps-main-green` promises. A push is a fast-forward and is never forced. When a followed tip is not sound before any archive, the run archives nothing on it, follows no further and fails naming that tip and what fails on it.

### Constraint: A newer run loses no work
Runs stay one at a time, and a run under way is never cancelled by a newer push. A pending run that GitHub replaces with a newer one leaves its changes queued for the run that replaces it. A run that ends without pushing leaves the queue as it found it. After a run that followed pushes, the run of the push it followed archives none of those changes twice.

### Constraint: A follow keeps write access away from merged code
On every follow, the new tip's tests, its archive commits and their tests are made in jobs without the push credential, with the tools pinned from before each queuing merge. The job holding the credential starts no test and pushes only what those jobs made. *My call:* the bound lets one workflow run hold every follow as a fixed number of stages; their layout is the design's.

### Constraint: The job's edits come as a patch for the owner
`.github/workflows/archive.yml` and `scripts/archive-job.mjs` are the owner's, and the guard fails a pull request that changes them. The build's pull request does not touch them: every edit to them is in one patch with the commands to apply and push it, which the owner applies to the build's branch, as for #682. The new tests fail until that commit is there. The guard and the deploy key are unchanged.

## REPLACED Out of Scope

A merge queue: GitHub offers none for a repository owned by a person. A ledger line without its chain, chained later: it would need a new ledger format and still a writer after the merge. Archiving in the closing pull request stays possible by hand, for a project without CI. Changes without `flow: 2`. A CI guard finding for a closing pull request that neither archives nor queues: the instructions say it, as before. Holding merges while the job runs, or a ruleset change. Narrowing what a follow tests by changed paths. A record on the default branch of a run that gave up. Cancelling a run under way. Changing what a left-out archive does, how the guard judges a queuing pull request, or what makes a commit sound.
