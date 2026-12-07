# Spec delta: decision-prompts

## MODIFIED Criteria

### Criterion: The earlier workflow keeps its prompts
Serves: The earlier workflow is unchanged
For a change without `flow: 2`, the step digests, gates and records SHALL stay as before, and `approve` SHALL keep its questions and its `[y/N]` and typed-ID confirmations, the typed ID included when the archive of a `high` change is approved with `approve`. `fidelity --review` SHALL change only as the criteria *The earlier-workflow review asks no scores*, *Recorded findings let the person accept* and *The earlier-workflow close is one owner command* say: no scores, and an accepting decision also approves the archive, with no typed ID.

#### Scenario: Approvals of a governed change
- GIVEN changes without `flow: 2`
- WHEN their plan and archive are approved with `approve`, and their step digests are computed and they are archived
- THEN the prompts, answers, digests and records are as before
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:|the archive of a high-risk change needs the change ID typed|other approvals accept y|a named step|Enter accepts the git name|the step digests of a change without flow: 2 are byte-identical to before|a change without flow: 2 archives as before"`

## ADDED Criteria

### Criterion: The earlier-workflow review asks no scores
Serves: A plain accept asks for nothing more, No ratings, The formats of the records are unchanged
`openintend fidelity <change> --review` SHALL ask the person's name and a decision from a numbered list, and SHALL NOT ask for a consistency or alignment score or a "Why". For `accept` it SHALL ask nothing more. For `accept-deviation`, `correct` and `reopen` it SHALL offer one reason per row not `met`, with `Write my own` last. The review record and the ledger line SHALL keep their keys, with `consistency` and `alignment` written as `null`.

#### Scenario: A plain accept
- GIVEN an earlier-workflow change whose rows are all `met`
- WHEN the person runs `fidelity --review`, gives a name and picks accept
- THEN no score or "Why" is asked, and the review is recorded as `accept` with `consistency` and `alignment` `null`
- CHECK: `npx vitest run tests/commands/fidelity.test.ts -t "review: a plain accept asks no score and no reason"`

#### Scenario: A reason only when it is not a plain accept
- GIVEN an earlier-workflow change with a row `partial`
- WHEN the person picks `accept-deviation`
- THEN the prompt offers a reason naming that row and `Write my own`, and records the text picked
- CHECK: `npx vitest run tests/commands/fidelity.test.ts -t "review: accept-deviation offers the rows not met as reasons"`

### Criterion: Recorded findings let the person accept
Serves: Known findings do not block an accept, An accept that relied on findings says so
When every row of the report that is not `met` has evidence that says "see Findings" or "see finding <label>", and the report has a non-empty section "Findings for later changes", the review SHALL offer accept with no reason asked, and SHALL record it as `accept-deviation` with a reason worded by the tool that names each such row. When a row not `met` has no such pointer, accept SHALL be refused as now.

#### Scenario: Every row not met is a finding
- GIVEN an earlier-workflow change with one `partial` row whose evidence says "see Findings", and a findings section with one entry
- WHEN the person picks accept
- THEN no reason is asked, and `change.yaml` and the review record `accept-deviation` with a reason naming that row as recorded as a finding for later changes
- CHECK: `npx vitest run tests/commands/fidelity.test.ts tests/fidelity/review.test.ts -t "findings: accept on recorded findings is recorded as accept-deviation naming the rows"`

#### Scenario: A row no finding covers
- GIVEN the same change with a second `partial` row whose evidence does not point to the findings
- WHEN the person picks accept
- THEN accept is refused as today and `accept-deviation` with a reason is named
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "findings: a row not met without a finding still refuses accept"`

### Criterion: Approve all asks about each change
Serves: Every pending approval in one sitting, Each intent is still approved on its own
`openintend approve --all` SHALL list every open change with `flow: 2` whose `intent` gate is closed, skip with a reason each whose intent does not validate, list as skipped with its `openintend approve <change>` command each change without `flow: 2` that has a step to approve and each change whose loop stopped, ask about none of those, ask the name once, then for each change show its ID, risk, purpose, outcome and constraint names and the path to its full text, and offer the numbered choices `1` approve and `2` skip, as *A decision is a numbered choice* requires. After the last answer it SHALL record an approval for each change answered `1`. After three invalid answers to any change, or when input ends, or when a change shown was edited before the approvals are recorded, it SHALL record nothing for any change and exit `1`.

#### Scenario: Two changes, one approved
- GIVEN two open changes with pending intent approvals
- WHEN the person answers `1` to the first and `2` to the second
- THEN only the first has an approval, and the output names both outcomes
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"`

