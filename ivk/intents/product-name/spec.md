# Spec: product-name

## Criteria

### Criterion: Everything current has the new name
Serves: One name for the product and the command, No current use of the old name is left, A check keeps the old name out
A check SHALL fail, naming the file and the line, when the old name in any capitalisation appears in current text or code outside a short list of allowed places: where the tool recognises the old name, the README's sentence, the guide for an old project, and the addresses of CI runs from before the repository moved.

#### Scenario: Nothing is left
- GIVEN the documentation, the agent's instructions, the CLI, its adapters, scripts and schemas, the workflows, the walkthrough, the site, and the evals' documentation, prompts and code
- WHEN the check reads them
- THEN it finds nothing
- CHECK: `npx vitest run tests/full-rename/names.test.ts -t "nothing current has the old name"`

#### Scenario: It comes back
- GIVEN the old name as a word, as a folder, as a variable and as a file name, one in each of several files
- WHEN the check reads them
- THEN each is reported with its file and line, and each allowed place is not
- BASELINE: the check is part of its own test file, so it finds the old name before the move as it does after
- CHECK: `npx vitest run tests/full-rename/names.test.ts -t "a returning old name is reported with file and line"`

#### Scenario: What the package gives
- GIVEN the package file
- WHEN it is read
- THEN the package is named `ivk`, or `intent-verification-kit` when npm has given that name away, and gives one command, `ivk`
- CHECK: `npx vitest run tests/full-rename/names.test.ts -t "the package gives the one command ivk"`

#### Scenario: The variables
- GIVEN the Stop hook, the test configuration and a replay's setup command
- WHEN each is given its variable under the new name, and then under the old
- THEN the new one works and the old one does nothing
- CHECK: `npx vitest run tests/full-rename/names.test.ts -t "only the variables with the new name are read and set"`

### Criterion: A project lives in ivk
Serves: The project folder is ivk
The CLI SHALL create, find, read and write a project's files in `ivk/` only.

#### Scenario: From nothing to an archive
- GIVEN an empty folder
- WHEN a project is made there and a change is taken to its archive
- THEN every file lies in `ivk/` and no other folder is made
- CHECK: `npx vitest run tests/full-rename/folder.test.ts -t "a new project lives in ivk from init to archive"`

#### Scenario: What is written for agents and CI
- GIVEN a new project
- WHEN the agent's instructions, the hooks, the guard workflow and the skill are installed
- THEN each names only `ivk`, and each is current
- CHECK: `npx vitest run tests/full-rename/folder.test.ts -t "everything that is installed names only ivk"`

### Criterion: An old project gets one clear message
Serves: An old project is told how to move
Where there is an `openintend/` folder with a project and no `ivk/` folder, every command but `hook` and `guard` SHALL exit `2`, write nothing, and say what to rename, which line of `.gitattributes` to change and which commands to run afterwards. There the tool-call hook SHALL refuse what it refuses in any project, with the old folder protected, and allow the rest; the Stop hook SHALL let the agent stop and print the message; and the guard SHALL judge a move from the old folder. `ivk hooks install` and `ivk init` SHALL replace what an earlier version installed, the guard workflow under its old name included.

#### Scenario: Every command
- GIVEN a project of the version before this change
- WHEN each command but `hook` and `guard` is run in it, also from a subfolder and as JSON
- THEN each exits `2` with that message and changes no file
- CHECK: `npx vitest run tests/full-rename/old-project.test.ts -t "every command stops with the way to move"`

#### Scenario: The hook events
- GIVEN the same project, with hooks that already run the new version and a change the agent works on
- WHEN an agent edits the ledger, edits an ordinary file, moves the folder, runs an owner-only command and tries to stop
- THEN the ledger edit and the owner-only command are refused, the ordinary edit and the move are allowed, and the agent may stop and is shown the message
- CHECK: `npx vitest run tests/full-rename/old-project.test.ts -t "the hook protects the old folder and lets the move be made"`

#### Scenario: The message works
- GIVEN the same project, with an approved change, a ledger and installed hooks
- WHEN the steps of the message are done, with the hook asked about each
- THEN every step is allowed, the project is valid, the approval still holds, the ledger's chain is whole, the hooks are current and the old guard workflow is gone
- CHECK: `npx vitest run tests/full-rename/old-project.test.ts -t "following the message gives a working project"`

#### Scenario: Both folders
- GIVEN a project with both folders
- WHEN a command is run
- THEN it exits `2` and says that one of them has to go
- CHECK: `npx vitest run tests/full-rename/old-project.test.ts -t "two project folders are refused"`

### Criterion: The guard judges the move by its usual rules
Serves: The move is judged like any pull request, No moment without protection
When the base branch has the project under the old name and the pull request under the new one, the guard SHALL judge every file as if the folder had kept its name, the binding files of the capability `openintend`, now `ivk`, as if that had kept its name too, and the guard workflow under its new name and text as the one that was there. No other capability SHALL be accepted under a new name. It SHALL fail when the old folder is still there as well, and when a pull request moves the folder back.

#### Scenario: The move alone, and with an archive
- GIVEN an approved high-risk change that moves the folder and gives the capability `openintend` its new name, alone and with that change's archive
- WHEN the guard judges each
- THEN it reports nothing
- CHECK: `npx vitest run tests/full-rename/guard.test.ts -t "a whole move passes, also with an archive in it"`

