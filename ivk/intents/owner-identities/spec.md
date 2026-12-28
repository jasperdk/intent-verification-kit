# Spec: owner-identities

## Criteria

### Criterion: A project names its owners in its settings
Serves: A project names its owners
Intent Verification Kit SHALL read `owners` in `ivk/config.yaml` as a list of GitHub logins, an absent key or an empty list naming no one. `ivk validate` SHALL report a value that is not a list, or an entry that is not a GitHub login, as the error `owners-invalid` against `ivk/config.yaml`, and SHALL NOT report `owners` as an unknown key.

#### Scenario: Reading the names
- GIVEN configs with `owners: [alice, Bob-2]`, with `owners: []` and without the key
- WHEN the names are read and `validate` runs
- THEN the first names alice and Bob-2, the others name no one, and validate exits `0` without a warning about `owners`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: reading the names"`

#### Scenario: Broken values
- GIVEN configs whose `owners` is a string, a map, a list holding a number, a login with a space, one that starts with a hyphen and one of 40 characters
- WHEN `validate` runs
- THEN each is the error `owners-invalid` on `ivk/config.yaml` and validate exits `1`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: broken values"`

### Criterion: The label counts only from a named owner
Serves: Only an owner's step is accepted
Where the base branch names owners, the guard SHALL turn the findings an owner step causes into notices only when GitHub says a named owner opened the pull request and a named owner added the latest `owner-step` label, logins compared without regard to case. Otherwise those findings SHALL fail, and one more finding SHALL say who GitHub named for which act and that the names are set under `owners` in `ivk/config.yaml` on the base branch.

#### Scenario: The owner's own step
- GIVEN a base naming the owner, and a pull request with an added approval that the owner opened, labelled and pushed
- WHEN the guard runs with the label
- THEN the approval is a notice and the guard passes, saying the label was added by a named owner
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the owner's own step"`

#### Scenario: Another opened it or added the label
- GIVEN the same pull request opened by another login, and one labelled by another login
- WHEN the guard runs with the label
- THEN both fail on the approval, and the added finding names the other login, what GitHub says it did, and `owners` in `ivk/config.yaml`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another opened it or added the label"`

#### Scenario: Logins without regard to case
- GIVEN a base naming `Owner` and a pull request GitHub says `owner` opened and labelled
- WHEN the guard runs with the label
- THEN the label counts
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: logins match without regard to case"`

#### Scenario: Through the built binary
- GIVEN a git repository whose base names the owner, a branch with an added approval, a run event and a GitHub that answers with the owner, then with another login
- WHEN `ivk guard main` runs with the label
- THEN it exits `0` with the approval as a notice, then `1` naming the other login
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"`

### Criterion: The names are the base branch's
Serves: The names come from the base branch
The guard SHALL judge the label by the names of the base branch, and where the branch started and the base branch's tip both name owners, only by the names both hold. Names the pull request adds, changes or removes SHALL NOT count for that pull request.

#### Scenario: A pull request names its own owner
- GIVEN a base naming the owner, and a pull request that adds another login to `owners` and that the other login opened and labelled
- WHEN the guard runs with the label
- THEN the label does not count, and the change of the names fails with the rest
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the names come from the base branch"`

#### Scenario: The tip took a name out
- GIVEN a branch that started where `owners` named two logins, a base branch whose tip names one of them, and a pull request the other opened and labelled
- WHEN the guard runs with the label
- THEN the label does not count
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: a name the tip took out does not count"`

### Criterion: Changing the names is an owner step's finding
Serves: Changing the names is an owner's step
The guard SHALL report a finding when a pull request adds, changes or removes `owners`, or leaves a value that does not read where it changed it, and only the owner's label SHALL turn it into a notice. The same logins in another order or another case SHALL NOT be a finding.

#### Scenario: Adding, changing and removing
- GIVEN a base without `owners` and a head that adds it; a base naming one login and heads that name another, remove the key, empty the list and set a string
- WHEN the guard compares base and head
- THEN each is a finding naming `owners` in `ivk/config.yaml` and the owner's label
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: changing the names is a finding"`

