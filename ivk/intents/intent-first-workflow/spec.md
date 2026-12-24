# Spec: intent-first-workflow

## Criteria

### Criterion: An intent holds outcomes and is checked at its risk
Serves: An intent holds outcomes, not scenarios, Intent requirements scale with risk
`validate` SHALL accept an intent with the six elements, report a scenario in it as an error, and by default require the elements and items of its risk class.

#### Scenario: A scenario in an intent
- GIVEN an intent with a scenario heading, or a GIVEN, WHEN or THEN list line
- WHEN it is validated
- THEN each is an error with its line, and the same words in prose or in a fence are not
- CHECK: `npx vitest run tests/intent/intent-file.test.ts tests/commands/validate.test.ts -t "scenario-in-intent|lower-case given/when/then and prose are not scenarios|flow 2: a scenario in the intent is an error on its line"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Standard without an outcome
- GIVEN a standard-risk intent with constraints and no outcome
- WHEN it is validated
- THEN the missing outcome is an error, as a missing Domain Context is
- CHECK: `npx vitest run tests/intent/intent-file.test.ts -t "no-outcome at standard and high|standard without Domain Context is missing-element|standard does not require Constraints"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Low risk
- GIVEN an intent with only an Intent element and one constraint
- WHEN it is validated at `low`
- THEN there are no errors, and without any outcome or constraint there is one
- CHECK: `npx vitest run tests/intent/intent-file.test.ts -t "low with only|no-outcome-or-constraint at low|low does not require Domain Context or Outcomes"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: High risk
- GIVEN an intent that lacks an element or has an empty one
- WHEN it is validated at `high`
- THEN each is an error
- CHECK: `npx vitest run tests/intent/intent-file.test.ts -t "high requires all six|high with an empty Out of Scope is empty-element"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Without a risk policy
- GIVEN a project that sets no risk policy
- WHEN its intents are validated
- THEN these requirements hold as they are
- CHECK: `npx vitest run tests/commands/validate-risk-policy.test.ts tests/risk-policy.test.ts -t "required sections: without a risk map the issues are today|reading the policy: no risk map gives today"`
- BASELINE: the defaults have been these since `intent-first`, and a setting since `risk-policy`

### Criterion: A spec is checked against its intent
Serves: A spec is checked against its intent
`validate` SHALL report a criterion that serves nothing or an unknown name, an outcome nobody serves at `standard` and `high`, a criterion without a scenario, a scenario without a check, and a constraint nothing covers.

#### Scenario: An outcome nobody serves
- GIVEN a standard-risk intent with outcomes `A` and `B` and a spec whose criteria serve only `A`
- WHEN it is validated
- THEN an error names `B`; at `low` there is none
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "outcome-not-served at standard and high|at low an unserved outcome is not an error"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A criterion that serves nothing the intent has
- GIVEN a criterion without served names, and one that serves a name the intent does not have
- WHEN they are validated
- THEN each is an error
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "criterion-without-serves|unknown-serves|served names match outcomes and constraints"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A scenario declared unchecked
- GIVEN a scenario whose only check is `CHECK: none (cannot test)`, or with no check
- WHEN it is validated
- THEN it is an error
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "scenario-check-none, at the check line|scenario-without-check|criterion-without-scenario"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A constraint nothing covers
- GIVEN a constraint no criterion serves and no constraint check names
- WHEN it is validated
- THEN it is an error; serving it or declaring it unchecked with a reason removes the error
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "constraint-not-covered|a constraint served by a criterion needs no constraint check|a constraint check of none .reason. is accepted"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: Deltas work for intents and specs
Serves: Deltas work for intents and specs, Old-format capabilities are replaced whole
A delta SHALL add, modify and remove items of an intent or a spec and replace a prose element of an intent. A change that touches an old-format capability MUST supply complete files.

