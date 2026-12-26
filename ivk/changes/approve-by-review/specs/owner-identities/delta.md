# Spec delta: owner-identities

## ADDED Criteria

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

## ADDED Constraint Checks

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
