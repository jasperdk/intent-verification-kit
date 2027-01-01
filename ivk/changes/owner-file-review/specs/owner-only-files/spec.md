# Spec: owner-only-files

## Criteria

### Criterion: An owner's approval at the head lets the script through
Serves: An owner's review lets the reviewed file through
Where the route is on, the guard SHALL pass a change of the archive job's script when an owner's counted review approves the pull request at its head commit, and SHALL report a notice that names the review, the commit and the file. The archive job's workflow SHALL keep its finding whatever the review.

#### Scenario: The owner approves the script at the head
- GIVEN a base branch that names an owner and turns the route on, and a pull request a worker opened and pushed that changes only the archive job's script
- WHEN the owner's latest review approves it at the head commit and the guard runs
- THEN the guard passes, with a notice naming the review, the head commit and the script
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner's approval at the head lets the script through"`

#### Scenario: The workflow is not on the route
- GIVEN the same, but the pull request changes only the archive job's workflow
- WHEN the owner approves it at the head and the guard runs
- THEN the guard fails on the workflow, and the finding says the route does not cover it
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the workflow keeps its finding whatever the review"`

### Criterion: Only a worker's pull request takes the route
Serves: Only a worker's pull request takes the route
The route SHALL let nothing through unless GitHub shows that a login not in owners opened the pull request and made every push to its branch.

#### Scenario: An owner opened or pushed
- GIVEN the owner's approval at the head
- WHEN an owner opened the pull request, or any push to its branch was an owner's
- THEN the finding stays and says an owner opened or pushed to it
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner who opened or pushed keeps the finding"`

### Criterion: Only the reviewed bytes land
Serves: Only the bytes that land pass
The guard SHALL keep the finding when the approval is not at the head that is judged, when the base branch's tip changed the script since the merge base, when GitHub reports no rule on the default branch that requires a branch to be up to date, or when any owner's counted review asks for changes.

#### Scenario: The head is not the reviewed commit
- GIVEN the owner's approval at an earlier commit, or a checkout that is not the head GitHub names
- WHEN the guard runs
- THEN the finding stays and names the head commit
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an approval at another commit does not count"`

#### Scenario: The base branch changed the script
- GIVEN the owner's approval at the head, and a base branch whose tip changed the script after the branch started
- WHEN the guard runs
- THEN the finding stays and says the base branch changed the script
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: a base branch that changed the script keeps the finding"`

#### Scenario: No rule requires an up-to-date branch
- GIVEN the owner's approval at the head
- WHEN GitHub reports no active rule requiring the branch to be up to date, or the pull request is not into the default branch
- THEN the finding stays and says so
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: without the up-to-date rule the finding stays"`

#### Scenario: An owner asks for changes
- GIVEN one owner's approval at the head
- WHEN another owner's latest review asks for changes, or a later review of the approving owner was dismissed
- THEN the finding stays
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: an owner's request for changes keeps the finding"`

### Criterion: The script travels alone
Serves: Nothing rides along
A pull request SHALL take the route only when the script is the one path of the repository it changes; every other finding SHALL be judged as without the route.

#### Scenario: Another file rides along
- GIVEN the owner's approval at the head
- WHEN the pull request also changes another file, the archive job's workflow included
- THEN the script keeps its finding, which names the other file
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: another file beside the script keeps the finding"`

#### Scenario: Other findings stay
- GIVEN a pull request on the route with a passing approval
- WHEN the guard judges the rest of the pull request, with and without the label
- THEN the findings that do not concern the script are those it gives without the route
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the rest is judged as without the route"`

### Criterion: Only a review proves it
Serves: The proof is a review, never a commit
The guard SHALL take the owner's decision from an owner's review as GitHub gives it, and from no commit author, committer, label, pull request text or file.

#### Scenario: Everything but a review
- GIVEN a pull request whose commits carry the owner as author and committer, with the label owner-step, a file and a text that claim the owner's approval
- WHEN no owner reviewed it, or a review was edited by another login
- THEN the finding stays
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: no commit, label, text or file proves the decision"`

### Criterion: The review check stays separate
Serves: The review verdict is still needed
The owner's file approval SHALL NOT count as a review verdict, and a review verdict SHALL NOT count as an owner's file approval.

#### Scenario: Neither stands in for the other
- GIVEN an owner's plain approving review at the head, and a named reviewer's "Verdict: approved" at the head
- WHEN the review check and the guard judge them
- THEN the review check finds no verdict in the owner's review, and the guard does not pass the script on the reviewer's verdict
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: a file approval is no review verdict"`

### Criterion: A review runs the guard again
Serves: A review is judged when it is given
Where owners are named and the route is on, the guard workflow `ivk hooks install` writes SHALL run again when a review is submitted, edited or dismissed, by re-running the pull request's own guard run from the base branch, without running the pull request's code. Where the route is off, the workflow SHALL be as before.