#### Scenario: A spec delta adds a criterion
- GIVEN a canonical spec with one criterion and a spec delta that adds a second
- WHEN it is applied
- THEN the merged spec has both and every other line is unchanged
- CHECK: `npx vitest run tests/intent/section-delta.test.ts -t "adds a criterion with its scenarios after the last criterion|adds, modifies and removes a criterion with scenarios"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: An intent delta
- GIVEN an intent delta that adds, modifies and removes outcomes and constraints and replaces a prose element
- WHEN it is applied
- THEN each is done and untouched lines are byte for byte as before
- CHECK: `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical|replaces the prose section"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A delta that does not fit
- GIVEN a delta with an item that is not there, or already there
- WHEN the change is validated
- THEN it is an error on the delta's line
- CHECK: `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "checking delta-item|flow 2: delta issues are reported against the delta with their line"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A delta against an old-format intent
- GIVEN an old-format canonical intent and a change with a delta for it
- WHEN it is validated
- THEN it is an error, and complete files are accepted in its place
- CHECK: `npx vitest run tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a delta against an old-format c|an old-format capability needs a complete|complete new files over an old-format capability are fine|a complete intent may replace an old-format canonical intent"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: The old format is a warning
- GIVEN a canonical intent in the old format that no change touches
- WHEN the project is validated
- THEN one warning names it
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "with one old-format warning"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: One approval covers the intent
Serves: One approval covers the intent, The approval is tied to the canonical intent, The spec is never approved
The `intent` gate SHALL be open only while a person's approval, or where `risk-policy` hands the step over the policy, matches `change.yaml` and every file under the change's `intents/`, and the canonical items the change names are as they were. Nobody SHALL be asked to approve a spec, a design or a task list.

#### Scenario: The spec is edited after approval
- GIVEN an approved change
- WHEN its spec, design or task list is edited
- THEN the intent gate is still open
- CHECK: `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md|of an approved flow 2 change passes"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: The intent is edited after approval
- GIVEN an approved change
- WHEN an intent file or its risk is edited
- THEN the intent gate is closed as stale
- CHECK: `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing|flow 2: the intent gate, closed and open"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: What the approval covers
- GIVEN a change with an intent, a risk, a correction and listed capabilities
- WHEN each of them and an unrelated field is changed
- THEN the hash of the approval changes for the former and not for the latter
- CHECK: `npx vitest run tests/change/hashes.test.ts -t "changes approval|does not change approval|editing implementer or performers changes no hash"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Another change is archived first
- GIVEN an approved intent and the canonical intent it applies to
- WHEN an item the change names is altered there
- THEN the gate is closed and the reason names the item
- CHECK: `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent|a named item altered by another archive closes the gate"`
- BASELINE: the binding has been by item since `close-in-one-pr`

#### Scenario: An unrelated archive
- GIVEN an approved delta
- WHEN another item of the canonical intent changes
- THEN the gate stays open
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"`
- BASELINE: the binding has been by item since `close-in-one-pr`

#### Scenario: Approving something other than the intent
- GIVEN an intent-driven change
- WHEN a person asks to approve its spec, design or tasks
- THEN it exits `2` and writes nothing
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: The policy opens it
- GIVEN a project whose risk policy hands the intent step over at the change's class
- WHEN nobody approved the change
- THEN the intent gate is open by the policy, and stays closed at a class the policy leaves to a person
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"`

### Criterion: The owner's commands need a person
Serves: Approval is a person's act in every new command, The approval prompt says what follows, No person's act without a terminal
`approve`, `accept` and `verdict` SHALL refuse without an interactive terminal and write nothing then, and `approve` SHALL show the effective risk and say whether the person will be asked again. An approval and an acceptance SHALL also need a non-empty name and a choice made at that terminal.

#### Scenario: Piped input
- GIVEN a change awaiting approval, one awaiting acceptance and an archived one
- WHEN the owner's command for each runs with input that is not a terminal
- THEN it exits `2` and nothing is written
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing|^without a terminal: exit 2|the CLI registers accept and refuses input|piped input through the binary: exit 2"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A low change on a high capability
- GIVEN a low-risk change that touches a capability stored at `high`
- WHEN its approval is asked
- THEN the prompt shows `high` and says when an acceptance will be asked
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "flow 2: a low change on a high capability shows the effective risk|the prompt says what is asked next"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Nothing records one by another way
- GIVEN every function the package exports and every helper of the tests
- WHEN they are searched for one that records an approval, an acceptance or a verdict
- THEN the package exports none and the tests use only labelled helpers
- CHECK: `npx vitest run tests/public-interfaces.test.ts tests/invariants/labelled.test.ts tests/commands/approve.test.ts -t "no recording function is exported or reachable|no file records an approval, a decision or a review itself|the published package contains no test helpers"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: No choice, no record
- GIVEN an intent-driven change waiting for approval
- WHEN the person answers with anything but the choice to approve, or the input ends
- THEN nothing is recorded and the command says so
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "flow 2: choice 2 records nothing|input that ends before the confirmation records nothing|flow 2: an invalid choice is explained and asked again"`
- BASELINE: the approval has asked for a numbered choice since `decision-prompts`