#### Scenario: Another order or case
- GIVEN a base naming `alice` and `bob`, a head naming `Bob` and `alice`, and a head naming `Bob` and `carol`
- WHEN the guard compares base and head
- THEN only the head naming `carol` has a finding about the names
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the same names in another order or case"`

#### Scenario: The first names
- GIVEN a base without `owners` and a pull request that adds them, with the label
- WHEN the guard runs
- THEN the finding is a notice and the guard passes without asking GitHub, as the label counts today
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the first names pass with the label as today"`

### Criterion: Another's push ends the acceptance
Serves: Another's push ends the acceptance
Where the base branch names owners, the guard SHALL NOT count the label when anyone other than a named owner pushed to the pull request's branch at or after the time the latest label was added. Pushes before the label, and pushes by a named owner after it, SHALL leave it counting; a label added again by a named owner after another's push SHALL count.

#### Scenario: Pushes before and after the label
- GIVEN an owner's pull request with another login's push before the label, the owner's push after it, another login's push after it, and another login's push followed by the owner adding the label again
- WHEN the guard runs with the label
- THEN the label counts in the first, second and fourth, and in the third the finding names the other login as having pushed after the label
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another's push after the label"`

### Criterion: Not knowing fails
Serves: Not knowing fails
Where the base branch names owners and the label is on, the guard SHALL fail when it cannot find out who opened the pull request, who added the label or who pushed the commit it judges: no run event, no pull request in it, GitHub not answering, no record of the label being added, a pull request from another repository, or no recorded push of the judged commit. The finding SHALL say what could not be found out and how to give the guard access, and the label SHALL cover no finding.

#### Scenario: What cannot be found out
- GIVEN a base naming the owner and a pull request with an added approval, and each of: no run event, an event without a pull request, GitHub failing, no `labeled` record, a head in another repository, and no push of the judged commit
- WHEN the guard runs with the label
- THEN each fails on the approval and on a finding that says the guard could not find out who did it, and why
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: not knowing fails"`

#### Scenario: A base whose settings do not read
- GIVEN a base branch whose `ivk/config.yaml` does not read, and a pull request with the label
- WHEN the guard runs
- THEN it fails and says it could not read the names
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: names that do not read fail"`

### Criterion: Without names nothing changes
Serves: Without the setting, nothing changes
Without `owners` on the base branch the guard SHALL ask GitHub nothing and report what it reported before, with and without the label, and `hooks install` SHALL write the guard workflow as before.

#### Scenario: The label as today
- GIVEN a project without `owners` and a branch with an added approval, and a base branch without `ivk/config.yaml` and a branch that adds the project
- WHEN the guard runs without the label, and with it where a GitHub program would fail if asked
- THEN the first fails on the approval without the label and passes with it, the second passes with the label, and GitHub is not asked
- BASELINE: without owners this is what the guard does today
- CHECK: `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the label counts as today"`

#### Scenario: The workflow as today
- GIVEN a project without `owners`
- WHEN `hooks install` writes the guard workflow
- THEN it asks only to read the repository's contents and hands the guard no token
- BASELINE: without owners this is the workflow the tool writes today
- CHECK: `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the workflow is today's"`

### Criterion: The guard workflow gains read access only
Serves: New access is read-only
Where the project names owners, `hooks install` SHALL write a guard workflow whose only permissions are to read the repository's contents and to read pull requests, and that hands the job's token to the guard step only. The guard and `hooks status` SHALL read the workflow with and without that access as current, so updating it is no finding.

#### Scenario: The workflow with owners
- GIVEN a project that names owners
- WHEN `hooks install` writes the guard workflow
- THEN its permissions are `contents: read` and `pull-requests: read` and nothing else, and only the guard step gets the token
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the workflow with owners reads and nothing more"`

#### Scenario: Either text is current
- GIVEN a guard workflow as written without owners and one as written with them, with the same command
- WHEN `hooks status` reads them and the guard compares a pull request that switches one for the other
- THEN both read as current, and the switch is no finding
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: either workflow text is current"`

