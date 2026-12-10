# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: A change new to the default branch is published with its approval
Serves: Approving a change that is new to the default branch publishes it, Nothing new is asked
When `approve` or `approve --all` records the approval of an intent-first change whose folder is absent from the tip of the default branch, and publishing is on, the command SHALL commit on the owner-step branch the change's `change.yaml` with the approval and each `intent.md` and `delta.md` of a capability under its `intents/` (the files the approval hashes), as they were shown, and nothing else, and SHALL open the pull request with the label `owner-step` and a body that says it opens the change and approves it. Any other file in the change's folder SHALL stay in the checkout and be named in the output. Once the pull request is open, each published file that git does not track in the checkout and that still holds what was published SHALL be removed from the checkout, so that the merge can be pulled, and named; one changed since SHALL be left and named with the command that removes it. The prompt, its choices, the recorded approval and the exit code SHALL be those of an approval of a change that is on the default branch.

#### Scenario: A new change is approved
- GIVEN a clone whose default branch does not hold the change's folder, and the change with `change.yaml` and one intent in the checkout
- WHEN the intent is approved with publishing on
- THEN the bare repository has a branch `owner-step/<change>-intent` whose one commit on top of the default branch adds exactly `change.yaml`, holding the approval, and the intent file, `gh pr create` was called with the label `owner-step` and a body that says the change is opened, and the link is printed
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"`

#### Scenario: Other files of the folder stay behind
- GIVEN the same change with a `specs/` file and a `design.md` in its folder
- WHEN the intent is approved with publishing on
- THEN the commit holds neither file, both are still in the checkout, and the output names them as not published
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"`

#### Scenario: Files under intents/ the approval does not hash stay behind
- GIVEN a new change whose `intents/` also holds a `notes.md` and a `capability.yaml` beside the intent, and a script at its top
- WHEN the intent is approved with publishing on, and once with `--no-pr`
- THEN the commit holds only `change.yaml` and the intent file, the other three files stay in the checkout and are named as not published, and the printed `git add` names only `change.yaml` and the intent file
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"`

#### Scenario: The merge can be pulled
- GIVEN a new change approved with publishing on, its files untracked in the checkout
- WHEN the pull request's branch is merged into the checkout
- THEN the merge goes through without a file removed by hand, the checkout then holds the approval, and the files the approval does not cover are still there; a published file edited after the step is left and named with the `rm` command that removes it
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"`

#### Scenario: Approve all with a new change and a known one
- GIVEN one change that is on the default branch and one that is not, both waiting for approval
- WHEN `approve --all` records both
- THEN one branch `owner-step/approve-all` holds one commit that adds the new change's approved files and changes only `change.yaml` of the other
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"`

#### Scenario: Nothing new is asked
- GIVEN the same intent once in a change that is on the default branch and once in one that is not
- WHEN each is approved with the same answers
- THEN the prompts are the same line for line, the recorded approvals differ only in time and digest base, and both exit `0`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"`

### Criterion: A change on the default branch is published as before
Serves: A change that is on the default branch is published as before
When any file of the change's folder is on the tip of the default branch, every owner step SHALL commit, refuse and print exactly what it did before this change: a change wholly on the tip gets a commit that changes only the files the step wrote, and a change of which only some approved files are on the tip, or whose approved file differs there, gets no branch and no commit, with the file named and the commands printed.

#### Scenario: A change wholly on the default branch
- GIVEN a change whose `change.yaml` and intent are on the default branch as in the checkout
- WHEN the intent is approved with publishing on
- THEN the one commit on the owner-step branch changes only `change.yaml`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"`

#### Scenario: A change partly on the default branch
- GIVEN a change whose `change.yaml` is on the default branch and whose intent file is not
- WHEN the intent is approved with publishing on
- THEN the approval is recorded, no branch or commit is made, nothing is pushed, the intent file is named and the commands are printed
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"`

### Criterion: Printed commands commit only the named files
Serves: Printed commands commit only the files they name
The commands an owner step prints in place of publishing SHALL, run as printed, give one commit that holds the files they name and no other file, whatever is staged in the checkout. For an intent-first change whose folder is absent from the tip of the default branch, the printed commands SHALL name `change.yaml` and each `intent.md` and `delta.md` of a capability under the change's `intents/` (the files the approval hashes).

