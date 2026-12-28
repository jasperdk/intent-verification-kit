# Close in one pull request

## Intent

A change is finished when it is archived: only then are its intent and spec the canonical ones and its line in the ledger. Today the closing pull request archives, so it holds a ledger line chained to the last line of `main`, the project README and canonical files as they are on `main` when it was cut. Two such pull requests always conflict: after one merges, the other takes its archive back, merges `main`, verifies, archives again and needs a fresh review. On 15 December 2026 that cost about fifteen extra rounds.

Success is that merging the closing pull request still finishes the change, while no pull request holds anything that depends on another one merging first. The pull request carries the code, the spec and a passing verify run; the archive is written after the merge, one at a time, by the same tool and the same rules. The owner approves and reviews as today and is asked nothing more.

## Domain Context

- **Closing pull request:** the pull request that completes the build of a `flow: 2` change. For a change without a task list it is the only one; for a change with a task list it is the pull request of the last task.
- **Canonical base:** the canonical `intent.md` of each capability a change touches, as it is when the owner approves. An approval records a hash of it, and today any difference makes the approval stale.
- **Named item:** an outcome or a constraint that a change's `delta.md` lists under `MODIFIED` or `REMOVED`, or the name of one it lists under `ADDED`.
- **Unrelated archive:** the archive of another change that alters a capability's canonical intent without altering, removing or adding under the same name any named item of this change.
- **Unmerged archive:** an archive whose ledger line is not on the default branch of the remote.
- **Default branch:** the branch `origin/HEAD` names, `main` in this repository.

## Outcomes

### Outcome: The closing pull request queues the archive
`ivk archive <change> --queue` runs every check `archive` runs and writes nothing it publishes: it records that the change is ready to be archived after the merge. When the owner's acceptance is the only thing missing, it queues all the same; the job leaves the change queued, without failing, until the acceptance is on the default branch. `ivk instructions loop`, `README.md` and `CLAUDE.md` say that the closing pull request ends with it.

### Outcome: An approval survives an unrelated archive
The intent approval of a change with a delta stays current when an unrelated archive changes the canonical base, so `openintend gate <change> intent` still exits `0` and the CI guard reports nothing for that change.

### Outcome: A named item is still bound
When another archive alters or removes a named item of a change, or adds an item under a name the change adds, the change's intent gate closes as it does today, and the reason names the item.

### Outcome: An unmerged archive can be taken back
One command restores an archived change to an open change, with the canonical files and the ledger as they were before its archive, when the archive is unmerged. *My call:* the command is `openintend archive <change> --undo`, and anyone may run it.

### Outcome: A merged archive is never taken back
For an archive whose ledger line is on the default branch, or when the default branch cannot be read, the command refuses with exit `1`, says why and writes nothing.

### Outcome: A branch that archived can follow main
After an archive is taken back, the branch can merge the default branch, be verified and be archived again with the CLI alone, without a hand edit to the ledger, a canonical file or the archive, and the CI guard accepts the resulting pull request.

### Outcome: An intent holds only what can be checked before the merge
`openintend instructions intent` and `openintend instructions elicit` say that an outcome must be checkable in the closing pull request, and that what only shows once the work is merged or in use belongs to the verdict or to a later change.

### Outcome: The guard judges a queued archive from the pull request alone
For a pull request that queues an archive, the guard archives the change on a copy of the base branch and reports every finding it reports today for an archive in a pull request, including what the owner's decisions do not cover.

### Outcome: Two closing pull requests do not conflict
Two pull requests cut from the same commit that each queue the archive of a different change can both be merged without either being changed, when neither change alters a capability the other publishes.

### Outcome: Main archives what was queued, in merge order
After a merge to the default branch, a CI job archives every queued change, one at a time in the order they were merged, with `ivk archive` built from the default branch as it was before that merge. Before it pushes, it runs the guard and `ivk ledger --check` on each archive commit, and pushes no archive that either fails.

### Outcome: A refused archive is reported, not lost
When the job cannot archive a queued change, the change stays open and queued, the job records the reason on the default branch, still pushes the other archives, fails and names the reason, and `ivk status <change>` shows that reason and the next step: the agent's fix, unless a standing block, a spent budget, a loop without progress or a gate that waits for the owner makes it the owner's, as the capability `loops` decides for any change.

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

### Outcome: A tool that does not build leaves the change queued
When the job pushes and the tool from before a queuing merge does not build, the change is treated as it is when its test verdict is missing: it stays queued, the job records no refusal and does not mark it left out, the run fails naming the build, and the next run archives it again without a new `--queue`. The same holds for any other failure that is not the commit's: a process that could not start or was stopped by a signal, or a guard or `ivk ledger --check` that stops without a result on the archive commit and on its parent alike. A check that stops without a result on the archive commit but runs to a result on its parent is the commit's: a refusal naming the implementer's step, as is a finding either check reports. `ivk status <change>` shows the change as queued for the archive job and names no step for the implementer. *My call:* the job writes no record for such a run, so the reason is in the failed run's output; a failure that persists makes every run of the job on the default branch fail, and acting on it is the owner's step, as the job is the owner's.