#### Scenario: One more change in a moved file
- GIVEN a move in which an archived file, a ledger line, a binding intent, an approved intent or an approval was also edited, or a file left out
- WHEN the guard judges each
- THEN it reports that file as it does without a move
- CHECK: `npx vitest run tests/full-rename/guard.test.ts -t "any other change in a moved file is a finding"`

#### Scenario: A capability with a new name
- GIVEN a move in which the capability `openintend` has its new name and one of its files was edited, and one in which another capability has a new name
- WHEN the guard judges each
- THEN it reports the edited file, and the other capability as deleted and added, with and without the label
- CHECK: `npx vitest run tests/full-rename/guard.test.ts -t "only the one capability may have a new name, and only unchanged"`

#### Scenario: Only a plain move counts
- GIVEN a move whose new folder is a link, one with a link or a submodule inside it, one where something under the old name or a name in other capitals is left, one judged after the base branch's tip already has the new folder, one whose committed files differ from what is checked out, and one whose guard workflow is a link
- WHEN the guard judges each
- THEN each fails, with and without the label, and says which condition is not met
- CHECK: `npx vitest run tests/full-rename/guard.test.ts -t "only a plain move of plain files counts"`

#### Scenario: Half a move, and back
- GIVEN a pull request that leaves part of the old folder, one that moves the folder back, and one that moves it to a third name
- WHEN the guard judges them
- THEN each fails, with and without the label
- CHECK: `npx vitest run tests/full-rename/guard.test.ts -t "a partial move, a move back and another name fail"`

#### Scenario: A branch from before the move
- GIVEN a pull request cut before the move and judged after it
- WHEN the guard runs
- THEN it fails with one line that says to merge the default branch, or to move the folder where the default branch has the old one too
- CHECK: `npx vitest run tests/full-rename/guard.test.ts -t "a branch from before the move is told what to do"`

### Criterion: The hook protects both folders
Serves: No moment without protection, Every process rule holds under every name
The tool-call hook SHALL refuse an agent's edit of a protected file under `ivk/` and under `openintend/` alike.

#### Scenario: Each protected file under each name
- GIVEN the ledger, a binding intent, an archived file, an approved intent and the hook configuration, under the old folder and file names and the new
- WHEN an agent edits each
- THEN every edit is refused with the rule it breaks
- CHECK: `npx vitest run tests/full-rename/hook.test.ts -t "a protected file is refused under both folder names"`

#### Scenario: The owner's commands under old and new names
- GIVEN every name and path the CLI has had
- WHEN an agent runs an owner-only command under each
- THEN each is refused
- BASELINE: the names are text to the hook, and it refused them all before
- CHECK: `npx vitest run tests/product-name.test.ts -t "an owner-only command is refused"`

### Criterion: The README gives the earlier name once
Serves: The README says what the product was called
`README.md` SHALL say once, near the top, that the product was called OpenIntend.

#### Scenario: A reader of older records
- GIVEN the README
- WHEN the lines with the old product name are read
- THEN there is one, near the top, and it promises no old command or folder
- CHECK: `npx vitest run tests/full-rename/names.test.ts -t "the README gives the earlier name once and nothing more"`

### Criterion: Decisions are the same after the move
Serves: Every decision survives the move, History keeps every byte
The move SHALL change no byte of a file in the project folder. What an approval and an acceptance are bound to, the state of every gate and the ledger check SHALL be the same before and after it, and the capability that changes its name SHALL be found in older ledger lines.

#### Scenario: This repository
- GIVEN this repository's project folder at the commit before the move
- WHEN its files are compared with those at the commit of the move
- THEN every file is there with the same bytes, and the ledger check passes
- CHECK: `npx vitest run tests/full-rename/decisions.test.ts -t "this repository's history kept every byte"`

#### Scenario: A project with every kind of decision
- GIVEN a project with approvals, an acceptance, a verdict and archives made before the move
- WHEN the folder is moved
- THEN every gate, binding and ledger result is the same as before
- CHECK: `npx vitest run tests/full-rename/decisions.test.ts -t "gates, bindings and the ledger are the same after the move"`

#### Scenario: Replay across the move
- GIVEN a branch that moves the folder and adds no red run
- WHEN CI replays what the branch adds
- THEN it finds nothing to replay
- CHECK: `npx vitest run tests/full-rename/decisions.test.ts -t "a move adds no red run to replay"`

## Constraint Checks

### Constraint: Older intents mean the new names
- CHECK: `npx vitest run tests/full-rename/names.test.ts -t "the documentation says how older intents are read"`

### Constraint: Nothing else changes
- CHECK: `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/validate.test.ts tests/commands/ledger.test.ts`

## Assumptions

### Assumption: Tests may still name the old folder
Tests of an old project, of the move and of older ledger lines need the old name. The check does not read tests, as before.

### Assumption: A change is red and archived on one side of the move
A replay runs today's tests on the code at red. Code from before the move reads the old folder, so most of those tests fail on it for the wrong reason. A change that has its red run before the move is therefore archived before it too, and this change has no baseline that depends on the folder.

### Assumption: Earlier eval results keep the name of their arm
They are history. The report reads an earlier result with the old arm name as the same arm.
