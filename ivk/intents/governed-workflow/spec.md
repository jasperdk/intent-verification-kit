# Spec: governed-workflow

## Criteria

### Criterion: The earlier workflow cannot be used
Serves: No command offers the earlier workflow
`fidelity` and `review` SHALL be unknown commands, and no help text, message or instruction SHALL offer an approval of a design, a task list, a fidelity report or an archive. The steps `gate` knows SHALL be `intent`, `accept` and `archive`, and it SHALL refuse any other with exit `2`, naming the three.

#### Scenario: A removed command
- GIVEN any project
- WHEN the commands of the program are read, hidden ones too, and `ivk fidelity c1` is run
- THEN none is called fidelity or review, and the run is refused as any unknown word is, with nothing written
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "the removed commands are unknown"`

#### Scenario: The help
- GIVEN the program
- WHEN the help of every command and subcommand is read
- THEN none offers an earlier step or speaks of the earlier workflow
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "no help offers an earlier step"`

#### Scenario: The steps of the gate
- GIVEN an approved intent-driven change
- WHEN the gate is asked for intent, and for design, tasks, fidelity and review
- THEN the first is open, and each of the others is an unknown step, answered with the three steps and exit `2`
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "the gate names its three steps"`

### Criterion: An old change gets one message
Serves: An old change is refused with one message
Each command given an open change without `flow: 2` SHALL exit `2`, write nothing and print the same message, which says the earlier workflow is removed and how to go on. `status` without a change and `approve --all` SHALL name such a change with that message and go on with the others, and `validate` SHALL report it as one error on its `change.yaml`.

#### Scenario: Every command that takes an open change
- GIVEN an old change with recorded approvals, with `flow` left out or `1`
- WHEN each command that takes an open change is run on it, the owner's from a terminal
- THEN each exits `2` with the same message and the same way on, and no file differs
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"`

#### Scenario: One old change among others
- GIVEN an old change, and an intent-driven change waiting for approval
- WHEN the open changes are listed, validated and approved together, and the published checks are run
- THEN the old change is named with the message and reported as the one error, the other is listed and approved, and the old one is as it was
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "an old change does not hide the others"`

### Criterion: Old records are read as before
Serves: Archived changes stay readable, Old ledger lines stay readable, No record is rewritten
`status`, `verdict` and `new --corrects` SHALL accept the ID of a change archived under the earlier workflow, `verdict` SHALL show its criteria, and `ledger` and `ledger --check` SHALL read lines with `v` 1, 2 or no version as before. None of them SHALL change an existing line or a file in the archive.

#### Scenario: An archived old change
- GIVEN a change archived under the earlier workflow, with its folder and its ledger line
- WHEN its status is asked, a person gives a verdict on it and a new change corrects it
- THEN each answers as before, the verdict shows its criteria, and its folder and its line are unchanged
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "an archived old change is still known"`
- BASELINE: archived changes of the earlier workflow are read this way today; the check shows the removal leaves it so

#### Scenario: This repository's old lines
- GIVEN this repository's ledger
- WHEN it is listed, as text and as JSON, and checked
- THEN the five changes of the earlier workflow are there with the scores they were recorded with, and the check finds nothing
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "this repository's old ledger lines are read"`
- BASELINE: the ledger reads every earlier format today; the check shows the removal leaves it so

### Criterion: One workflow is described
Serves: The documentation describes one workflow
Outside `docs/earlier-workflow.md` and the dated history, `README.md`, the pages under `docs/`, the agent instructions of this repository and of `init`, the examples, the evals and the site SHALL describe the intent-driven workflow only, and that page SHALL say what the earlier one was so far as its records need it. The agent instructions SHALL name one first step on a change: `status <change>`, then the check of the `intent` gate.

#### Scenario: The pages
- GIVEN the README, the documentation pages, the agent instructions, the examples, the evals and the site
- WHEN they are searched for the earlier commands, steps and approvals
- THEN only the page about the earlier workflow has them, and it says the workflow is removed and shows how its records read
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "only one page describes the earlier workflow"`

