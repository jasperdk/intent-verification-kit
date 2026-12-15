# Spec delta: decision-prompts

## MODIFIED Criteria

### Criterion: The record is laid onto the default branch's files
Serves: Only what the step wrote is committed
The commit SHALL hold the tip's version of each file the step writes with only the step's record added: the approval, acceptance or review entry, numbered after the tip's last entry, in `change.yaml`, and the verdict line at the end of the ledger. Other content of the owner's copy of those files SHALL NOT be committed. When a file the decision was made on differs between the checkout and the tip, is on one of them only, or a file the step creates already exists on the tip, the command SHALL record the decision, create no branch or commit, push nothing, name each such file and print the commands that would publish it. For `approve --all` one such file SHALL stop the publishing of every approval of the run. The files of an approved intent-driven change whose folder has no file on the tip SHALL NOT count as differing: that change's `change.yaml`, with the approval, and each `intent.md` and `delta.md` of a capability under its `intents/` (the files the approval hashes) SHALL be committed as they were shown, and a change of which some file is on the tip SHALL be compared file by file as before. When publishing is on and `gh` lists an open pull request labelled `owner-step` that changes a file the step would write, the step SHALL, before asking anything, name that pull request, say to merge it first and run the step again, record nothing and exit `1`; `approve --all` SHALL instead list that change as skipped with the same reason.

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
No command or option SHALL commit, push or open a pull request except at the end of a run that recorded a person's decision at an interactive terminal; without a terminal the owner steps SHALL exit `2` and run no git or `gh` command. A pull request a command labels `owner-step` SHALL hold only the files the person's answer wrote and, for an intent-driven change new to the default branch, that change's `change.yaml` and the files under its `intents/` that the answer approved. The Claude Code hook SHALL refuse a shell command that adds the label `owner-step`.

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

### Criterion: The tests of accept say accept
Serves: The tests use the words of the decision
The tests of `ivk accept` SHALL be in `tests/commands/accept.test.ts`, with titles that use accept, `accept-with-gaps`, `fix` and `revise-intent` for the second decision of an intent-driven change. No test file SHALL be left for the old name `review`, which is no command any more. The titles of the tests of that decision in `tests/change/gates.test.ts`, `tests/commands/status.test.ts` and `tests/task-planning.test.ts` SHALL use the same words.

#### Scenario: Where the tests are
- GIVEN the test files of this repository
- WHEN the titles of the tests of the second decision are read
- THEN they are the tests of the command accept and use the new words, the old name has no tests, and no title of the second decision elsewhere says review, `accept-deviation`, `correct` or `reopen`
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"`
- BASELINE: it is about the test files alone: the file of the old name is deleted with this spec, before any product code

### Criterion: A change new to the default branch is published with its approval
Serves: Approving a change that is new to the default branch publishes it, Nothing new is asked
When `approve` or `approve --all` records the approval of an intent-driven change whose folder is absent from the tip of the default branch, and publishing is on, the command SHALL commit on the owner-step branch the change's `change.yaml` with the approval and each `intent.md` and `delta.md` of a capability under its `intents/` (the files the approval hashes), as they were shown, and nothing else, and SHALL open the pull request with the label `owner-step` and a body that says it opens the change and approves it. Any other file in the change's folder SHALL stay in the checkout and be named in the output. Once the pull request is open, each published file that git does not track in the checkout and that still holds what was published SHALL be removed from the checkout, so that the merge can be pulled, and named; one changed since SHALL be left and named with the command that removes it. The prompt, its choices, the recorded approval and the exit code SHALL be those of an approval of a change that is on the default branch.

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

### Criterion: Printed commands commit only the named files
Serves: Printed commands commit only the files they name
The commands an owner step prints in place of publishing SHALL, run as printed, give one commit that holds the files they name and no other file, whatever is staged in the checkout. For an intent-driven change whose folder is absent from the tip of the default branch, the printed commands SHALL name `change.yaml` and each `intent.md` and `delta.md` of a capability under the change's `intents/` (the files the approval hashes).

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
