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
- BASELINE: intent files have been checked this way since intent-first

#### Scenario: An outcome nobody serves
- GIVEN a standard-risk intent with two outcomes and a spec that serves one
- WHEN `validate` runs
- THEN it reports the other outcome as not served
- CHECK: `npx vitest run tests/intent/spec-file.test.ts tests/intent/serves.test.ts`
- BASELINE: specs have been checked against intents since intent-first

#### Scenario: A delta against an old-format intent
- GIVEN an old-format canonical intent and an intent-first change with a delta for it
- WHEN `validate` runs
- THEN it reports `delta-against-old-format`
- CHECK: `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts`
- BASELINE: old-format capabilities have needed complete files since intent-first

### Criterion: The intent approval is a person's and binds what it saw
Serves: One approval covers the intent, The approval is tied to the canonical intent, Approval is a person's act in every new command, The approval prompt says what follows, The spec is never approved, No person's act without a terminal
The `intent` gate SHALL be open only while the approval matches `change.yaml` and the files under `intents/` and the canonical intent it was made against, and `approve`, `accept` and `verdict` SHALL refuse without a terminal and write nothing.

#### Scenario: The spec is edited after approval
- GIVEN an approved intent-first change
- WHEN its spec is edited
- THEN the intent gate is still open
- CHECK: `npx vitest run tests/change/gates.test.ts`
- BASELINE: only the intent has been approved since intent-first

#### Scenario: Piped input
- GIVEN a change awaiting approval
- WHEN `approve` runs with piped input
- THEN it exits `2` and records nothing
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/verdict.test.ts`
- BASELINE: owner commands have needed a terminal since intent-first

### Criterion: Verify runs the checks
Serves: Verify runs every check once, An invalid spec runs nothing, A check has a time limit, Project-wide verify shows drift, Commands run as the user
`verify <change>` SHALL run each distinct check once after validation, stop a check at its time limit, run nothing for an invalid spec, and `verify` alone SHALL run every canonical spec's checks and write nothing.

#### Scenario: A shared command
- GIVEN a spec in which two scenarios have the same check
- WHEN `verify` runs
- THEN the command runs once and both scenarios show its result
- CHECK: `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts`
- BASELINE: verify has run each command once since intent-first

#### Scenario: A command that never ends
- GIVEN a check that sleeps longer than the time limit
- WHEN `verify` runs
- THEN the check is reported as timed out
- CHECK: `npx vitest run tests/verify/run.test.ts`
- BASELINE: the time limit has applied since intent-first

### Criterion: Acceptance and archive publish only verified work
Serves: A high-risk result is accepted when there is something to decide, Archive publishes only verified work
`archive` SHALL publish only on a passing run of the state it publishes and only while the `intent` and `accept` gates are open; at `high` with an unchecked row it SHALL need an accepting answer that binds the merged intent and spec.

#### Scenario: A check fails at archive time
- GIVEN an approved change whose check now fails
- WHEN `archive` runs
- THEN it exits `1` and nothing is published
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts`
- BASELINE: archive has published only verified work since intent-first

#### Scenario: Every row checked at high risk
- GIVEN a high-risk change whose rows are all checked and a passing run
- WHEN its status is read
- THEN no acceptance is asked and the next step is the archive
- CHECK: `npx vitest run tests/commands/accept.test.ts tests/commands/status.test.ts`
- BASELINE: acceptance has been asked only with something unchecked since decision-prompts

### Criterion: The ledger records the work and the verdict
Serves: The ledger records what the agent did, A person records a verdict afterwards, A change can name what it corrects, The ledger can be read as a result, Nobody is named in the ledger, Old records stay readable
Archive SHALL append a `v` 3 archive line with the counts the intent lists, `verdict` SHALL append a verdict line with no name, `new --corrects` SHALL accept only an archived ID, and `ledger` SHALL list every archived change with its verdict and the totals, earlier lines included.

#### Scenario: Mixed ledger
- GIVEN a ledger with `v` 1, 2 and 3 lines and a verdict
- WHEN `ledger` runs
- THEN every archived change is listed, the old ones with their scores
- CHECK: `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts`
- BASELINE: the ledger has been read this way since intent-first

#### Scenario: Correcting an archived change
- GIVEN an ID that is not archived
- WHEN `new --corrects` names it
- THEN it exits `1` and writes nothing
- CHECK: `npx vitest run tests/commands/new.test.ts tests/commands/verdict.test.ts`
- BASELINE: corrections have been checked since intent-first

### Criterion: New changes are intent-first and old ones unaffected
Serves: New changes are intent-driven, Changes of the earlier workflow are unaffected, The earlier workflow stays until it is removed
`new` SHALL write `flow: 2` and intent-first templates, and a change without `flow: 2` SHALL keep its digests, gates and ledger line.

#### Scenario: An approval recorded before this capability
- GIVEN a change without `flow: 2` approved by the earlier commands
- WHEN its gates are checked
- THEN they are open as before
- CHECK: `npx vitest run tests/change/hashes.test.ts tests/commands/new.test.ts`
- BASELINE: governed digests have been pinned since intent-first

### Criterion: The walkthrough is replayed
Serves: The walkthrough shows a person changing the outcome, Example data stays separate
The handover walkthrough SHALL be replayed by a test from `new` to `ledger` in its own folder, with a `partly` verdict and a correcting change.

#### Scenario: Finished walkthrough
- GIVEN the handover example
- WHEN its walkthrough is replayed
- THEN every step succeeds, its ledger shows the verdict and the correction, and this repository's ledger is unchanged
- CHECK: `npx vitest run tests/walkthrough.test.ts`
- BASELINE: the walkthrough has been replayed since intent-first

## Constraint Checks

### Constraint: Plain files and existing dependencies
- CHECK: none (the runtime dependencies are checked under the root capability's Minimal dependencies)

## Assumptions

### Assumption: File-level checks in the draft
This draft points each scenario at the test files that cover it. The build narrows each check with `-t` and carries over the remaining scenarios of the old canonical intent that still hold.