### Criterion: Verify runs every check once
Serves: Verify runs every check once, An invalid spec runs nothing, A check has a time limit
`verify <change>` SHALL validate first and run nothing on an error, then run each distinct check of the merged specs once, each within the time limit, and record the run. It SHALL exit `0` only when a check ran and every check passed.

#### Scenario: All checks pass
- GIVEN an approved change whose checks pass
- WHEN it is verified
- THEN it exits `0`, and the report and the run are written
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "all checks pass: exit 0"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A shared command
- GIVEN three scenarios that name the same command
- WHEN the change is verified
- THEN the command runs once and all three rows show its result
- CHECK: `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "one command named by three scenarios runs once|runChecks runs each distinct command once"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Nothing was checked
- GIVEN a spec whose only check is `none`
- WHEN the change is verified
- THEN it exits `1`
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "a spec whose only check is none: no check ran, exit 1"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A regression in an untouched criterion
- GIVEN a spec delta that modifies one of two criteria
- WHEN the change is verified
- THEN the checks of the whole merged spec run, so the untouched one can fail it
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec|one failing check: exit 1"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A malformed check
- GIVEN a spec with a validation error, or a capability without a spec
- WHEN the change is verified or archived
- THEN it exits `1`, no command is executed and nothing is written
- CHECK: `npx vitest run tests/commands/verify.test.ts tests/archive/verified.test.ts -t "a validation error runs nothing and writes nothing|a capability with an intent and no spec is refused|an intent without a spec is refused before anything runs"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A command that never ends
- GIVEN a check that does not exit
- WHEN it is run with a short limit
- THEN it is stopped with what it started, its row is `timed out` and the run fails
- CHECK: `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "a timed-out check fails the run|shellRunner: pass, fail, timeout|a check stopped at the time limit leaves no process running"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: The time limit is a setting
- GIVEN a project that sets the limit, and one that sets a value that is no limit
- WHEN a change is verified
- THEN the first uses its limit and the second exits `2` and runs nothing
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "verify.timeout_seconds sets the limit"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: Project-wide verify shows drift
Serves: Project-wide verify shows drift
`verify` without a change SHALL run the checks of every canonical spec, exit `1` when one fails unless an approved open change touches the capability, exit `0` with nothing to check, and write nothing.

#### Scenario: A canonical check fails
- GIVEN canonical specs, one with a failing check
- WHEN the project is verified
- THEN it exits `1` and names the capability and the end of the output; with all passing it exits `0`
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "project: a failing canonical check fails it|project: canonical checks pass"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Work in progress
- GIVEN a canonical check that fails and an open change that touches that capability
- WHEN the project is verified
- THEN with the change approved the capability is reported as pending and the exit code is `0`; without the approval it fails
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "project: a failure in a capability an approved flow-2 change touches is pending|project: with that change unapproved"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Nothing to check, nothing written
- GIVEN a project with no check, and one whose check fails
- WHEN each is verified
- THEN the first exits `0`, and no file of either is written
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "project: nothing to verify exits 0|project: nothing is written"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: A result is accepted when there is something to decide
Serves: A high-risk result is accepted when there is something to decide
By default, when the effective risk is `high` and a row is unchecked or the latest acceptance answered `fix`, archive SHALL require an accepting answer that is tied to the merged intent and spec. Otherwise no acceptance SHALL be asked.

#### Scenario: Something is unchecked
- GIVEN a high-risk change with an unchecked row and a passing run, and a low-risk one on a high capability
- WHEN each is taken to its archive
- THEN an acceptance is asked first, and an accepting answer opens the gate
- CHECK: `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "accept: no acceptance, when a row is unchecked|accept: a low change on a capability stored high|accept: open after accept|high with an unchecked row and no decision is refused|a high change with an unchecked row archives with its review"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

