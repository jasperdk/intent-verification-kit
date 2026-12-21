# Spec delta: owner-identities

## ADDED Criteria

### Criterion: The approvers are named like the owners
Serves: A project names its approvers
`approvers` in `ivk/config.yaml` SHALL be read from the default branch, the guard SHALL report a pull request that adds, changes or removes it as a finding only a named owner's label covers, and `validate` SHALL report a login named under both `owners` and `approvers` as an error, whose reviews the recording step counts as no approver's.

#### Scenario: A pull request that names an approver
- GIVEN a base naming owners and no approvers
- WHEN a pull request adds a login under `approvers`, without the label and with a named owner's label
- THEN the first fails on the names of the approvers and the second passes with a notice
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: naming approvers is an owner's step"`

#### Scenario: An owner named as approver
- GIVEN a project naming the same login under `owners` and `approvers`, and a merged pull request that login approved
- WHEN `validate` runs, and the recording step runs
- THEN `validate` exits 1 naming the login, and no approver record is written
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: an owner is no approver"`

### Criterion: Only a named approver's latest review is recorded
Serves: Only a named approver's review counts
The recording step SHALL write an approver record only from the latest review before the merge by a login named under `approvers` on the default branch, not dismissed, bound to the digest at the reviewed commit (for an acceptance, to the verify run), and the guard SHALL fail a pull request that adds, changes or removes an `approver:` record, with the label as without.

#### Scenario: Reviews that do not count
- GIVEN a merged pull request approved by a login not named, by a named approver who later asked for changes, by a named approver whose review was dismissed, and by a named approver only after the merge
- WHEN the recording step runs for each
- THEN no approve record is written, and the second records a refusal
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: only a named approver's latest review counts"`

#### Scenario: A record a pull request writes
- GIVEN a base naming owners and an approver
- WHEN a pull request adds an `approver:` record, and another removes one, each with and without the label
- THEN each fails, with the label as without
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: a pull request that writes an approver record fails"`

### Criterion: A builder is no approver for its change
Serves: The approver did not build the change
The recording step SHALL record nothing from an approver whose login GitHub says opened or pushed to a pull request that changed the change's folder, and SHALL name the login and that pull request.

#### Scenario: The approver wrote the intent
- GIVEN a change whose intent came in a pull request the approver's login opened, and a later pull request the approver approved
- WHEN the recording step runs
- THEN nothing is recorded and the run names the login and the intent's pull request
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: an approver that built the change is refused"`

#### Scenario: One identity for all
- GIVEN a project whose builders and approver push as the same login
- WHEN the approver's review is merged and the recording step runs
- THEN nothing is recorded
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a shared identity is refused"`

### Criterion: Only an app's account approves
Serves: An approver is no person's account
The recording step SHALL record nothing from a named approver that GitHub does not report as an app's account, and `status` SHALL then say the approver setting cannot be proven and that the step waits for a person.

#### Scenario: A user account named as approver
- GIVEN a base naming a user's account under `approvers`, and a merged pull request it approved
- WHEN the recording step runs, and `status` runs on the change
- THEN nothing is recorded, the run says the approver is no app, and `status` names the person's command as the next step
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a user account is no approver"`

### Criterion: Unknown identity records nothing
Serves: Not knowing records nothing
The recording step SHALL record no approver answer when it cannot find out who reviewed, what kind of account the approver is, or who opened and pushed to the pull requests that changed the change's folder, and SHALL say what it could not find out.

#### Scenario: What cannot be found out
- GIVEN an approver-approved merged pull request and, in turn, GitHub failing, no answer about the account kind, and no answer about the change's earlier pull requests
- WHEN the recording step runs
- THEN nothing is recorded and each run says what could not be found out
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: not knowing records nothing"`

## ADDED Constraint Checks

### Constraint: What is not proven is said
- CHECK: `npx vitest run tests/docs.test.ts -t "ai-approver: the documentation says what is proven of an approver and what is not"`
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: status says what is proven of an approver"`
