# Spec: governed-workflow

## Criteria

### Criterion: The earlier workflow cannot be used
Serves: No command offers the earlier workflow
`fidelity` and `review` SHALL be unknown commands, and no help text or instruction SHALL name an approval of a design, a task list, a fidelity report or an archive.

#### Scenario: A removed command
- GIVEN any project
- WHEN `openintend fidelity c1 --review` or `openintend review c1` is run
- THEN each is refused as an unknown command and nothing is recorded
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "the removed commands are unknown"`

#### Scenario: The help and the steps
- GIVEN an intent-first change
- WHEN the help of every command is read, and the gate is asked for `design` or `tasks`
- THEN no help offers an earlier step, and the gate answers that the steps are intent, accept and archive
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "no help offers an earlier step|the gate names its three steps"`

### Criterion: An old change gets one message
Serves: An old change is refused with one message
Each command given a change without `flow: 2` SHALL exit `2`, write nothing and print the same message with how to go on; commands over every open change SHALL name it and go on.

#### Scenario: Every command that takes a change
- GIVEN an old change with approvals
- WHEN each command that takes an open change is run on it
- THEN each exits `2` with the same message, and no file differs
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"`

#### Scenario: One old change among others
- GIVEN an old change and an intent-first change waiting for approval
- WHEN the open changes are listed, approved together and validated
- THEN the old change is named with the message, the other is listed and can be approved, and validation fails for the old one only
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "an old change does not hide the others"`

### Criterion: Old records are read as before
Serves: Archived changes stay readable, Old ledger lines stay readable, No record is rewritten
`status`, `verdict` and `new --corrects` SHALL accept a change archived under the earlier workflow, and `ledger` and `ledger --check` SHALL read lines with `v` 1, 2 or no version as before.

#### Scenario: An archived old change
- GIVEN an archived change without `flow: 2`
- WHEN its status is asked, a verdict is given and a new change corrects it
- THEN each succeeds and the archived folder is unchanged
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "an archived old change is still known"`

#### Scenario: This repository's old lines
- GIVEN this repository's ledger
- WHEN it is listed and checked
- THEN the changes of the earlier workflow appear with their scores, and the check finds nothing
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "this repository's old ledger lines are read"`

### Criterion: One workflow is described
Serves: The documentation describes one workflow
Outside the page about the earlier workflow and the dated history, the documentation and the agent instructions SHALL describe the intent-first workflow only, and the agent instructions SHALL name `status` and the intent gate as the first step.

#### Scenario: The pages are read
- GIVEN the README, the documentation pages and the agent instructions
- WHEN they are searched for the earlier commands and steps
- THEN only the page about the earlier workflow has them
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "only one page describes the earlier workflow|the agent instructions name the first step"`

### Criterion: The library checks an intent-first delta
Serves: The library reads the deltas the tool reads
`parseDelta` and `checkDelta` of the library SHALL give, for an intent delta and a spec delta, the issues `validate` gives.

#### Scenario: A delta that does not fit
- GIVEN an intent delta and a spec delta that each modify an item the canonical file does not have
- WHEN a program checks them through the library
- THEN each gives the same issue as `validate`
- CHECK: `npx vitest run tests/public-interfaces.test.ts -t "the library checks intent-first deltas as validate does"`

### Criterion: The guards still hold
Serves: The guards protect no less, Intent-driven changes are unaffected
The hook and the guard SHALL give the same refusals and findings for intent-first changes as before, SHALL count taking out `flow: 2` as closing the gate, and SHALL refuse a hand-written approval in any open change.

#### Scenario: Taking flow 2 out of an approved change
- GIVEN an approved intent-first change on the base branch
- WHEN a pull request takes `flow: 2` out of its manifest
- THEN the guard reports that the intent gate was closed
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "taking flow: 2 out of an approved change closes its gate"`

#### Scenario: Intent-first digests
- GIVEN an intent-first change approved before the removal
- WHEN its gates are read
- THEN the approval is current
- CHECK: `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts`

## Constraint Checks

### Constraint: No open change is stranded
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "every open change of this repository is intent-first"`

### Constraint: No owner step is added
- CHECK: `npx vitest run tests/commands/status.test.ts`

### Constraint: Plain files and existing dependencies
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "runtime dependencies stay commander and yaml"`