#### Scenario: Every row is checked
- GIVEN a high-risk change whose rows are all checked
- WHEN it is taken to its archive
- THEN no acceptance is asked
- CHECK: `npx vitest run tests/change/gates.test.ts tests/commands/status.test.ts -t "accept: not asked at high risk when every row is checked|flow 2, high with every row checked: no acceptance is asked"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

#### Scenario: The result was sent back
- GIVEN a change whose latest acceptance answered `fix`
- WHEN it is verified again
- THEN an acceptance is asked although every row is checked
- CHECK: `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: closed after fix, also when every row is checked|fix, then refused until a newer run"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

#### Scenario: The spec changes after the acceptance
- GIVEN a high-risk change with an accepting answer
- WHEN its checks run again, and then its spec or intent is edited
- THEN the answer stays current after the run and is stale after the edit
- CHECK: `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: stale after editing the spec, when a row is unchecked|a decision stays current after another verify run|a decision goes stale after an edit"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Below high risk
- GIVEN a standard-risk change
- WHEN a person asks to accept it
- THEN it exits `1` and says no acceptance is asked at that risk
- CHECK: `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: not asked below high risk|below high effective risk no acceptance is asked"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Without a risk policy
- GIVEN a project that sets no risk policy
- WHEN a change is taken to its archive
- THEN these rules hold as they are
- CHECK: `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance: without a risk map the rule is today"`
- BASELINE: the default has been this since `decision-prompts`, and a setting since `risk-policy`

### Criterion: Archive publishes only verified work
Serves: Archive publishes only verified work
`archive` SHALL publish only on a passing run of the state it publishes, with the `intent` and `accept` gates open, and SHALL then write the merged files, move the folder and append one line. It SHALL ask nobody.

#### Scenario: A verified change
- GIVEN an approved change whose checks pass
- WHEN it is archived
- THEN its intent and spec are published, its folder is in the archive and the ledger has one new line
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published, folder moved, one v 3 line|a second archive is a no-op"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A check fails at archive time
- GIVEN an approved change whose last run passed
- WHEN it is archived and a check now fails
- THEN it exits `1`, the failing run is recorded with the change, and the canonical files and the ledger are unchanged
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a check failing at archive time: exit 1|a failed latest run is not published on"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A gate is closed
- GIVEN a change without a current approval, or without the acceptance it needs
- WHEN it is archived
- THEN it is refused before any check runs
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs|an edit to the intent after approval is refused|high with an unchecked row and no decision is refused before anything runs"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A run of the same state
- GIVEN a change with a passing run
- WHEN it is archived, with no file changed since and then with one changed
- THEN the run is reused in the first case and the checks run again in the second
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed|since the run"`
- BASELINE: a run has been reused this way since `reuse-verify-run`

#### Scenario: Files change while the checks run
- GIVEN a change whose spec or record is edited during its archive
- WHEN the checks have passed
- THEN it is refused and nothing is published
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a spec edited while the checks run is refused|edited while the checks run is refused"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A spec-only change
- GIVEN a change that alters only the spec of a capability
- WHEN it is verified
- THEN the canonical intent is taken as it is and only the spec is the change's
- CHECK: `npx vitest run tests/commands/verify.test.ts tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a change that only changes the spec of an existing capability still verifies|a spec-only change takes the canonical intent|flow 2: a spec-only change checks the inherited intent"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A place that cannot be written
- GIVEN a folder, a dangling link or a link out of the project where a file would be published
- WHEN the change is archived
- THEN the whole archive is refused before any check runs, every refusal is listed, and nothing is written
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/archive/archive-folder.test.ts -t "a folder in the way of one capability refuses the whole archive|a dangling link at a publish target refuses|openintend/intents linked to a folder outside the project refuses every capability|the archive-folder refusal is listed with the other refusals"`
- BASELINE: archive has refused these since `governed-walkthrough`

### Criterion: The ledger records the work and the verdict
Serves: The ledger records what the agent did, A person records a verdict afterwards, The ledger can be read as a result, Nobody is named in the ledger, Old records stay readable
Archive SHALL append a `v` 3 line with the counts the intent lists, `verdict` SHALL append a line of its own with no name, and `ledger` SHALL list every archived change with its verdict and the totals, earlier lines included.

