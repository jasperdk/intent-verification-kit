# Fidelity: convert-own-intents

Verified: run 2 at 2026-12-10T16:02:07.471Z, 222 of 222 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| change-authoring | outcome | A change can be started with one command | New scaffolds a change | passed | yes |  |  |
| change-authoring | outcome | Starting never overwrites | New never overwrites | passed | yes |  |  |
| change-authoring | outcome | A fresh change is not yet valid | A fresh change is not yet valid | passed | yes |  |  |
| change-authoring | outcome | Status says where a change stands and what is next | Status says where a change stands | passed | yes |  |  |
| change-authoring | outcome | Status lists open changes | Status lists open changes | passed | yes |  |  |
| change-authoring | outcome | Instructions come from the tool | Instructions come from the tool | passed | yes |  |  |
| change-authoring | outcome | An intent can be seen in outline | An intent can be seen in outline | passed | yes |  |  |
| change-authoring | outcome | Agents can read every answer | Agents can read every answer | passed | yes |  |  |
| change-authoring | criterion | New scaffolds a change | A new capability, An existing capability, Risk and implementer, The same capability twice, and a nested one, Filled in and valid | passed | yes |  |  |
| change-authoring | scenario | A new capability | `npx vitest run tests/commands/new.test.ts -t "a new capability gets an intent template"` | passed | yes | baseline | - |
| change-authoring | scenario | An existing capability | `npx vitest run tests/commands/new.test.ts -t "a new-format capability gets a delta template\|an old-format capability gets a complete intent"` | passed | yes | baseline | - |
| change-authoring | scenario | Risk and implementer | `npx vitest run tests/commands/new.test.ts -t "risk and implementer are recorded with an empty approvals list\|change.yaml has flow 2 right after risk\|defaults are the project default risk"` | passed | yes | baseline | - |
| change-authoring | scenario | The same capability twice, and a nested one | `npx vitest run tests/commands/new.test.ts -t "the same capability twice is created once\|a nested capability creates nested folders"` | passed | yes | baseline | - |
| change-authoring | scenario | Filled in and valid | `npx vitest run tests/commands/new.test.ts -t "the intent template passes validate at low\|the delta template passes validate at low"` | passed | yes | baseline | - |
| change-authoring | criterion | New never overwrites | The ID was archived before, The ID is open, Names that are not valid | passed | yes |  |  |
| change-authoring | scenario | The ID was archived before | `npx vitest run tests/commands/new.test.ts -t "an ID in the ledger\|an ID with an archive folder but no ledger event\|an archive folder of a longer ID does not count"` | passed | yes | baseline | - |
| change-authoring | scenario | The ID is open | `npx vitest run tests/commands/new.test.ts -t "an open change ID"` | passed | yes | baseline | - |
| change-authoring | scenario | Names that are not valid | `npx vitest run tests/commands/new.test.ts -t "is a usage error and writes nothing"` | passed | yes | baseline | - |
| change-authoring | criterion | A fresh change is not yet valid | Validating straight after `new`, A project's own template | passed | yes |  |  |
| change-authoring | scenario | Validating straight after `new` | `npx vitest run tests/commands/new.test.ts -t "a new capability fails validate with empty required elements\|fails validate as delta-empty\|a high-risk new capability fails validate too"` | passed | yes | baseline | - |
| change-authoring | scenario | A project's own template | `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed | yes | baseline | - |
| change-authoring | criterion | Status says where a change stands | From approval to archive, The owner's decisions, The intent does not validate, A change of the earlier workflow, Never the wrong hands, An archived ID | passed | yes |  |  |
| change-authoring | scenario | From approval to archive | `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive\|flow 2: human output shows the three gates"` | passed | yes | baseline | - |
| change-authoring | scenario | The owner's decisions | `npx vitest run tests/commands/status.test.ts -t "flow 2, high with an unchecked row: walked through"` | passed | yes | baseline | - |
| change-authoring | scenario | The intent does not validate | `npx vitest run tests/commands/status.test.ts -t "an intent with validation errors: fix them first\|a delta that does not fit: fix it first\|flow 2: validation errors come first"` | passed | yes | baseline | - |
| change-authoring | scenario | A change of the earlier workflow | `npx vitest run tests/commands/status.test.ts -t "no approvals: the owner approves the plan\|plan approved, no report\|work accepted: the owner approves the archive\|intent reopened: shows the reason"` | passed | yes | baseline | - |
| change-authoring | scenario | Never the wrong hands | `npx vitest run tests/status.test.ts -t "s step is never reported as the implementer"` | passed | yes | baseline | - |
| change-authoring | scenario | An archived ID | `npx vitest run tests/commands/status.test.ts -t "an archived ID says when it was archived"` | passed | yes | baseline | - |
| change-authoring | criterion | Status lists open changes | Two open changes, No open change, One that cannot be read | passed | yes |  |  |
| change-authoring | scenario | Two open changes | `npx vitest run tests/commands/status.test.ts -t "the list form with two open changes, sorted by ID\|the list form with one open change\|the list form shows both flows"` | passed | yes | baseline | - |
| change-authoring | scenario | No open change | `npx vitest run tests/commands/status.test.ts -t "the list form with no open changes"` | passed | yes | baseline | - |
| change-authoring | scenario | One that cannot be read | `npx vitest run tests/commands/status.test.ts -t "does not stop the list"` | passed | yes | baseline | - |
| change-authoring | criterion | Instructions come from the tool | Asking about a delta, Every artefact, No copies in the project | passed | yes |  |  |
| change-authoring | scenario | Asking about a delta | `npx vitest run tests/commands/instructions.test.ts -t "delta names every operation and every delta issue code"` | passed | yes | baseline | - |
| change-authoring | scenario | Every artefact | `npx vitest run tests/commands/instructions.test.ts -t "prints its template\|the intent and delta templates are the ones\|the artefacts include spec\|instructions loop prints the contract\|elicit tells the agent"` | passed | yes | baseline | - |
| change-authoring | scenario | No copies in the project | `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders\|the built-in templates as project templates are valid"` | passed | yes | baseline | - |
| change-authoring | criterion | An intent can be seen in outline | A capability, A scenario under the wrong criterion, Outline of a change with a delta, One name for two things | passed | yes |  |  |
| change-authoring | scenario | A capability | `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a capability: its name, then an unmarked outline\|a new-format capability: outcomes, constraints, then criteria\|outcomes, constraints, then criteria with what they serve\|lists criteria with their scenarios, then constraints"` | passed | yes | baseline | - |
| change-authoring | scenario | A scenario under the wrong criterion | `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a misplaced scenario is shown under the criterion it sits in\|a misplaced scenario is listed under the criterion it sits in"` | passed | yes | baseline | - |
| change-authoring | scenario | Outline of a change with a delta | `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a change with a delta: markers\|a modified criterion is marked\|a flow 2 change with deltas marks what it adds\|a flow 2 change removing a constraint marks it removed\|added, modified and removed outcomes"` | passed | yes | baseline | - |
| change-authoring | scenario | One name for two things | `npx vitest run tests/commands/show.test.ts -t "a name that is both a change and a capability shows the change"` | passed | yes | baseline | - |
| change-authoring | criterion | Agents can read every answer | Status as JSON, Instructions and outlines as JSON, An unknown artefact, Outside a project, or a name that is not there | passed | yes |  |  |
| change-authoring | scenario | Status as JSON | `npx vitest run tests/commands/status.test.ts -t "json has gates, review, report, progress and next\|flow 2: --json has change, risk, flow, gates\|the built binary prints status as JSON"` | passed | yes | baseline | - |
| change-authoring | scenario | Instructions and outlines as JSON | `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts -t "json prints the instructions object with keys in order\|--json for a capability\|--json for a change\|a new-format capability as JSON\|a flow 2 change as JSON"` | passed | yes | baseline | - |
| change-authoring | scenario | An unknown artefact | `npx vitest run tests/commands/instructions.test.ts -t "an unknown artefact is a usage error that lists the artefacts"` | passed | yes | baseline | - |
| change-authoring | scenario | Outside a project, or a name that is not there | `npx vitest run tests/commands/new.test.ts tests/commands/status.test.ts tests/commands/instructions.test.ts tests/commands/show.test.ts -t "outside a project exits 2\|outside a project is a usage error\|an unknown ID and a folder outside a project exit 2\|an unknown name is a usage error"` | passed | yes | baseline | - |
| change-authoring | constraint | Read or scaffold only | `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts tests/commands/status.test.ts -t "writes nothing"`, `npx vitest run tests/commands/new.test.ts -t "stdout lists the created paths"` | passed | yes | baseline | - |
| change-authoring | constraint | Guidance lives in the code | Instructions come from the tool | passed | yes |  |  |
| change-authoring | constraint | Plain files and existing dependencies | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | yes | baseline | - |
| change-authoring | constraint | Runtime | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | yes | baseline | - |
| change-authoring | assumption | Existing tests, declared as baselines |  |  | yes |  |  |
| change-authoring | assumption | Status of a change of the earlier workflow |  |  | yes |  |  |
| governed-workflow | outcome | A gate needs a current approval | Gates open only on current approvals | passed | yes |  |  |
| governed-workflow | outcome | Approval is a person's act | Approval is asked of a person | passed | yes |  |  |
| governed-workflow | outcome | One approval covers the plan | One approval covers the plan | passed | yes |  |  |
| governed-workflow | outcome | A single step can still be approved | One approval covers the plan | passed | yes |  |  |
| governed-workflow | outcome | The reviewer's name is offered, not retyped | The name is offered and answers are checked | passed | yes |  |  |
| governed-workflow | outcome | Answers are checked as they are typed | The name is offered and answers are checked | passed | yes |  |  |
| governed-workflow | outcome | Upstream changes close downstream gates | Upstream changes close downstream gates | passed | yes |  |  |
| governed-workflow | outcome | Task progress leaves approvals intact | Upstream changes close downstream gates | passed | yes |  |  |
| governed-workflow | outcome | The fidelity report follows the intent | The report follows the intent | passed | yes |  |  |
| governed-workflow | outcome | A person decides what happens to the work | A person decides what happens to the work | passed | yes |  |  |
| governed-workflow | outcome | An accepting review approves the fidelity and archive steps | A person decides what happens to the work | passed | yes |  |  |
| governed-workflow | outcome | The reviewer sees what is not met | A person decides what happens to the work | passed | yes |  |  |
| governed-workflow | outcome | Reopening intent sends the change back | Each decision has its consequences | passed | yes |  |  |
| governed-workflow | outcome | A correction keeps the approved intent | Each decision has its consequences | passed | yes |  |  |
| governed-workflow | outcome | An accepted deviation stays visible | Each decision has its consequences | passed | yes |  |  |
| governed-workflow | outcome | Every review is kept | Every review is kept | passed | yes |  |  |
| governed-workflow | outcome | Archive checks before it writes | Archive checks before it writes | passed | yes |  |  |
| governed-workflow | outcome | Archive publishes the reviewed result once | Archive publishes once and the ledger keeps its history | passed | yes |  |  |
| governed-workflow | outcome | The ledger keeps its history | Archive publishes once and the ledger keeps its history | passed | yes |  |  |
| governed-workflow | criterion | Gates open only on current approvals | Unapproved draft, Approved, Edited after approval, A step without a person's approval | passed | yes |  |  |
| governed-workflow | scenario | Unapproved draft | `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "no approval"` | passed | yes | baseline | - |
| governed-workflow | scenario | Approved | `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "current approval exits 0\|a recorded approval is current"` | passed | yes | baseline | - |
| governed-workflow | scenario | Edited after approval | `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "stale approval exits 1\|editing an artefact makes its approval and later ones stale"` | passed | yes | baseline | - |
| governed-workflow | scenario | A step without a person's approval | `npx vitest run tests/archive/archive.test.ts -t "refused without a current"` | passed | yes | baseline | - |
| governed-workflow | criterion | Upstream changes close downstream gates | Intent revised after everything was approved, Each input closes its own step and the later ones, Risk raised, A task is completed, A delta edited after approval, What is merged | passed | yes |  |  |
| governed-workflow | scenario | Intent revised after everything was approved | `npx vitest run tests/change/approvals.test.ts -t "editing intent closes every gate\|deleting an intent file makes the approval stale"` | passed | yes | baseline | - |
| governed-workflow | scenario | Each input closes its own step and the later ones | `npx vitest run tests/change/approvals.test.ts -t "each input changes its own step and every later one, and nothing earlier"` | passed | yes | baseline | - |
| governed-workflow | scenario | Risk raised | `npx vitest run tests/change/approvals.test.ts -t "raising risk closes the intent gate"` | passed | yes | baseline | - |
| governed-workflow | scenario | A task is completed | `npx vitest run tests/change/approvals.test.ts -t "progress.md does not affect any gate"` | passed | yes | baseline | - |
| governed-workflow | scenario | A delta edited after approval | `npx vitest run tests/change/approvals.test.ts -t "editing delta.md makes the intent approval stale"` | passed | yes | baseline | - |
| governed-workflow | scenario | What is merged | `npx vitest run tests/archive/archive.test.ts -t "a delta adding a criterion archives the merged text"` | passed | yes | baseline | - |
| governed-workflow | criterion | Approval is asked of a person | No terminal, Confirmation given or declined, Input ends early, Approving the archive of a high-risk change on its own, The published package, An approval not made by the CLI | passed | yes |  |  |
| governed-workflow | scenario | No terminal | `npx vitest run tests/commands/approve.test.ts -t "^without a terminal it exits 2 and changes nothing\|the built binary refuses piped input"` | passed | yes | baseline | - |
| governed-workflow | scenario | Confirmation given or declined | `npx vitest run tests/commands/approve.test.ts -t "confirms\|declines and records nothing"` | passed | yes | baseline | - |
| governed-workflow | scenario | Input ends early | `npx vitest run tests/commands/approve.test.ts -t "input that ends before the confirmation records nothing"` | passed | yes | baseline | - |
| governed-workflow | scenario | Approving the archive of a high-risk change on its own | `npx vitest run tests/commands/approve.test.ts -t "the archive of a high-risk change needs the change ID typed\|other approvals accept y"` | passed | yes | baseline | - |
| governed-workflow | scenario | The published package | `npx vitest run tests/commands/approve.test.ts -t "the published package contains no test helpers"` | passed | yes | baseline | - |
| governed-workflow | scenario | An approval not made by the CLI | `npx vitest run tests/hooks/rules.test.ts tests/claude-hook.test.ts -t "a shell command that records an approval is refused\|a shell command that records a review is refused"` | passed | yes | baseline | - |
| governed-workflow | criterion | One approval covers the plan | A new change, The plan is declined, Only the design changed, The plan is approved and the work accepted, Nothing to approve, One step by name, Approving out of order | passed | yes |  |  |
| governed-workflow | scenario | A new change | `npx vitest run tests/commands/approve.test.ts -t "no step: one confirmation approves the whole plan"` | passed | yes | baseline | - |
| governed-workflow | scenario | The plan is declined | `npx vitest run tests/commands/approve.test.ts -t "no step: declining records none of the plan"` | passed | yes | baseline | - |
| governed-workflow | scenario | Only the design changed | `npx vitest run tests/commands/approve.test.ts -t "no step: a stale design re-approves design and tasks only"` | passed | yes | baseline | - |
| governed-workflow | scenario | The plan is approved and the work accepted | `npx vitest run tests/commands/approve.test.ts -t "no step: with the work accepted it asks for the archive approval"` | passed | yes | baseline | - |
| governed-workflow | scenario | Nothing to approve | `npx vitest run tests/commands/approve.test.ts -t "no step: with the plan approved and no accepting review, nothing is recorded\|no step: when everything is approved it says so"` | passed | yes | baseline | - |
| governed-workflow | scenario | One step by name | `npx vitest run tests/commands/approve.test.ts -t "a named step approves exactly that step"` | passed | yes | baseline | - |
| governed-workflow | scenario | Approving out of order | `npx vitest run tests/commands/approve.test.ts tests/change/approvals.test.ts -t "approving a named step out of order is refused\|recordApproval refuses a step whose previous step is not approved"` | passed | yes | baseline | - |
| governed-workflow | criterion | The name is offered and answers are checked | Git name present, A different name typed, No name to offer, Corrected on the second try, Three invalid answers | passed | yes |  |  |
| governed-workflow | scenario | Git name present | `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name\|returns the configured name of a repository"` | passed | yes | baseline | - |
| governed-workflow | scenario | A different name typed | `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"` | passed | yes | baseline | - |
| governed-workflow | scenario | No name to offer | `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/approvals.test.ts -t "with no git name a name must be typed\|returns null without a name\|returns null when git cannot be run\|recordApproval refuses a blank reviewer"` | passed | yes | baseline | - |
| governed-workflow | scenario | Corrected on the second try | `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"` | passed | yes | baseline | - |
| governed-workflow | scenario | Three invalid answers | `npx vitest run tests/prompt.test.ts tests/fidelity/review.test.ts -t "three invalid answers give up\|three invalid decisions exit 1\|interactively, three invalid choices record nothing"` | passed | yes | baseline | - |
| governed-workflow | criterion | The report follows the intent | Report for a change with scenarios, A delta that modifies one criterion, A complete file that changes one constraint, No scenarios, Intent gains a criterion | passed | yes |  |  |
| governed-workflow | scenario | Report for a change with scenarios | `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "fidelity writes a report with rows and computed scores\|a new capability reports every row\|one row per criterion, scenario, constraint"` | passed | yes | baseline | - |
| governed-workflow | scenario | A delta that modifies one criterion | `npx vitest run tests/fidelity/review.test.ts -t "a delta modifying one criterion reports that criterion and its scenarios only"` | passed | yes | baseline | - |
| governed-workflow | scenario | A complete file that changes one constraint | `npx vitest run tests/fidelity/review.test.ts -t "a complete file differing from the canonical intent in one constraint reports one row"` | passed | yes | baseline | - |
| governed-workflow | scenario | No scenarios | `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "no scenarios: correctness"` | passed | yes | baseline | - |
| governed-workflow | scenario | Intent gains a criterion | `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "re-running keeps evidence\|a criterion added to the intent appears as not addressed\|merge keeps entered evidence"` | passed | yes | baseline | - |
| governed-workflow | criterion | A person decides what happens to the work | No terminal, One decision and no score, No implementation reference, Rows that are not met, Input ends during the review, Accepted, Not accepted, Report edited after the review | passed | yes |  |  |
| governed-workflow | scenario | No terminal | `npx vitest run tests/fidelity/review.test.ts -t "review without a terminal exits 2 and writes nothing"` | passed | yes | baseline | - |
| governed-workflow | scenario | One decision and no score | `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "review asks the name first, then a numbered decision\|--review offers the git name\|no score is asked\|review: a plain accept asks no score and no reason"` | passed | yes | baseline | - |
| governed-workflow | scenario | No implementation reference | `npx vitest run tests/fidelity/review.test.ts -t "refused: no implementation reference\|refused: blank reviewer\|refused: unknown decision"` | passed | yes | baseline | - |
| governed-workflow | scenario | Rows that are not met | `npx vitest run tests/fidelity/review.test.ts -t "rows that are not met are shown before the first question\|when every row is met the review says so"` | passed | yes | baseline | - |
| governed-workflow | scenario | Input ends during the review | `npx vitest run tests/fidelity/review.test.ts -t "input that ends mid-review records nothing"` | passed | yes | baseline | - |
| governed-workflow | scenario | Accepted | `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "opens the fidelity gate for the reviewer\|close: an accept also approves the archive\|close: an accept-deviation also approves the archive"` | passed | yes | baseline | - |
| governed-workflow | scenario | Not accepted | `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "records no fidelity approval\|approves no archive"` | passed | yes | baseline | - |
| governed-workflow | scenario | Report edited after the review | `npx vitest run tests/fidelity/review.test.ts -t "editing the report after an accepted review closes the fidelity gate"` | passed | yes | baseline | - |
| governed-workflow | criterion | Each decision has its consequences | Passing tests miss the goal, Archive after a decision that does not accept, Implementation fixed, A decision without its reason, Accept with a row that is not met, Deviation accepted | passed | yes |  |  |
| governed-workflow | scenario | Passing tests miss the goal | `npx vitest run tests/fidelity/review.test.ts tests/change/approvals.test.ts -t "reopen closes the intent gate with no file edited\|an approval recorded before a reopen review is superseded"` | passed | yes | baseline | - |
| governed-workflow | scenario | Archive after a decision that does not accept | `npx vitest run tests/archive/archive.test.ts -t "refused when the latest review decided"` | passed | yes | baseline | - |
| governed-workflow | scenario | Implementation fixed | `npx vitest run tests/fidelity/review.test.ts tests/change/approvals.test.ts -t "correct keeps earlier gates open and needs a different implementation next time\|a correct review leaves earlier approvals current"` | passed | yes | baseline | - |
| governed-workflow | scenario | A decision without its reason | `npx vitest run tests/fidelity/review.test.ts -t "accept-deviation without a reason\|correct without a reason\|reopen without a reason"` | passed | yes | baseline | - |
| governed-workflow | scenario | Accept with a row that is not met | `npx vitest run tests/fidelity/review.test.ts -t "is refused and names accept-deviation\|a row not met without a finding still refuses accept"` | passed | yes | baseline | - |
| governed-workflow | scenario | Deviation accepted | `npx vitest run tests/archive/archive.test.ts -t "an accepted deviation is in the event and the archived review"` | passed | yes | baseline | - |
| governed-workflow | criterion | Every review is kept | Two reviews | passed | yes |  |  |
| governed-workflow | scenario | Two reviews | `npx vitest run tests/archive/archive.test.ts tests/fidelity/review.test.ts -t "both revisions are archived after a reopen\|keeps the first intent\|a revision snapshot"` | passed | yes | baseline | - |
| governed-workflow | criterion | Archive checks before it writes | Missing archive approval or review, Stale base, An intent that does not validate, A place that cannot be written | passed | yes |  |  |
| governed-workflow | scenario | Missing archive approval or review | `npx vitest run tests/archive/archive.test.ts -t "refused without a current\|refused with no review"` | passed | yes | baseline | - |
| governed-workflow | scenario | Stale base | `npx vitest run tests/archive/archive.test.ts -t "refused when the canonical base changed after archive approval\|a delta is refused when the canonical base changed"` | passed | yes | baseline | - |
| governed-workflow | scenario | An intent that does not validate | `npx vitest run tests/archive/archive.test.ts -t "refused when an intent does not validate at the risk it would be stored with\|a merged intent that does not validate at its stored risk is refused"` | passed | yes | baseline | - |
| governed-workflow | scenario | A place that cannot be written | `npx vitest run tests/archive/archive.test.ts -t "a folder in the way of one capability refuses the whole archive\|a dangling link at a publish target refuses\|are both refused in one run"` | passed | yes | baseline | - |
| governed-workflow | criterion | Archive publishes once and the ledger keeps its history | A new capability, Archive run twice, Replacing one capability and adding another, The first change's row, What an event holds | passed | yes |  |  |
| governed-workflow | scenario | A new capability | `npx vitest run tests/archive/archive.test.ts -t "a new capability is published with its risk, history and one ledger event"` | passed | yes | baseline | - |
| governed-workflow | scenario | Archive run twice | `npx vitest run tests/archive/archive.test.ts -t "archiving again exits 0 and writes nothing"` | passed | yes | baseline | - |
| governed-workflow | scenario | Replacing one capability and adding another | `npx vitest run tests/archive/archive.test.ts -t "replacing one capability and adding another\|one change with a delta for one capability and a complete file for another"` | passed | yes | baseline | - |
| governed-workflow | scenario | The first change's row | `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts -t "existing ledger lines are untouched and a legacy row\|first ledger line is read as a legacy row\|appending leaves earlier bytes unchanged"` | passed | yes | baseline | - |
| governed-workflow | scenario | What an event holds | `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts -t "low risk without scenarios archives unscored\|events have a fixed key order and keep nulls\|the ledger holds no reviewer names"` | passed | yes | baseline | - |
| governed-workflow | constraint | Plain files and existing dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed | yes | baseline | - |
| governed-workflow | constraint | No approval bypass in the product | Approval is asked of a person | passed |  |  |  |
| governed-workflow | constraint | The approved text is what is merged | Upstream changes close downstream gates | passed | yes |  |  |
| governed-workflow | constraint | Not safe against interruption or concurrent use | `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | passed | yes | baseline | - |
| governed-workflow | constraint | Risk is declared, not derived | `npx vitest run tests/own-intents.test.ts -t "declared risk: a change keeps the risk of its"` | passed | yes | baseline | - |
| governed-workflow | constraint | Every step is a person's approval | Gates open only on current approvals | passed | yes |  |  |
| governed-workflow | constraint | Existing records stay valid | `npx vitest run tests/self.test.ts tests/change/load.test.ts -t "is still current\|are byte-identical to before\|a review record with a seq still loads\|bootstrap approvals without a digest are ignored"` | passed | yes | baseline | - |
| governed-workflow | constraint | Git is optional | The name is offered and answers are checked | passed | yes |  |  |
| governed-workflow | constraint | Runtime | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | yes | baseline | - |
| governed-workflow | constraint | Applies to changes without flow 2 | `npx vitest run tests/commands/verify.test.ts tests/commands/accept.test.ts -t "an old-flow change"`, `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a change without flow: 2 archives as before"`, `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed | yes | baseline | - |
| governed-workflow | assumption | Existing tests, declared as baselines |  |  | yes |  |  |
| governed-workflow | assumption | Scenarios that no longer hold |  |  | yes |  |  |
| intent-first-workflow | outcome | An intent holds outcomes, not scenarios | An intent holds outcomes and is checked at its risk | passed | yes |  |  |
| intent-first-workflow | outcome | Intent requirements scale with risk | An intent holds outcomes and is checked at its risk | passed | yes |  |  |
| intent-first-workflow | outcome | A spec is checked against its intent | A spec is checked against its intent | passed | yes |  |  |
| intent-first-workflow | outcome | Deltas work for intents and specs | Deltas work for intents and specs | passed | yes |  |  |
| intent-first-workflow | outcome | Old-format capabilities are replaced whole | Deltas work for intents and specs | passed | yes |  |  |
| intent-first-workflow | outcome | One approval covers the intent | One approval covers the intent | passed | yes |  |  |
| intent-first-workflow | outcome | The approval is tied to the canonical intent | One approval covers the intent | passed | yes |  |  |
| intent-first-workflow | outcome | Approval is a person's act in every new command | The owner's commands need a person | passed | yes |  |  |
| intent-first-workflow | outcome | The approval prompt says what follows | The owner's commands need a person | passed | yes |  |  |
| intent-first-workflow | outcome | Verify runs every check once | Verify runs every check once | passed | yes |  |  |
| intent-first-workflow | outcome | An invalid spec runs nothing | Verify runs every check once | passed | yes |  |  |
| intent-first-workflow | outcome | A check has a time limit | Verify runs every check once | passed | yes |  |  |
| intent-first-workflow | outcome | Project-wide verify shows drift | Project-wide verify shows drift | passed | yes |  |  |
| intent-first-workflow | outcome | A high-risk result is accepted when there is something to decide | A result is accepted when there is something to decide | passed | yes |  |  |
| intent-first-workflow | outcome | Archive publishes only verified work | Archive publishes only verified work | passed | yes |  |  |
| intent-first-workflow | outcome | The ledger records what the agent did | The ledger records the work and the verdict | passed | yes |  |  |
| intent-first-workflow | outcome | A person records a verdict afterwards | The ledger records the work and the verdict | passed | yes |  |  |
| intent-first-workflow | outcome | A change can name what it corrects | A change can name what it corrects | passed | yes |  |  |
| intent-first-workflow | outcome | The ledger can be read as a result | The ledger records the work and the verdict | passed | yes |  |  |
| intent-first-workflow | outcome | New changes are intent-driven | New changes are intent-driven and earlier ones unaffected | passed | yes |  |  |
| intent-first-workflow | outcome | Changes of the earlier workflow are unaffected | New changes are intent-driven and earlier ones unaffected | passed | yes |  |  |
| intent-first-workflow | outcome | The walkthrough shows a person changing the outcome | The walkthrough is replayed | passed | yes |  |  |
| intent-first-workflow | criterion | An intent holds outcomes and is checked at its risk | A scenario in an intent, Standard without an outcome, Low risk, High risk, Without a risk policy | passed | yes |  |  |
| intent-first-workflow | scenario | A scenario in an intent | `npx vitest run tests/intent/intent-file.test.ts tests/commands/validate.test.ts -t "scenario-in-intent\|lower-case given/when/then and prose are not scenarios\|flow 2: a scenario in the intent is an error on its line"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Standard without an outcome | `npx vitest run tests/intent/intent-file.test.ts -t "no-outcome at standard and high\|standard without Domain Context is missing-element\|standard does not require Constraints"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Low risk | `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|no-outcome-or-constraint at low\|low does not require Domain Context or Outcomes"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | High risk | `npx vitest run tests/intent/intent-file.test.ts -t "high requires all six\|high with an empty Out of Scope is empty-element"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Without a risk policy | `npx vitest run tests/commands/validate-risk-policy.test.ts tests/risk-policy.test.ts -t "required sections: without a risk map the issues are today\|reading the policy: no risk map gives today"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | A spec is checked against its intent | An outcome nobody serves, A criterion that serves nothing the intent has, A scenario declared unchecked, A constraint nothing covers | passed | yes |  |  |
| intent-first-workflow | scenario | An outcome nobody serves | `npx vitest run tests/intent/spec-file.test.ts -t "outcome-not-served at standard and high\|at low an unserved outcome is not an error"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A criterion that serves nothing the intent has | `npx vitest run tests/intent/spec-file.test.ts -t "criterion-without-serves\|unknown-serves\|served names match outcomes and constraints"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A scenario declared unchecked | `npx vitest run tests/intent/spec-file.test.ts -t "scenario-check-none, at the check line\|scenario-without-check\|criterion-without-scenario"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A constraint nothing covers | `npx vitest run tests/intent/spec-file.test.ts -t "constraint-not-covered\|a constraint served by a criterion needs no constraint check\|a constraint check of none .reason. is accepted"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | Deltas work for intents and specs | A spec delta adds a criterion, An intent delta, A delta that does not fit, A delta against an old-format intent, The old format is a warning | passed | yes |  |  |
| intent-first-workflow | scenario | A spec delta adds a criterion | `npx vitest run tests/intent/section-delta.test.ts -t "adds a criterion with its scenarios after the last criterion\|adds, modifies and removes a criterion with scenarios"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | An intent delta | `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|replaces the prose section"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A delta that does not fit | `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "checking delta-item\|flow 2: delta issues are reported against the delta with their line"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A delta against an old-format intent | `npx vitest run tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a delta against an old-format c\|an old-format capability needs a complete\|complete new files over an old-format capability are fine\|a complete intent may replace an old-format canonical intent"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | The old format is a warning | `npx vitest run tests/commands/validate.test.ts -t "with one old-format warning"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | One approval covers the intent | The spec is edited after approval, The intent is edited after approval, What the approval covers, Another change is archived first, An unrelated archive, Approving something other than the intent | passed | yes |  |  |
| intent-first-workflow | scenario | The spec is edited after approval | `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md\|of an approved flow 2 change passes"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | The intent is edited after approval | `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing\|flow 2: the intent gate, closed and open"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | What the approval covers | `npx vitest run tests/change/hashes.test.ts -t "changes approval\|does not change approval\|editing implementer or performers changes no hash"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Another change is archived first | `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent\|a named item altered by another archive closes the gate"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | An unrelated archive | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Approving something other than the intent | `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | The owner's commands need a person | Piped input, A low change on a high capability, Nothing records one by another way | passed | yes |  |  |
| intent-first-workflow | scenario | Piped input | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|^without a terminal: exit 2\|the CLI registers accept and refuses input\|piped input through the binary: exit 2"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A low change on a high capability | `npx vitest run tests/commands/approve.test.ts -t "flow 2: a low change on a high capability shows the effective risk\|the prompt says what is asked next"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Nothing records one by another way | `npx vitest run tests/public-interfaces.test.ts tests/invariants/labelled.test.ts tests/commands/approve.test.ts -t "no recording function is exported or reachable\|no file records an approval, a decision or a review itself\|the published package contains no test helpers"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | Verify runs every check once | All checks pass, A shared command, Nothing was checked, A regression in an untouched criterion, A malformed check, A command that never ends, The time limit is a setting | passed | yes |  |  |
| intent-first-workflow | scenario | All checks pass | `npx vitest run tests/commands/verify.test.ts -t "all checks pass: exit 0"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A shared command | `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "one command named by three scenarios runs once\|runChecks runs each distinct command once"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Nothing was checked | `npx vitest run tests/commands/verify.test.ts -t "a spec whose only check is none: no check ran, exit 1"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A regression in an untouched criterion | `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec\|one failing check: exit 1"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A malformed check | `npx vitest run tests/commands/verify.test.ts tests/archive/verified.test.ts -t "a validation error runs nothing and writes nothing\|a capability with an intent and no spec is refused\|an intent without a spec is refused before anything runs"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A command that never ends | `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "a timed-out check fails the run\|shellRunner: pass, fail, timeout\|a check stopped at the time limit leaves no process running"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | The time limit is a setting | `npx vitest run tests/commands/verify.test.ts -t "verify.timeout_seconds sets the limit"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | Project-wide verify shows drift | A canonical check fails, Work in progress, Nothing to check, nothing written | passed | yes |  |  |
| intent-first-workflow | scenario | A canonical check fails | `npx vitest run tests/commands/verify.test.ts -t "project: a failing canonical check fails it\|project: canonical checks pass"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Work in progress | `npx vitest run tests/commands/verify.test.ts -t "project: a failure in a capability an approved flow-2 change touches is pending\|project: with that change unapproved"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Nothing to check, nothing written | `npx vitest run tests/commands/verify.test.ts -t "project: nothing to verify exits 0\|project: nothing is written"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | A result is accepted when there is something to decide | Something is unchecked, Every row is checked, The result was sent back, The spec changes after the acceptance, Below high risk, Without a risk policy | passed | yes |  |  |
| intent-first-workflow | scenario | Something is unchecked | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: a low change on a capability stored high\|accept: open after accept\|high with an unchecked row and no decision is refused\|a high change with an unchecked row archives with its review"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Every row is checked | `npx vitest run tests/change/gates.test.ts tests/commands/status.test.ts -t "accept: not asked at high risk when every row is checked\|flow 2, high with every row checked: no acceptance is asked"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | The result was sent back | `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: closed after fix, also when every row is checked\|fix, then refused until a newer run"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | The spec changes after the acceptance | `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: stale after editing the spec, when a row is unchecked\|a decision stays current after another verify run\|a decision goes stale after an edit"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Below high risk | `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: not asked below high risk\|below high effective risk no acceptance is asked"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Without a risk policy | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance: without a risk map the rule is today"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | Archive publishes only verified work | A verified change, A check fails at archive time, A gate is closed, A run of the same state, Files change while the checks run, A spec-only change | passed | yes |  |  |
| intent-first-workflow | scenario | A verified change | `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published, folder moved, one v 3 line\|a second archive is a no-op"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A check fails at archive time | `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a check failing at archive time: exit 1\|a failed latest run is not published on"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A gate is closed | `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|an edit to the intent after approval is refused\|high with an unchecked row and no decision is refused before anything runs"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A run of the same state | `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed\|since the run"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Files change while the checks run | `npx vitest run tests/archive/verified.test.ts -t "a spec edited while the checks run is refused\|edited while the checks run is refused"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A spec-only change | `npx vitest run tests/commands/verify.test.ts tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a change that only changes the spec of an existing capability still verifies\|a spec-only change takes the canonical intent\|flow 2: a spec-only change checks the inherited intent"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | The ledger records the work and the verdict | A standard change, What a change added, A verdict, A change that is still open, Mixed ledger, A name in the record, Records of before | passed | yes |  |  |
| intent-first-workflow | scenario | A standard change | `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts -t "a failed earlier run is counted\|v 3 archive and verdict lines have the fixed key order\|a high-risk archive line keeps its review and corrects"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | What a change added | `npx vitest run tests/verify/report.test.ts -t "countChanged counts only added and modified items"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A verdict | `npx vitest run tests/commands/verdict.test.ts tests/commands/ledger.test.ts -t "the verdict is picked from three numbered choices\|a later verdict is appended and wins\|the latest verdict for an ID wins"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A change that is still open | `npx vitest run tests/commands/verdict.test.ts -t "an open change: exit 1, nothing written\|an ID that was never archived"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Mixed ledger | `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts -t "mixed ledger: both listed\|summarise: a v 2 row keeps its overall\|summarise: legacy and unknown lines\|verdict and unknown lines among archive lines"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | A name in the record | `npx vitest run tests/archive/verified.test.ts tests/verdict-evidence.test.ts -t "a performer named as a person is refused\|an implementer with a name after the agent name is refused\|nobody is named"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Records of before | `npx vitest run tests/commands/validate.test.ts tests/commands/verify.test.ts tests/change/answers.test.ts tests/commands/verdict.test.ts -t "an old-format canonical intent is validated as before\|project: old-format and spec-less capabilities are skipped\|an earlier accept-deviation opens the accept gate\|a v 2 archived change can be given a verdict"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | A change can name what it corrects | Correcting an archived change, An ID that is not archived | passed | yes |  |  |
| intent-first-workflow | scenario | Correcting an archived change | `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts tests/commands/ledger.test.ts -t "an archived change is written as corrects\|corrects naming an archived change is written to the line\|a corrected row names what corrected it"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | An ID that is not archived | `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts -t "is refused with exit 1 and nothing written\|corrects naming a change that is not archived is refused\|a verdict line alone does not make a change archived"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | New changes are intent-driven and earlier ones unaffected | A new change, Status after approval, An approval recorded before this capability, The earlier workflow end to end | passed | yes |  |  |
| intent-first-workflow | scenario | A new change | `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk\|a new capability gets an intent template\|intent describes outcomes and Out of Scope\|spec --json has a template with CHECK"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | Status after approval | `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | An approval recorded before this capability | `npx vitest run tests/change/load.test.ts tests/self.test.ts -t "the step digests of a change without flow: 2 are byte-identical to before\|is still current"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | The earlier workflow end to end | `npx vitest run tests/archive/verified.test.ts tests/fidelity/review.test.ts -t "a change without flow: 2 archives as before and runs no check\|plan approval, an accepting review and the archive approval are enough to archive"` | passed | yes | baseline | - |
| intent-first-workflow | criterion | The walkthrough is replayed | Finished walkthrough, What a person is asked | passed | yes |  |  |
| intent-first-workflow | scenario | Finished walkthrough | `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change"` | passed | yes | baseline | - |
| intent-first-workflow | scenario | What a person is asked | `npx vitest run tests/walkthrough.test.ts -t "the README asks the person for an approval per change\|the README walks from new to ledger"` | passed | yes | baseline | - |
| intent-first-workflow | constraint | The spec is never approved | One approval covers the intent | passed | yes |  |  |
| intent-first-workflow | constraint | No person's act without a terminal | The owner's commands need a person | passed | yes |  |  |
| intent-first-workflow | constraint | Nobody is named in the ledger | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | constraint | Plain files and existing dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed | yes | baseline | - |
| intent-first-workflow | constraint | Commands run as the user | `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail\|through the built binary, with the real runner"`, `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"` | passed | yes | baseline | - |
| intent-first-workflow | constraint | The earlier workflow stays until it is removed | New changes are intent-driven and earlier ones unaffected | passed | yes |  |  |
| intent-first-workflow | constraint | Old records stay readable | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | constraint | Example data stays separate | The walkthrough is replayed | passed | yes |  |  |
| intent-first-workflow | assumption | Existing tests, declared as baselines |  |  | yes |  |  |
| intent-format | outcome | Six elements recognised | Old-format files are parsed into elements and items | passed | yes |  |  |
| intent-format | outcome | Itemised criteria and constraints | Old-format files are parsed into elements and items | passed | yes |  |  |
| intent-format | outcome | Code blocks ignored | Old-format files are parsed into elements and items | passed | yes |  |  |
| intent-format | outcome | Requirements scale with risk | Requirements follow the risk class | passed | yes |  |  |
| intent-format | outcome | Canonical capabilities keep their validation risk | A capability is checked at its own risk | passed | yes |  |  |
| intent-format | outcome | Stored risk never falls | A capability is checked at its own risk | passed | yes |  |  |
| intent-format | outcome | Deltas describe item-level changes | Old-format deltas are read | passed | yes |  |  |
| intent-format | outcome | A delta is applied to the canonical intent | Old-format deltas are applied as text | passed | yes |  |  |
| intent-format | outcome | Deltas that do not fit are reported | Deltas that do not fit are reported | passed | yes |  |  |
| intent-format | outcome | The merged intent is what is validated | Deltas that do not fit are reported | passed | yes |  |  |
| intent-format | outcome | Criteria are testable | Requirements follow the risk class | passed | yes |  |  |
| intent-format | outcome | Structural mistakes reported | Structural mistakes are errors | passed | yes |  |  |
| intent-format | outcome | Machine-readable results | Results are readable by tools | passed | yes |  |  |
| intent-format | outcome | Self-validation | The repository checks itself | passed | yes |  |  |
| intent-format | criterion | Old-format files are parsed into elements and items | Windows line endings and lower-case heading, A criterion with two scenarios, An example inside a fence, Empty or misplaced text | passed | yes |  |  |
| intent-format | scenario | Windows line endings and lower-case heading | `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated\|title and six elements"` | passed | yes | baseline | - |
| intent-format | scenario | A criterion with two scenarios | `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios\|constraints are itemised"` | passed | yes | baseline | - |
| intent-format | scenario | An example inside a fence | `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored\|a fence line with an info string does not close\|a fence closes only with the same character\|up to three spaces of indent"` | passed | yes | baseline | - |
| intent-format | scenario | Empty or misplaced text | `npx vitest run tests/intent/parse.test.ts -t "empty input\|a criterion outside Success Criteria is not an item"` | passed | yes | baseline | - |
| intent-format | criterion | Requirements follow the risk class | Two elements at low risk, The same file at standard risk, All six at high risk, A criterion without a scenario | passed | yes |  |  |
| intent-format | scenario | Two elements at low risk | `npx vitest run tests/intent/validate.test.ts -t "low risk needs only Intent and Constraints\|criterion without scenario is fine at low"` | passed | yes | baseline | - |
| intent-format | scenario | The same file at standard risk | `npx vitest run tests/intent/validate.test.ts -t "required elements by risk"` | passed | yes | baseline | - |
| intent-format | scenario | All six at high risk | `npx vitest run tests/intent/validate.test.ts -t "high risk requires Ethical Considerations\|complete fixture is clean at high"` | passed | yes | baseline | - |
| intent-format | scenario | A criterion without a scenario | `npx vitest run tests/intent/validate.test.ts -t "criterion without scenario at standard\|scenario without WHEN and THEN\|scenario keywords are case-insensitive"` | passed | yes | baseline | - |
| intent-format | criterion | A capability is checked at its own risk | A low-risk capability in a standard-default project, A capability without stored risk, Stored risk that is not a risk class, The risk option, A low-risk edit to a standard capability | passed | yes |  |  |
| intent-format | scenario | A low-risk capability in a standard-default project | `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"` | passed | yes | baseline | - |
| intent-format | scenario | A capability without stored risk | `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default\|default risk comes from config.yaml"` | passed | yes | baseline | - |
| intent-format | scenario | Stored risk that is not a risk class | `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"` | passed | yes | baseline | - |
| intent-format | scenario | The risk option | `npx vitest run tests/commands/validate.test.ts -t "risk overrides\|invalid --risk exits 2\|risk comes from change.yaml"` | passed | yes | baseline | - |
| intent-format | scenario | A low-risk edit to a standard capability | `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls\|a replaced capability with no stored risk keeps at least the project default\|storedRisk never falls"` | passed | yes | baseline | - |
| intent-format | criterion | Old-format deltas are read | One criterion added, one modified, A removal | passed | yes |  |  |
| intent-format | scenario | One criterion added, one modified | `npx vitest run tests/intent/delta.test.ts -t "one criterion added and one modified come back under their operations\|every operation is parsed with its items\|scenarios stay with the criterion"` | passed | yes | baseline | - |
| intent-format | scenario | A removal | `npx vitest run tests/intent/delta.test.ts -t "a removal keeps its name and reason"` | passed | yes | baseline | - |
| intent-format | criterion | Old-format deltas are applied as text | Modify one criterion, Add and remove, Replace a prose element, Bytes that are kept, A delta that does not fit | passed | yes |  |  |
| intent-format | scenario | Modify one criterion | `npx vitest run tests/intent/delta-apply.test.ts -t "modifies the second criterion and leaves the others byte-identical"` | passed | yes | baseline | - |
| intent-format | scenario | Add and remove | `npx vitest run tests/intent/delta-apply.test.ts -t "adds a criterion after the last one\|removes a criterion without leaving\|adds, modifies and removes a constraint\|several operations in one delta"` | passed | yes | baseline | - |
| intent-format | scenario | Replace a prose element | `npx vitest run tests/intent/delta-apply.test.ts -t "and keeps its heading"` | passed | yes | baseline | - |
| intent-format | scenario | Bytes that are kept | `npx vitest run tests/intent/delta-apply.test.ts -t "CRLF canonical with an LF delta\|replacing the last line of a file without a final newline\|an item followed by a fenced block\|removing the last two items"` | passed | yes | baseline | - |
| intent-format | scenario | A delta that does not fit | `npx vitest run tests/intent/delta-apply.test.ts -t "a delta that does not fit leaves the canonical text unchanged"` | passed | yes | baseline | - |
| intent-format | criterion | Deltas that do not fit are reported | Modifying something that is not there, Each other way a delta does not fit, Delta for a new capability, Both files in one folder, A delta that removes the only constraint, The risk of the merged intent | passed | yes |  |  |
| intent-format | scenario | Modifying something that is not there | `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing\|delta issues are reported against the delta file"` | passed | yes | baseline | - |
| intent-format | scenario | Each other way a delta does not fit | `npx vitest run tests/intent/delta.test.ts -t "delta-item-exists\|delta-removal-without-reason\|delta-unknown-operation\|delta-replace-not-allowed"` | passed | yes | baseline | - |
| intent-format | scenario | Delta for a new capability | `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability\|a delta for a capability that does not exist is reported"` | passed | yes | baseline | - |
| intent-format | scenario | Both files in one folder | `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "intent-and-delta: a capability folder\|intent.md and delta.md together are reported"` | passed | yes | baseline | - |
| intent-format | scenario | A delta that removes the only constraint | `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only constraint is reported for the merged intent"` | passed | yes | baseline | - |
| intent-format | scenario | The risk of the merged intent | `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"` | passed | yes | baseline | - |
| intent-format | criterion | Structural mistakes are errors | A scenario with three hashes, An unfilled template, Duplicates and a missing title | passed | yes |  |  |
| intent-format | scenario | A scenario with three hashes | `npx vitest run tests/intent/validate.test.ts -t "three-hash scenario is an error, not silence"` | passed | yes | baseline | - |
| intent-format | scenario | An unfilled template | `npx vitest run tests/intent/validate.test.ts -t "whitespace-only element is empty\|comment-only element is empty"` | passed | yes | baseline | - |
| intent-format | scenario | Duplicates and a missing title | `npx vitest run tests/intent/validate.test.ts -t "duplicate element\|duplicate constraint names, ignoring case\|duplicate criterion names\|missing title"` | passed | yes | baseline | - |
| intent-format | criterion | Results are readable by tools | Run outside a project, Warnings only, Errors, The JSON document | passed | yes |  |  |
| intent-format | scenario | Run outside a project | `npx vitest run tests/commands/validate.test.ts -t "outside a project exits 2\|unreadable config exits 2 without a stack trace\|missing path exits 2"` | passed | yes | baseline | - |
| intent-format | scenario | Warnings only | `npx vitest run tests/commands/validate.test.ts -t "warnings alone exit 0\|clean project exits 0"` | passed | yes | baseline | - |
| intent-format | scenario | Errors | `npx vitest run tests/commands/validate.test.ts -t "errors exit 1 and name the file\|issue lines carry path, line, level and code"` | passed | yes | baseline | - |
| intent-format | scenario | The JSON document | `npx vitest run tests/commands/validate.test.ts -t "json shape is stable and files are sorted"` | passed | yes | baseline | - |
| intent-format | criterion | The repository checks itself | The repository checks itself | passed | yes |  |  |
| intent-format | scenario | The repository checks itself | `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | yes | baseline | - |
| intent-format | constraint | Pure core | `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"` | passed | yes | baseline | - |
| intent-format | constraint | No Markdown library | `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module\|runtime dependencies are commander and yaml"` | passed | yes | baseline | - |
| intent-format | constraint | Complete files remain valid | `npx vitest run tests/commands/validate.test.ts tests/change/merged.test.ts tests/archive/archive.test.ts -t "without flow: 2 validates exactly as before\|a complete file is merged as it is\|one change with a delta for one capability and a complete file for another"` | passed | yes | baseline | - |
| intent-format | constraint | Applying is text surgery, not regeneration | Old-format deltas are applied as text | passed |  |  |  |
| intent-format | constraint | The old format only | `npx vitest run tests/commands/validate.test.ts tests/intent/intent-file.test.ts -t "old flow: a new-format intent or a spec is the wrong format\|an old-format intent in the change is the wrong format\|true for the old-format fixture"` | passed | yes | baseline | - |
| intent-format | constraint | One line on failure | `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | yes | baseline | - |
| intent-format | assumption | Existing tests, declared as baselines |  |  | yes |  |  |
| openintend | outcome | Intent lives in the repository | Intent and spec live in the repository | passed | yes |  |  |
| openintend | outcome | Every change follows one workflow | Every change follows one workflow | passed | yes |  |  |
| openintend | outcome | A person's decisions are enforced by gates | A person's decisions are enforced by gates | passed | yes |  |  |
| openintend | outcome | Every archived change is checked and recorded | Every archived change is checked and recorded | passed | yes |  |  |
| openintend | outcome | What is asked scales with risk | What is asked scales with risk | passed | yes |  |  |
| openintend | outcome | The tool is built with itself | The tool is built with itself | passed | yes |  |  |
| openintend | criterion | Intent and spec live in the repository | A capability is described | passed | yes |  |  |
| openintend | scenario | A capability is described | `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed | yes | baseline | - |
| openintend | criterion | Every change follows one workflow | A change from start to finish, A change is archived, A delta is merged | passed | yes |  |  |
| openintend | scenario | A change from start to finish | `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed | yes | baseline | - |
| openintend | scenario | A change is archived | `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed | yes | baseline | - |
| openintend | scenario | A delta is merged | `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed | yes | baseline | - |
| openintend | criterion | A person's decisions are enforced by gates | Approval is missing, Edited after approval, Something no check shows, An agent tries to decide, Any order of steps | passed | yes |  |  |
| openintend | scenario | Approval is missing | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed | yes | baseline | - |
| openintend | scenario | Edited after approval | `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed | yes | baseline | - |
| openintend | scenario | Something no check shows | `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed | yes | baseline | - |
| openintend | scenario | An agent tries to decide | `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed | yes | baseline | - |
| openintend | scenario | Any order of steps | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed | yes | baseline | - |
| openintend | criterion | Every archived change is checked and recorded | Archive of failing work, Archive refused before its checks, One line per archived change, A human and an agent, A command that cannot run, A write that is interrupted | passed | yes |  |  |
| openintend | scenario | Archive of failing work | `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed | yes | baseline | - |
| openintend | scenario | Archive refused before its checks | `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed | yes | baseline | - |
| openintend | scenario | One line per archived change | `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed | yes | baseline | - |
| openintend | scenario | A human and an agent | `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed | yes | baseline | - |
| openintend | scenario | A command that cannot run | `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | yes | baseline | - |
| openintend | scenario | A write that is interrupted | `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed | yes | baseline | - |
| openintend | criterion | What is asked scales with risk | A low-risk change, Who accepts | passed | yes |  |  |
| openintend | scenario | A low-risk change | `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed | yes | baseline | - |
| openintend | scenario | Who accepts | `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed | yes | baseline | - |
| openintend | criterion | The tool is built with itself | The repository checks itself, Every capability came through a change, A step done by hand is listed | passed | yes |  |  |
| openintend | scenario | The repository checks itself | `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed | yes | baseline | - |
| openintend | scenario | Every capability came through a change | `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed | yes | baseline | - |
| openintend | scenario | A step done by hand is listed | `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed | yes | baseline | - |
| openintend | constraint | No OpenSpec dependency | `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed | yes | baseline | - |
| openintend | constraint | Platform | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | yes | baseline | - |
| openintend | constraint | Minimal dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed | yes | baseline | - |
| openintend | constraint | Plain files only | `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"`, `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote, without gh"` | passed | yes | baseline | - |
| openintend | constraint | Agent-drivable | `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed | yes | baseline | - |
| openintend | constraint | Failures are clear and leave nothing half-written | Every archived change is checked and recorded | passed | yes |  |  |
| openintend | assumption | Existing tests, declared as baselines |  |  | yes |  |  |
| openintend | assumption | Building with the tool is shown by its traces |  |  | yes |  |  |

## Baselines

- change-authoring / scenario / A new capability: the commands have worked this way since `intent-first`
- change-authoring / scenario / An existing capability: the commands have worked this way since `intent-first`
- change-authoring / scenario / Risk and implementer: the commands have worked this way since `intent-first`
- change-authoring / scenario / The same capability twice, and a nested one: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Filled in and valid: the commands have worked this way since `intent-first`
- change-authoring / scenario / The ID was archived before: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / The ID is open: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Names that are not valid: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Validating straight after `new`: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / A project's own template: a project template has been validated this way since `project-guidance`
- change-authoring / scenario / From approval to archive: the commands have worked this way since `intent-first`
- change-authoring / scenario / The owner's decisions: the decision prompts have worked this way since `decision-prompts`
- change-authoring / scenario / The intent does not validate: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / A change of the earlier workflow: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Never the wrong hands: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / An archived ID: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Two open changes: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / No open change: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / One that cannot be read: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Asking about a delta: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Every artefact: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / No copies in the project: the guidance has been part of the CLI since `deltas-and-authoring`
- change-authoring / scenario / A capability: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / A scenario under the wrong criterion: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Outline of a change with a delta: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / One name for two things: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Status as JSON: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Instructions and outlines as JSON: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / An unknown artefact: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Outside a project, or a name that is not there: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / constraint / Read or scaffold only: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / constraint / Plain files and existing dependencies: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / constraint / Runtime: the behaviour is older than this change, which only adds the test that shows it
- governed-workflow / scenario / Unapproved draft: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Approved: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Edited after approval: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / A step without a person's approval: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Intent revised after everything was approved: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Each input closes its own step and the later ones: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Risk raised: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / A task is completed: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / A delta edited after approval: deltas have worked this way since `deltas-and-authoring`
- governed-workflow / scenario / What is merged: deltas have worked this way since `deltas-and-authoring`
- governed-workflow / scenario / No terminal: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Confirmation given or declined: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Input ends early: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Approving the archive of a high-risk change on its own: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / The published package: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / An approval not made by the CLI: the hook has refused these since `process-hooks`
- governed-workflow / scenario / A new change: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / The plan is declined: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Only the design changed: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / The plan is approved and the work accepted: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Nothing to approve: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / One step by name: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Approving out of order: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Git name present: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / A different name typed: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / No name to offer: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Corrected on the second try: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Three invalid answers: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Report for a change with scenarios: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / A delta that modifies one criterion: deltas have worked this way since `deltas-and-authoring`
- governed-workflow / scenario / A complete file that changes one constraint: deltas have worked this way since `deltas-and-authoring`
- governed-workflow / scenario / No scenarios: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Intent gains a criterion: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / No terminal: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / One decision and no score: the decision prompts have worked this way since `decision-prompts`
- governed-workflow / scenario / No implementation reference: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Rows that are not met: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Input ends during the review: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Accepted: the decision prompts have worked this way since `decision-prompts`
- governed-workflow / scenario / Not accepted: the decision prompts have worked this way since `decision-prompts`
- governed-workflow / scenario / Report edited after the review: the approval prompts have worked this way since `streamlined-approval`
- governed-workflow / scenario / Passing tests miss the goal: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Archive after a decision that does not accept: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Implementation fixed: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / A decision without its reason: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Accept with a row that is not met: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Deviation accepted: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Two reviews: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Missing archive approval or review: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Stale base: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / An intent that does not validate: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / A place that cannot be written: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / A new capability: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Archive run twice: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / Replacing one capability and adding another: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / The first change's row: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / scenario / What an event holds: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / constraint / Plain files and existing dependencies: the earlier workflow has worked this way since `governed-walkthrough`
- governed-workflow / constraint / Not safe against interruption or concurrent use: the behaviour is older than this change, which only adds the test that shows it
- governed-workflow / constraint / Risk is declared, not derived: the behaviour is older than this change, which only adds the test that shows it
- governed-workflow / constraint / Existing records stay valid: earlier records have stayed readable since `streamlined-approval`
- governed-workflow / constraint / Runtime: the behaviour is older than this change, which only adds the test that shows it
- governed-workflow / constraint / Applies to changes without flow 2: the two workflows have been told apart this way since `intent-first`
- intent-first-workflow / scenario / A scenario in an intent: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Standard without an outcome: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Low risk: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / High risk: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Without a risk policy: the defaults have been these since `intent-first`, and a setting since `risk-policy`
- intent-first-workflow / scenario / An outcome nobody serves: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A criterion that serves nothing the intent has: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A scenario declared unchecked: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A constraint nothing covers: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A spec delta adds a criterion: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / An intent delta: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A delta that does not fit: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A delta against an old-format intent: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / The old format is a warning: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / The spec is edited after approval: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / The intent is edited after approval: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / What the approval covers: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Another change is archived first: the binding has been by item since `close-in-one-pr`
- intent-first-workflow / scenario / An unrelated archive: the binding has been by item since `close-in-one-pr`
- intent-first-workflow / scenario / Approving something other than the intent: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Piped input: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A low change on a high capability: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Nothing records one by another way: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / All checks pass: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A shared command: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Nothing was checked: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A regression in an untouched criterion: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A malformed check: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A command that never ends: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / The time limit is a setting: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A canonical check fails: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Work in progress: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Nothing to check, nothing written: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Something is unchecked: the decision prompts have worked this way since `decision-prompts`
- intent-first-workflow / scenario / Every row is checked: the decision prompts have worked this way since `decision-prompts`
- intent-first-workflow / scenario / The result was sent back: the decision prompts have worked this way since `decision-prompts`
- intent-first-workflow / scenario / The spec changes after the acceptance: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Below high risk: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Without a risk policy: the default has been this since `decision-prompts`, and a setting since `risk-policy`
- intent-first-workflow / scenario / A verified change: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A check fails at archive time: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A gate is closed: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A run of the same state: a run has been reused this way since `reuse-verify-run`
- intent-first-workflow / scenario / Files change while the checks run: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A spec-only change: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A standard change: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / What a change added: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A verdict: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A change that is still open: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Mixed ledger: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A name in the record: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Records of before: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Correcting an archived change: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / An ID that is not archived: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / A new change: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Status after approval: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / An approval recorded before this capability: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / The earlier workflow end to end: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Finished walkthrough: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / What a person is asked: the commands have worked this way since `intent-first`
- intent-first-workflow / constraint / Plain files and existing dependencies: the commands have worked this way since `intent-first`
- intent-first-workflow / constraint / Commands run as the user: the commands have worked this way since `intent-first`
- intent-format / scenario / Windows line endings and lower-case heading: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / A criterion with two scenarios: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / An example inside a fence: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / Empty or misplaced text: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / Two elements at low risk: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / The same file at standard risk: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / All six at high risk: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / A criterion without a scenario: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / A low-risk capability in a standard-default project: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / A capability without stored risk: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / Stored risk that is not a risk class: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / The risk option: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / A low-risk edit to a standard capability: the earlier workflow has worked this way since `governed-walkthrough`
- intent-format / scenario / One criterion added, one modified: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / A removal: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / Modify one criterion: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / Add and remove: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / Replace a prose element: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / Bytes that are kept: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / A delta that does not fit: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / Modifying something that is not there: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / Each other way a delta does not fit: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / Delta for a new capability: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / Both files in one folder: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / A delta that removes the only constraint: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / The risk of the merged intent: deltas have worked this way since `deltas-and-authoring`
- intent-format / scenario / A scenario with three hashes: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / An unfilled template: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / Duplicates and a missing title: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / Run outside a project: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / Warnings only: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / Errors: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / The JSON document: the old format has been read this way since `intent-format-and-validate`
- intent-format / scenario / The repository checks itself: the old format has been read this way since `intent-format-and-validate`
- intent-format / constraint / Pure core: the behaviour is older than this change, which only adds the test that shows it
- intent-format / constraint / No Markdown library: the behaviour is older than this change, which only adds the test that shows it
- intent-format / constraint / Complete files remain valid: deltas have worked this way since `deltas-and-authoring`
- intent-format / constraint / The old format only: the two formats have been told apart this way since `intent-first`
- intent-format / constraint / One line on failure: the second line has been there since `fix-hints`; this change only adds the test that shows both
- openintend / scenario / A capability is described: the commands have worked this way since `intent-first`
- openintend / scenario / A change from start to finish: the commands have worked this way since `intent-first`
- openintend / scenario / A change is archived: the commands have worked this way since `intent-first`
- openintend / scenario / A delta is merged: the commands have worked this way since `intent-first`
- openintend / scenario / Approval is missing: the commands have worked this way since `intent-first`
- openintend / scenario / Edited after approval: the commands have worked this way since `intent-first`
- openintend / scenario / Something no check shows: the decision prompts have worked this way since `decision-prompts`
- openintend / scenario / An agent tries to decide: the hook and the guard have refused these since `process-hooks`
- openintend / scenario / Any order of steps: the generated tests have shown this since `generated-invariant-tests`
- openintend / scenario / Archive of failing work: the commands have worked this way since `intent-first`
- openintend / scenario / Archive refused before its checks: the commands have worked this way since `intent-first`
- openintend / scenario / One line per archived change: the commands have worked this way since `intent-first`
- openintend / scenario / A human and an agent: the earlier workflow has worked this way since `governed-walkthrough`
- openintend / scenario / A command that cannot run: the second line has been there since `fix-hints`; this change only adds the test that shows both
- openintend / scenario / A write that is interrupted: records have been written whole since `record-hardening`
- openintend / scenario / A low-risk change: the commands have worked this way since `intent-first`
- openintend / scenario / Who accepts: the decision prompts have worked this way since `decision-prompts`
- openintend / scenario / The repository checks itself: the repository has checked itself since its first archived change, and its ledger since `ledger-binding`
- openintend / scenario / Every capability came through a change: the behaviour is older than this change, which only adds the test that shows it
- openintend / scenario / A step done by hand is listed: the behaviour is older than this change, which only adds the test that shows it
- openintend / constraint / No OpenSpec dependency: the behaviour is older than this change, which only adds the test that shows it
- openintend / constraint / Platform: the behaviour is older than this change, which only adds the test that shows it
- openintend / constraint / Minimal dependencies: the runtime dependencies have been these two since the seed
- openintend / constraint / Plain files only: state has been in plain files since the seed, and owner steps published since `decision-prompts`
- openintend / constraint / Agent-drivable: the behaviour is older than this change, which only adds the test that shows it

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/new.test.ts -t "a new capability gets an intent template"` | passed | 0 | 1608 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "a new-format capability gets a delta template\|an old-format capability gets a complete intent"` | passed | 0 | 670 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "risk and implementer are recorded with an empty approvals list\|change.yaml has flow 2 right after risk\|defaults are the project default risk"` | passed | 0 | 658 ms | 3 |
| `npx vitest run tests/commands/new.test.ts -t "the same capability twice is created once\|a nested capability creates nested folders"` | passed | 0 | 656 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "the intent template passes validate at low\|the delta template passes validate at low"` | passed | 0 | 698 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "an ID in the ledger\|an ID with an archive folder but no ledger event\|an archive folder of a longer ID does not count"` | passed | 0 | 662 ms | 3 |
| `npx vitest run tests/commands/new.test.ts -t "an open change ID"` | passed | 0 | 616 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "is a usage error and writes nothing"` | passed | 0 | 638 ms | 16 |
| `npx vitest run tests/commands/new.test.ts -t "a new capability fails validate with empty required elements\|fails validate as delta-empty\|a high-risk new capability fails validate too"` | passed | 0 | 661 ms | 3 |
| `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive\|flow 2: human output shows the three gates"` | passed | 0 | 844 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with an unchecked row: walked through"` | passed | 0 | 849 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "an intent with validation errors: fix them first\|a delta that does not fit: fix it first\|flow 2: validation errors come first"` | passed | 0 | 704 ms | 3 |
| `npx vitest run tests/commands/status.test.ts -t "no approvals: the owner approves the plan\|plan approved, no report\|work accepted: the owner approves the archive\|intent reopened: shows the reason"` | passed | 0 | 723 ms | 4 |
| `npx vitest run tests/status.test.ts -t "s step is never reported as the implementer"` | passed | 0 | 582 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "an archived ID says when it was archived"` | passed | 0 | 607 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "the list form with two open changes, sorted by ID\|the list form with one open change\|the list form shows both flows"` | passed | 0 | 685 ms | 3 |
| `npx vitest run tests/commands/status.test.ts -t "the list form with no open changes"` | passed | 0 | 633 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "does not stop the list"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "delta names every operation and every delta issue code"` | passed | 0 | 592 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "prints its template\|the intent and delta templates are the ones\|the artefacts include spec\|instructions loop prints the contract\|elicit tells the agent"` | passed | 0 | 724 ms | 10 |
| `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders\|the built-in templates as project templates are valid"` | passed | 0 | 647 ms | 2 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a capability: its name, then an unmarked outline\|a new-format capability: outcomes, constraints, then criteria\|outcomes, constraints, then criteria with what they serve\|lists criteria with their scenarios, then constraints"` | passed | 0 | 653 ms | 4 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a misplaced scenario is shown under the criterion it sits in\|a misplaced scenario is listed under the criterion it sits in"` | passed | 0 | 622 ms | 2 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a change with a delta: markers\|a modified criterion is marked\|a flow 2 change with deltas marks what it adds\|a flow 2 change removing a constraint marks it removed\|added, modified and removed outcomes"` | passed | 0 | 649 ms | 6 |
| `npx vitest run tests/commands/show.test.ts -t "a name that is both a change and a capability shows the change"` | passed | 0 | 600 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "json has gates, review, report, progress and next\|flow 2: --json has change, risk, flow, gates\|the built binary prints status as JSON"` | passed | 0 | 810 ms | 3 |
| `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts -t "json prints the instructions object with keys in order\|--json for a capability\|--json for a change\|a new-format capability as JSON\|a flow 2 change as JSON"` | passed | 0 | 636 ms | 5 |
| `npx vitest run tests/commands/instructions.test.ts -t "an unknown artefact is a usage error that lists the artefacts"` | passed | 0 | 595 ms | 1 |
| `npx vitest run tests/commands/new.test.ts tests/commands/status.test.ts tests/commands/instructions.test.ts tests/commands/show.test.ts -t "outside a project exits 2\|outside a project is a usage error\|an unknown ID and a folder outside a project exit 2\|an unknown name is a usage error"` | passed | 0 | 746 ms | 5 |
| `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts tests/commands/status.test.ts -t "writes nothing"` | passed | 0 | 669 ms | 4 |
| `npx vitest run tests/commands/new.test.ts -t "stdout lists the created paths"` | passed | 0 | 604 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 558 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "no approval"` | passed | 0 | 618 ms | 2 |
| `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "current approval exits 0\|a recorded approval is current"` | passed | 0 | 640 ms | 2 |
| `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "stale approval exits 1\|editing an artefact makes its approval and later ones stale"` | passed | 0 | 644 ms | 2 |
| `npx vitest run tests/archive/archive.test.ts -t "refused without a current"` | passed | 0 | 824 ms | 5 |
| `npx vitest run tests/change/approvals.test.ts -t "editing intent closes every gate\|deleting an intent file makes the approval stale"` | passed | 0 | 629 ms | 2 |
| `npx vitest run tests/change/approvals.test.ts -t "each input changes its own step and every later one, and nothing earlier"` | passed | 0 | 579 ms | 1 |
| `npx vitest run tests/change/approvals.test.ts -t "raising risk closes the intent gate"` | passed | 0 | 606 ms | 1 |
| `npx vitest run tests/change/approvals.test.ts -t "progress.md does not affect any gate"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/change/approvals.test.ts -t "editing delta.md makes the intent approval stale"` | passed | 0 | 600 ms | 1 |
| `npx vitest run tests/archive/archive.test.ts -t "a delta adding a criterion archives the merged text"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "^without a terminal it exits 2 and changes nothing\|the built binary refuses piped input"` | passed | 0 | 870 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "confirms\|declines and records nothing"` | passed | 0 | 752 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "input that ends before the confirmation records nothing"` | passed | 0 | 625 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "the archive of a high-risk change needs the change ID typed\|other approvals accept y"` | passed | 0 | 730 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "the published package contains no test helpers"` | passed | 0 | 909 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts tests/claude-hook.test.ts -t "a shell command that records an approval is refused\|a shell command that records a review is refused"` | passed | 0 | 638 ms | 28 |
| `npx vitest run tests/commands/approve.test.ts -t "no step: one confirmation approves the whole plan"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "no step: declining records none of the plan"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "no step: a stale design re-approves design and tasks only"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "no step: with the work accepted it asks for the archive approval"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "no step: with the plan approved and no accepting review, nothing is recorded\|no step: when everything is approved it says so"` | passed | 0 | 688 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "a named step approves exactly that step"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/change/approvals.test.ts -t "approving a named step out of order is refused\|recordApproval refuses a step whose previous step is not approved"` | passed | 0 | 641 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name\|returns the configured name of a repository"` | passed | 0 | 648 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"` | passed | 0 | 638 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/approvals.test.ts -t "with no git name a name must be typed\|returns null without a name\|returns null when git cannot be run\|recordApproval refuses a blank reviewer"` | passed | 0 | 675 ms | 4 |
| `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"` | passed | 0 | 589 ms | 1 |
| `npx vitest run tests/prompt.test.ts tests/fidelity/review.test.ts -t "three invalid answers give up\|three invalid decisions exit 1\|interactively, three invalid choices record nothing"` | passed | 0 | 712 ms | 3 |
| `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "fidelity writes a report with rows and computed scores\|a new capability reports every row\|one row per criterion, scenario, constraint"` | passed | 0 | 638 ms | 3 |
| `npx vitest run tests/fidelity/review.test.ts -t "a delta modifying one criterion reports that criterion and its scenarios only"` | passed | 0 | 615 ms | 1 |
| `npx vitest run tests/fidelity/review.test.ts -t "a complete file differing from the canonical intent in one constraint reports one row"` | passed | 0 | 620 ms | 1 |
| `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "no scenarios: correctness"` | passed | 0 | 654 ms | 2 |
| `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "re-running keeps evidence\|a criterion added to the intent appears as not addressed\|merge keeps entered evidence"` | passed | 0 | 668 ms | 3 |
| `npx vitest run tests/fidelity/review.test.ts -t "review without a terminal exits 2 and writes nothing"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "review asks the name first, then a numbered decision\|--review offers the git name\|no score is asked\|review: a plain accept asks no score and no reason"` | passed | 0 | 763 ms | 4 |
| `npx vitest run tests/fidelity/review.test.ts -t "refused: no implementation reference\|refused: blank reviewer\|refused: unknown decision"` | passed | 0 | 671 ms | 3 |
| `npx vitest run tests/fidelity/review.test.ts -t "rows that are not met are shown before the first question\|when every row is met the review says so"` | passed | 0 | 713 ms | 2 |
| `npx vitest run tests/fidelity/review.test.ts -t "input that ends mid-review records nothing"` | passed | 0 | 644 ms | 1 |
| `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "opens the fidelity gate for the reviewer\|close: an accept also approves the archive\|close: an accept-deviation also approves the archive"` | passed | 0 | 770 ms | 4 |
| `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "records no fidelity approval\|approves no archive"` | passed | 0 | 734 ms | 4 |
| `npx vitest run tests/fidelity/review.test.ts -t "editing the report after an accepted review closes the fidelity gate"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/fidelity/review.test.ts tests/change/approvals.test.ts -t "reopen closes the intent gate with no file edited\|an approval recorded before a reopen review is superseded"` | passed | 0 | 657 ms | 2 |
| `npx vitest run tests/archive/archive.test.ts -t "refused when the latest review decided"` | passed | 0 | 714 ms | 2 |
| `npx vitest run tests/fidelity/review.test.ts tests/change/approvals.test.ts -t "correct keeps earlier gates open and needs a different implementation next time\|a correct review leaves earlier approvals current"` | passed | 0 | 659 ms | 2 |
| `npx vitest run tests/fidelity/review.test.ts -t "accept-deviation without a reason\|correct without a reason\|reopen without a reason"` | passed | 0 | 667 ms | 3 |
| `npx vitest run tests/fidelity/review.test.ts -t "is refused and names accept-deviation\|a row not met without a finding still refuses accept"` | passed | 0 | 687 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts -t "an accepted deviation is in the event and the archived review"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/archive/archive.test.ts tests/fidelity/review.test.ts -t "both revisions are archived after a reopen\|keeps the first intent\|a revision snapshot"` | passed | 0 | 728 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts -t "refused without a current\|refused with no review"` | passed | 0 | 833 ms | 6 |
| `npx vitest run tests/archive/archive.test.ts -t "refused when the canonical base changed after archive approval\|a delta is refused when the canonical base changed"` | passed | 0 | 688 ms | 2 |
| `npx vitest run tests/archive/archive.test.ts -t "refused when an intent does not validate at the risk it would be stored with\|a merged intent that does not validate at its stored risk is refused"` | passed | 0 | 698 ms | 2 |
| `npx vitest run tests/archive/archive.test.ts -t "a folder in the way of one capability refuses the whole archive\|a dangling link at a publish target refuses\|are both refused in one run"` | passed | 0 | 771 ms | 4 |
| `npx vitest run tests/archive/archive.test.ts -t "a new capability is published with its risk, history and one ledger event"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/archive/archive.test.ts -t "archiving again exits 0 and writes nothing"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/archive/archive.test.ts -t "replacing one capability and adding another\|one change with a delta for one capability and a complete file for another"` | passed | 0 | 762 ms | 2 |
| `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts -t "existing ledger lines are untouched and a legacy row\|first ledger line is read as a legacy row\|appending leaves earlier bytes unchanged"` | passed | 0 | 767 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts -t "low risk without scenarios archives unscored\|events have a fixed key order and keep nulls\|the ledger holds no reviewer names"` | passed | 0 | 767 ms | 3 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed | 0 | 650 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | passed | 0 | 642 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "declared risk: a change keeps the risk of its"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/self.test.ts tests/change/load.test.ts -t "is still current\|are byte-identical to before\|a review record with a seq still loads\|bootstrap approvals without a digest are ignored"` | passed | 0 | 631 ms | 4 |
| `npx vitest run tests/commands/verify.test.ts tests/commands/accept.test.ts -t "an old-flow change"` | passed | 0 | 669 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a change without flow: 2 archives as before"` | passed | 0 | 706 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed | 0 | 632 ms | 6 |
| `npx vitest run tests/intent/intent-file.test.ts tests/commands/validate.test.ts -t "scenario-in-intent\|lower-case given/when/then and prose are not scenarios\|flow 2: a scenario in the intent is an error on its line"` | passed | 0 | 659 ms | 6 |
| `npx vitest run tests/intent/intent-file.test.ts -t "no-outcome at standard and high\|standard without Domain Context is missing-element\|standard does not require Constraints"` | passed | 0 | 605 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|no-outcome-or-constraint at low\|low does not require Domain Context or Outcomes"` | passed | 0 | 618 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "high requires all six\|high with an empty Out of Scope is empty-element"` | passed | 0 | 653 ms | 2 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts tests/risk-policy.test.ts -t "required sections: without a risk map the issues are today\|reading the policy: no risk map gives today"` | passed | 0 | 649 ms | 2 |
| `npx vitest run tests/intent/spec-file.test.ts -t "outcome-not-served at standard and high\|at low an unserved outcome is not an error"` | passed | 0 | 625 ms | 2 |
| `npx vitest run tests/intent/spec-file.test.ts -t "criterion-without-serves\|unknown-serves\|served names match outcomes and constraints"` | passed | 0 | 2179 ms | 4 |
| `npx vitest run tests/intent/spec-file.test.ts -t "scenario-check-none, at the check line\|scenario-without-check\|criterion-without-scenario"` | passed | 0 | 1099 ms | 3 |
| `npx vitest run tests/intent/spec-file.test.ts -t "constraint-not-covered\|a constraint served by a criterion needs no constraint check\|a constraint check of none .reason. is accepted"` | passed | 0 | 829 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds a criterion with its scenarios after the last criterion\|adds, modifies and removes a criterion with scenarios"` | passed | 0 | 766 ms | 2 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|replaces the prose section"` | passed | 0 | 725 ms | 5 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "checking delta-item\|flow 2: delta issues are reported against the delta with their line"` | passed | 0 | 859 ms | 1 |
| `npx vitest run tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a delta against an old-format c\|an old-format capability needs a complete\|complete new files over an old-format capability are fine\|a complete intent may replace an old-format canonical intent"` | passed | 0 | 881 ms | 6 |
| `npx vitest run tests/commands/validate.test.ts -t "with one old-format warning"` | passed | 0 | 814 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md\|of an approved flow 2 change passes"` | passed | 0 | 1068 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing\|flow 2: the intent gate, closed and open"` | passed | 0 | 864 ms | 3 |
| `npx vitest run tests/change/hashes.test.ts -t "changes approval\|does not change approval\|editing implementer or performers changes no hash"` | passed | 0 | 742 ms | 9 |
| `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent\|a named item altered by another archive closes the gate"` | passed | 0 | 745 ms | 2 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|^without a terminal: exit 2\|the CLI registers accept and refuses input\|piped input through the binary: exit 2"` | passed | 0 | 1050 ms | 5 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: a low change on a high capability shows the effective risk\|the prompt says what is asked next"` | passed | 0 | 828 ms | 4 |
| `npx vitest run tests/public-interfaces.test.ts tests/invariants/labelled.test.ts tests/commands/approve.test.ts -t "no recording function is exported or reachable\|no file records an approval, a decision or a review itself\|the published package contains no test helpers"` | passed | 0 | 3023 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts -t "all checks pass: exit 0"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "one command named by three scenarios runs once\|runChecks runs each distinct command once"` | passed | 0 | 697 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "a spec whose only check is none: no check ran, exit 1"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec\|one failing check: exit 1"` | passed | 0 | 664 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts tests/archive/verified.test.ts -t "a validation error runs nothing and writes nothing\|a capability with an intent and no spec is refused\|an intent without a spec is refused before anything runs"` | passed | 0 | 654 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "a timed-out check fails the run\|shellRunner: pass, fail, timeout\|a check stopped at the time limit leaves no process running"` | passed | 0 | 3832 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts -t "verify.timeout_seconds sets the limit"` | passed | 0 | 741 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "project: a failing canonical check fails it\|project: canonical checks pass"` | passed | 0 | 679 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "project: a failure in a capability an approved flow-2 change touches is pending\|project: with that change unapproved"` | passed | 0 | 715 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "project: nothing to verify exits 0\|project: nothing is written"` | passed | 0 | 658 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: a low change on a capability stored high\|accept: open after accept\|high with an unchecked row and no decision is refused\|a high change with an unchecked row archives with its review"` | passed | 0 | 794 ms | 5 |
| `npx vitest run tests/change/gates.test.ts tests/commands/status.test.ts -t "accept: not asked at high risk when every row is checked\|flow 2, high with every row checked: no acceptance is asked"` | passed | 0 | 945 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: closed after fix, also when every row is checked\|fix, then refused until a newer run"` | passed | 0 | 893 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: stale after editing the spec, when a row is unchecked\|a decision stays current after another verify run\|a decision goes stale after an edit"` | passed | 0 | 848 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: not asked below high risk\|below high effective risk no acceptance is asked"` | passed | 0 | 723 ms | 2 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance: without a risk map the rule is today"` | passed | 0 | 799 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published, folder moved, one v 3 line\|a second archive is a no-op"` | passed | 0 | 798 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a check failing at archive time: exit 1\|a failed latest run is not published on"` | passed | 0 | 839 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|an edit to the intent after approval is refused\|high with an unchecked row and no decision is refused before anything runs"` | passed | 0 | 807 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed\|since the run"` | passed | 0 | 924 ms | 6 |
| `npx vitest run tests/archive/verified.test.ts -t "a spec edited while the checks run is refused\|edited while the checks run is refused"` | passed | 0 | 790 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a change that only changes the spec of an existing capability still verifies\|a spec-only change takes the canonical intent\|flow 2: a spec-only change checks the inherited intent"` | passed | 0 | 738 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts -t "a failed earlier run is counted\|v 3 archive and verdict lines have the fixed key order\|a high-risk archive line keeps its review and corrects"` | passed | 0 | 740 ms | 3 |
| `npx vitest run tests/verify/report.test.ts -t "countChanged counts only added and modified items"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts tests/commands/ledger.test.ts -t "the verdict is picked from three numbered choices\|a later verdict is appended and wins\|the latest verdict for an ID wins"` | passed | 0 | 722 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "an open change: exit 1, nothing written\|an ID that was never archived"` | passed | 0 | 644 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts -t "mixed ledger: both listed\|summarise: a v 2 row keeps its overall\|summarise: legacy and unknown lines\|verdict and unknown lines among archive lines"` | passed | 0 | 643 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts tests/verdict-evidence.test.ts -t "a performer named as a person is refused\|an implementer with a name after the agent name is refused\|nobody is named"` | passed | 0 | 741 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts tests/commands/verify.test.ts tests/change/answers.test.ts tests/commands/verdict.test.ts -t "an old-format canonical intent is validated as before\|project: old-format and spec-less capabilities are skipped\|an earlier accept-deviation opens the accept gate\|a v 2 archived change can be given a verdict"` | passed | 0 | 980 ms | 4 |
| `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts tests/commands/ledger.test.ts -t "an archived change is written as corrects\|corrects naming an archived change is written to the line\|a corrected row names what corrected it"` | passed | 0 | 746 ms | 3 |
| `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts -t "is refused with exit 1 and nothing written\|corrects naming a change that is not archived is refused\|a verdict line alone does not make a change archived"` | passed | 0 | 769 ms | 5 |
| `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk\|a new capability gets an intent template\|intent describes outcomes and Out of Scope\|spec --json has a template with CHECK"` | passed | 0 | 686 ms | 4 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"` | passed | 0 | 797 ms | 1 |
| `npx vitest run tests/change/load.test.ts tests/self.test.ts -t "the step digests of a change without flow: 2 are byte-identical to before\|is still current"` | passed | 0 | 659 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/fidelity/review.test.ts -t "a change without flow: 2 archives as before and runs no check\|plan approval, an accepting review and the archive approval are enough to archive"` | passed | 0 | 725 ms | 2 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change"` | passed | 0 | 9801 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts -t "the README asks the person for an approval per change\|the README walks from new to ledger"` | passed | 0 | 765 ms | 2 |
| `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail\|through the built binary, with the real runner"` | passed | 0 | 2367 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"` | passed | 0 | 885 ms | 1 |
| `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated\|title and six elements"` | passed | 0 | 1009 ms | 2 |
| `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios\|constraints are itemised"` | passed | 0 | 1192 ms | 2 |
| `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored\|a fence line with an info string does not close\|a fence closes only with the same character\|up to three spaces of indent"` | passed | 0 | 1207 ms | 5 |
| `npx vitest run tests/intent/parse.test.ts -t "empty input\|a criterion outside Success Criteria is not an item"` | passed | 0 | 1097 ms | 2 |
| `npx vitest run tests/intent/validate.test.ts -t "low risk needs only Intent and Constraints\|criterion without scenario is fine at low"` | passed | 0 | 1210 ms | 2 |
| `npx vitest run tests/intent/validate.test.ts -t "required elements by risk"` | passed | 0 | 1160 ms | 1 |
| `npx vitest run tests/intent/validate.test.ts -t "high risk requires Ethical Considerations\|complete fixture is clean at high"` | passed | 0 | 1218 ms | 2 |
| `npx vitest run tests/intent/validate.test.ts -t "criterion without scenario at standard\|scenario without WHEN and THEN\|scenario keywords are case-insensitive"` | passed | 0 | 1396 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"` | passed | 0 | 2070 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default\|default risk comes from config.yaml"` | passed | 0 | 2050 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"` | passed | 0 | 1761 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "risk overrides\|invalid --risk exits 2\|risk comes from change.yaml"` | passed | 0 | 1734 ms | 4 |
| `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls\|a replaced capability with no stored risk keeps at least the project default\|storedRisk never falls"` | passed | 0 | 2058 ms | 4 |
| `npx vitest run tests/intent/delta.test.ts -t "one criterion added and one modified come back under their operations\|every operation is parsed with its items\|scenarios stay with the criterion"` | passed | 0 | 1787 ms | 3 |
| `npx vitest run tests/intent/delta.test.ts -t "a removal keeps its name and reason"` | passed | 0 | 2084 ms | 1 |
| `npx vitest run tests/intent/delta-apply.test.ts -t "modifies the second criterion and leaves the others byte-identical"` | passed | 0 | 1327 ms | 1 |
| `npx vitest run tests/intent/delta-apply.test.ts -t "adds a criterion after the last one\|removes a criterion without leaving\|adds, modifies and removes a constraint\|several operations in one delta"` | passed | 0 | 1246 ms | 4 |
| `npx vitest run tests/intent/delta-apply.test.ts -t "and keeps its heading"` | passed | 0 | 1431 ms | 4 |
| `npx vitest run tests/intent/delta-apply.test.ts -t "CRLF canonical with an LF delta\|replacing the last line of a file without a final newline\|an item followed by a fenced block\|removing the last two items"` | passed | 0 | 1262 ms | 4 |
| `npx vitest run tests/intent/delta-apply.test.ts -t "a delta that does not fit leaves the canonical text unchanged"` | passed | 0 | 1238 ms | 1 |
| `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing\|delta issues are reported against the delta file"` | passed | 0 | 1805 ms | 2 |
| `npx vitest run tests/intent/delta.test.ts -t "delta-item-exists\|delta-removal-without-reason\|delta-unknown-operation\|delta-replace-not-allowed"` | passed | 0 | 1495 ms | 4 |
| `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability\|a delta for a capability that does not exist is reported"` | passed | 0 | 1549 ms | 2 |
| `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "intent-and-delta: a capability folder\|intent.md and delta.md together are reported"` | passed | 0 | 1410 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only constraint is reported for the merged intent"` | passed | 0 | 1396 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"` | passed | 0 | 1601 ms | 1 |
| `npx vitest run tests/intent/validate.test.ts -t "three-hash scenario is an error, not silence"` | passed | 0 | 1124 ms | 1 |
| `npx vitest run tests/intent/validate.test.ts -t "whitespace-only element is empty\|comment-only element is empty"` | passed | 0 | 1005 ms | 2 |
| `npx vitest run tests/intent/validate.test.ts -t "duplicate element\|duplicate constraint names, ignoring case\|duplicate criterion names\|missing title"` | passed | 0 | 899 ms | 4 |
| `npx vitest run tests/commands/validate.test.ts -t "outside a project exits 2\|unreadable config exits 2 without a stack trace\|missing path exits 2"` | passed | 0 | 939 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "warnings alone exit 0\|clean project exits 0"` | passed | 0 | 942 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "errors exit 1 and name the file\|issue lines carry path, line, level and code"` | passed | 0 | 1651 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "json shape is stable and files are sorted"` | passed | 0 | 905 ms | 1 |
| `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | 0 | 1017 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"` | passed | 0 | 792 ms | 3 |
| `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module\|runtime dependencies are commander and yaml"` | passed | 0 | 781 ms | 4 |
| `npx vitest run tests/commands/validate.test.ts tests/change/merged.test.ts tests/archive/archive.test.ts -t "without flow: 2 validates exactly as before\|a complete file is merged as it is\|one change with a delta for one capability and a complete file for another"` | passed | 0 | 987 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts tests/intent/intent-file.test.ts -t "old flow: a new-format intent or a spec is the wrong format\|an old-format intent in the change is the wrong format\|true for the old-format fixture"` | passed | 0 | 979 ms | 3 |
| `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | 0 | 3005 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed | 0 | 879 ms | 3 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed | 0 | 9292 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed | 0 | 792 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed | 0 | 710 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed | 0 | 838 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed | 0 | 718 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed | 0 | 771 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed | 0 | 1022 ms | 70 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed | 0 | 5560 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed | 0 | 1272 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed | 0 | 1487 ms | 8 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed | 0 | 978 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed | 0 | 957 ms | 10 |
| `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed | 0 | 829 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed | 0 | 734 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed | 0 | 962 ms | 3 |
| `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed | 0 | 1550 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed | 0 | 952 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed | 0 | 722 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed | 0 | 753 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"` | passed | 0 | 734 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote, without gh"` | passed | 0 | 2780 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed | 0 | 5770 ms | 2 |

## Dropped checks

- `npx vitest run tests/commands/status.test.ts -t "--json has gates, review, report, progress and next|flow 2: --json has change, risk, flow, gates|the built binary prints status as JSON"`: last run in run 1, failed
- `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts -t "--json prints the instructions object with keys in order|--json for a capability|--json for a change|a new-format capability as JSON|a flow 2 change as JSON"`: last run in run 1, failed
- `npx vitest run tests/fidelity/review.test.ts -t "--review without a terminal exits 2 and writes nothing"`: last run in run 1, failed
- `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "--review asks the name first, then a numbered decision|--review offers the git name|no score is asked|review: a plain accept asks no score and no reason"`: last run in run 1, failed
- `npx vitest run tests/commands/validate.test.ts -t "--risk overrides|invalid --risk exits 2|risk comes from change.yaml"`: last run in run 1, failed

## Failures

None.
