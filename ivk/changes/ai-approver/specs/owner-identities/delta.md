# Spec delta: owner-identities

## ADDED Criteria

### Criterion: The approvers are named like the owners
Serves: A project names its approvers
`approvers` in `ivk/config.yaml` SHALL be read from the base branch, the guard SHALL report a pull request that adds, changes or removes it as a finding only a named owner's label covers, and `validate` SHALL report a login named under both `owners` and `approvers` as an error, which the guard counts as no approver.

#### Scenario: A pull request that names an approver
- GIVEN a base naming owners and no approvers
- WHEN a pull request adds a login under `approvers`, without the label and with a named owner's label
- THEN the first fails on the names of the approvers and the second passes with a notice
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: naming approvers is an owner's step"`

#### Scenario: An owner named as approver
- GIVEN a project naming the same login under `owners` and `approvers`
- WHEN `validate` runs, and the guard judges a record by that login
- THEN `validate` exits 1 naming the login, and the guard fails the record
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: an owner is no approver"`

### Criterion: The approver's pull request is proven
Serves: Only the approver's pull request carries its answer
The guard SHALL pass a pull request that adds an `approver:` record only when GitHub says a named approver opened it and pushed every commit in it and the pull request changes only that record of one change, and SHALL report every other addition, change or removal of an `approver:` record as a finding the label `owner-step` does not cover.

#### Scenario: The approver's own pull request
- GIVEN a base naming owners and an approver, and a pull request opened and pushed only by the approver that adds one record
- WHEN the guard runs
- THEN it passes
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: the approver's own pull request passes"`

#### Scenario: Records that are not the approver's
- GIVEN the same base, and pull requests that add a record opened by another login, pushed to by another login, with a second file changed, or that change or remove an existing record, each with and without the label
- WHEN the guard runs
- THEN each fails with a finding that names who acted or what else changed, with the label as without
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: a record not proven the approver's fails"`

### Criterion: A builder is no approver for its change
Serves: The approver did not build the change
The guard SHALL fail an approver's record when GitHub says the approver's login opened or pushed to a pull request that changed the change's folder, other than pull requests that carry only approver records, and the finding SHALL name the login and that pull request.

#### Scenario: The approver wrote the intent
- GIVEN a change whose intent came in a pull request the approver's login opened
- WHEN the approver's pull request with a yes is judged
- THEN the guard fails and names the login and the intent's pull request
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: an approver that built the change is refused"`

#### Scenario: One identity for all
- GIVEN a project whose builders and approver push as the same login
- WHEN the approver's pull request is judged
- THEN the guard fails
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: a shared identity is refused"`

### Criterion: Only an app's account approves
Serves: An approver is no person's account
The guard SHALL fail every record of a named approver that GitHub does not report as an app's account, and `status` SHALL then say the approver setting cannot be proven and that the step waits for a person.

#### Scenario: A user account named as approver
- GIVEN a base naming a user's account under `approvers`
- WHEN that account's pull request with a record is judged, and `status` runs on the change
- THEN the guard fails saying the approver is no app, and `status` names the person's command as the next step
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: a user account is no approver"`

### Criterion: Unknown identity fails
Serves: Not knowing fails for the approver too
Where a pull request adds an approver record, the guard SHALL fail when it cannot find out who opened it, who pushed to it, what kind of account the approver is, or who opened and pushed to the pull requests that changed the change's folder, and SHALL say what it could not find out.

#### Scenario: What cannot be found out
- GIVEN an approver's pull request and, in turn, no run event, GitHub failing, no recorded push of the judged commit, and no answer about the change's earlier pull requests
- WHEN the guard runs
- THEN each fails and says what could not be found out
- CHECK: `npx vitest run tests/guard/approver-findings.test.ts -t "ai-approver: not knowing fails"`

## ADDED Constraint Checks

### Constraint: What is not proven is said
- CHECK: `npx vitest run tests/docs.test.ts -t "ai-approver: the documentation says what the guard proves of an approver and what it cannot"`
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: status says what the guard proves of an approver"`