### Criterion: The owners are documented
Serves: A project names its owners
`README.md` and the pages of the configuration, the guard, `validate`, CI and the hooks SHALL describe `owners`, which acts the guard asks GitHub about, the finding when the label does not count, the code `owners-invalid`, the workflow's read access and how an owner who is locked out gets back in.

#### Scenario: The pages
- GIVEN `README.md` and the documentation pages
- WHEN they are read
- THEN each names `owners` and the part it covers
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: documented"`

### Criterion: The guard asks GitHub about a request with read access only
Serves: GitHub says who marked a request
Where the base branch's policy requires a request at a class, the guard SHALL ask GitHub what each request a pull request relies on is and in which repository, who added and removed the label `ivk-request` and when, who changed its title or text and when, and how it was closed, judged by the owners on the base branch; the guard workflow `ivk hooks install` writes SHALL add read access to issues and no other permission.

#### Scenario: The workflow for a request key
- GIVEN a project with owners and `risk.standard.request: required`
- WHEN `ivk hooks install` writes the guard workflow
- THEN its permissions are those for a project with owners plus `issues: read`, and none other
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: the workflow for a request key reads issues and nothing more"`

### Criterion: This repository's owners are named
Serves: This repository names its owners
This repository's `ivk/config.yaml` SHALL name at least one owner under `owners`, and its guard workflow SHALL be the one `ivk hooks install` writes for a project with owners.

#### Scenario: The names and the workflow
- GIVEN this repository's `ivk/config.yaml` and `.github/workflows/ivk-guard.yml`
- WHEN the owners are read and the workflow is compared with the one `ivk hooks install` writes
- THEN at least one owner is named and the workflow is the one for a project with owners
- CHECK: `npx vitest run tests/self.test.ts -t "this repository names its owners"`

### Criterion: A review that names the change records its intent approval after the merge
Serves: An owner approves an intent by a review
Where the route is on, the review-approval step SHALL record an intent approval on the default branch for each change an owner's counted approving review names on its first line `Approve intent: <change-id>`, only when the merged pull request adds or changes that change's files under `intents/`, and SHALL record nothing for an approving review without that line.

#### Scenario: The owner approves the named change and the pull request is merged
- GIVEN the route on, a base naming the owner, and a merged pull request that adds an intent-driven change, approved by the owner at its head with the first line `Approve intent: <change-id>`
- WHEN the review-approval step runs
- THEN the change holds an intent approval and `ivk gate <change> intent` exits `0`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an owner's review that names the change opens the gate after the merge"`

#### Scenario: An approving review without the line
- GIVEN the same pull request approved by the owner without the line
- WHEN the review-approval step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an approving review that names no change records nothing"`

#### Scenario: Two changes, one named
- GIVEN a merged pull request that changes the intent files of two changes, and an owner's approving review naming one of them
- WHEN the review-approval step runs
- THEN only the named change holds an approval
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the change the review names is approved"`

#### Scenario: The named change's intents are not in the pull request
- GIVEN a merged pull request that changes only the `change.yaml`, `contexts/` or spec of a change, and an owner's approving review naming it
- WHEN the review-approval step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a pull request that does not show the change's intents records nothing"`

### Criterion: The approval holds what the review saw
Serves: Only what the review saw is approved
The step SHALL record only when the change's digest, `base` and bound items at the commit of every owner's counted review naming the change equal those at the merge, recording the values `ivk approve` records for the same files; SHALL judge only the pull request GitHub reports as merged into the default branch at the merge commit; and SHALL record nothing for an intent the pull request did not add or change.

#### Scenario: The values a terminal approval records
- GIVEN an owner-approved merged pull request whose approved files did not change after the review
- WHEN the review-approval step runs
- THEN the recorded digest, `base` and bound items equal those `ivk approve` records for those files
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the record holds what a terminal approval records"`

