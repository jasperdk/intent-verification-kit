# Delta: close-in-one-pr

## ADDED Outcomes

### Outcome: A run follows a moving default branch
Each attempt of an archive run, its first included, starts on the default branch's tip at that moment, not on the commit that started the run. When the default branch has moved past the tested commit at push time, or the push is rejected as not a fast-forward, the same run makes the archive commits again on the new tip for every change still queued there, each with its own pin and in queuing order, tests the new tip and each new commit as `retest` does, and pushes the sound ones. A change queued by the move joins after the others. The output names each tip followed. *My call:* every check runs again on each commit made on the new tip, with no reuse of another commit's verdict.

### Outcome: Following is bounded and the run says when it gives up
A run follows the default branch at most three times after its first attempt. When the branch has moved again after the last follow, the run pushes nothing, records no refusal and leaves every change queued. It fails, saying that it gave up on a moving default branch, naming each tip it tested and the tip the branch moved to, and listing the queued changes in archive order with the date of each queuing merge. *My call:* three follows; an attempt is two test runs one after the other (20 to 30 minutes here), so a run that gives up has taken about 1.5 to 2 hours. Giving up fails the run, where today it exits `0`.

### Outcome: A stopped run names what failed
Every failed run of the archive job names at least one cause in its step summary. The script names each failing check by its test selection, each `validate` error, each refusal, why it gave up, and, for a verdict that marks a commit not sound but names no failure (no test report, or one it cannot read), that fact with the commit and the step to read. A last step that runs whatever happened before names each job that failed, timed out or was skipped by a failure, with its result. No run fails with an empty list.

### Outcome: Changes queued longest are archived first
Queued changes are archived in the order their queuing merges entered the default branch, across follows and across runs. No run that ends without pushing moves a change back in line. A left-out archive keeps today's rule. This is an order, not a promise that the queue drains: while merges come faster than one attempt, every run gives up, nothing is archived, and the red runs are the only signal.

### Outcome: The documentation says how a run follows the default branch
`docs/ci.md` (the archive job) and, in brief, the README describe the outcomes and constraints above, the bound's cost and the limit on a busy branch among them, in place of today's paragraph.

## ADDED Constraints

### Constraint: A followed push keeps the default branch green
Every commit a run pushes, also after a follow, has a verdict from tests run on that commit, and is pushed only when that verdict is sound, as `archive-keeps-main-green` promises. A push is a fast-forward and is never forced. When a followed tip is not sound before any archive, the run archives nothing on it, follows no further and fails naming that tip and what fails on it.

### Constraint: A newer run loses no work
Runs stay one at a time, and a run under way is never cancelled by a newer push. A pending run that GitHub replaces leaves its changes queued for the run that replaces it. A run that ends without pushing leaves the queue as it found it. No change is archived twice, also when a run that followed pushes and the run of a push it followed starts after it.

### Constraint: A follow keeps write access away from merged code
On every follow, the new tip's tests, its archive commits and their tests are made in jobs without the push credential, with the tools pinned from before each queuing merge. The job holding the credential starts no test, pushes only what those jobs made, and builds each pinned tool as it does today, also for a change queued by the move. *My call:* the bound lets one workflow run hold every follow as a fixed number of stages; their layout is the design's.

### Constraint: The job's edits come as a patch for the owner
The build's pull request does not touch `.github/workflows/archive.yml` or `scripts/archive-job.mjs`, which are the owner's: every edit to them is in one patch with the commands to apply and push it, for the owner, as for #682. The new tests fail until that commit is there. The guard and the deploy key are unchanged.

## REPLACED Out of Scope

A merge queue: GitHub offers none for a repository owned by a person. A ledger line without its chain, chained later: it would need a new ledger format and still a writer after the merge. Archiving in the closing pull request stays possible by hand, for a project without CI. Changes without `flow: 2`. A CI guard finding for a closing pull request that neither archives nor queues: the instructions say it, as before. Holding merges while the job runs, a ruleset change, or any other way to drain the queue on a busy branch. Narrowing or reusing what a follow tests. A record on the default branch of a run that gave up. Cancelling a run under way. Changing what a left-out archive does, how the guard judges a queuing pull request, or what makes a commit sound.