#### Scenario: An earlier-workflow change is left to approve
- GIVEN an open change with `flow: 2` waiting for approval, and a `high` change without `flow: 2` whose archive is waiting for approval
- WHEN the person runs `approve --all`
- THEN only the first is asked about, and the second is listed as skipped with `openintend approve <change>`, its archive approval not recorded
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"`

#### Scenario: No default answer
- GIVEN two open changes with pending approvals, the first answered `1`
- WHEN the person answers the second with an empty line three times
- THEN nothing is recorded for either and it exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"`

#### Scenario: A change edited while asked
- GIVEN two changes answered `1`, one of whose intent is edited before the end
- WHEN the approvals would be recorded
- THEN nothing is recorded, the edited change is named and it exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"`

### Criterion: The earlier-workflow close is one owner command
Serves: An earlier-workflow change closes with one owner command, The earlier workflow is unchanged
For a change without `flow: 2` whose plan is approved, `fidelity <change> --review` SHALL, when the decision is `accept` or `accept-deviation`, also record the archive approval in the same run, so that `openintend archive <change>` is the next step. For `correct` and `reopen` it SHALL record no archive approval.

#### Scenario: Accept then archive
- GIVEN an earlier-workflow change with its plan approved and a prepared report
- WHEN the person accepts in `fidelity --review`
- THEN the `fidelity` and `archive` gates are open and `status` names `openintend archive` as the implementer's next step
- CHECK: `npx vitest run tests/commands/fidelity.test.ts -t "close: an accept also approves the archive"`

#### Scenario: Correct records no archive approval
- GIVEN the same change
- WHEN the person picks `correct`
- THEN the `archive` gate stays closed
- CHECK: `npx vitest run tests/commands/fidelity.test.ts -t "close: correct approves no archive"`

### Criterion: Only a person at a terminal decides
Serves: Agents still never record a decision
`approve --all` SHALL exit `2` and write nothing without an interactive terminal. The Claude Code hook SHALL refuse `openintend approve --all`, and the CI guard SHALL treat approvals and reviews it records as it treats any other.

#### Scenario: Piped input
- GIVEN an open change with a pending approval
- WHEN `approve --all` runs with piped input, through the built binary
- THEN it exits `2` and no `change.yaml` is changed
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"`

#### Scenario: The hook refuses it
- GIVEN the Claude Code hook
- WHEN a shell command runs `openintend approve --all`
- THEN it is refused under Rule 1
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"`

### Criterion: An owner step opens its own pull request
Serves: An owner step opens its own pull request, Only what the step wrote is committed, The checkout is left as it was once the pull request is open
After `approve`, `approve --all`, `accept`, `verdict` or `fidelity --review` records a decision in a git repository with a remote `origin` and a logged-in `gh`, the command SHALL fetch `origin`, create the branch `owner-step/<change>-<step>` (`owner-step/approve-all` for `--all`, with `-2`, `-3` … added when the name exists) from the tip of the default branch named by `origin/HEAD`, commit on it the step's record laid onto the tip's version of each file the step writes, and nothing else, with the subject `change: <step> <change>` (`change: approve <n> intents` for `--all`, the changes listed in the body), push it, open a pull request against the default branch with the label `owner-step`, and print the pull request's link. Once it is open, each file the step wrote in the checkout that still holds exactly what the step wrote SHALL be put back as it was before the step, and each file it created removed; a file changed since SHALL be left as it is and named with the command that restores it; the owner's current branch, `HEAD`, index and every other file SHALL be as before. `approve --all` SHALL make one commit and one pull request for every approval it recorded, and none when it recorded none. No command SHALL merge the pull request.

#### Scenario: An approval is published
- GIVEN a change waiting for approval in a clone of a bare repository, and a `gh` stub on `PATH` that records its arguments
- WHEN the person approves it
- THEN the bare repository has a branch `owner-step/<change>-intent` whose one commit on top of the default branch changes only `change.yaml`, `gh pr create` was called with the default branch as base and the label `owner-step`, the link is printed, and the clone's branch, `HEAD`, index and `change.yaml` are as before the approval
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`

#### Scenario: A file edited before the restore is kept
- GIVEN an approval being published, and `change.yaml` in the clone edited again after the step wrote it and before the pull request opened
- WHEN the pull request is open
- THEN that `change.yaml` is left as it is, the output names it with the command that restores it, and no other file is touched
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"`

#### Scenario: Every owner step publishes
- GIVEN the same set-up for an acceptance (`accept`), a verdict and an earlier-workflow `fidelity --review`
- WHEN each records its decision
- THEN each opens a pull request whose commit holds only that step's record: in `change.yaml` and the acceptance's files under `reviews/`, in the ledger for the verdict
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: accept, verdict and fidelity --review each publish the files they wrote"`

