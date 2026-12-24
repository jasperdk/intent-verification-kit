# Spec delta: close-in-one-pr

## ADDED Criteria

### Criterion: A run that finds the branch moved archives on the new tip
Serves: A run follows a moving default branch
Each attempt of the archive job, its first included, SHALL start on the default branch's tip at that moment. When at push time the default branch is past the commit the run tested, or the push is rejected as not a fast-forward, the job SHALL make the archive commits again on the new tip for every change still queued there, in queuing order with each change's own pin, test the new tip and each new archive commit with no verdict of another commit reused, and push the sound ones in the same run, naming each tip it followed.

#### Scenario: Main moves once while the job runs
- GIVEN a default branch with two queued changes, and a pull request that merges after the job has tested its archive commits and before it pushes
- WHEN the job pushes
- THEN it archives both changes on the new tip in queuing order, each archive commit tested on that tip, and names both tips in its output
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run follows a default branch that moved before the push"`

#### Scenario: Main moves in the last moment
- GIVEN a queued change, and a merge after the job's last look at the tip and before its `git push`
- WHEN the push is rejected as not a fast-forward
- THEN the run follows the new tip as for any other move, and does not fail for the rejected push
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a push rejected as not a fast-forward is followed as a move"`

#### Scenario: A run starts on the current tip
- GIVEN a run started by a push of commit T1, and a default branch at T2 when its first attempt starts
- WHEN the run starts
- THEN its first attempt tests T2 and makes the archive commits on T2, and counts no follow for T1
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "each attempt starts on the default branch's tip at that moment"`

#### Scenario: A tree equal to a tested one is tested again
- GIVEN a run that tested archive commits on T1, and a move to T2 whose tree equals T1's
- WHEN the run follows to T2
- THEN each archive commit made on T2 is tested on T2 and no verdict of a commit on T1 is used
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a follow reuses no verdict of another commit"`

### Criterion: A run gives up after three follows and says so
Serves: Following is bounded and the run says when it gives up
The archive job SHALL follow the default branch at most three times after its first attempt. When the branch has moved again after the last follow, it SHALL push nothing, record no refusal, leave every change queued, fail, and print that it gave up on a moving default branch, each tip it tested, the tip the branch moved to, and the queued changes in archive order with the date of each queuing merge.

#### Scenario: Main moves four times
- GIVEN a default branch with a queued change, and a merge after each of four attempts to push
- WHEN the job runs
- THEN it pushes nothing, the change stays queued with no refusal record, the run fails, and the output names the four tips tested, the last tip and the change with its queuing date
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run gives up after three follows and names the tips and the queue"`

### Criterion: A failed run lists at least one cause
Serves: A stopped run names what failed
Every non-zero exit of `scripts/archive-job.mjs` SHALL print at least one cause and write it to the step summary; a verdict that marks a commit not sound without naming a failure SHALL be reported as such, naming the commit and the step. The archive workflow SHALL end with a step that runs whatever happened before and names each job that failed, timed out or was skipped by a failure, with its result.

#### Scenario: An unsound default branch with no named failure
- GIVEN a default branch whose verdict before any archive is not sound and names no failing check or error
- WHEN the job pushes
- THEN it fails, and its output and step summary say that the verdict names no failure, with the commit and the step that holds the reason
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a failed run never lists an empty cause"`

#### Scenario: Every exit path names a cause
- GIVEN every non-zero exit of the script, and every job of the workflow failing, timing out or being skipped by a failure in turn
- WHEN the run ends
- THEN each script exit prints a cause, and the last step names each job that did not succeed with its result
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every failed run of the archive job names a cause"`

### Criterion: The order of the queue survives follows and runs
Serves: Changes queued longest are archived first
The archive job SHALL archive queued changes in the order their queuing merges entered the default branch, put a change queued by a followed move after those already in the run, and start the next run with the change queued longest after a run that gave up, failed or was interrupted.

#### Scenario: A change queued while the job follows
- GIVEN a queued change, and a move of the default branch that queues a second change
- WHEN the job follows the move, and in a second case gives up
- THEN the first change is archived before the second, and after the give-up the next run archives the first change first
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "changes queued longest are archived first across follows and runs"`

### Criterion: The CI page describes following
Serves: The documentation says how a run follows the default branch
`docs/ci.md` SHALL describe how a run follows a moving default branch, what it tests again, the bound and its cost, what a run that gives up prints, the order, that a busy branch can still hold the queue, and how a newer push's run relates to one under way, and SHALL NOT say that a run that finds the branch moved leaves its changes to the newer run. The README SHALL say it in brief.

#### Scenario: The pages say it
- GIVEN the CI page and the README
- WHEN a reader looks for what the archive job does when the default branch moves
- THEN both say the run follows it, up to three times, what it prints when it gives up, and that a busy branch can still hold the queue
- CHECK: `npx vitest run tests/archive-after-merge/docs.test.ts -t "the CI page and the README say how the archive job follows a moving default branch"`

## ADDED Constraint Checks

### Constraint: A followed push keeps the default branch green
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a followed push pushes only commits with a sound verdict of their own"`

### Constraint: A newer run loses no work
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "a newer run cancels no run under way and a replaced run loses no change"`
- CHECK: `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run after one that followed and pushed archives no change twice"`

### Constraint: A follow keeps write access away from merged code
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"`

### Constraint: The job's edits come as a patch for the owner
- CHECK: `npx vitest run tests/archive/workflow.test.ts -t "the guard still fails a pull request that changes the archive job"`