#### Scenario: The first step
- GIVEN the agent instructions of this repository and those `init` writes
- WHEN they are read
- THEN each names `status <change>` and then the check of the intent gate as the first step, and neither gives a second path
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "the agent instructions name the first step"`

### Criterion: The library checks an intent-driven delta
Serves: The library reads the deltas the tool reads
`parseDelta(markdown, kind)` and `checkDelta(delta, canonical, kind)` of the library SHALL read and check a delta of an intent (`kind` is `intent`) or of a spec (`spec`) with the issues `validate` gives, and the library SHALL export no function for the deltas of the earlier workflow.

#### Scenario: Deltas that fit and deltas that do not
- GIVEN an intent delta and a spec delta that fit their canonical files, and one of each that modifies an item that is not there
- WHEN a program checks them through the library, with the canonical text and without one
- THEN those that fit have no issue, the others have the codes and lines `validate` gives, and without a canonical file each says the capability is new
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "the library checks intent-driven deltas as validate does"`

### Criterion: The guards still hold
Serves: The guards protect no less, Intent-driven changes are unaffected
The hook and the guard SHALL refuse for an intent-driven change what they refused before, SHALL count taking out `flow: 2` as closing the gate, and SHALL refuse a hand-written approval or review in any open change. The hook SHALL keep refusing `fidelity --review` and `review`. An approval or an acceptance recorded before the removal SHALL stay current.

#### Scenario: Taking flow 2 out of an approved change
- GIVEN an approved intent-driven change on the base branch
- WHEN a pull request takes `flow: 2` out of its manifest
- THEN the guard reports that its intent gate was open and is now closed
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "removing flow: 2 from an approved change is refused"`
- BASELINE: the guard has refused this since `intent-first`

#### Scenario: Records written by hand
- GIVEN an old change and an intent-driven one
- WHEN an agent writes an approval or a review into the `change.yaml` of either, as an edit and in a pull request
- THEN the hook refuses the edit and the guard reports the pull request
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "writing approvals or reviews by hand is refused in any open change"`
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "an approval written into a change of the earlier workflow is refused"`
- BASELINE: the hook and the guard refuse both today; the check shows the removal leaves it so

#### Scenario: The removed owner commands
- GIVEN a shell command that runs the removed review of the earlier workflow, or the old name of accept
- WHEN the hook is asked about it
- THEN it is refused under rule 1
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "a shell command that records a review is refused|the old name of accept is refused as before"`
- BASELINE: the hook has refused both since `process-hooks`

#### Scenario: Digests and gates
- GIVEN intent-driven changes approved and accepted before the removal
- WHEN their hashes are computed and their gates are read
- THEN the hashes are those pinned before, and the approvals and acceptances are current
- CHECK: `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts tests/invariants/pinned.test.ts`
- BASELINE: these hashes and gates are computed this way today; the pinned values show the removal leaves them so

## Constraint Checks

### Constraint: No open change is stranded
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "every open change of this repository is intent-driven"`
- BASELINE: no open change here has been without `flow: 2` since the earlier one was archived; the check keeps it so

### Constraint: No owner step is added
- CHECK: `npx vitest run tests/commands/status.test.ts -t "walked from approval to archive|no acceptance is asked|walked through accept, fix and revise-intent"`
- BASELINE: the steps asked of the owner are these today; the check shows the removal adds none

### Constraint: Plain files and existing dependencies
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "runtime dependencies stay commander and yaml"`
- BASELINE: the runtime dependencies have been these two from the start

## Assumptions

### Assumption: The way on is the owner's step
The message is followed by `Next (owner): …`, not the agent's. The folder may hold approvals a person recorded, and what is needed of its text is a person's choice; an agent that meets such a change stops and says so.

### Assumption: The hook keeps an old change's approved files
An open change without `flow: 2` that has an approval keeps `change.yaml` and `intents/` protected by the hook, like an intent-driven one. Otherwise taking `flow: 2` out by a route the hook cannot see would open the intent to edits. `design.md` and `tasks.md` are no approved files any more.

### Assumption: Removing an old change's folder is no finding
The message tells the owner to remove the folder, so the guard reports nothing when a pull request does. It never reported the removal of an open change.

### Assumption: A folder with no change.yaml
`validate` reads the files of a folder under `openintend/changes/` that has no `change.yaml` as nobody's change: one error, `no-change-yaml`, names the folder. They were read as files of the earlier workflow before.