### Outcome: An interrupted job leaves nothing half-done
When `scripts/archive-job.mjs` is interrupted by SIGINT or SIGTERM during `retest`, `prepare` or `push`, it exits non-zero, starts no push after the signal, and leaves no worktree registered in the repository, no refusal record written but not committed, and no plan or verdict file that is only partly written. Its temporary folders are removed as the constraint "No temporary folder is left behind" of the capability `ivk` already says. The next run starts as if the interrupted one had not run. *My call:* a push already under way when the signal arrives is git's to finish or abandon; the steps of the workflow around the script (`npm ci`, the build) are out of scope.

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

## Constraints

### Constraint: No new step for a person
Nothing is added for a person to approve, accept or tick, at any risk class.

### Constraint: Recorded approvals keep their state
An approval recorded before this change is current afterwards wherever it is current today, without being recorded again.

### Constraint: Records on the default branch only grow
No command of this change removes or alters a ledger line, a canonical file or an archive folder that is on the default branch.

### Constraint: The rules for the agent stay
The agent still never records an approval, an acceptance or a verdict, and never edits the ledger, a canonical file or the archive by hand. Taking an archive back is done by the CLI.

### Constraint: A new capability is bound as today
A change that supplies a complete `intent.md` for a capability is bound to its canonical base exactly as today.

### Constraint: The pull request holds no ledger line
A pull request that queues an archive adds no ledger line, archive folder, canonical file or project README change for that change. The ledger, the canonical files and the README are written only on the default branch, by the job.

### Constraint: The code of a pull request never runs with write access
The job that pushes to the default branch runs no code of the merged pull request; checks that need that code run in a job without write access, and the archiving job reads their results.

### Constraint: The chain is unchanged
The ledger keeps its format and its chain: each line still carries the hash of the line before it, and `ivk ledger --check` reads lines written before this change as before.

### Constraint: Only the owner changes the job
The build changes `.github/workflows/archive.yml` and `scripts/archive-job.mjs`. The guard fails any pull request that changes them, and `force_high` covers the workflow, so the change is at `high` risk and the pull request that changes the job is the owner's step.

### Constraint: The job tests as CI does
Each job of the archive workflow that runs the project's tests runs them under the same conditions as CI's `verify` job does in a run of code, and the comparison goes both ways: neither side has a condition the other lacks or sets differently. The conditions are the checkout's history, the Node version, the effective test command with its arguments, and every environment variable on the test step and its job; for the archive workflow the effective command and environment are those `scripts/archive-job.mjs retest` runs the tests with, its defaults included. Exempt by name: the results path, which must be set on both sides and may differ in value; the commit checked out; and what does not reach the tests (the `setup-node` cache option, the pending hook reinstall step). A job counts as test-running by what its steps run (`npm test`, `vitest`, or the script's `retest`), not by its name, and every other job of both workflows, CI's `replay` job included, is named in the test as not compared, so a job the rule does not place fails the test. *My call:* CI's class decision of the open change `ci-skips-unchanged-code`, and any step that only chooses what runs for an owner record or a draft, are left out: the archive job is compared with CI's run of code, which runs the whole suite, so both constraints hold together. *My call:* the test replaces the history-depth test of #663, which it covers.

### Constraint: A followed push keeps the default branch green
Every commit a run pushes, also after a follow, has a verdict from tests run on that commit, and is pushed only when that verdict is sound, as `archive-keeps-main-green` promises. A push is a fast-forward and is never forced. When a followed tip is not sound before any archive, the run archives nothing on it, follows no further and fails naming that tip and what fails on it.

### Constraint: A newer run loses no work
Runs stay one at a time, and a run under way is never cancelled by a newer push. A pending run that GitHub replaces leaves its changes queued for the run that replaces it. A run that ends without pushing leaves the queue as it found it. No change is archived twice, also when a run that followed pushes and the run of a push it followed starts after it.

### Constraint: A follow keeps write access away from merged code
On every follow, the new tip's tests, its archive commits and their tests are made in jobs without the push credential, with the tools pinned from before each queuing merge. The job holding the credential starts no test, pushes only what those jobs made, and builds each pinned tool as it does today, also for a change queued by the move. *My call:* the bound lets one workflow run hold every follow as a fixed number of stages; their layout is the design's.

### Constraint: The job's edits come as a patch for the owner
The build's pull request does not touch `.github/workflows/archive.yml` or `scripts/archive-job.mjs`, which are the owner's: every edit to them is in one patch with the commands to apply and push it, for the owner, as for #682. The new tests fail until that commit is there. The guard and the deploy key are unchanged.

## Out of Scope

A merge queue: GitHub offers none for a repository owned by a person. A ledger line without its chain, chained later: it would need a new ledger format and still a writer after the merge. Archiving in the closing pull request stays possible by hand, for a project without CI. Changes without `flow: 2`. A CI guard finding for a closing pull request that neither archives nor queues: the instructions say it, as before. Holding merges while the job runs, a ruleset change, or any other way to drain the queue on a busy branch. Narrowing or reusing what a follow tests. A record on the default branch of a run that gave up. Cancelling a run under way. Changing what a left-out archive does, how the guard judges a queuing pull request, or what makes a commit sound.

## Ethical Considerations

The person affected is the owner, whose approval and acceptance are the only decisions a person makes about a change. Today the owner reviews the archive itself; after this change the owner reviews what will be archived, and a job writes it. The harm to avoid is a job with write access to `main` that publishes something nobody approved, or that runs code a pull request brought in. Three things limit that: the guard proves before the merge what the archive will publish, the job runs only the tool from before the merge, and it runs the guard on its own commit before pushing. The job needs a credential that may push to `main`; the owner gives it once, and can take it back.
