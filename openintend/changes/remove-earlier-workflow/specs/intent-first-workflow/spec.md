# Spec: intent-first-workflow

## Criteria

### Criterion: Intents, specs and deltas are validated
Serves: An intent holds outcomes, not scenarios, Intent requirements scale with risk, A spec is checked against its intent, Deltas work for intents and specs, Old-format capabilities are replaced whole
`validate` SHALL check an intent-first intent at its risk, report a scenario in it, check a spec against its intent, apply intent and spec deltas, and require complete files for an old-format capability.

#### Scenario: A scenario in an intent
- GIVEN an intent-first intent with a `#### Scenario:` heading
- WHEN `validate` runs
- THEN it reports `scenario-in-intent`
- CHECK: `npx vitest run tests/intent/intent-file.test.ts`

#### Scenario: An outcome nobody serves
- GIVEN a standard-risk intent with two outcomes and a spec that serves one
- WHEN `validate` runs
- THEN it reports the other outcome as not served
- CHECK: `npx vitest run tests/intent/spec-file.test.ts tests/intent/serves.test.ts`

#### Scenario: A delta against an old-format intent
- GIVEN an old-format canonical intent and an intent-first change with a delta for it
- WHEN `validate` runs
- THEN it reports `delta-against-old-format`
- CHECK: `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts`

### Criterion: The intent approval is a person's and binds what it saw
Serves: One approval covers the intent, The approval is tied to the canonical intent, Approval is a person's act in every new command, The approval prompt says what follows, The spec is never approved, No person's act without a terminal
The `intent` gate SHALL be open only while the approval matches `change.yaml` and the files under `intents/` and the canonical intent it was made against, and `approve`, `accept` and `verdict` SHALL refuse without a terminal and write nothing.

#### Scenario: The spec is edited after approval
- GIVEN an approved intent-first change
- WHEN its spec is edited
- THEN the intent gate is still open
- CHECK: `npx vitest run tests/change/gates.test.ts`

#### Scenario: Piped input
- GIVEN a change awaiting approval
- WHEN `approve` runs with piped input
- THEN it exits `2` and records nothing
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/verdict.test.ts`

### Criterion: The decision questions help and hold
Serves: "The reviewer's name is offered, not retyped", Answers are checked as they are typed, Git is optional for a name, Every acceptance is kept
`approve` and `accept` SHALL offer the git user name, SHALL require a typed name when there is none, SHALL explain and repeat a question after an invalid answer and record nothing after three, and `accept` SHALL keep a numbered copy of what was accepted and refuse a plain `accept` with an unchecked row.

#### Scenario: Enter accepts the git name
- GIVEN an intent-first change awaiting approval in a repository with a git user name
- WHEN the person presses Enter at the name question and approves
- THEN the approval is recorded under the git user name
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "flow 2: Enter accepts the git name"`
- BASELINE: the name has been offered since streamlined-approval

#### Scenario: No git name
- GIVEN the same change where git gives no name
- WHEN the person answers the name question with an empty line three times
- THEN nothing is recorded, and a typed name is accepted on a new run
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "flow 2: with no git name a name must be typed"`
- BASELINE: a name has been required since the first approval command

#### Scenario: Three invalid answers
- GIVEN a question with a limited set of answers
- WHEN three invalid answers are given
- THEN each is explained and the question gives up without a value
- CHECK: `npx vitest run tests/prompt.test.ts -t "three invalid answers give up|an invalid answer is explained once and asked again"`
- BASELINE: questions have given up after three answers since streamlined-approval

#### Scenario: An acceptance with gaps
- GIVEN a verified high-risk change with an unchecked row
- WHEN the person accepts with gaps
- THEN the answer and reason are recorded, and a numbered copy of the report and the verify runs is kept
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"`
- BASELINE: acceptances have been kept with a copy since intent-first

### Criterion: The gate answers by exit code
Serves: The gate answers by exit code
`gate` SHALL exit `0` for an open step and `1` for a closed one, naming the step and the reason.

#### Scenario: Closed, then open
- GIVEN an intent-first change
- WHEN the intent gate is asked before and after the approval
- THEN it exits `1` with the reason, then `0`
- CHECK: `npx vitest run tests/commands/gate.test.ts -t "flow 2: the intent gate, closed and open"`
- BASELINE: the gate has answered this way since intent-first

