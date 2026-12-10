# Spec: governed-workflow

## Criteria

### Criterion: Gates open only on current approvals
Serves: A gate needs a current approval, Every step is a person's approval
For a change without `flow: 2`, `gate <change> <step>` SHALL exit `0` only when that step has a current approval, and otherwise SHALL exit `1` and name the step and the reason.

#### Scenario: Unapproved draft
- GIVEN a change with no approvals
- WHEN the gate of its intent is checked
- THEN it exits `1` and says the intent step has no approval
- CHECK: `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "no approval"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Approved
- GIVEN a change with a current approval of its intent
- WHEN the gate of its intent is checked
- THEN it exits `0`
- CHECK: `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "current approval exits 0|a recorded approval is current"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Edited after approval
- GIVEN a change whose design was approved and then edited
- WHEN the design gate is checked
- THEN it exits `1` and says the approval is stale
- CHECK: `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "stale approval exits 1|editing an artefact makes its approval and later ones stale"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A step without a person's approval
- GIVEN a change whose work was accepted and one of whose five steps has no current approval
- WHEN it is archived
- THEN it is refused: no step passes on the record of earlier changes or on another step's approval
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "refused without a current"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

### Criterion: Upstream changes close downstream gates
Serves: Upstream changes close downstream gates, Task progress leaves approvals intact, The approved text is what is merged
An edit to an earlier artefact, the risk or the ID SHALL make every later approval stale, and recording progress SHALL NOT. Archive SHALL merge exactly the approved files into the base they were approved against.

#### Scenario: Intent revised after everything was approved
- GIVEN current approvals of intent, design and tasks
- WHEN an intent file in the change is edited or removed
- THEN the gates of intent, design and tasks are all closed
- CHECK: `npx vitest run tests/change/approvals.test.ts -t "editing intent closes every gate|deleting an intent file makes the approval stale"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Each input closes its own step and the later ones
- GIVEN an approved change
- WHEN its ID, risk, an intent file, the design, the tasks or the report changes
- THEN the digest of that step and of every later one differs, and no earlier one does
- CHECK: `npx vitest run tests/change/approvals.test.ts -t "each input changes its own step and every later one, and nothing earlier"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Risk raised
- GIVEN an approved intent at `standard` risk
- WHEN the change's risk is set to `high`
- THEN the intent gate is closed
- CHECK: `npx vitest run tests/change/approvals.test.ts -t "raising risk closes the intent gate"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A task is completed
- GIVEN approved tasks
- WHEN a task is marked done in the progress file
- THEN the tasks gate is still open
- CHECK: `npx vitest run tests/change/approvals.test.ts -t "progress.md does not affect any gate"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A delta edited after approval
- GIVEN an approved change that holds a delta
- WHEN the delta is edited
- THEN the intent gate is closed
- CHECK: `npx vitest run tests/change/approvals.test.ts -t "editing delta.md makes the intent approval stale"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: What is merged
- GIVEN an accepted change whose delta adds a criterion
- WHEN it is archived
- THEN the canonical intent is the canonical base with exactly that criterion added
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "a delta adding a criterion archives the merged text"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

### Criterion: Approval is asked of a person
Serves: Approval is a person's act, No approval bypass in the product
`approve` SHALL refuse without an interactive terminal and write nothing, SHALL need a reviewer name and a confirmation, and nothing in the published package SHALL record an approval without them.

#### Scenario: No terminal
- GIVEN a change awaiting intent approval
- WHEN `approve` runs with its input not attached to a terminal
- THEN it exits `2`, says why, and the change is unchanged
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "^without a terminal it exits 2 and changes nothing|the built binary refuses piped input"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Confirmation given or declined
- GIVEN an interactive `approve`
- WHEN the reviewer answers the confirmation
- THEN only a yes records the approval; anything else records nothing and the command says so
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "confirms|declines and records nothing"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Input ends early
- GIVEN an interactive `approve`
- WHEN the input ends before the confirmation
- THEN no approval is recorded
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "input that ends before the confirmation records nothing"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: Approving the archive of a high-risk change on its own
- GIVEN a high-risk change ready for its archive approval
- WHEN the reviewer answers the confirmation with `y`
- THEN no approval is recorded, because the change ID must be typed; other approvals take `y`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the archive of a high-risk change needs the change ID typed|other approvals accept y"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: The published package
- GIVEN this repository
- WHEN the package is packed
- THEN it holds no test helper that records an approval or a review
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the published package contains no test helpers"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: An approval not made by the CLI
- GIVEN an agent's shell command that would record an approval or a review
- WHEN the process rules judge it
- THEN it is refused
- CHECK: `npx vitest run tests/hooks/rules.test.ts tests/claude-hook.test.ts -t "a shell command that records an approval is refused|a shell command that records a review is refused"`
- BASELINE: the hook has refused these since `process-hooks`

