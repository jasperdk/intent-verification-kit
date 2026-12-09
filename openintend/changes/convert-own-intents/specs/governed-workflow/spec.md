# Spec: governed-workflow

## Criteria

### Criterion: Gates open only on current, chained approvals
Serves: A gate needs a current approval, Upstream changes close downstream gates, Task progress leaves approvals intact, The approved text is what is merged
For a change without `flow: 2`, `gate <change> <step>` SHALL exit `0` only when that step has a current approval, and an edit to an earlier artefact, the risk or the ID SHALL make every later approval stale; recording progress SHALL not.

#### Scenario: Edited after approval
- GIVEN a change whose design was approved and then edited
- WHEN the design gate is checked
- THEN it exits `1` and says the approval is stale
- CHECK: `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts`
- BASELINE: the chained digests have been unchanged since governed-walkthrough

#### Scenario: Intent revised after everything was approved
- GIVEN a change with all five steps approved
- WHEN its intent is edited
- THEN every gate is closed
- CHECK: `npx vitest run tests/change/hashes.test.ts tests/change/approvals.test.ts`
- BASELINE: the chained digests have been unchanged since governed-walkthrough

### Criterion: Approval is asked of a person, once for the plan
Serves: Approval is a person's act, One approval covers the plan, A single step can still be approved, The reviewer's name is offered, not retyped, Answers are checked as they are typed, No approval bypass in the product, Git is optional
`approve` SHALL refuse without an interactive terminal and write nothing, SHALL approve the whole plan from one name and one confirmation, SHALL approve a named step only after the step before it, SHALL offer the git user name, and SHALL give up after three invalid answers to one question.

#### Scenario: No terminal
- GIVEN a change awaiting approval
- WHEN `approve` runs without an interactive terminal
- THEN it exits `2` and records nothing
- CHECK: `npx vitest run tests/commands/approve.test.ts`
- BASELINE: approve has needed a terminal since governed-walkthrough

#### Scenario: Three invalid answers
- GIVEN a prompt that receives three invalid answers to one question
- WHEN the third is given
- THEN the command gives up and records nothing
- CHECK: `npx vitest run tests/prompt.test.ts`
- BASELINE: answers have been checked as typed since streamlined-approval

### Criterion: The report and the review decide what happens to the work
Serves: The fidelity report follows the intent, A person decides what happens to the work, An accepting review approves the fidelity and archive steps, The reviewer sees what is not met, Every step is a person's approval
`fidelity <change>` SHALL write a row per changed item and keep entered rows; `fidelity --review` SHALL show rows not met, ask a name and one decision and no score, and an accepting decision SHALL also approve the fidelity and archive steps.

#### Scenario: Report for a change with scenarios
- GIVEN a change whose intent adds a criterion with two scenarios
- WHEN `fidelity` runs
- THEN the report has a row for the criterion and one for each scenario
- CHECK: `npx vitest run tests/fidelity/report.test.ts tests/commands/fidelity.test.ts`
- BASELINE: the report has followed the intent since governed-walkthrough

#### Scenario: Accepted
- GIVEN a report with every row met
- WHEN the reviewer decides accept
- THEN the fidelity and archive gates are open and no score was asked
- CHECK: `npx vitest run tests/fidelity/review.test.ts`
- BASELINE: an accept has approved the archive since decision-prompts

### Criterion: Each decision has its consequences and is kept
Serves: Reopening intent sends the change back, A correction keeps the approved intent, An accepted deviation stays visible, Every review is kept
`reopen` SHALL close every approval, `correct` SHALL keep the plan approvals and need a different implementation reference, `accept-deviation` SHALL be recorded in the ledger, and every review SHALL be kept as a numbered revision.

#### Scenario: Passing tests miss the goal
- GIVEN an implementation whose rows are met
- WHEN the reviewer decides reopen with a reason
- THEN the intent gate and every later gate are closed
- CHECK: `npx vitest run tests/fidelity/review.test.ts`
- BASELINE: reopen has worked this way since governed-walkthrough

#### Scenario: Two reviews
- GIVEN a change reviewed twice
- WHEN the change folder is read
- THEN it holds revisions 01 and 02 with what each review saw
- CHECK: `npx vitest run tests/fidelity/review.test.ts`
- BASELINE: revisions have been kept since governed-walkthrough

### Criterion: Archive checks first, then publishes once
Serves: Archive checks before it writes, Archive publishes the reviewed result once, The ledger keeps its history, Not safe against interruption or concurrent use
`archive` SHALL leave every file as it was on any refusal, and on success SHALL write the merged intents and risks, move the folder and append exactly one `v` 2 line last; a second archive of the same ID SHALL write nothing.

#### Scenario: Missing archive approval
- GIVEN an accepted change whose archive approval is stale
- WHEN `archive` runs
- THEN it exits `1` and the project folder is byte for byte as before
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/atomic.test.ts`
- BASELINE: archive has checked first since governed-walkthrough

#### Scenario: Archive run twice
- GIVEN an archived change
- WHEN `archive` runs again for it
- THEN it exits `0` and writes nothing
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts`
- BASELINE: archive has been idempotent since governed-walkthrough

## Constraint Checks

### Constraint: Plain files and existing dependencies
- CHECK: none (the runtime dependencies are checked under the root capability's Minimal dependencies)

### Constraint: Risk is declared, not derived
- CHECK: `npx vitest run tests/change/load.test.ts`
- BASELINE: risk has been read from change.yaml since governed-walkthrough

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/change/approvals.test.ts tests/ledger.test.ts`
- BASELINE: earlier records have stayed readable since streamlined-approval

### Constraint: Runtime
- CHECK: none (the Node version is declared in package.json engines and enforced by CI's Node version)

### Constraint: Applies to changes without flow 2
- CHECK: none (says where this capability ends; the intent-first workflow is checked by intent-first-workflow)

## Assumptions

### Assumption: File-level checks in the draft
This draft points each scenario at the test files that cover it. The build narrows each check with `-t` and carries over the remaining scenarios of the old canonical intent that still hold.