### Criterion: Archiving twice changes nothing
Serves: Archiving twice changes nothing
`archive` of an archived ID SHALL exit `0` and write nothing, and SHALL leave earlier ledger lines as they are.

#### Scenario: A second archive
- GIVEN an archived intent-first change
- WHEN it is archived again
- THEN the command says it is already archived, exits `0`, and the ledger is unchanged
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a second archive is a no-op"`
- BASELINE: a second archive has written nothing since governed-walkthrough

### Criterion: Verify runs the checks
Serves: Verify runs every check once, An invalid spec runs nothing, A check has a time limit, Project-wide verify shows drift, Commands run as the user
`verify <change>` SHALL run each distinct check once after validation, stop a check at its time limit, run nothing for an invalid spec, and `verify` alone SHALL run every canonical spec's checks and write nothing.

#### Scenario: A shared command
- GIVEN a spec in which two scenarios have the same check
- WHEN `verify` runs
- THEN the command runs once and both scenarios show its result
- CHECK: `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts`

#### Scenario: A command that never ends
- GIVEN a check that sleeps longer than the time limit
- WHEN `verify` runs
- THEN the check is reported as timed out
- CHECK: `npx vitest run tests/verify/run.test.ts`

### Criterion: Acceptance and archive publish only verified work
Serves: A high-risk result is accepted when there is something to decide, Archive publishes only verified work
`archive` SHALL publish only on a passing run of the state it publishes and only while the `intent` and `accept` gates are open; at `high` with an unchecked row it SHALL need an accepting answer that binds the merged intent and spec.

#### Scenario: A check fails at archive time
- GIVEN an approved change whose check now fails
- WHEN `archive` runs
- THEN it exits `1` and nothing is published
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts`

#### Scenario: Every row checked at high risk
- GIVEN a high-risk change whose rows are all checked and a passing run
- WHEN its status is read
- THEN no acceptance is asked and the next step is the archive
- CHECK: `npx vitest run tests/commands/accept.test.ts tests/commands/status.test.ts`

### Criterion: The ledger records the work and the verdict
Serves: The ledger records what the agent did, A person records a verdict afterwards, A change can name what it corrects, The ledger can be read as a result, Nobody is named in the ledger, Old records stay readable
Archive SHALL append a `v` 3 archive line with the counts the intent lists, `verdict` SHALL append a verdict line with no name, `new --corrects` SHALL accept only an archived ID, and `ledger` SHALL list every archived change with its verdict and the totals, earlier lines included.

#### Scenario: Mixed ledger
- GIVEN a ledger with `v` 1, 2 and 3 lines and a verdict
- WHEN `ledger` runs
- THEN every archived change is listed, the old ones with their scores
- CHECK: `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts`

#### Scenario: Correcting an archived change
- GIVEN an ID that is not archived
- WHEN `new --corrects` names it
- THEN it exits `1` and writes nothing
- CHECK: `npx vitest run tests/commands/new.test.ts tests/commands/verdict.test.ts`

### Criterion: New changes are intent-driven
Serves: New changes are intent-driven
`new` SHALL write `flow: 2` and intent-first templates.

#### Scenario: A change started with new
- GIVEN a project
- WHEN `new` starts a change
- THEN the change is intent-first and `status` names its next step
- CHECK: `npx vitest run tests/commands/new.test.ts`

### Criterion: The walkthrough is replayed
Serves: The walkthrough shows a person changing the outcome, Example data stays separate
The handover walkthrough SHALL be replayed by a test from `new` to `ledger` in its own folder, with a `partly` verdict and a correcting change.

#### Scenario: Finished walkthrough
- GIVEN the handover example
- WHEN its walkthrough is replayed
- THEN every step succeeds, its ledger shows the verdict and the correction, and this repository's ledger is unchanged
- CHECK: `npx vitest run tests/walkthrough.test.ts`

## Constraint Checks

### Constraint: Plain files and existing dependencies
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml|plain files: no source opens"`

### Constraint: Not safe against interruption or concurrent use
- CHECK: `npx vitest run tests/docs.test.ts -t "the documentation says what to check after an interrupted archive"`
- BASELINE: the README has stated this limit and the checks by hand since governed-walkthrough

## Assumptions

### Assumption: Draft until convert-own-intents is archived
This draft is cut from the draft spec of `convert-own-intents`. The build starts from the canonical spec that change archives, keeps every scenario that still holds and narrows each check.
