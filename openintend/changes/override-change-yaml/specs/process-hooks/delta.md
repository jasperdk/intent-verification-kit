# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The override's pull request carries the owner's edit
Serves: The override's pull request holds the edit
`openintend override <change> <file> --from <path>`, confirmed at a terminal with a
remote and `gh`, SHALL commit on its `owner-step` branch exactly the proposed text of
the file, for `change.yaml` as for a file under `intents/`, SHALL put the checkout
back only after the pull request is open, and SHALL publish nothing when the default
branch's file differs from the one the owner was shown.

#### Scenario: A fact of change.yaml
- GIVEN an approved change on the default branch, and a proposal that changes its `change.yaml` from `risk: standard` to `risk: high` with the approvals as they are
- WHEN the owner confirms the override
- THEN the pull request's commit changes that `change.yaml` and holds `risk: high` on the branch, and the checkout holds `risk: standard` again
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"`

#### Scenario: A change.yaml edit that changes no fact
- GIVEN the same change, and a proposal for its `change.yaml` that changes only a comment, with every fact and the approvals as they are
- WHEN the owner confirms the override
- THEN the pull request's commit changes that `change.yaml` and holds the proposed text exactly on the branch
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"`

#### Scenario: An intent file
- GIVEN the same change and a corrected intent file
- WHEN the owner confirms the override
- THEN the pull request's commit holds the corrected intent file and nothing else
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"`

#### Scenario: The default branch moved on
- GIVEN a proposal for `change.yaml`, and the default branch's `change.yaml` changed after the checkout was taken
- WHEN the owner confirms the override
- THEN no branch is pushed and no pull request is opened, the checkout holds the proposal, and the output names the file and prints the commands that publish it
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"`

### Criterion: An owner step never opens an empty pull request
Serves: No owner step opens an empty pull request
An owner step SHALL NOT commit, push or open a pull request when the commit it would
make has no changes on the default branch's tip; it SHALL leave the files it wrote in
the checkout and say that nothing was published and why.

#### Scenario: The record is already on the default branch
- GIVEN an owner step whose written file, laid onto the default branch's tip, equals the tip's file
- WHEN the step publishes
- THEN no branch is created or pushed, `gh pr create` is not called, the written file stays in the checkout, and the output says nothing was published
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"`

## ADDED Assumptions

### Assumption: The approvals of an overridden change.yaml are those of the default branch
An override refuses a proposal whose approvals or reviews differ from the checkout's,
and it is published only when the default branch's `change.yaml` equals the
checkout's. So the published file's records are the default branch's records, and
the override adds no merge of records, which would be the decision step's job.