#### Scenario: A standard change
- GIVEN a standard-risk change that failed verify once and then passed
- WHEN it is archived
- THEN its line counts one failed run, has no acceptance, and holds its keys in the fixed order
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts -t "a failed earlier run is counted|v 3 archive and verdict lines have the fixed key order|a high-risk archive line keeps its review and corrects"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: What a change added
- GIVEN a change that adds and modifies items over canonical ones
- WHEN its counts are taken
- THEN only the items it added or modified are counted
- CHECK: `npx vitest run tests/verify/report.test.ts -t "countChanged counts only added and modified items"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A verdict
- GIVEN an archived change
- WHEN a person gives a verdict, and later another
- THEN each is a line of its own with its note and no name, and the latest is the one shown
- CHECK: `npx vitest run tests/commands/verdict.test.ts tests/commands/ledger.test.ts -t "the verdict is picked from three numbered choices|a later verdict is appended and wins|the latest verdict for an ID wins"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A change that is still open
- GIVEN an open change, and an ID that was never archived
- WHEN a person gives a verdict on it
- THEN it exits `1` and nothing is written
- CHECK: `npx vitest run tests/commands/verdict.test.ts -t "an open change: exit 1, nothing written|an ID that was never archived"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Mixed ledger
- GIVEN a ledger with earlier lines, one of them with a `partly` verdict
- WHEN it is listed
- THEN every change is there, the old ones with their scores, and the totals count the verdicts
- CHECK: `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts -t "mixed ledger: both listed|summarise: a v 2 row keeps its overall|summarise: legacy and unknown lines|verdict and unknown lines among archive lines"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A name in the record
- GIVEN a change whose implementer or performer is a person's name
- WHEN it is archived
- THEN it is refused, and no line of the ledger names anyone
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/verdict-evidence.test.ts -t "a performer named as a person is refused|an implementer with a name after the agent name is refused|nobody is named"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Records of before
- GIVEN old-format canonical intents, earlier answers to an acceptance and a change archived with scores
- WHEN they are read
- THEN the old intent is named with one warning and its checks are skipped, the answers count, and a verdict can be given
- CHECK: `npx vitest run tests/commands/validate.test.ts tests/commands/verify.test.ts tests/change/answers.test.ts tests/commands/verdict.test.ts -t "with one old-format warning|project: old-format and spec-less capabilities are skipped|an earlier accept-deviation opens the accept gate|a v 2 archived change can be given a verdict"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: A change can name what it corrects
Serves: A change can name what it corrects
`new --corrects <id>` SHALL record an archived change as corrected by the new one and refuse an ID that is not archived.

#### Scenario: Correcting an archived change
- GIVEN an archived change and one that corrects it
- WHEN the correction is archived
- THEN its line names the first, and the ledger shows the first as corrected by it
- CHECK: `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts tests/commands/ledger.test.ts -t "an archived change is written as corrects|corrects naming an archived change is written to the line|a corrected row names what corrected it"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: An ID that is not archived
- GIVEN an open ID, an unknown one and one with only a verdict line
- WHEN a change is started or archived that corrects it
- THEN it is refused and nothing is written
- CHECK: `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts -t "is refused with exit 1 and nothing written|corrects naming a change that is not archived is refused|a verdict line alone does not make a change archived"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: The walkthrough is replayed
Serves: The walkthrough shows a person changing the outcome, Example data stays separate
The handover walkthrough SHALL be replayed by a test from `new` to `ledger`, in a folder of its own, with a `partly` verdict and a correcting change.

#### Scenario: Finished walkthrough
- GIVEN the handover example
- WHEN every command of its text is run in order in a copy
- THEN each prints what the text shows, the copy's ledger has the verdict and the correction, and this repository's ledger is unchanged
- CHECK: `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: What a person is asked
- GIVEN the text of the walkthrough
- WHEN its steps are read
- THEN it goes from `new` to `ledger` and asks the person only for the approvals, an answer to a block and a verdict
- CHECK: `npx vitest run tests/walkthrough.test.ts -t "the README asks the person for an approval per change|the README walks from new to ledger"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: A name is offered and answers are checked
Serves: The reviewer's name is offered, not retyped, Answers are checked as they are typed, Git is optional for a name
Where a decision asks for a name, the question SHALL offer the git user name and need a typed name when there is none. An invalid answer SHALL be explained and asked again, and the third SHALL end the command with nothing recorded.

#### Scenario: Git name present
- GIVEN a repository whose git user name is "Ada Lovelace", and a change waiting for approval
- WHEN the person presses Enter at the name question and approves
- THEN the approval is recorded as by "Ada Lovelace"
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name|returns the configured name of a repository"`
- BASELINE: the name has been offered since `streamlined-approval`

