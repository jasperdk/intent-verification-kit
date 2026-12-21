# Spec delta: risk-policy

## ADDED Criteria

### Criterion: The approver's yes opens the gate it is given
Serves: An approver can take a person step, An approver's answer counts from the default branch
At a class whose `intent` is `approver`, or whose `accept_by` is `approver` where an acceptance is asked, the gate SHALL open only when the default branch holds an approver's yes for the files as they stand, and SHALL stay closed for a record only in the working tree or for files edited after the yes.

#### Scenario: A yes on the default branch
- GIVEN a project with owners and approvers named and `risk.standard.intent: approver`, and a change whose approver record is on the default branch
- WHEN `gate <change> intent` runs
- THEN it exits 0 and names the approver's login
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a yes on the default branch opens the gate"`

#### Scenario: A yes only in the working tree
- GIVEN the same project and a change whose approver record is written in the working tree and not on the default branch
- WHEN `gate <change> intent` runs
- THEN it exits 1 and says the approver's answer is not on the default branch
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a record off the default branch opens nothing"`

#### Scenario: An edit after the yes
- GIVEN a change the approver said yes to on the default branch
- WHEN an intent file of it is edited and `gate <change> intent` runs
- THEN it exits 1 and says the approver's answer is stale
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: an edit after the yes closes the gate"`

#### Scenario: The acceptance at accept_by approver
- GIVEN `risk.high.accept_by: approver` and a verified high-risk change with an unchecked row
- WHEN the approver's acceptance is on the default branch, and when it is not
- THEN `gate <change> archive` exits 0 in the first and 1 in the second
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the acceptance by the approver"`

### Criterion: The approver record has one shape
Serves: The record names the approver
An approver's answer SHALL be written only under `approver:` with exactly the step, the answer, the login, the digest, the time and the reason, the archive's ledger line SHALL carry it with the login, and `validate` and the guard SHALL report a record of any other shape, one that repeats a step, or one that names `human` or a person under `approvals:` or `reviews:` in its place.

#### Scenario: The record and the ledger line
- GIVEN a change the approver said yes to, archived
- WHEN `change.yaml` before the archive and the ledger line after it are read
- THEN both name the approver's login and the step, and neither has an entry under `approvals:` or `reviews:` for that step
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the record and the ledger line name the approver"`

#### Scenario: A record of another shape
- GIVEN a change with an approver record lacking its login, and one with two records for the intent step
- WHEN `validate` runs
- THEN it reports each with its line and exits 1
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a record of another shape is an error"`

### Criterion: A refusal hands the step to a person
Serves: A refusal goes to the owner with its reason
After an approver's refusal or `fix` on the default branch, `status`, `gate` and `loop` SHALL name the refusal, its reason and the person's command, `loop` SHALL exit 0, a later approver yes for that step of that change SHALL NOT open the gate, and a person's `approve` or `accept` SHALL.

#### Scenario: A refused intent
- GIVEN a change whose intent the approver refused with a reason, on the default branch
- WHEN `status`, `gate <change> intent` and `loop <change>` run, then a later approver yes is merged
- THEN all three name the reason and `ivk approve <change>`, `loop` exits 0, and the gate stays closed after the later yes
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a refusal goes to the owner"`

#### Scenario: A person after a refusal
- GIVEN the same change
- WHEN a person's approval is recorded
- THEN the gate opens
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a person opens the gate after a refusal"`

### Criterion: The approver's archives are counted apart
Serves: The record names the approver
`status` SHALL name open changes with a gate the approver opened, `ledger` SHALL mark and count archives with an approver's record apart from those of a person and of the policy, and `ledger --evidence` SHALL give their verdict figures apart.

#### Scenario: Three archives
- GIVEN a ledger with an archive a person approved, one the policy opened and one the approver approved
- WHEN `ledger` and `ledger --evidence` run
- THEN each is counted under its own heading and the approver's archive is marked
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the ledger counts the approver apart"`

### Criterion: Turning it on is the owner's
Serves: Off unless the owner turns it on
Without `approver` or `accept_by: approver` every command and the guard SHALL give today's results, and the guard SHALL report a pull request that hands a step to the approver or widens it to another class or step as a weaker policy, which only the owner's label waives.

#### Scenario: Without the setting
- GIVEN a project whose risk policy names no approver, with `approvers` named
- WHEN `gate`, `status` and the guard run on a change with an approver record
- THEN the record opens nothing and the results are as without the record
- BASELINE: without the setting gates are what they are today
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: without the setting nothing changes"`

#### Scenario: A pull request that turns it on
- GIVEN a base with `risk.standard.intent: person`
- WHEN a pull request sets it to `approver`, and another sets `risk.high.accept_by: approver`, without the label and with it
- THEN each fails without the label and passes with it
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: handing a step to the approver is a weaker policy"`

### Criterion: The setting without names is an error
Serves: Off unless the owner turns it on
Where `risk` names `approver` and the default branch does not name both `owners` and `approvers`, `validate` SHALL report an error with the line and every gate SHALL follow `person` for that step.

#### Scenario: No approvers named
- GIVEN `risk.standard.intent: approver` with `owners` named and no `approvers`, and the same with `approvers` and no `owners`
- WHEN `validate` and `gate <change> intent` run
- THEN `validate` exits 1 naming the missing key, and the gate waits for a person
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the setting without names is an error"`

### Criterion: The approver's yes covers no protected pull request
Serves: What the approver never decides
The guard SHALL fail a pull request that changes `ivk/config.yaml`, the hook configuration, the guard workflow, the archive job or a zone while the intent gate of the change it builds is open only by an approver's record, and the approver's command SHALL refuse a change with a risk statement, a risk below `default_risk` or a person's `revise-intent` answer.

#### Scenario: A protected path
- GIVEN a change whose intent gate the approver opened
- WHEN a pull request for it changes `ivk/config.yaml`, then `.claude/settings.json`, then the guard workflow, then a zone
- THEN the guard fails each with a finding that the change needs a person's approval
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: the approver's yes covers no protected path"`

#### Scenario: A step that stays a person's
- GIVEN a change with a risk statement, one with a risk below `default_risk`, and one with a person's `revise-intent` answer, at a class handed to the approver
- WHEN the approver's command runs on each
- THEN it refuses each, names why, and writes nothing
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: steps that stay a person's"`
