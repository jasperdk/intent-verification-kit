# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: A change new to the default branch is published with its approval
Serves: Approving a change that is new to the default branch publishes it, Nothing new is asked
When `approve` or `approve --all` records the approval of an intent-first change whose folder is absent from the tip of the default branch, and publishing is on, the command SHALL commit on the owner-step branch the change's `change.yaml` with the approval and every file under its `intents/`, as they were shown, and nothing else, and SHALL open the pull request with the label `owner-step` and a body that says it opens the change and approves it. Any other file in the change's folder SHALL stay in the checkout and be named in the output. The prompt, its choices, the recorded approval and the exit code SHALL be those of an approval of a change that is on the default branch.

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
The commands an owner step prints in place of publishing SHALL, run as printed, give one commit that holds the files they name and no other file, whatever is staged in the checkout. For an intent-first change whose folder is absent from the tip of the default branch, the printed commands SHALL name `change.yaml` and every file under the change's `intents/`.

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