### Criterion: One approval covers the plan
Serves: One approval covers the plan, A single step can still be approved
`approve <change>` SHALL show intent, design and tasks and approve each that needs it from one name and one confirmation; `approve <change> <step>` SHALL approve exactly that step, and never before the step before it.

#### Scenario: A new change
- GIVEN a change with no approvals
- WHEN the reviewer approves it, gives a name and confirms once
- THEN the intent, design and tasks gates are all open
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "no step: one confirmation approves the whole plan"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: The plan is declined
- GIVEN a change with no approvals
- WHEN the reviewer declines the one confirmation
- THEN no part of the plan is approved
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "no step: declining records none of the plan"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: Only the design changed
- GIVEN a fully approved plan whose design is then edited
- WHEN the reviewer approves the change
- THEN approvals are recorded for design and tasks only, and the intent approval is the one recorded before
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "no step: a stale design re-approves design and tasks only"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: The plan is approved and the work accepted
- GIVEN a change whose plan and fidelity gates are open
- WHEN the reviewer approves the change
- THEN the archive approval is asked for
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "no step: with the work accepted it asks for the archive approval"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: Nothing to approve
- GIVEN a change whose plan is approved and which has no accepting review
- WHEN the reviewer approves the change
- THEN nothing is recorded and the next step named is the fidelity review
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "no step: with the plan approved and no accepting review, nothing is recorded|no step: when everything is approved it says so"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: One step by name
- GIVEN a change with no approvals
- WHEN the reviewer approves the intent step alone
- THEN only the intent gate is open
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "a named step approves exactly that step"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Approving out of order
- GIVEN a change whose intent is not approved
- WHEN the reviewer approves the design step
- THEN it is refused and the step that must be approved first is named
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/change/approvals.test.ts -t "approving a named step out of order is refused|recordApproval refuses a step whose previous step is not approved"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

### Criterion: The name is offered and answers are checked
Serves: The reviewer's name is offered, not retyped, Answers are checked as they are typed, Git is optional
The name question SHALL offer the git user name and need a typed name when there is none. An invalid answer SHALL be explained and asked again, and the third SHALL end the command with nothing recorded.

#### Scenario: Git name present
- GIVEN a repository whose git user name is "Ada Lovelace"
- WHEN the reviewer presses Enter at the name question
- THEN the approval is recorded as by "Ada Lovelace"
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name|returns the configured name of a repository"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: A different name typed
- GIVEN the same repository
- WHEN the reviewer types another name
- THEN the approval is recorded under the typed name
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: No name to offer
- GIVEN a project without git, or with no or a blank git user name
- WHEN the reviewer leaves the name empty
- THEN a name must be typed, and an empty one records nothing
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/approvals.test.ts -t "with no git name a name must be typed|returns null without a name|returns null when git cannot be run|recordApproval refuses a blank reviewer"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: Corrected on the second try
- GIVEN a question that got an invalid answer
- WHEN the reviewer is asked again and answers it
- THEN what is expected was explained once and the valid answer is used
- CHECK: `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: Three invalid answers
- GIVEN a review asking for the decision
- WHEN the reviewer gives three answers that are not on the list
- THEN the command exits `1` and nothing is recorded
- CHECK: `npx vitest run tests/prompt.test.ts tests/fidelity/review.test.ts -t "three invalid answers give up|three invalid decisions exit 1|interactively, three invalid choices record nothing"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

### Criterion: The report follows the intent
Serves: The fidelity report follows the intent
`fidelity <change>` SHALL write one row for each changed item of the merged intent, keep the status and evidence of rows that still exist, and compute completeness and correctness from the rows.

#### Scenario: Report for a change with scenarios
- GIVEN a change that adds a capability with criteria, scenarios and a constraint
- WHEN its report is written
- THEN it has a row for each of them, with completeness and correctness as percentages
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "fidelity writes a report with rows and computed scores|a new capability reports every row|one row per criterion, scenario, constraint"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A delta that modifies one criterion
- GIVEN a delta that modifies one of several criteria
- WHEN the report is written
- THEN it has rows for that criterion and its scenarios only
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "a delta modifying one criterion reports that criterion and its scenarios only"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: A complete file that changes one constraint
- GIVEN a complete intent that differs from the canonical one in one constraint
- WHEN the report is written
- THEN it has one row
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "a complete file differing from the canonical intent in one constraint reports one row"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: No scenarios
- GIVEN a low-risk intent with no scenarios
- WHEN the change is reported on and reviewed
- THEN correctness and overall are shown as not applicable and stored as `null`
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "no scenarios: correctness"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Intent gains a criterion
- GIVEN a report with evidence entered
- WHEN a criterion is added to the intent and the report is written again
- THEN the evidence is kept and the new row is shown as not addressed
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "re-running keeps evidence|a criterion added to the intent appears as not addressed|merge keeps entered evidence"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