#### Scenario: A push after the review changes the intent
- GIVEN an owner's approval at one commit and a later commit that changes an intent file of the named change, then the merge
- WHEN the review-approval step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a push that changes the intent after the review records nothing"`

#### Scenario: Two owners approve at different commits
- GIVEN two owners whose approvals name the change, one given before and one after a commit that changes an intent file of the change, then the merge
- WHEN the review-approval step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: every counted review must have seen the merged text"`

#### Scenario: The default branch moves an amended capability
- GIVEN an owner's approval at a commit behind the default branch, and a default branch whose canonical intent of a capability the change amends changed before the merge
- WHEN the review-approval step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a canonical change between the review and the merge records nothing"`

#### Scenario: Pull requests that are not judged
- GIVEN an owner-approved pull request closed unmerged that shares its commits with a merge, and one merged into another branch
- WHEN the review-approval step runs on the default branch
- THEN neither records an approval
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the pull request merged into the default branch is judged"`

### Criterion: The counted reviews are each owner's latest decision
Serves: Only a named owner's review counts
The step SHALL count, of each login in `owners`, the latest review before the merge that approves or asks for changes, ignoring comment reviews and dismissed reviews, SHALL record nothing when any owner's counted review asks for changes or a review of that owner after it was dismissed, and SHALL record nothing from a review whose text was edited at all: by another login, after the merge, or by the owner before it.

#### Scenario: Reviews that do not count
- GIVEN the same pull request approved by a login not in `owners`; approved by the owner and then asked for changes by the owner; approved with a dismissed approval; approved only after the merge; and approved by one owner while another owner's latest review asks for changes
- WHEN the review-approval step runs for each
- THEN no approval is recorded and the run's log names the reason
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: reviews that do not count record nothing"`

#### Scenario: A later review that was dismissed
- GIVEN the owner's approval naming the change, followed by a review of the owner that asks for changes, or approves again, and that was then dismissed
- WHEN the review-approval step runs
- THEN no approval is recorded and the run's log says a later review of that owner was dismissed
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a dismissed later review records nothing"`

#### Scenario: A comment review after the approval
- GIVEN the owner's approval naming the change, followed by the owner's comment review
- WHEN the review-approval step runs
- THEN the approval is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a later comment review does not undo an approval"`

#### Scenario: Text edited by another
- GIVEN the owner's approval whose text another login edited, one the owner edited after the merge, and one the owner edited before it
- WHEN the review-approval step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an edited review text records nothing"`

### Criterion: The record names the review
Serves: The record says it came from a review
The approval entry SHALL hold every key `ivk approve` writes, with `by` the owner's login, and SHALL add `via: review`, the review's id and link and the reviewed commit; `ivk status <change>` SHALL show the approval as given by review.

#### Scenario: Reading a review approval
- GIVEN a change approved by review
- WHEN `ivk status <change>` and `ivk validate` run
- THEN status names the approval as given by review with the review's link, and validate exits `0`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the record names the review it came from"`

### Criterion: The setting is the owner's and read from before the merge
Serves: The route is an owner's setting, off by default
The step SHALL read the route setting, `owners` and its tool from the default branch's tip before the push that merged the pull request, a missing setting meaning off, and SHALL record nothing when that tip is not the merge's first parent; `ivk validate` SHALL report a value that is not a boolean as an error with its line; and the guard SHALL report a change of the setting as a finding that only the owner's label turns into a notice.

#### Scenario: Off by default
- GIVEN a default branch tip without the setting, and one with the route on and no `owners`
- WHEN the review-approval step runs for an owner-approved merged pull request naming the change
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: without the setting nothing is recorded"`

#### Scenario: A pull request names its own reviewer or turns the route on
- GIVEN a merged pull request that adds its reviewer to `owners`, and one that turns the route on, each approved by that reviewer naming the change
- WHEN the review-approval step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a pull request cannot name its own reviewer or turn the route on"`

#### Scenario: A rebase merge
- GIVEN an owner-approved pull request naming the change, merged by rebase so that the merge's first parent is a commit of the pull request
- WHEN the review-approval step runs
- THEN nothing is recorded and the run's log says that the pull request was not merged onto the default branch's tip
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a rebase merge records nothing"`