#### Scenario: A different name typed
- GIVEN the same repository
- WHEN the person types another name
- THEN the approval is recorded under the typed name
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"`
- BASELINE: the name has been offered since `streamlined-approval`

#### Scenario: No name to offer
- GIVEN a project without git, or with no or a blank git user name
- WHEN the person leaves the name empty three times, and then types one on a new run
- THEN nothing is recorded the first time, and the typed name the second
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/gates.test.ts -t "with no git name a name must be typed|returns null without a name|returns null when git cannot be run|recordIntentApproval refuses an empty name"`
- BASELINE: a name has been required since the first approval command

#### Scenario: Corrected on the second try
- GIVEN a question that got an invalid answer
- WHEN the person is asked again and answers it
- THEN what is expected was explained once and the valid answer is used
- CHECK: `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"`
- BASELINE: questions have been asked again since `streamlined-approval`

#### Scenario: Three invalid answers
- GIVEN an approval or an acceptance asking for a choice
- WHEN the person gives three answers that are not on the list
- THEN the command exits `1` and nothing is recorded
- CHECK: `npx vitest run tests/prompt.test.ts tests/commands/approve.test.ts tests/commands/accept.test.ts -t "three invalid answers give up|approve --all: three invalid answers record nothing|a decision typed as a word, an empty answer or a number outside the list records nothing"`
- BASELINE: questions have given up after three answers since `streamlined-approval`

### Criterion: The gate answers by exit code
Serves: The gate answers by exit code
`gate <change> <step>` SHALL exit `0` only when that step is open, and otherwise exit `1` and name the step and the reason.

#### Scenario: Closed, then open
- GIVEN an intent-driven change
- WHEN its intent gate is asked before the approval, after it and after an edit of the intent
- THEN it exits `1` with the reason, then `0`, then `1` as stale
- CHECK: `npx vitest run tests/commands/gate.test.ts tests/change/gates.test.ts -t "flow 2: the intent gate, closed and open|intent: stale after editing an intent file"`
- BASELINE: the gate has answered this way since `intent-first`

#### Scenario: The other steps
- GIVEN changes at different points
- WHEN the accept and the archive gates are asked
- THEN each exits `0` or `1` by its own reason
- CHECK: `npx vitest run tests/commands/gate.test.ts -t "flow 2: accept below high risk is open|flow 2: accept at high risk without an approval|flow 2: the archive gate reads the last recorded verify run"`
- BASELINE: the gate has answered this way since `intent-first`

### Criterion: Every acceptance is kept
Serves: Every acceptance is kept
Each acceptance SHALL be kept with its answer, its reason and who gave it, beside a numbered copy of the report and the verify runs it was given on, and work with an unchecked row SHALL NOT be recorded as a plain `accept`.

#### Scenario: An acceptance with gaps
- GIVEN a verified high-risk change with an unchecked row
- WHEN the person accepts with gaps and a reason
- THEN the answer, the reason and the name are recorded, a numbered copy of the report and the runs is kept, and a plain accept was not offered
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot|the decision is three numbered choices"`
- BASELINE: acceptances have been kept with a copy since `intent-first`

#### Scenario: A second acceptance
- GIVEN a change answered `fix` and then accepted
- WHEN its record is read
- THEN both answers are there with their numbers, and the record refuses a plain accept of an unchecked row
- CHECK: `npx vitest run tests/change/gates.test.ts tests/change/answers.test.ts -t "recordDecision stores the hashes and the run|recordDecision refuses what accept refuses|an earlier record is never rewritten"`
- BASELINE: acceptances have been numbered since `intent-first`

### Criterion: Archiving twice changes nothing
Serves: Archiving twice changes nothing
`archive` of a change ID that already has a ledger line SHALL exit `0` and write nothing, SHALL write the ledger line last, and SHALL never rewrite an earlier line.