### Criterion: A person decides what happens to the work
Serves: A person decides what happens to the work, The reviewer sees what is not met, An accepting review approves the fidelity and archive steps
`fidelity <change> --review` SHALL need a terminal and an implementation reference, SHALL show the rows not met first, and SHALL ask a name and one decision and no score. An accepting decision SHALL also approve the fidelity and archive steps.

#### Scenario: No terminal
- GIVEN a prepared report
- WHEN the review is started without a terminal
- THEN it exits `2` and records nothing
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "review without a terminal exits 2 and writes nothing"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: One decision and no score
- GIVEN a report in which every row is `met`
- WHEN the reviewer gives a name and picks accept from the numbered list
- THEN the review is recorded, no score and no reason was asked, and the scores read as not asked
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "review asks the name first, then a numbered decision|--review offers the git name|no score is asked|review: a plain accept asks no score and no reason"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

#### Scenario: No implementation reference
- GIVEN a report that names no implementation
- WHEN it is reviewed
- THEN the review is refused
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "refused: no implementation reference|refused: blank reviewer|refused: unknown decision"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Rows that are not met
- GIVEN a report with rows not `met`
- WHEN the review starts
- THEN each is shown with its status and evidence before the first question; with none, it says every row is met
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "rows that are not met are shown before the first question|when every row is met the review says so"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: Input ends during the review
- GIVEN a review under way
- WHEN the input ends
- THEN nothing is recorded
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "input that ends mid-review records nothing"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

#### Scenario: Accepted
- GIVEN an approved plan and a prepared report
- WHEN the reviewer records an accepting decision
- THEN the fidelity and the archive gates are open without a separate approval
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "opens the fidelity gate for the reviewer|close: an accept also approves the archive|close: an accept-deviation also approves the archive"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

#### Scenario: Not accepted
- GIVEN the same change
- WHEN the reviewer decides `correct` or `reopen`
- THEN neither the fidelity nor the archive approval is recorded
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "records no fidelity approval|approves no archive"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

#### Scenario: Report edited after the review
- GIVEN an accepted change
- WHEN its report is edited
- THEN the fidelity gate is closed as stale
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "editing the report after an accepted review closes the fidelity gate"`
- BASELINE: the approval prompts have worked this way since `streamlined-approval`

### Criterion: Each decision has its consequences
Serves: Reopening intent sends the change back, A correction keeps the approved intent, An accepted deviation stays visible
`reopen`, `correct` and `accept-deviation` SHALL each need a reason. `reopen` SHALL close every approval, `correct` SHALL keep those of the plan and need a different implementation, and `accept-deviation` SHALL be recorded in the ledger; work with a row not met SHALL NOT be recorded as a plain `accept`.

#### Scenario: Passing tests miss the goal
- GIVEN an implementation whose scenarios all pass
- WHEN the reviewer decides `reopen` with a reason
- THEN the intent gate is closed although no file was edited, and so is every later one
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/change/approvals.test.ts -t "reopen closes the intent gate with no file edited|an approval recorded before a reopen review is superseded"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Archive after a decision that does not accept
- GIVEN a change whose latest review decided `correct` or `reopen`
- WHEN it is archived
- THEN it is refused
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "refused when the latest review decided"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Implementation fixed
- GIVEN a change whose latest review decided `correct`
- WHEN a new review is started while the implementation reference is the same
- THEN it is refused until the reference changes, and the approvals of the plan stayed current
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/change/approvals.test.ts -t "correct keeps earlier gates open and needs a different implementation next time|a correct review leaves earlier approvals current"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A decision without its reason
- GIVEN a review that decides `reopen`, `correct` or `accept-deviation`
- WHEN no reason is given
- THEN the review is refused
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "accept-deviation without a reason|correct without a reason|reopen without a reason"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Accept with a row that is not met
- GIVEN a report with a row not `met` that no recorded finding covers
- WHEN the reviewer decides `accept`
- THEN it is refused and `accept-deviation` is named
- CHECK: `npx vitest run tests/fidelity/review.test.ts -t "is refused and names accept-deviation|a row not met without a finding still refuses accept"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Deviation accepted
- GIVEN a report with a row not met
- WHEN the reviewer decides `accept-deviation` with a reason and the change is archived
- THEN the ledger event's decision is `accept-deviation` and the reason is in the archived review
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "an accepted deviation is in the event and the archived review"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

### Criterion: Every review is kept
Serves: Every review is kept
Each recorded review SHALL be kept as a numbered revision with the intent, design, tasks and report as reviewed and the decision with its reason and reviewer.

