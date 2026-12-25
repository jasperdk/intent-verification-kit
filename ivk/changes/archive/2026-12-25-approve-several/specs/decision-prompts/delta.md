# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: Several named changes are asked about in full, each on its own
Serves: One approve run asks about several named changes, Each approval is bound to its own change
`ivk approve <a> <b>` SHALL ask the name once, then show for each named change, in the order named, the prompt `ivk approve <change>` shows for it alone, with the choices `1` approve and `2` do not approve and nothing preselected. After the last answer it SHALL record for each change answered `1` the entry `ivk approve <change>` would record for it alone, and nothing for a change answered `2`. When no change is answered `1` it SHALL record nothing and exit `1`; `--all` beside a name SHALL be a usage error, exit `2`, before anything is asked.

#### Scenario: Two named changes, one approved
- GIVEN two open intent-driven changes whose intents wait for approval, and a third that waits too
- WHEN the owner runs `ivk approve` naming the first two and answers `1` to the first and `2` to the second
- THEN each prompt holds the whole summary of `ivk approve <change>` for its change, the third is not asked about, only the first has an approval, and its entry equals the one `ivk approve <first>` records
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: each named change is asked about in full and bound on its own"`

#### Scenario: Nothing approved, and --all beside names
- GIVEN two named changes whose intents wait
- WHEN the owner answers `2` to both, and in another run gives `--all` beside the two names
- THEN the first run records nothing and exits `1`, and the second asks nothing, records nothing and exits `2`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: nothing approved exits 1 and --all beside names is a usage error"`

### Criterion: The run publishes one pull request of change.yaml files
Serves: The run publishes one pull request
A run that records approvals for several named changes SHALL publish them in one commit and one pull request labelled `owner-step`; the tool SHALL commit only those changes' `change.yaml` files. With `--no-pr` it SHALL print the commands for that one commit instead, and a run that records nothing SHALL publish nothing.

#### Scenario: Two approvals, one pull request
- GIVEN a repository with a remote `origin` on the `github` route and two named changes on the default branch
- WHEN the owner approves both in one run
- THEN one branch is pushed with one commit holding the two `change.yaml` files and nothing else, and one pull request labelled `owner-step` lists both changes
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: one pull request holds the change.yaml of each approval"`

#### Scenario: Printed commands with --no-pr
- GIVEN the same two named changes
- WHEN the owner approves both with `--no-pr`
- THEN both approvals are recorded and the printed commands make one commit of the two `change.yaml` files
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: --no-pr prints the commands for one commit"`

### Criterion: A change that cannot be asked stops the whole run first
Serves: A named change that cannot be asked stops the run before it asks
When any named change would be refused by `ivk approve <change>`, has nothing to approve, or its folder is not on the default branch, the run SHALL ask nothing, record nothing, name every such change with its reason, and exit `1`. A name of no change SHALL be a usage error, exit `2`, naming it, before anything is asked.

#### Scenario: One of three named changes is refused
- GIVEN three named changes, the second of which has an intent that does not validate and the third nothing to approve
- WHEN the owner runs `ivk approve` naming all three
- THEN nothing is asked or recorded, the output names the second and the third each with its reason, and the exit code is `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: a change that cannot be asked stops the run before it asks"`

#### Scenario: A name of no change
- GIVEN one open change whose intent waits
- WHEN the owner runs `ivk approve` naming it and a name no change has
- THEN nothing is asked or recorded, the output names the unknown name, and the exit code is `2`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: a name of no change is a usage error"`

### Criterion: A failure after the answers records nothing for any change
Serves: A run records every chosen approval or none
When three invalid answers are given to any change, input ends, a change shown is edited or its loop moves before the approvals are recorded, the default branch's tip does not hold what was shown for any change, or a git command fails before the push, the run SHALL leave every named change's `change.yaml` as it was before the run, name the change and why, and exit `1`. Answering `2` to one change SHALL NOT keep the others from being recorded.

#### Scenario: One change is edited while the owner answers
- GIVEN two named changes, both answered `1`
- WHEN the intent of the second is edited before the approvals are recorded
- THEN neither change has an approval, the output names the second, and the exit code is `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: an edit to one change records nothing for any"`

#### Scenario: Invalid answers, ended input, a moved loop or a differing tip
- GIVEN two named changes, the first answered `1`
- WHEN, in separate runs, the second gets three invalid answers, input ends at the second, the second's loop moves before recording, or the default branch's tip holds another intent of the second than was shown
- THEN neither change has an approval in any run, each run names the cause, and each exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: invalid answers, ended input, a moved loop or a differing tip record nothing for any"`

#### Scenario: Git fails before the push
- GIVEN a repository with a remote `origin` on the `github` route and two named changes both answered `1`
- WHEN the commit or the push of the branch fails
- THEN both `change.yaml` files are as they were before the run, no branch is pushed, the output says nothing was recorded, and the exit code is `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: a git failure before the push takes back every approval"`

### Criterion: The guard judges the run's pull request as the single approvals
Serves: The guard lets nothing new through, It fits the open changes
The guard SHALL give a pull request that adds an approval to each of several `change.yaml` files a notice per approval with the `owner-step` label and a finding per approval without it, and SHALL still fail, label or not, what it fails beside one approval. It SHALL NOT check which files such a pull request holds, as today.

#### Scenario: Several approvals with and without the label
- GIVEN a base branch with two open changes whose intents wait
- WHEN a pull request adds an approval to both `change.yaml` files, once with the owner's label, once without, and once with the label and an edit to a canonical intent under `ivk/intents/`
- THEN the first passes with two notices, the second fails with two findings, and the third fails on the canonical intent, as the same edit beside one approval fails
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "approve several: approvals of several changes are judged as the single approvals"`
- BASELINE: the guard is unchanged by this change and already judges a pull request change by change; the test only holds that it stays so for several approvals

### Criterion: The documentation shows the form with several changes
Serves: The run publishes one pull request, The documentation shows the run
`docs/commands/approve.md` SHALL describe `ivk approve <change> <change>...`, its prompt per change, when it stops before it asks and its one pull request, and the README's commands table and `docs/commands.md` SHALL give the form.

#### Scenario: The pages give the form
- GIVEN the documentation pages
- WHEN they are read
- THEN the approve page, the README's commands table and `docs/commands.md` give the form with several changes and the approve page says it publishes one pull request
- CHECK: `npx vitest run tests/docs.test.ts -t "approve with several changes is documented"`