#### Scenario: A second archive
- GIVEN an archived intent-driven change
- WHEN it is archived again
- THEN the command says it is already archived, exits `0`, and no file differs
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/archive/archive.test.ts -t "a second archive is a no-op|archiving again exits 0 and writes nothing"`
- BASELINE: a second archive has written nothing since `governed-walkthrough`

#### Scenario: Earlier lines
- GIVEN a ledger with a line written before any version was recorded
- WHEN a change is archived and the earlier ID is archived again
- THEN the earlier line is byte for byte as it was, and its ID counts as archived
- CHECK: `npx vitest run tests/archive/archive.test.ts -t "existing ledger lines are untouched"`
- BASELINE: earlier lines have been left alone since `governed-walkthrough`

### Criterion: New changes are intent-driven
Serves: New changes are intent-driven
`new` SHALL write `flow: 2` and templates in the intent-driven format, and `instructions` and `status` SHALL speak of them.

#### Scenario: A new change
- GIVEN a project
- WHEN a change is started
- THEN it has `flow: 2` and the intent-driven template
- CHECK: `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk|a new capability gets an intent template|intent describes outcomes and Out of Scope|spec --json has a template with CHECK"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Status after approval
- GIVEN an approved change with no spec
- WHEN its status is read
- THEN the next step is the implementer's and names the verify command
- CHECK: `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: An intent may stand without its spec
Serves: A spec is checked against its intent, The intent-only state ends before a build counts
`validate` SHALL report no outcome and no constraint that an open change adds or modifies in a capability as unserved while the change has no spec file of its own for that capability, and SHALL report them as today once it has one. The `intent` gate, `approve`, `verify`, `verify --red` and `archive` SHALL decide such a change as they do today.

#### Scenario: An intent delta without a spec delta
- GIVEN a canonical capability at `standard` risk with a spec, and an open change whose intent delta adds outcome `B` and constraint `C` and that has no spec file for the capability
- WHEN `validate` runs, with and without `--json`, and then the change gets a spec delta whose criteria serve neither
- THEN the first run reports neither `B` nor `C` as unserved and exits `0`, and the second reports both as errors and exits `1`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "an intent may stand without its spec"`

#### Scenario: The intent-only state does not open a build
- GIVEN the same change without a spec file, its intent approved by a test reviewer
- WHEN `gate intent`, `verify` and `verify --red` run
- THEN the gate is open as without this change, and each `verify` refuses naming `B` and `C` and where their spec belongs
- CHECK: `npx vitest run tests/commands/verify.test.ts -t "an intent without its spec is refused by verify"`
- BASELINE: verify and the red run already refuse an uncovered changed item; this change keeps it so

#### Scenario: What the change leaves alone or removes is still reported
- GIVEN a canonical capability whose spec leaves outcome `P` unserved, and an open change without a spec file for it whose intent delta adds outcome `B`; and a second such change whose delta removes outcome `O`, which the canonical spec serves
- WHEN `validate` runs
- THEN the first reports `P` as unserved and not `B`, and the second reports the criterion that still serves `O` and exits `1`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "an intent without its spec still reports what the change leaves alone or removes"`

### Criterion: Both lists or neither at high
Serves: A security promise names what it covers and what it does not
`validate` SHALL accept `## What Is Protected` and `## What Is Not Protected` in an intent or a merged delta at any risk, and at `high` SHALL report an intent that holds one without the other.

#### Scenario: One list alone at high
- GIVEN an open change at `high` whose intent holds What Is Protected and no What Is Not Protected
- WHEN `validate` runs
- THEN it reports an error naming the missing list, and the same intent at `standard` gets none
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: one list alone at high is an error"`

### Criterion: An open or empty list is an error in a change, a warning when canonical
Serves: A missing or open list is reported before the owner reads it
`validate` SHALL report, with its line, an empty list, a line in a list that is not a list item, and an item that ends open, as an error in an open change and as a warning in a canonical intent, and `status` SHALL name fixing it.

#### Scenario: Prose, empty and open items
- GIVEN high-risk intents with an empty list, a prose line in a list and an item ending in "etc."
- WHEN `validate` and `status` run, in a change and on a canonical copy
- THEN each is an error with its line in the change, a warning when canonical, and `status` names the fix
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: open lists are reported"`

