# Spec delta: risk-policy

## ADDED Criteria

### Criterion: The approver's review opens the gate it is given
Serves: An approver can take a person step, An approver's answer counts from the default branch
At a class whose `intent` is `approver`, or whose `accept_by` is `approver` where an acceptance is asked, the gate SHALL open only when the default branch holds an approver record the recording step wrote after the merge for the files as they stand, and SHALL stay closed for a review not yet recorded, for a record a pull request carries, and for files edited after the review.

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
- THEN nothing is recorded and `status <change>` says the review was given on other text
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: an edit after the review records nothing"`

#### Scenario: The acceptance at accept_by approver
- GIVEN `risk.high.accept_by: approver` and a verified high-risk change with an unchecked row, whose closing pull request the approver approved
- WHEN the pull request is merged with the verify run as reviewed, and when the verify run changed after the review
- THEN the first records the approver's acceptance and `gate <change> archive` exits 0, and the second records nothing
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the acceptance by the approver"`

### Criterion: The approver record has one shape
Serves: The record names the approver
An approver's answer SHALL be written only under `approver:` with exactly the step, the answer, the login, the digest, the review, the time and the reason, the archive's ledger line SHALL carry it with the login, `status` and `ledger` SHALL count approver-passed changes apart, and `validate` SHALL report a record of any other shape or one that repeats a step.

#### Scenario: The record and the ledger line
- GIVEN a change the approver approved, archived
- WHEN `change.yaml` before the archive and the ledger line after it are read
- THEN both name the approver's login and the step, and neither has an entry under `approvals:` or `reviews:` for that step
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the record and the ledger line name the approver"`

#### Scenario: A record of another shape
- GIVEN a change with an approver record lacking its login, and one with two records for the intent step
- WHEN `validate` runs
- THEN it reports each with its line and exits 1
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a record of another shape is an error"`

#### Scenario: Three archives
- GIVEN a ledger with an archive a person approved, one the policy opened and one the approver approved
- WHEN `ledger` and `ledger --evidence` run
- THEN each is counted under its own heading and the approver's archive is marked
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the ledger counts the approver apart"`

### Criterion: A refusal hands the step to a person
Serves: A refusal goes to the owner with its reason
When the approver's latest review asks for changes, the recording step SHALL record a refusal with the review's text when the pull request is merged or closed; after it `status`, `gate` and `loop` SHALL name the reason and the person's command, `loop` SHALL exit 0, a later approver review for that step of that change SHALL record nothing, and a person's `approve` or `accept` SHALL open the gate.

#### Scenario: A refused intent
- GIVEN a pull request adding a change whose intent the approver asked changes to, with a reason, then closed unmerged
- WHEN the recording step runs, then `status`, `gate <change> intent` and `loop <change>` run on the default branch, then a later pull request the approver approves is merged
- THEN all three name the reason and `ivk approve <change>`, `loop` exits 0, and the later review records nothing
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a refusal goes to the owner"`

#### Scenario: A person after a refusal
- GIVEN the same change
- WHEN a person's approval is recorded
- THEN the gate opens
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a person opens the gate after a refusal"`

### Criterion: Turning it on is the owner's
Serves: Off unless the owner turns it on
Without `approver` or `accept_by: approver`, every command, the recording step and the guard SHALL give today's results; the guard SHALL report a pull request that hands a step to the approver or widens it as a weaker policy only the owner's label waives; and where the default branch does not name both `owners` and `approvers`, `validate` SHALL report the setting as an error with its line and the step SHALL stay a person's.

#### Scenario: Without the setting
- GIVEN a project whose risk policy names no approver, with `approvers` named, and a merged pull request a named approver approved
- WHEN the recording step, `gate` and `status` run
- THEN nothing is recorded and the results are as without the review
- BASELINE: without the setting gates are what they are today
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: without the setting nothing changes"`

#### Scenario: A pull request that turns it on
- GIVEN a base with `risk.standard.intent: person`
- WHEN a pull request sets it to `approver`, and another sets `risk.high.accept_by: approver`, without the label and with it
- THEN each fails without the label and passes with it
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: handing a step to the approver is a weaker policy"`

#### Scenario: No names
- GIVEN `risk.standard.intent: approver` with `owners` named and no `approvers`, and the same with `approvers` and no `owners`
- WHEN `validate` and `gate <change> intent` run
- THEN `validate` exits 1 naming the missing key, and the gate waits for a person
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the setting without names is an error"`

### Criterion: The approver's yes covers no protected pull request
Serves: What the approver never decides
The guard SHALL fail a pull request that changes `ivk/config.yaml`, the hook configuration, the guard workflow, the archive job, the recording workflow or a zone while the intent gate of the change it builds is open only by an approver's record, and the recording step SHALL record no approver yes for a change with a risk statement, a risk below `default_risk` or a person's `revise-intent` answer.

#### Scenario: A protected path
- GIVEN a change whose intent gate the approver opened
- WHEN a pull request for it changes `ivk/config.yaml`, then `.claude/settings.json`, then the guard workflow, then a zone
- THEN the guard fails each with a finding that the change needs a person's approval
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: the approver's yes covers no protected path"`

#### Scenario: A step that stays a person's
- GIVEN a change with a risk statement, one with a risk below `default_risk`, and one with a person's `revise-intent` answer, at a class handed to the approver, each approved by the approver and merged
- WHEN the recording step runs
- THEN it records nothing for each and names why
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: steps that stay a person's"`