#### Scenario: Approve all is one pull request
- GIVEN three changes waiting for approval, answered `1`, `2` and `1`
- WHEN the approvals are recorded
- THEN one branch `owner-step/approve-all` holds one commit with the two `change.yaml` files answered `1`, and one pull request is opened
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"`

#### Scenario: Unrelated changes stay put
- GIVEN a checkout with an unrelated file edited, another staged, and a branch other than the default checked out
- WHEN an approval is published
- THEN the commit holds only `change.yaml`, and the edited file, the staged file and the checked-out branch are as before
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"`

### Criterion: The record is laid onto the default branch's files
Serves: Only what the step wrote is committed
The commit SHALL hold the tip's version of each file the step writes with only the step's record added: the approval, acceptance or review entry, numbered after the tip's last entry, in `change.yaml`, and the verdict line at the end of the ledger. Other content of the owner's copy of those files SHALL NOT be committed. When a file the decision was made on differs between the checkout and the tip, or a file the step creates already exists on the tip, the command SHALL record the decision, create no branch or commit, push nothing, name each such file and print the commands that would publish it. For `approve --all` one such file SHALL stop the publishing of every approval of the run. When publishing is on and `gh` lists an open pull request labelled `owner-step` that changes a file the step would write, the step SHALL, before asking anything, name that pull request, say to merge it first and run the step again, record nothing and exit `1`; `approve --all` SHALL instead list that change as skipped with the same reason.

#### Scenario: A checkout that is behind
- GIVEN a clone whose default branch has since gained a commit that adds an approval of a different step to the change's `change.yaml` and a line to the ledger
- WHEN the person approves the change in the clone, and gives a verdict on an archived change
- THEN each pull request's commit holds the tip's file with only the new entry or line added, the tip's other content kept
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"`

#### Scenario: A second decision before the first is merged
- GIVEN an approval of a change already published in an open pull request labelled `owner-step`, its `change.yaml` restored in the clone, and a `gh` stub that lists that pull request with its files
- WHEN the person runs `accept` on the same change, and `approve --all` with that change and another waiting
- THEN `accept` asks nothing, records nothing, names the open pull request, says to merge it first and run the step again, and exits `1`; `approve --all` lists the change as skipped with that reason and asks about the other
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"`

#### Scenario: The intent differs from the default branch
- GIVEN a clone whose default branch has since gained a commit that edits the change's intent
- WHEN the person approves the change in the clone
- THEN the approval is written to the clone's `change.yaml`, no branch is pushed, `gh` is not called, and the output names the intent file
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"`

### Criterion: Without git, a remote or gh the commands are printed
Serves: Git and gh stay optional
When the project is not in a git repository, the command SHALL record the decision and name the files written, and run no git or `gh` command that writes. When there is no remote `origin`, `gh` is missing or not logged in, or `--no-pr` is given, it SHALL record the decision, make no branch, commit or push, leave the written files as written, and print the git and `gh` commands that publish it, with the branch, files, subject and label filled in. When a git or `gh` command fails part-way, it SHALL say what was done and print the commands that remain. In every case the exit code SHALL be the one the decision gives.

#### Scenario: Not a git repository
- GIVEN a project outside any git repository
- WHEN the person approves a change
- THEN the approval is recorded, the output names `change.yaml`, and it exits `0`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"`

#### Scenario: No remote, no gh, or --no-pr
- GIVEN a git repository without a remote; one with a remote but no `gh` on `PATH`; and one with both, run with `--no-pr`
- WHEN the person approves a change in each
- THEN the approval is recorded and stays in `change.yaml`, no branch or commit is made, and the output prints `git switch`, `git add`, `git commit`, `git push` and `gh pr create … --label owner-step` with the values filled in
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"`

#### Scenario: The push is refused
- GIVEN a remote that rejects the push
- WHEN an approval is published
- THEN the approval stays recorded in `change.yaml`, the output says the commit was made and the push failed, prints the push and `gh pr create` commands, and the exit code is `0`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"`

### Criterion: Only the owner's run publishes and labels
Serves: Agents still never record a decision, The owner-step label still means the owner did it
No command or option SHALL commit, push or open a pull request except at the end of a run that recorded a person's decision at an interactive terminal; without a terminal the owner steps SHALL exit `2` and run no git or `gh` command. The Claude Code hook SHALL refuse a shell command that adds the label `owner-step`.

#### Scenario: Piped input publishes nothing
- GIVEN a change waiting for approval in a clone with a remote and a `gh` stub
- WHEN `approve` runs with piped input through the built binary
- THEN it exits `2`, no branch is pushed and `gh` is not called
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"`

#### Scenario: The hook refuses the label
- GIVEN the Claude Code hook
- WHEN a shell command runs `gh pr create --label owner-step` or `gh pr edit --add-label owner-step`
- THEN it is refused, naming Rule 1
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"`