#### Scenario: The workflow with the route on
- GIVEN a project that names owners
- WHEN the route is turned on and the hooks are installed
- THEN the guard workflow also runs on the review relay's completion, and a job with only the right to re-run workflows re-runs the guard's run for the reviewed commit; with the route off the workflow is unchanged and current
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the guard workflow runs again on a review"`

### Criterion: The findings name what the owner reviews
Serves: The guard names what the owner reviews
The finding for a changed script SHALL name the script and the head commit, and say that an owner's approving review at that commit lets it through, or why it cannot.

#### Scenario: Each reason is named
- GIVEN a changed script
- WHEN the route is off, an owner opened or pushed, or another file rides along
- THEN the finding names the script, the head commit and the reason
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the findings say what the owner reviews"`

### Criterion: The setting is the owner's
Serves: The route is the owner's, off by default
The route SHALL be off unless `owner_file_review` is true on the base branch and owners are named; a change of the setting SHALL be a finding only an owner's label covers; `validate` SHALL report a value that is not a boolean.

#### Scenario: Off by default
- GIVEN an owner's approval at the head of a worker's pull request changing the script
- WHEN the setting is missing, false, or no owners are named
- THEN the finding stays and says the route is off
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the route is off by default"`

#### Scenario: Changing the setting
- GIVEN a pull request that turns the setting on or off, or writes a value that is not a boolean
- WHEN the guard and validate run
- THEN the guard reports an owner-step finding, and validate reports the value that is not a boolean
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the setting changes only by the owner"`

### Criterion: The documentation describes the route
Serves: The documentation drops the bypass
The README, `docs/ci.md` and `docs/commands/guard.md` SHALL describe the route for the script in place of the hand commit and bypass, keep those for the workflow and for an owner's own pull request, and say what the review proves and that it proves nothing where an agent acts through an owner's account.

#### Scenario: The pages say it
- GIVEN the documentation
- WHEN it is read
- THEN each page names `owner_file_review`, the review at the head commit, the bypass kept for the workflow and an owner's pull request, and what the review does not prove
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the documentation describes the route"`

### Criterion: The base branch judges
Serves: The judge is the base branch
The setting and the owners SHALL be read from the base branch, and GitHub SHALL be asked with read access only.

#### Scenario: A pull request that turns the route on for itself
- GIVEN a base branch with the route off, or without the pull request's author among owners
- WHEN a pull request turns the route on, or names itself an owner, and changes the script with an owner's approval
- THEN the finding stays, beside the finding for the setting or the names
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the setting and the owners come from the base branch"`

#### Scenario: Read access only
- GIVEN the guard run through the built binary with a stand-in for GitHub
- WHEN it judges the route
- THEN it asks only questions that read, and the guard job keeps read-only permissions
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the guard asks GitHub with read access"`

### Criterion: What is not known fails
Serves: Not knowing fails
When GitHub cannot be asked, or a review's author, state, commit or time, or a push's author, cannot be read, the finding SHALL stay and say why.

#### Scenario: GitHub does not tell
- GIVEN the owner's approval at the head
- WHEN GitHub cannot be asked, the pull request comes from a fork, or a review or push lacks its author, state, commit or time
- THEN the finding stays and gives the reason
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: what GitHub does not tell keeps the finding"`

### Criterion: The rest stays
Serves: The rest stays
The label SHALL never let an owner-only file through, approve-by-review SHALL count reviews as before, and no runtime dependency SHALL be added.

#### Scenario: The label and the other routes
- GIVEN a changed script or workflow with the label owner-step from a named owner
- WHEN the guard runs, and approve-by-review counts the same reviews
- THEN the owner-only files keep their findings, approve-by-review gives what it gave before, and the runtime dependencies are commander and yaml
- BASELINE: the label never covered an owner-only file, approve-by-review counted reviews so before this change, and the dependencies were these; the check keeps them after it
- CHECK: `npx vitest run tests/owner-file-review.test.ts -t "owner-file-review: the label and the other routes stay"`

## Constraint Checks

### Constraint: Only where workers have their own identity
- CHECK: none (it rests on the owner's decision on #31 that the factory's workers act under their own GitHub identity and never hold an owner's token; no test in this repository can see which accounts hold which tokens)

## Assumptions

### Assumption: Removing the script is not on the route
The intent lets the reviewed file through; a removal leaves no file to review and would stop the archive job, so a removed script keeps its finding.

### Assumption: The run's time bounds the reviews
A review counts when it was submitted no later than the guard asks; approve-by-review's bound is the merge, which has not happened when the guard runs.

### Assumption: An edit by the reviewer is no doubt
The intent counts a review "not edited by another login"; an edit by the reviewer's own login keeps it counted, since the text does not carry the decision here.

### Assumption: Only the default branch
The up-to-date rule is read for the default branch, so a pull request into another branch keeps the finding.