#### Scenario: Another file is staged
- GIVEN a clone with an unrelated new file staged, and an approval recorded with `--no-pr`
- WHEN the printed git commands are run as printed against the clone
- THEN the commit they make holds only the files the commands name, and the unrelated file is still staged and in no commit
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"`

#### Scenario: A new change without a pull request
- GIVEN a change whose folder is absent from the default branch, approved with `--no-pr`
- WHEN the printed git commands are run as printed against the clone
- THEN the commit adds exactly `change.yaml` with the approval and the intent file
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"`

### Criterion: The README describes publishing a new change
Serves: The README describes the new case
`README.md` SHALL say that `approve` publishes a change that is new to the default branch together with its approved files, which files those are, and that a change partly on the default branch is not published; the printed commands it shows SHALL be those the command prints.

#### Scenario: The README holds the printed commands
- GIVEN the section of `README.md` on owner steps and an approval recorded with `--no-pr` in a project like the README's example
- WHEN the printed commands are compared with the README
- THEN the README names the new case and holds the commands as printed
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"`

## MODIFIED Criteria

### Criterion: An owner step opens its own pull request
Serves: An owner step opens its own pull request, Only what the step wrote is committed, The checkout is left as it was once the pull request is open
After `approve`, `approve --all`, `accept`, `verdict` or `fidelity --review` records a decision in a git repository with a remote `origin` and a logged-in `gh`, the command SHALL fetch `origin`, create the branch `owner-step/<change>-<step>` (`owner-step/approve-all` for `--all`, with `-2`, `-3` … added when the name exists) from the tip of the default branch named by `origin/HEAD`, commit on it the step's record laid onto the tip's version of each file the step writes, and, for an approval of an intent-first change whose folder is absent from the tip, that change's approved files as they were shown, and nothing else, with the subject `change: <step> <change>` (`change: approve <n> intents` for `--all`, the changes listed in the body), push it, open a pull request against the default branch with the label `owner-step`, and print the pull request's link. Once it is open, each file the step wrote in the checkout that still holds exactly what the step wrote SHALL be put back as it was before the step (the files of a change new to the default branch that git does not track SHALL be removed instead, as the criterion on publishing such a change says), and each file it created removed; a file changed since SHALL be left as it is and named with the command that restores it; the owner's current branch, `HEAD`, index and every other file SHALL be as before. `approve --all` SHALL make one commit and one pull request for every approval it recorded, and none when it recorded none. No command SHALL merge the pull request.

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
The commit SHALL hold the tip's version of each file the step writes with only the step's record added: the approval, acceptance or review entry, numbered after the tip's last entry, in `change.yaml`, and the verdict line at the end of the ledger. Other content of the owner's copy of those files SHALL NOT be committed. When a file the decision was made on differs between the checkout and the tip, is on one of them only, or a file the step creates already exists on the tip, the command SHALL record the decision, create no branch or commit, push nothing, name each such file and print the commands that would publish it. For `approve --all` one such file SHALL stop the publishing of every approval of the run. The files of an approved intent-first change whose folder has no file on the tip SHALL NOT count as differing: that change's `change.yaml`, with the approval, and each `intent.md` and `delta.md` of a capability under its `intents/` (the files the approval hashes) SHALL be committed as they were shown, and a change of which some file is on the tip SHALL be compared file by file as before. When publishing is on and `gh` lists an open pull request labelled `owner-step` that changes a file the step would write, the step SHALL, before asking anything, name that pull request, say to merge it first and run the step again, record nothing and exit `1`; `approve --all` SHALL instead list that change as skipped with the same reason.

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

### Criterion: Only the owner's run publishes and labels
Serves: Agents still never record a decision, The owner-step label still means the owner did it
No command or option SHALL commit, push or open a pull request except at the end of a run that recorded a person's decision at an interactive terminal; without a terminal the owner steps SHALL exit `2` and run no git or `gh` command. A pull request a command labels `owner-step` SHALL hold only the files the person's answer wrote and, for an intent-first change new to the default branch, that change's `change.yaml` and the files under its `intents/` that the answer approved. The Claude Code hook SHALL refuse a shell command that adds the label `owner-step`.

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

#### Scenario: A new change's pull request holds only what was approved
- GIVEN a change new to the default branch with a `specs/` file and a `design.md` beside its intent
- WHEN the person approves it with publishing on
- THEN the pull request labelled `owner-step` adds only `change.yaml`, with the approval, and the intent file
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"`
