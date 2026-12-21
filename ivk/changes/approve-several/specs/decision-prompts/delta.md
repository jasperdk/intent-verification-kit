# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: Several named changes are asked about in full, each on its own
Serves: One approve run asks about several named changes, Each approval is bound to its own change
`ivk approve <a> <b>` SHALL ask the name once, then show for each named change, in the order named, the prompt `ivk approve <change>` shows for it alone, with the choices `1` approve and `2` do not approve and nothing preselected. After the last answer it SHALL record for each change answered `1` the entry `ivk approve <change>` would record for it alone, and nothing for a change answered `2`.

#### Scenario: Two named changes, one approved
- GIVEN two open intent-driven changes whose intents wait for approval, and a third that waits too
- WHEN the owner runs `ivk approve` naming the first two and answers `1` to the first and `2` to the second
- THEN each prompt holds the whole summary of `ivk approve <change>` for its change, the third is not asked about, only the first has an approval, and its entry equals the one `ivk approve <first>` records
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: each named change is asked about in full and bound on its own"`

### Criterion: The run publishes one pull request of change.yaml files
Serves: The run publishes one pull request
A run that records approvals for several named changes SHALL publish them in one commit and one pull request labelled `owner-step` that holds only those changes' `change.yaml` files, and a run that records nothing SHALL publish nothing.

#### Scenario: Two approvals, one pull request
- GIVEN a repository with a remote `origin` on the `github` route and two named changes on the default branch
- WHEN the owner approves both in one run
- THEN one branch is pushed with one commit holding the two `change.yaml` files and nothing else, and one pull request labelled `owner-step` lists both changes
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: one pull request holds the change.yaml of each approval"`

### Criterion: A change that cannot be asked stops the whole run first
Serves: A named change that cannot be asked stops the run before it asks
When any named change would be refused by `ivk approve <change>`, has nothing to approve, or its folder is not on the default branch, the run SHALL ask nothing, record nothing, name every such change with its reason, and exit `1`.

#### Scenario: One of three named changes is refused
- GIVEN three named changes, the second of which has an intent that does not validate and the third nothing to approve
- WHEN the owner runs `ivk approve` naming all three
- THEN nothing is asked or recorded, the output names the second and the third each with its reason, and the exit code is `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: a change that cannot be asked stops the run before it asks"`

### Criterion: A failure after the answers records nothing for any change
Serves: A run records every chosen approval or none
When, after the answers, any change shown was edited, input ended, or a git command failed before the push, the run SHALL leave every named change's `change.yaml` as it was before the run and exit `1`.

#### Scenario: One change is edited while the owner answers
- GIVEN two named changes, both answered `1`
- WHEN the intent of the second is edited before the approvals are recorded
- THEN neither change has an approval, the output names the second, and the exit code is `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: an edit to one change records nothing for any"`

### Criterion: The guard judges the run's pull request as the single approvals
Serves: The guard lets nothing new through, It fits the open changes
The guard SHALL give a pull request that adds an approval to each of several `change.yaml` files a notice per approval with the `owner-step` label and a finding per approval without it, and SHALL still fail any other file such a pull request holds, label or not, as it does for the same file beside one approval.

#### Scenario: Several approvals with and without the label
- GIVEN a base branch with two open changes whose intents wait
- WHEN a pull request adds an approval to both `change.yaml` files, once with the owner's label, once without, and once with the label and a changed file under `src/`
- THEN the first passes with two notices, the second fails with two findings, and the third fails on the `src/` file
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "approve several: approvals of several changes pass only with the owner label and nothing else"`

### Criterion: The documentation shows the form with several changes
Serves: The run publishes one pull request, The documentation shows the run
`docs/commands/approve.md` SHALL describe `ivk approve <change> <change>...`, its prompt per change, when it stops before it asks and its one pull request, and the README's commands table and `docs/commands.md` SHALL give the form.

#### Scenario: The pages give the form
- GIVEN the documentation pages
- WHEN they are read
- THEN the approve page, the README's commands table and `docs/commands.md` give the form with several changes and the approve page says it publishes one pull request
- CHECK: `npx vitest run tests/docs.test.ts -t "approve with several changes is documented"`
