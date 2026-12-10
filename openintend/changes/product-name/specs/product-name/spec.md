# Spec: product-name

## Criteria

### Criterion: Current text uses the new name
Serves: Current text names the product Intent Verification Kit, A check keeps the old name out of current text
A check SHALL fail, naming the file and the line, when "OpenIntend" appears in current text, or the command is named as `openintend <command>` there, outside the one README line that gives the earlier name and the links to CI runs of the repository before it moved. An environment variable SHALL be named by its old name only where the new one is named beside it. The title of `README.md` SHALL be "Intent Verification Kit".

#### Scenario: Current text passes
- GIVEN `README.md`, `CLAUDE.md`, `AGENTS.md`, the pages under `docs/` outside `docs/superpowers/`, the CLI, its adapters, scripts and schemas, the walkthrough, and the evals' documentation, prompts and tasks
- WHEN the check reads them
- THEN it finds nothing, and the README's title is the new name
- CHECK: `npx vitest run tests/product-name.test.ts -t "names the product and the command by the new names"`

#### Scenario: The old name comes back
- GIVEN the old product name in a comment, the old command in a page, also broken over two lines, an old variable alone, and a second line with the old name in the README
- WHEN the check reads them
- THEN each is reported with its file and line
- BASELINE: the check is part of its own test file, so it finds the old name before the rename as it does after
- CHECK: `npx vitest run tests/product-name.test.ts -t "the old name is found with its file and line, also across a line break"`

#### Scenario: What is not the old name
- GIVEN the project folder, the markers, the skill's name, the eval arm, the alias where it is defined, and an old variable beside the new one
- WHEN the check reads them
- THEN it finds nothing
- BASELINE: the check is part of its own test file, so it allows the same before the rename as after
- CHECK: `npx vitest run tests/product-name.test.ts -t "identifiers, the alias and the old variables beside the new ones are not the old name"`

#### Scenario: What the check leaves out
- GIVEN the files the check reads
- WHEN they are listed
- THEN none is canonical text, a test or history, so archiving another change whose text has the old name cannot make it fail
- BASELINE: the list of files is the same before the rename as after
- CHECK: `npx vitest run tests/product-name.test.ts -t "canonical text, history and tests are not read"`

### Criterion: The README gives the earlier name once
Serves: The README says what the product was called
`README.md` SHALL say once, near the top, that the product was called OpenIntend, that `openintend` still works as another name of `ivk`, and that the project folder is still `openintend/`.

#### Scenario: A reader who knows the old name
- GIVEN the README
- WHEN the lines with the old product name are read
- THEN there is one, in a paragraph near the top that names the alias and the folder
- CHECK: `npx vitest run tests/product-name.test.ts -t "the README says once what the product was called"`

### Criterion: One program under two names
Serves: The command is ivk, and openintend still works, Behaviour does not change
`ivk` and `openintend` SHALL run the same program: the same arguments give the same output and the same exit code. The help and every message that names a command SHALL name it as `ivk`, whichever name started the program.

#### Scenario: The same answer under both names
- GIVEN a project with an open change
- WHEN help, reads, a refusal, a usage error and a dry run are asked for under each name
- THEN the output and the exit code are the same
- CHECK: `npx vitest run tests/product-name.test.ts -t "ivk and openintend give the same output and exit code"`

#### Scenario: Messages name ivk
- GIVEN a change that waits for its approval
- WHEN either name prints its help, the gate's answer and the loop instructions
- THEN each names its commands as `ivk`
- CHECK: `npx vitest run tests/product-name.test.ts -t "help and messages name commands as ivk, whichever name started it"`

#### Scenario: The alias through the tests of the commands
- GIVEN the tests of the commands whose messages name a command, which start the CLI under its old name
- WHEN they run
- THEN each command behaves as before, with its messages naming `ivk`
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/block.test.ts tests/commands/fidelity.test.ts tests/commands/gate.test.ts tests/commands/hooks.test.ts tests/commands/init.test.ts tests/commands/instructions.test.ts tests/commands/loop.test.ts tests/commands/status.test.ts tests/commands/validate.test.ts`

### Criterion: The package has the new name and both commands
Serves: The package is named ivk, The command is ivk, and openintend still works
`package.json` SHALL be named `ivk`, SHALL provide the commands `ivk` and `openintend`, and SHALL point to github.com/jasperdk/intent-verification-kit; the README's install instructions SHALL use that address.

#### Scenario: The package file and the install instructions
- GIVEN the package file, its lock file and the README
- WHEN they are read
- THEN the name, the two commands, the addresses of the repository and its issues, the home page, and the clone address are the new ones
- CHECK: `npx vitest run tests/product-name.test.ts -t "the package is named ivk, provides both commands and points to the repository"`

### Criterion: The environment variables have the new prefix
Serves: Environment variables have the new prefix, and the old names still work
`IVK_CHANGE` and `IVK_TEST_RESULTS` SHALL do what `OPENINTEND_CHANGE` and `OPENINTEND_TEST_RESULTS` did; the old names SHALL still be read, and the new one SHALL win when both are set. A replay SHALL give `replay_setup` the starting checkout in `IVK_CHECKOUT` and in `OPENINTEND_CHECKOUT`. This repository's CI SHALL set `IVK_TEST_RESULTS`.

#### Scenario: The Stop hook
- GIVEN a change on which the agent has work left and one that waits for its owner
- WHEN the Stop hook runs with the new variable, the old one, and both naming different changes
- THEN each name alone works, and with both the new one decides
- CHECK: `npx vitest run tests/product-name.test.ts -t "IVK_CHANGE names the change of the Stop hook, OPENINTEND_CHANGE still does, and the new one wins"`

#### Scenario: The folder of test reports
- GIVEN the test configuration
- WHEN it is read with the new variable, the old one, and both naming different folders
- THEN reports go to the folder either names alone, and with both to the new one's
- CHECK: `npx vitest run tests/product-name.test.ts -t "IVK_TEST_RESULTS names the report folder, OPENINTEND_TEST_RESULTS still does, and the new one wins"`

#### Scenario: The starting checkout of a replay
- GIVEN a setup command written with the old name, and one written with the new
- WHEN each change is replayed
- THEN both replays pass, and neither variable is left set
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "the setup command gets the starting checkout under its new and its old name"`

