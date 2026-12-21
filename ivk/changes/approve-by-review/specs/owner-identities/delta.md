# Spec delta: owner-identities

## ADDED Criteria

### Criterion: A named owner's approving review records the intent approval after the merge
Serves: An owner approves an intent by a review, Only a named owner's latest review counts
Where the default branch names owners and turns the review route on, the review-approval step SHALL record an intent approval on the default branch for a merged pull request that changes approved files of an intent-driven change when the latest review before the merge of a login named in `owners` says approved and was not dismissed, and SHALL record nothing for any other review, a comment, a label or a review after the merge.

#### Scenario: The owner approves and the pull request is merged
- GIVEN a default branch naming the owner with the route on, and a merged pull request that adds an intent-driven change, approved by the owner at its head
- WHEN the review-approval step runs
- THEN the change holds an intent approval and `ivk gate <change> intent` exits `0`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an owner's approving review opens the gate after the merge"`

#### Scenario: Reviews that do not count
- GIVEN the same pull request approved by a login not named in `owners`; approved by the owner and then asked for changes by the owner; with a dismissed approval; with only a comment or a label from the owner; and approved only after the merge
- WHEN the review-approval step runs for each
- THEN no approval is recorded and the run names the reason
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only a named owner's latest approving review counts"`

#### Scenario: Without the setting
- GIVEN a default branch with the route off, and one with the route on and no `owners`
- WHEN the review-approval step runs for an owner-approved merged pull request
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: without the setting nothing is recorded"`

### Criterion: The approval holds the digest of the reviewed text
Serves: The approval is bound to the reviewed commit, The review shows what is approved
The step SHALL record an approval only for a pull request that changes at least one approved file of the change, and only when the digest of the approved files at the reviewed commit equals their digest at the merge; the recorded digest SHALL equal the one `ivk approve` records for the same files.

#### Scenario: The digest is the one a terminal approval records
- GIVEN an owner-approved merged pull request whose approved files did not change after the review
- WHEN the review-approval step runs
- THEN the recorded digest equals the digest `ivk approve` records for those files
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the recorded digest is the one a terminal approval records"`

#### Scenario: A push after the review changes the intent
- GIVEN an owner's approval at one commit and a later commit that changes an intent file of the change, then the merge
- WHEN the review-approval step runs
- THEN nothing is recorded and `ivk status <change>` says the review was given on other text
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a push that changes the intent after the review records nothing"`

#### Scenario: A pull request that shows no approved file
- GIVEN an owner-approved merged pull request that changes only the change's spec
- WHEN the review-approval step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a pull request that shows no approved file records nothing"`

### Criterion: The record names the review
Serves: The record says it came from a review
The approval entry SHALL hold every key `ivk approve` writes, with `by` the owner's login as named in `owners`, and SHALL add that it was given by review and which review; `ivk status <change>` SHALL show the approval as given by review.

#### Scenario: Reading a review approval
- GIVEN a change approved by review
- WHEN `ivk status <change>` and `ivk validate` run
- THEN status names the approval as given by review with the review's link, and validate exits `0`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the record names the review it came from"`

### Criterion: The route is the owner's setting
Serves: The route is a setting only an owner changes
`ivk validate` SHALL report a value of the setting it cannot read as an error with its line, and the guard SHALL report turning the route on or off as a finding that only the owner's label turns into a notice.

#### Scenario: A broken value
- GIVEN a config whose route setting is not one of its values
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
`README.md` and the documentation page for `config.yaml` SHALL say that an approval by review proves a named owner's login gave it at that commit, that where agents act through an owner's account it proves no more than the `owner-step` label, and that agents should have their own identity before the route is turned on.

#### Scenario: The limits are stated
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN they state what an approval by review proves and what it does not on a single-account project
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the documentation says what a review proves"`

## ADDED Constraint Checks

### Constraint: The pull request cannot change its judge
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a pull request that changes the review-approval workflow or its script fails"`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the tool comes from before the merge"`
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the push holds a write credential"`

### Constraint: Doubt records nothing
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: doubt records nothing"`

### Constraint: Agents still record nothing
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "an added approval is still a finding with the review route on"`

### Constraint: The other owner steps are unchanged
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a terminal approval works with the route on"`