#### Scenario: A broken value
- GIVEN a config whose route setting is not a boolean
- WHEN `ivk validate` runs
- THEN it reports the error on `ivk/config.yaml` with its line and exits `1`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a broken setting is an error with its line"`

#### Scenario: Turning the route on
- GIVEN a base with the route off and a head that turns it on
- WHEN the guard compares them without the label, and with the owner's label
- THEN the first fails naming the setting and the label, the second reports it as a notice
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "turning the review route on is an owner step"`

### Criterion: The documentation says what a review proves
Serves: What a review proves is written down
`README.md` and the documentation page for `config.yaml` SHALL say that an approval by review proves a named owner's login gave it at that commit, that it also covers the change's `change.yaml` and `contexts/` the diff may not show, that where agents act through an owner's account it proves no more than the `owner-step` label and only the tool-call hook stands in the way, and that agents should have their own identity before the route is turned on.

#### Scenario: The limits are stated
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN they state what an approval by review proves and covers, what it does not prove on a single-account project, and that the hook is then the only check
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the documentation says what a review proves"`

## Assumptions

### Assumption: The first names pass as the label does today
"Changing the names is an owner's step" and "Without the setting, nothing changes" meet when a project names its owners for the first time. The names come from the base branch, which has none, so nothing changes: the pull request that adds them is a finding the label covers, and the label counts as today. From then on only a named owner's label counts.

### Assumption: An empty list names no one
`owners: []` is read as no setting. Reading it as "nobody may make an owner step" would lock the owner out by an empty line, the harm the ethical considerations name. Emptying a list that named owners is a change of the names, so the base's owner decides it.

### Assumption: A label is judged whenever it is on
Where the base names owners, the guard judges the label whenever it is on, also when it covers no finding: a label claims an owner's step, and "Not knowing fails" does not depend on what the label would cover. A label a non-owner added is removed, or added again by an owner.

### Assumption: The stricter names count
The guard takes today's rules from both the commit the branch started from and the base branch's tip (untrusted-pull-requests). For the names that is the stricter reading: where both name owners, only a login both name counts, so a name the owner took out on the tip no longer counts for an older branch.

### Assumption: A push at the label's second is after it
GitHub records times to the second. A push by someone other than a named owner within the second the label was added counts as after it, the reading that never accepts a step the owner did not see.

### Assumption: A pull request from another repository cannot be judged
GitHub records the pushes of a branch in the repository that holds it. Owner steps open their pull request from a branch of the project's own repository; for a pull request from another repository the guard cannot find out who pushed, so with owners named and the label on it fails.

### Assumption: Read access only where owners are named
The delta to untrusted-pull-requests allows read-only access to what GitHub records about a pull request where `owner-identities` needs it. It is needed only where the project names owners, so `hooks install` asks for it only then, and a project without names keeps today's workflow.

### Assumption: The canonical sentences on the label stay
`owner-step-publishing` and `untrusted-pull-requests` say only the owner adds the label. Without names that remains the owner's arrangement, as today; with names the guard now checks it. Neither sentence becomes false, so this change adds no delta to them.

## Constraint Checks

### Constraint: Not knowing a request fails
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: a request the guard cannot read fails"`
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: no file or environment variable makes a request count"`

### Constraint: The pull request cannot change its judge
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a pull request that changes the review-approval workflow or its script fails"`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the tool comes from the default branch before the merge"`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the push holds a write credential"`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the workflow runs one at a time with the archive job"`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a failed push records nothing"`

### Constraint: Doubt records nothing
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: doubt records nothing"`

### Constraint: Agents still record nothing
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "an added approval is still a finding with the review route on"`
- BASELINE: the guard already fails an added approval; the test holds that it still does with the route on

### Constraint: The other owner steps are unchanged
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a terminal approval works with the route on"`
- BASELINE: ivk approve is unchanged; the test holds that it still works with the route on