#### Scenario: CI sets the new name
- GIVEN the CI workflow
- WHEN its steps are read
- THEN the test step and the verify step name one report folder in the new variable
- CHECK: `npx vitest run tests/ci.test.ts -t "each test runs once in CI"`

### Criterion: What an earlier version wrote is recognised and updated
Serves: Hooks and blocks written by OpenIntend are still the tool's own
A guard workflow, a pre-push hook, an instructions block and a skill file written before the rename SHALL be reported as out of date, never as missing or as another's, and one run of `ivk hooks install`, `ivk init` or `ivk skills install` SHALL bring each to its new text in place, keeping the command the hooks run. The guard SHALL report nothing for that update.

#### Scenario: The guard workflow and the pre-push hook
- GIVEN a project whose two hooks have the text of the version before the rename
- WHEN their state is asked for, the project is validated, and the hooks are installed once
- THEN both were out of date and named with the command to run, and afterwards both are current with the same command as before
- CHECK: `npx vitest run tests/product-name.test.ts -t "the guard workflow and the pre-push hook are out of date, and one install updates them in place"`

#### Scenario: The instructions block
- GIVEN agent instructions that hold an old block between text of the project's own
- WHEN `ivk init` runs twice
- THEN the block is replaced where it was, once, and the rest is kept
- CHECK: `npx vitest run tests/product-name.test.ts -t "init replaces the instructions block in place, once"`

#### Scenario: The skill file
- GIVEN a skill file written before the rename
- WHEN its state is asked for and the skill is installed
- THEN it is out of date and then updated, and not left alone as another's
- CHECK: `npx vitest run tests/product-name.test.ts -t "the skill file is out of date, not foreign, and skills install updates it"`

### Criterion: The rules hold under every name
Serves: Every process rule holds under every name
The tool-call hook SHALL refuse `approve`, `accept`, `review`, `verdict`, `fidelity --review` and `override` under every name and path of the CLI, old and new, also through a package runner and inside another shell, and SHALL let the agent's own commands through.

#### Scenario: Every owner-only command under every name
- GIVEN each name and path the CLI can be started by
- WHEN an agent runs each owner-only command, and each command of its own
- THEN every owner-only command is refused and none of its own is
- CHECK: `npx vitest run tests/product-name.test.ts -t "an owner-only command is refused"`

#### Scenario: The routes the hook covers
- GIVEN the shell routes the hook's own tests cover
- WHEN they are tried under both names
- THEN each is refused as before
- CHECK: `npx vitest run tests/claude-hook.test.ts`

## Constraint Checks

### Constraint: The project folder and the other identifiers keep their exact text
- BASELINE: the folder, the markers, the workflow's path and the skill's name are not touched by the rename
- CHECK: `npx vitest run tests/product-name.test.ts -t "the folder, the markers and the other identifiers keep their exact text"`

### Constraint: Every approval still holds
- BASELINE: nothing that goes into a digest changes; the tests hold digests recorded before the rename
- CHECK: `npx vitest run tests/change/hashes.test.ts`

### Constraint: History stays as it was written
- BASELINE: the dated documents are not touched by the rename
- CHECK: `npx vitest run tests/product-name.test.ts -t "dated documents and the links to earlier CI runs are as they were"`
- CHECK: `npx vitest run tests/docs.test.ts -t "history is unchanged"`

### Constraint: Every renamed check still selects a test
- BASELINE: titles that a check selects are kept, so every selection finds its test before the rename and after
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "every title selection"`

## Assumptions

### Assumption: The eval log is history
`evals/CHANGES.md` is a dated log of the evals' changes, like the transcripts beside it, so the check does not read it. The rename of the prompts is added to it as a new entry.

### Assumption: This repository's guard workflow keeps the old path of the CLI
Its command stays `node bin/openintend.js guard`: the guard reads a changed command as a weakened hook, and the owner would have to merge past it. The alias makes the old path as good as the new one.

### Assumption: Old names in code are allowed beside the new one
The code that reads an old variable names the new one on the same line, so one rule covers both the code and the documentation that mentions the old name.
