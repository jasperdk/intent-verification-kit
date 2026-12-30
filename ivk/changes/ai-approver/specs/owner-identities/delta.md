# Spec delta: owner-identities

## ADDED Criteria

### Criterion: The approvers are named like the owners
Serves: A project names its approvers
`approvers` in `ivk/config.yaml` SHALL be read from the default branch, an approver SHALL be matched by the account id GitHub gives for the login, the guard SHALL report a pull request that adds, changes or removes `approvers` as a finding only a named owner's label covers, and `validate` SHALL report a login named under both `owners` and `approvers` as an error, whose reviews the recording step counts as no approver's.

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

#### Scenario: A login that now belongs to another account
- GIVEN an approver record from one account, and GitHub giving another account id for the same login when the review is read
- WHEN the recording step runs
- THEN nothing is recorded and the run names the mismatch
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: approvers are matched by account id"`

### Criterion: Only a named approver's latest review is recorded
Serves: Only a named approver's review counts
The recording step SHALL write an approve record only from the latest review before the merge by a named approver, not dismissed, whose first line names the change and the step (`Approve intent: <change-id>` or `Accept change: <change-id>`), with the setting and `approvers` read from the merge's first parent and the change's base and bound items unchanged between the review and the merge, bound to the digest at the reviewed commit (for an acceptance, to the verify run of the closing pull request), and the guard SHALL fail a pull request that adds, changes or removes an `approver:` record, with the label as without.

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

### Criterion: An approver has done nothing else in the repository
Serves: The approver did not build the change
The recording step SHALL record nothing from an approver account that GitHub says opened a pull request in the repository, pushed to any of its branches or authored a commit in one, or that is the account the repository's workflows act as, and SHALL name the account and what it did. A commit whose author names the approver falsely SHALL only ever stop the approver's record, never pass one.

#### Scenario: The approver wrote code elsewhere
- GIVEN an approver account that opened a pull request touching no change folder, and a later pull request it approved
- WHEN the recording step runs
- THEN nothing is recorded and the run names the account and that pull request
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: an approver that built anything is refused"`

#### Scenario: A direct push and a forged author
- GIVEN an approver account that pushed straight to a branch with no pull request, and another approver named as author of a builder's commit it never pushed
- WHEN a review by each is merged and the recording step runs
- THEN nothing is recorded for either, and the run names what it found
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a direct push counts and a forged author fails safe"`

#### Scenario: The workflow account and a shared identity
- GIVEN the workflow token's account named as approver, and a project whose builders and approver push as one app account
- WHEN a review by each is merged and the recording step runs
- THEN nothing is recorded for either
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the workflow account and a shared identity are refused"`

### Criterion: Only an app's account approves
Serves: An approver is no person's account
The recording step SHALL record nothing from a named approver that GitHub does not report as an app's account, and its run SHALL say that the approver is no app.

#### Scenario: A user account named as approver
- GIVEN a base naming a user's account under `approvers`, and a merged pull request it approved
- WHEN the recording step runs
- THEN nothing is recorded and the run says the approver is no app
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: a user account is no approver"`

### Criterion: Unknown identity records nothing
Serves: Not knowing records nothing
The recording step SHALL record no approver answer when it cannot find out who reviewed, the account's id or kind, or every pull request the approver account opened, pushed to or authored a commit in, and SHALL say what it could not find out.

#### Scenario: What cannot be found out
- GIVEN an approver-approved merged pull request and, in turn, GitHub failing, no answer about the account kind, and a list of the account's pull requests that GitHub cuts short
- WHEN the recording step runs
- THEN nothing is recorded and each run says what could not be found out
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: not knowing records nothing"`

### Criterion: The documentation states the limits
Serves: What is not proven is said
`README.md` and the documentation page for `config.yaml` SHALL say what an approver record proves (which account reviewed, and that it did nothing else in the repository) and what it does not: who holds the approver's credentials, that it judged at all, that its approving review may count toward the hosting service's required reviews (with the advice that the approver's role should not), that it treated the intent text the builder wrote as data, asks that never reached a pull request, and, where builders push as an owner's account, who named the approver or turned the setting on; and that any person-approved change a pull request builds covers a protected path or a zone for the whole pull request; and SHALL say to keep the approver's credentials where no event a builder controls reaches them, never as a secret a workflow of the repository can read, since a workflow outside the protected paths is one a builder may add or change.

#### Scenario: The limits are stated
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN each limit above is stated, with the advice on credentials, including that they are never a secret a repository workflow can read
- CHECK: `npx vitest run tests/docs.test.ts -t "ai-approver: the documentation says what an approver record proves and what it does not"`