### Criterion: The high-risk templates hold both headings
Serves: The templates and the instructions ask for both
`new` at `high` SHALL write both headings with the comment in an `intent.md` and as `## REPLACED` headings in a `delta.md`, below `high` neither, and `instructions` SHALL describe the two elements and the rule.

#### Scenario: Templates by risk
- GIVEN a project with a canonical capability
- WHEN `new` runs at `high` and at `standard`, for a new capability and for the existing one, and `instructions intent` is printed
- THEN only the high-risk templates hold both headings, the delta's as `## REPLACED`, and the instructions name them
- CHECK: `npx vitest run tests/commands/new.test.ts -t "security-promise-lists: the high-risk template asks for both lists"`

### Criterion: The pages state the lists and their cost
Serves: The documentation says what the lists cost
`README.md` and `docs/intents-and-specs.md` SHALL describe the two elements, the rule, the issues and the questions `new` asks, and SHALL state both costs and that `validate` checks the lists' form, not their content.

#### Scenario: The pages say it
- GIVEN the documentation
- WHEN the README and that page are read
- THEN each names the two lists, the rule, the two costs and what `validate` does not check
- CHECK: `npx vitest run tests/docs.test.ts -t "security-promise-lists: the pages describe the lists"`

### Criterion: A delta adds the lists to a canonical intent
Serves: A delta adds or changes the lists
Applying a delta with `## REPLACED What Is Protected` and `## REPLACED What Is Not Protected` SHALL add both elements to a canonical intent that has neither and replace them where it has them, and `validate` SHALL judge the merged intent.

#### Scenario: Added by a delta
- GIVEN a canonical intent without the lists and a high-risk delta that replaces only What Is Protected
- WHEN `validate` runs, and again after the delta also replaces What Is Not Protected
- THEN the first run reports the missing list in the merged intent, and the second none
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: a delta adds the lists"`

### Criterion: Two optional elements are accepted
Serves: An intent holds outcomes, not scenarios
`validate` SHALL report no unknown heading for What Is Protected or What Is Not Protected in an intent-driven intent, and SHALL still report a scenario heading or a GIVEN, WHEN or THEN line as an error.

#### Scenario: The two headings are known
- GIVEN an intent-driven intent holding both lists and one scenario heading
- WHEN `validate` runs
- THEN it reports the scenario heading and nothing about the two lists
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: the two headings are known"`

## Constraint Checks

### Constraint: Plain files and existing dependencies
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml|plain files: no source opens"`
- BASELINE: the commands have worked this way since `intent-first`

### Constraint: Commands run as the user
- CHECK: `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail|through the built binary, with the real runner"`
- CHECK: `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"`
- BASELINE: the commands have worked this way since `intent-first`

### Constraint: Not safe against interruption or concurrent use
- CHECK: `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"`
- BASELINE: the documentation has stated this limit and the checks by hand since `governed-walkthrough`

### Constraint: Cheap where it does not help
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: an intent without lists gets no new issue"`

### Constraint: Earlier intents stay valid
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: this repository's intents get no new issue"`

## Assumptions

### Assumption: Existing tests, declared as baselines
Every item describes behaviour the code already has, so every one is a baseline. The statements no test showed are checked by `tests/own-intents.test.ts`, which this change adds; no product code changes.

### Assumption: A list line is one line
The intent says "list lines only". A list line is taken as one Markdown list item on one line (`-`, `*`, `+` or a number, indented or not, with text after the marker); a wrapped second line is reported as a line that is not a list item, because one asset per line is what makes a line checkable.

### Assumption: Spellings of an open ending
The intent names "etc.", "and so on" and "…". "etc" without its full stop and "..." for "…" are taken as the same endings, and closing punctuation after the ending does not hide it: an author who writes them means the same thing. "etc" right after "/", "\\", ".", "-", "_" or "~" is part of a path, such as "/etc", which is what a list line names, and does not end it open.

### Assumption: A project's own template is written as it is
The intent speaks of the template `new` writes. Where a project has its own intent or delta template, `new` writes that one unchanged at `high`, without the two headings, and the dialogue asks for the lists only where the template holds them: the project chose its template, and the rule still applies to whatever its authors write.

### Assumption: The instructions print the template of every class
`instructions intent` and `instructions delta` take no risk, so they print the template without the two headings, and their rules name the headings and say when `new` adds them.
