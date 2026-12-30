# Spec delta: risk-policy

## ADDED Criteria

### Criterion: The approver's review opens the gate it is given
Serves: An approver can take a person step, An approver's answer counts from the default branch
At a class whose `intent` is `approver`, or whose `accept_by` is `approver` where an acceptance is asked, the gate SHALL open only when the default branch holds an approver record the recording step wrote after the merge, for the files as they stand, from a login the default branch still names under `approvers`; at `high` the approver SHALL take a step only where `risk.high` names `approver` for that step, never by another class's setting, and a change raised to `high` by a zone SHALL stay a person's.

#### Scenario: A recorded review
- GIVEN a project with owners and approvers named and `risk.standard.intent: approver`, and a merged pull request adding a standard change that the approver approved at its head
- WHEN the recording step runs and then `gate <change> intent`
- THEN the change holds an approver record and the gate exits 0 naming the approver's login
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a recorded review opens the gate"`

#### Scenario: Nothing recorded yet
- GIVEN the same project and an approving review on a pull request that is not merged
- WHEN `gate <change> intent` runs on the pull request's checkout
- THEN it exits 1 and says the approver's answer is not on the default branch
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a review not recorded opens nothing"`

#### Scenario: An edit after the review
- GIVEN an approver's review at one commit and a later commit that changes an intent file, then the merge
- WHEN the recording step runs
- THEN nothing is recorded and the run says the review was given on other text
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: an edit after the review records nothing"`

#### Scenario: The acceptance at accept_by approver
- GIVEN `risk.high.accept_by: approver` and a verified high-risk change with an unchecked row, whose closing pull request the approver approved
- WHEN the pull request is merged with the verify run as reviewed, and when the verify run changed after the review
- THEN the first records the approver's acceptance and `gate <change> archive` exits 0, and the second records nothing
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the acceptance by the approver"`

#### Scenario: The owner withdraws an approver
- GIVEN an open change whose intent gate an approver's record opened
- WHEN the approver's login is removed from `approvers` on the default branch
- THEN `gate <change> intent` exits 1 and names `ivk approve <change>`, and a person's approval still opens it
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: removing the login closes the gates it opened"`

#### Scenario: Queued or archived on a record the base does not hold
- GIVEN a pull request that queues or archives a change whose gate rests on an approver record the base branch does not hold, holds from a login it no longer names, or holds while GitHub shows no review with the record's id, a review from another account id, a review whose state differs from the recorded answer, or a review at a commit whose digest differs
- WHEN the guard runs, and the archive job runs on the queued change
- THEN both refuse and name the record and what did not match
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: queuing or archiving on a record the base does not hold fails"`

#### Scenario: High only where named
- GIVEN a config with `risk.standard.intent: approver` and none for `high`, one that also names `risk.high.intent: approver`, and under the second a standard change raised to `high` by a zone
- WHEN the approver's review of a high change is merged under each, and of the raised change under the second
- THEN the first records nothing, the second records the yes, and nothing is recorded for the raised change
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: high only where named"`

### Criterion: The approver record has one shape
Serves: The record names the approver
An approver's answer SHALL be written only under `approver:` with exactly the step, the answer, the login, the account id, the digest, the review, the time and the reason; the archive's ledger line SHALL carry it with the login; `status` and `ledger` SHALL count approver-passed changes apart and list refusals; and `validate` SHALL report a record of any other shape, or a step with more than one record across `policy:` and `approver:`.

#### Scenario: The record and the ledger line
- GIVEN a change the approver approved, archived
- WHEN `change.yaml` before the archive and the ledger line after it are read
- THEN both name the approver's login and the step, and neither has an entry under `approvals:` or `reviews:` for that step
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the record and the ledger line name the approver"`

#### Scenario: A record of another shape
- GIVEN a change with an approver record lacking its login, one with two approver records for the intent step, and one with a policy record and an approver record for the intent step
- WHEN `validate` runs
- THEN it reports each with its line and exits 1
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a record of another shape is an error"`

#### Scenario: Three archives and a refusal
- GIVEN a ledger with an archive a person approved, one the policy opened and one the approver approved, and an open change the approver refused
- WHEN `ledger`, `ledger --json` and `status` run
- THEN each archive is counted under its own heading, the approver's is marked, and the refusal is listed with its reason
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the ledger counts the approver apart and lists refusals"`

### Criterion: A refusal hands the step to a person
Serves: A refusal goes to the owner with its reason
The recording step SHALL record a refusal from the approver's latest review that asks for changes at its next run on the default branch after that pull request is merged or closed, and SHALL record no later approver yes for a step of a change while GitHub shows an approver's refusal, or an owner's counted refusal, of that step on any pull request, open, closed, merged or dismissed; after a recorded refusal `status`, `gate` and `loop` SHALL name the reason and the person's command and `loop` SHALL exit 0; a person's `approve` or `accept` SHALL open the gate; and the guard SHALL report a pull request that drops a change holding an approver record as a finding only the owner's label covers.