#### Scenario: Two reviews
- GIVEN a change reviewed once with `reopen` and once with `accept`
- WHEN it is archived
- THEN the archive holds both revisions, and the first shows the original intent
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/fidelity/review.test.ts -t "both revisions are archived after a reopen|keeps the first intent|a revision snapshot"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

### Criterion: Archive checks before it writes
Serves: Archive checks before it writes
`archive` SHALL check every step's approval, the final decision, the canonical base and the validity of each intent at its stored risk, and on any failure SHALL exit `1` and leave every file as it was.

#### Scenario: Missing archive approval or review
- GIVEN a change that lacks a current approval of a step, or any review
- WHEN it is archived
- THEN it exits `1` and the project is byte for byte as before
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "refused without a current|refused with no review"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Stale base
- GIVEN an approved archive for a change that replaces an existing capability
- WHEN that capability's canonical intent is edited and the change is archived
- THEN it exits `1`, says the base changed, and nothing is written
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "refused when the canonical base changed after archive approval|a delta is refused when the canonical base changed"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: An intent that does not validate
- GIVEN a change whose intent has an error at the risk it would be stored with
- WHEN it is archived
- THEN it exits `1` and nothing is written
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "refused when an intent does not validate at the risk it would be stored with|a merged intent that does not validate at its stored risk is refused"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A place that cannot be written
- GIVEN a folder or a dangling link where a file would be published
- WHEN the change is archived
- THEN the whole archive is refused, every refusal is listed, and nothing is written
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "a folder in the way of one capability refuses the whole archive|a dangling link at a publish target refuses|are both refused in one run"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

### Criterion: Archive publishes once and the ledger keeps its history
Serves: Archive publishes the reviewed result once, The ledger keeps its history
A successful `archive` SHALL write the merged intents and their risks, move the folder and append exactly one event last. A second archive of the same ID SHALL exit `0` and write nothing, and earlier lines SHALL NOT be rewritten.

#### Scenario: A new capability
- GIVEN an approved and accepted change with one new capability
- WHEN it is archived
- THEN the capability's intent and risk are published, the change is in the archive and the ledger has one new event with its ID
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "a new capability is published with its risk, history and one ledger event"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Archive run twice
- GIVEN an archived change
- WHEN it is archived again
- THEN it exits `0`, says so, and the ledger is unchanged
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "archiving again exits 0 and writes nothing"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: Replacing one capability and adding another
- GIVEN a change with a complete new text for one capability and a new second one
- WHEN it is archived
- THEN both canonical intents are the change's texts
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "replacing one capability and adding another|one change with a delta for one capability and a complete file for another"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: The first change's row
- GIVEN the ledger line written by hand for the first change
- WHEN a new change is archived
- THEN that line is byte for byte unchanged and is read as a legacy row
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts -t "existing ledger lines are untouched and a legacy row|first ledger line is read as a legacy row|appending leaves earlier bytes unchanged"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: What an event holds
- GIVEN an accepted change
- WHEN it is archived
- THEN its event has the version, date, risk, performers, scores, overall, decision and number of revisions in a fixed order, with `null` for what was not scored, and names no reviewer
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts -t "low risk without scenarios archives unscored|events have a fixed key order and keep nulls|the ledger holds no reviewer names"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

## Constraint Checks

### Constraint: Plain files and existing dependencies
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml|plain files: no source opens"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

### Constraint: Not safe against interruption or concurrent use
- CHECK: `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: Risk is declared, not derived
- CHECK: `npx vitest run tests/own-intents.test.ts -t "declared risk: a change keeps the risk of its"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/self.test.ts tests/change/load.test.ts -t "is still current|are byte-identical to before|a review record with a seq still loads|bootstrap approvals without a digest are ignored"`
- BASELINE: earlier records have stayed readable since `streamlined-approval`

### Constraint: Runtime
- CHECK: `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: Applies to changes without flow 2
- CHECK: `npx vitest run tests/commands/verify.test.ts tests/commands/accept.test.ts -t "an old-flow change"`
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a change without flow: 2 archives as before"`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"`
- BASELINE: the two workflows have been told apart this way since `intent-first`

## Assumptions

### Assumption: Existing tests, declared as baselines
Every item describes behaviour the code already has, so every one is a baseline. The statements no test showed are checked by `tests/own-intents.test.ts`, which this change adds; no product code changes.

### Assumption: Scenarios that no longer hold
The old intent's scenarios about scores that are asked, "A word where a score belongs", "Corrected on the second try" with a score, and "Missing note", were retired by `decision-prompts`; the walkthrough's scenarios are in the spec of `intent-first-workflow`. Every other old scenario is here, some joined.