#### Scenario: A refused intent
- GIVEN a change on the default branch, and a pull request rewording its intent that the approver asked changes to, with a reason, then closed unmerged
- WHEN the recording step runs at the next merge into the default branch, then `status`, `gate <change> intent` and `loop <change>` run on the default branch
- THEN all three name the reason and `ivk approve <change>`, and `loop` exits 0
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a refusal goes to the owner"`

#### Scenario: Asking again after a refusal
- GIVEN an approver's refusal of a change's intent on one pull request, left open, then dismissed, and for another change an owner's review asking for changes beside the approver's yes
- WHEN a second pull request with a reworded intent gets the approver's yes and is merged, and the other change's pull request is merged
- THEN the recording step records no yes for either and names the refusal
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a refusal anywhere blocks a later yes"`

#### Scenario: A person after a refusal
- GIVEN a change the approver refused
- WHEN a person's approval is recorded
- THEN the gate opens
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a person opens the gate after a refusal"`

#### Scenario: Dropping a change with an approver record
- GIVEN a base with an open change that holds an approver refusal
- WHEN a pull request removes the change's folder, without the label and with the owner's label
- THEN the first fails and the second passes with a notice
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: dropping a change with an approver record is the owner's"`

### Criterion: Turning it on is the owner's
Serves: Off unless the owner turns it on
Without `approver` or `accept_by: approver`, every command, the recording step and the guard SHALL give today's results; the guard SHALL report a pull request that hands a step to the approver, widens it, or moves a class between `approver` and `request` as a weaker policy only the owner's label waives; where the default branch does not name both `owners` and `approvers`, `validate` SHALL report the setting as an error with its line and the step SHALL stay a person's; and this repository's `ivk/config.yaml` SHALL name no approver.

#### Scenario: Without the setting
- GIVEN a project whose risk policy names no approver, with `approvers` named, and a merged pull request a named approver approved
- WHEN the recording step, `gate` and `status` run
- THEN nothing is recorded and the results are as without the review
- BASELINE: without the setting gates are what they are today
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: without the setting nothing changes"`

#### Scenario: A pull request that turns it on
- GIVEN a base with `risk.standard.intent: person`, and one with `risk.standard.intent: policy` and `risk.standard.request: required`
- WHEN a pull request sets it to `approver`, and another sets `risk.high.accept_by: approver`, without the label and with it
- THEN each fails without the label and passes with it
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: handing a step to the approver is a weaker policy"`

#### Scenario: No names
- GIVEN `risk.standard.intent: approver` with `owners` named and no `approvers`, and the same with `approvers` and no `owners`
- WHEN `validate` and `gate <change> intent` run
- THEN `validate` exits 1 naming the missing key, and the gate waits for a person
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the setting without names is an error"`

#### Scenario: This repository
- GIVEN this repository's `ivk/config.yaml`
- WHEN it is read
- THEN it names no approver and hands no step to one
- BASELINE: this repository names no approver today; the test keeps it so until its agents have their own identity (#31)
- CHECK: `npx vitest run tests/self.test.ts -t "this repository names no approver"`

### Criterion: The approver's yes covers no protected pull request
Serves: What the approver never decides
While the default branch hands any step to the approver, the guard SHALL fail a pull request that changes anything the guard treats as owner-only or as a `force_high` zone, a file that records or judges approvals (the review-recording workflow and its script, the review check, the dependency and lockfile entry that supplies Intent Verification Kit) or an agent instruction file (the rules and skills the project's harnesses read), unless a change the pull request builds, whose intent gate a person's approval opened, covers it, whether or not the pull request touches a change folder; a pull request that carries an approver-opened change SHALL get no cover from another change, and the guard's notice SHALL name the covering change; and the recording step SHALL record no approver yes for a change with a risk statement, a risk below `default_risk` or a person's `revise-intent` answer.

#### Scenario: A protected path
- GIVEN a default branch that hands `standard` intents to the approver
- WHEN pull requests change the guard workflow, `ivk/config.yaml`, `.claude/settings.json`, a zone, the review-recording workflow, the review check, the package's dependency entry, and the project's agent instruction file, each once with no change folder, once with a change the approver approved and once with a change a person approved
- THEN the guard fails the first two of each with a finding that a person's approval is needed, and passes the third with a notice naming that change
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: the approver's yes covers no protected path"`

#### Scenario: Borrowed cover
- GIVEN a default branch that hands `standard` intents to the approver, an approver-opened change and a person-approved change
- WHEN a pull request for the approver-opened change edits the guard workflow and one line of the person-approved change's `design.md`
- THEN the guard fails it with a finding that a person's approval is needed
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: another change lends no cover"`

#### Scenario: A step that stays a person's
- GIVEN a change with a risk statement, one with a risk below `default_risk`, and one with a person's `revise-intent` answer, at a class handed to the approver, each approved by the approver and merged
- WHEN the recording step runs
- THEN it records nothing for each and names why
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: steps that stay a person's"`

## ADDED Constraint Checks

### Constraint: One workflow records every review
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: approver reviews are recorded by the one review-recording workflow"`
