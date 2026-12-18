# Fidelity: configurable-gates

Verified: run 4 at 2026-12-18T06:56:14.483Z, 190 of 190 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| intent-first-workflow | outcome | An intent holds outcomes, not scenarios | An intent holds outcomes and is checked at its risk | passed |  |  |  |
| intent-first-workflow | outcome | Intent requirements scale with risk | An intent holds outcomes and is checked at its risk | passed |  |  |  |
| intent-first-workflow | outcome | A spec is checked against its intent | A spec is checked against its intent | passed |  |  |  |
| intent-first-workflow | outcome | Deltas work for intents and specs | Deltas work for intents and specs | passed |  |  |  |
| intent-first-workflow | outcome | Old-format capabilities are replaced whole | Deltas work for intents and specs | passed |  |  |  |
| intent-first-workflow | outcome | One approval covers the intent | One approval covers the intent | passed | yes |  |  |
| intent-first-workflow | outcome | The approval is tied to the canonical intent | One approval covers the intent | passed |  |  |  |
| intent-first-workflow | outcome | Approval is a person's act in every new command | The owner's commands need a person | passed |  |  |  |
| intent-first-workflow | outcome | The reviewer's name is offered, not retyped | A name is offered and answers are checked | passed |  |  |  |
| intent-first-workflow | outcome | Answers are checked as they are typed | A name is offered and answers are checked | passed |  |  |  |
| intent-first-workflow | outcome | The gate answers by exit code | The gate answers by exit code | passed |  |  |  |
| intent-first-workflow | outcome | The approval prompt says what follows | The owner's commands need a person | passed |  |  |  |
| intent-first-workflow | outcome | Verify runs every check once | Verify runs every check once | passed |  |  |  |
| intent-first-workflow | outcome | An invalid spec runs nothing | Verify runs every check once | passed |  |  |  |
| intent-first-workflow | outcome | A check has a time limit | Verify runs every check once | passed |  |  |  |
| intent-first-workflow | outcome | Project-wide verify shows drift | Project-wide verify shows drift | passed |  |  |  |
| intent-first-workflow | outcome | A high-risk result is accepted when there is something to decide | A result is accepted when there is something to decide | passed |  |  |  |
| intent-first-workflow | outcome | Every acceptance is kept | Every acceptance is kept | passed |  |  |  |
| intent-first-workflow | outcome | Archive publishes only verified work | Archive publishes only verified work | passed |  |  |  |
| intent-first-workflow | outcome | Archiving twice changes nothing | Archiving twice changes nothing | passed |  |  |  |
| intent-first-workflow | outcome | The ledger records what the agent did | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | outcome | A person records a verdict afterwards | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | outcome | A change can name what it corrects | A change can name what it corrects | passed |  |  |  |
| intent-first-workflow | outcome | The ledger can be read as a result | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | outcome | New changes are intent-driven | New changes are intent-driven | passed |  |  |  |
| intent-first-workflow | outcome | The walkthrough shows a person changing the outcome | The walkthrough is replayed | passed |  |  |  |
| intent-first-workflow | criterion | An intent holds outcomes and is checked at its risk | A scenario in an intent, Standard without an outcome, Low risk, High risk, Without a risk policy | passed |  |  |  |
| intent-first-workflow | scenario | A scenario in an intent | `npx vitest run tests/intent/intent-file.test.ts tests/commands/validate.test.ts -t "scenario-in-intent\|lower-case given/when/then and prose are not scenarios\|flow 2: a scenario in the intent is an error on its line"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Standard without an outcome | `npx vitest run tests/intent/intent-file.test.ts -t "no-outcome at standard and high\|standard without Domain Context is missing-element\|standard does not require Constraints"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Low risk | `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|no-outcome-or-constraint at low\|low does not require Domain Context or Outcomes"` | passed |  | regression | regression |
| intent-first-workflow | scenario | High risk | `npx vitest run tests/intent/intent-file.test.ts -t "high requires all six\|high with an empty Out of Scope is empty-element"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Without a risk policy | `npx vitest run tests/commands/validate-risk-policy.test.ts tests/risk-policy.test.ts -t "required sections: without a risk map the issues are today\|reading the policy: no risk map gives today"` | passed |  | regression | regression |
| intent-first-workflow | criterion | A spec is checked against its intent | An outcome nobody serves, A criterion that serves nothing the intent has, A scenario declared unchecked, A constraint nothing covers | passed |  |  |  |
| intent-first-workflow | scenario | An outcome nobody serves | `npx vitest run tests/intent/spec-file.test.ts -t "outcome-not-served at standard and high\|at low an unserved outcome is not an error"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A criterion that serves nothing the intent has | `npx vitest run tests/intent/spec-file.test.ts -t "criterion-without-serves\|unknown-serves\|served names match outcomes and constraints"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A scenario declared unchecked | `npx vitest run tests/intent/spec-file.test.ts -t "scenario-check-none, at the check line\|scenario-without-check\|criterion-without-scenario"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A constraint nothing covers | `npx vitest run tests/intent/spec-file.test.ts -t "constraint-not-covered\|a constraint served by a criterion needs no constraint check\|a constraint check of none .reason. is accepted"` | passed |  | regression | regression |
| intent-first-workflow | criterion | Deltas work for intents and specs | A spec delta adds a criterion, An intent delta, A delta that does not fit, A delta against an old-format intent, The old format is a warning | passed |  |  |  |
| intent-first-workflow | scenario | A spec delta adds a criterion | `npx vitest run tests/intent/section-delta.test.ts -t "adds a criterion with its scenarios after the last criterion\|adds, modifies and removes a criterion with scenarios"` | passed |  | regression | regression |
| intent-first-workflow | scenario | An intent delta | `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|replaces the prose section"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A delta that does not fit | `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "checking delta-item\|flow 2: delta issues are reported against the delta with their line"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A delta against an old-format intent | `npx vitest run tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a delta against an old-format c\|an old-format capability needs a complete\|complete new files over an old-format capability are fine\|a complete intent may replace an old-format canonical intent"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The old format is a warning | `npx vitest run tests/commands/validate.test.ts -t "with one old-format warning"` | passed |  | regression | regression |
| intent-first-workflow | criterion | One approval covers the intent | The spec is edited after approval, The intent is edited after approval, What the approval covers, Another change is archived first, An unrelated archive, Approving something other than the intent, The policy opens it | passed | yes |  |  |
| intent-first-workflow | scenario | The spec is edited after approval | `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md\|of an approved flow 2 change passes"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The intent is edited after approval | `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing\|flow 2: the intent gate, closed and open"` | passed |  | regression | regression |
| intent-first-workflow | scenario | What the approval covers | `npx vitest run tests/change/hashes.test.ts -t "changes approval\|does not change approval\|editing implementer or performers changes no hash"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Another change is archived first | `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent\|a named item altered by another archive closes the gate"` | passed |  | regression | regression |
| intent-first-workflow | scenario | An unrelated archive | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Approving something other than the intent | `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The policy opens it | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed | yes | new | run 1 |
| intent-first-workflow | criterion | The owner's commands need a person | Piped input, A low change on a high capability, Nothing records one by another way, No choice, no record | passed |  |  |  |
| intent-first-workflow | scenario | Piped input | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|^without a terminal: exit 2\|the CLI registers accept and refuses input\|piped input through the binary: exit 2"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A low change on a high capability | `npx vitest run tests/commands/approve.test.ts -t "flow 2: a low change on a high capability shows the effective risk\|the prompt says what is asked next"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Nothing records one by another way | `npx vitest run tests/public-interfaces.test.ts tests/invariants/labelled.test.ts tests/commands/approve.test.ts -t "no recording function is exported or reachable\|no file records an approval, a decision or a review itself\|the published package contains no test helpers"` | passed |  | regression | regression |
| intent-first-workflow | scenario | No choice, no record | `npx vitest run tests/commands/approve.test.ts -t "flow 2: choice 2 records nothing\|input that ends before the confirmation records nothing\|flow 2: an invalid choice is explained and asked again"` | passed |  | regression | regression |
| intent-first-workflow | criterion | Verify runs every check once | All checks pass, A shared command, Nothing was checked, A regression in an untouched criterion, A malformed check, A command that never ends, The time limit is a setting | passed |  |  |  |
| intent-first-workflow | scenario | All checks pass | `npx vitest run tests/commands/verify.test.ts -t "all checks pass: exit 0"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A shared command | `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "one command named by three scenarios runs once\|runChecks runs each distinct command once"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Nothing was checked | `npx vitest run tests/commands/verify.test.ts -t "a spec whose only check is none: no check ran, exit 1"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A regression in an untouched criterion | `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec\|one failing check: exit 1"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A malformed check | `npx vitest run tests/commands/verify.test.ts tests/archive/verified.test.ts -t "a validation error runs nothing and writes nothing\|a capability with an intent and no spec is refused\|an intent without a spec is refused before anything runs"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A command that never ends | `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "a timed-out check fails the run\|shellRunner: pass, fail, timeout\|a check stopped at the time limit leaves no process running"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The time limit is a setting | `npx vitest run tests/commands/verify.test.ts -t "verify.timeout_seconds sets the limit"` | passed |  | regression | regression |
| intent-first-workflow | criterion | Project-wide verify shows drift | A canonical check fails, Work in progress, Nothing to check, nothing written | passed |  |  |  |
| intent-first-workflow | scenario | A canonical check fails | `npx vitest run tests/commands/verify.test.ts -t "project: a failing canonical check fails it\|project: canonical checks pass"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Work in progress | `npx vitest run tests/commands/verify.test.ts -t "project: a failure in a capability an approved flow-2 change touches is pending\|project: with that change unapproved"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Nothing to check, nothing written | `npx vitest run tests/commands/verify.test.ts -t "project: nothing to verify exits 0\|project: nothing is written"` | passed |  | regression | regression |
| intent-first-workflow | criterion | A result is accepted when there is something to decide | Something is unchecked, Every row is checked, The result was sent back, The spec changes after the acceptance, Below high risk, Without a risk policy | passed |  |  |  |
| intent-first-workflow | scenario | Something is unchecked | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: a low change on a capability stored high\|accept: open after accept\|high with an unchecked row and no decision is refused\|a high change with an unchecked row archives with its review"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Every row is checked | `npx vitest run tests/change/gates.test.ts tests/commands/status.test.ts -t "accept: not asked at high risk when every row is checked\|flow 2, high with every row checked: no acceptance is asked"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The result was sent back | `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: closed after fix, also when every row is checked\|fix, then refused until a newer run"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The spec changes after the acceptance | `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: stale after editing the spec, when a row is unchecked\|a decision stays current after another verify run\|a decision goes stale after an edit"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Below high risk | `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: not asked below high risk\|below high effective risk no acceptance is asked"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Without a risk policy | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance: without a risk map the rule is today"` | passed |  | regression | regression |
| intent-first-workflow | criterion | Archive publishes only verified work | A verified change, A check fails at archive time, A gate is closed, A run of the same state, Files change while the checks run, A spec-only change, A place that cannot be written | passed |  |  |  |
| intent-first-workflow | scenario | A verified change | `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published, folder moved, one v 3 line\|a second archive is a no-op"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A check fails at archive time | `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a check failing at archive time: exit 1\|a failed latest run is not published on"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A gate is closed | `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|an edit to the intent after approval is refused\|high with an unchecked row and no decision is refused before anything runs"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A run of the same state | `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed\|since the run"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Files change while the checks run | `npx vitest run tests/archive/verified.test.ts -t "a spec edited while the checks run is refused\|edited while the checks run is refused"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A spec-only change | `npx vitest run tests/commands/verify.test.ts tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a change that only changes the spec of an existing capability still verifies\|a spec-only change takes the canonical intent\|flow 2: a spec-only change checks the inherited intent"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A place that cannot be written | `npx vitest run tests/archive/archive.test.ts tests/archive/archive-folder.test.ts -t "a folder in the way of one capability refuses the whole archive\|a dangling link at a publish target refuses\|openintend/intents linked to a folder outside the project refuses every capability\|the archive-folder refusal is listed with the other refusals"` | passed |  | regression | regression |
| intent-first-workflow | criterion | The ledger records the work and the verdict | A standard change, What a change added, A verdict, A change that is still open, Mixed ledger, A name in the record, Records of before | passed |  |  |  |
| intent-first-workflow | scenario | A standard change | `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts -t "a failed earlier run is counted\|v 3 archive and verdict lines have the fixed key order\|a high-risk archive line keeps its review and corrects"` | passed |  | regression | regression |
| intent-first-workflow | scenario | What a change added | `npx vitest run tests/verify/report.test.ts -t "countChanged counts only added and modified items"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A verdict | `npx vitest run tests/commands/verdict.test.ts tests/commands/ledger.test.ts -t "the verdict is picked from three numbered choices\|a later verdict is appended and wins\|the latest verdict for an ID wins"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A change that is still open | `npx vitest run tests/commands/verdict.test.ts -t "an open change: exit 1, nothing written\|an ID that was never archived"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Mixed ledger | `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts -t "mixed ledger: both listed\|summarise: a v 2 row keeps its overall\|summarise: legacy and unknown lines\|verdict and unknown lines among archive lines"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A name in the record | `npx vitest run tests/archive/verified.test.ts tests/verdict-evidence.test.ts -t "a performer named as a person is refused\|an implementer with a name after the agent name is refused\|nobody is named"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Records of before | `npx vitest run tests/commands/validate.test.ts tests/commands/verify.test.ts tests/change/answers.test.ts tests/commands/verdict.test.ts -t "with one old-format warning\|project: old-format and spec-less capabilities are skipped\|an earlier accept-deviation opens the accept gate\|a v 2 archived change can be given a verdict"` | passed |  | regression | regression |
| intent-first-workflow | criterion | A change can name what it corrects | Correcting an archived change, An ID that is not archived | passed |  |  |  |
| intent-first-workflow | scenario | Correcting an archived change | `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts tests/commands/ledger.test.ts -t "an archived change is written as corrects\|corrects naming an archived change is written to the line\|a corrected row names what corrected it"` | passed |  | regression | regression |
| intent-first-workflow | scenario | An ID that is not archived | `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts -t "is refused with exit 1 and nothing written\|corrects naming a change that is not archived is refused\|a verdict line alone does not make a change archived"` | passed |  | regression | regression |
| intent-first-workflow | criterion | The walkthrough is replayed | Finished walkthrough, What a person is asked | passed |  |  |  |
| intent-first-workflow | scenario | Finished walkthrough | `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change"` | passed |  | regression | regression |
| intent-first-workflow | scenario | What a person is asked | `npx vitest run tests/walkthrough.test.ts -t "the README asks the person for an approval per change\|the README walks from new to ledger"` | passed |  | regression | regression |
| intent-first-workflow | criterion | A name is offered and answers are checked | Git name present, A different name typed, No name to offer, Corrected on the second try, Three invalid answers | passed |  |  |  |
| intent-first-workflow | scenario | Git name present | `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name\|returns the configured name of a repository"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A different name typed | `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"` | passed |  | regression | regression |
| intent-first-workflow | scenario | No name to offer | `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/gates.test.ts -t "with no git name a name must be typed\|returns null without a name\|returns null when git cannot be run\|recordIntentApproval refuses an empty name"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Corrected on the second try | `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Three invalid answers | `npx vitest run tests/prompt.test.ts tests/commands/approve.test.ts tests/commands/accept.test.ts -t "three invalid answers give up\|approve --all: three invalid answers record nothing\|a decision typed as a word, an empty answer or a number outside the list records nothing"` | passed |  | regression | regression |
| intent-first-workflow | criterion | The gate answers by exit code | Closed, then open, The other steps | passed |  |  |  |
| intent-first-workflow | scenario | Closed, then open | `npx vitest run tests/commands/gate.test.ts tests/change/gates.test.ts -t "flow 2: the intent gate, closed and open\|intent: stale after editing an intent file"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The other steps | `npx vitest run tests/commands/gate.test.ts -t "flow 2: accept below high risk is open\|flow 2: accept at high risk without an approval\|flow 2: the archive gate reads the last recorded verify run"` | passed |  | regression | regression |
| intent-first-workflow | criterion | Every acceptance is kept | An acceptance with gaps, A second acceptance | passed |  |  |  |
| intent-first-workflow | scenario | An acceptance with gaps | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot\|the decision is three numbered choices"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A second acceptance | `npx vitest run tests/change/gates.test.ts tests/change/answers.test.ts -t "recordDecision stores the hashes and the run\|recordDecision refuses what accept refuses\|an earlier record is never rewritten"` | passed |  | regression | regression |
| intent-first-workflow | criterion | Archiving twice changes nothing | A second archive, Earlier lines | passed |  |  |  |
| intent-first-workflow | scenario | A second archive | `npx vitest run tests/archive/verified.test.ts tests/archive/archive.test.ts -t "a second archive is a no-op\|archiving again exits 0 and writes nothing"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Earlier lines | `npx vitest run tests/archive/archive.test.ts -t "existing ledger lines are untouched"` | passed |  | regression | regression |
| intent-first-workflow | criterion | New changes are intent-driven | A new change, Status after approval | passed |  |  |  |
| intent-first-workflow | scenario | A new change | `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk\|a new capability gets an intent template\|intent describes outcomes and Out of Scope\|spec --json has a template with CHECK"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Status after approval | `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"` | passed |  | regression | regression |
| intent-first-workflow | constraint | The spec is never approved | One approval covers the intent | passed |  |  |  |
| intent-first-workflow | constraint | No person's act without a terminal | The owner's commands need a person | passed |  |  |  |
| intent-first-workflow | constraint | Nobody is named in the ledger | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | constraint | Plain files and existing dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed |  | regression | regression |
| intent-first-workflow | constraint | Commands run as the user | `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail\|through the built binary, with the real runner"`, `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"` | passed |  | regression | regression |
| intent-first-workflow | constraint | Old records stay readable | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | constraint | Git is optional for a name | A name is offered and answers are checked | passed |  |  |  |
| intent-first-workflow | constraint | Not safe against interruption or concurrent use | `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | passed |  | regression | regression |
| intent-first-workflow | constraint | Example data stays separate | The walkthrough is replayed | passed |  |  |  |
| intent-first-workflow | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| lasting-decisions | outcome | An acceptance survives an unrelated archive | An acceptance is bound to what it was made on | passed |  |  |  |
| lasting-decisions | outcome | An acceptance ends when what it was made on changed | An acceptance ends when what it was made on changed | passed |  |  |  |
| lasting-decisions | outcome | An archive may close the gate of another change | The guard lets an archive close the gate of another change | passed |  |  |  |
| lasting-decisions | outcome | A moved intent is corrected before the owner is asked | The agent may correct a moved intent | passed |  |  |  |
| lasting-decisions | outcome | A repeated question shows what moved | A repeated question ends with what moved | passed |  |  |  |
| lasting-decisions | outcome | A branch that archived follows main without starting over | A branch that archived follows the default branch, A branch that cannot follow is told how to start over | passed |  |  |  |
| lasting-decisions | outcome | The documentation says how long a decision lasts | The documentation says how long a decision lasts | passed |  |  |  |
| lasting-decisions | outcome | An unchecked scenario is bound to its own words | An unchecked scenario is bound to its own words | passed |  |  |  |
| lasting-decisions | criterion | An acceptance is bound to what it was made on | Another change adds an unrelated item, A capability the change only touches, A row that got a check, The five acceptances of docs-split | passed |  |  |  |
| lasting-decisions | scenario | Another change adds an unrelated item | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive leaves the acceptance current and the checks must pass again"` | passed |  | regression | regression |
| lasting-decisions | scenario | A capability the change only touches | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive of another capability the change touches"` | passed |  | regression | regression |
| lasting-decisions | scenario | A row that got a check | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that is no longer unchecked ends no acceptance"` | passed |  | regression | regression |
| lasting-decisions | scenario | The five acceptances of docs-split | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "the five acceptances of docs-split"` | passed |  | regression | regression |
| lasting-decisions | criterion | An acceptance ends when what it was made on changed | The change's own spec is edited, The change's own intent is edited and approved again, A named criterion moved, A named outcome moved, A constraint and its check have one name, An unchecked row the person was not shown, A change with complete files, Several things changed, Text that moves while the person is asked, A record that cannot be read | passed |  |  |  |
| lasting-decisions | scenario | The change's own spec is edited | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the change's own files ends the acceptance"` | passed |  | regression | regression |
| lasting-decisions | scenario | The change's own intent is edited and approved again | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the intent ends the acceptance"` | passed |  | regression | regression |
| lasting-decisions | scenario | A named criterion moved | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a criterion the change names, altered, removed or added"` | passed |  | regression | regression |
| lasting-decisions | scenario | A named outcome moved | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an outcome the change names that moved ends the acceptance"` | passed |  | regression | regression |
| lasting-decisions | scenario | A constraint and its check have one name | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a constraint and the constraint check of the same name are told apart"` | passed |  | regression | regression |
| lasting-decisions | scenario | An unchecked row the person was not shown | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that became unchecked, or is unchecked in other words"` | passed |  | regression | regression |
| lasting-decisions | scenario | A change with complete files | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a change with complete files is bound to the whole canonical files"` | passed |  | regression | regression |
| lasting-decisions | scenario | Several things changed | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "several reasons are all named"` | passed |  | regression | regression |
| lasting-decisions | scenario | Text that moves while the person is asked | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "canonical text that moved since the prompt was shown is another prompt"` | passed |  | regression | regression |
| lasting-decisions | scenario | A record that cannot be read | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a record of what an acceptance was made on that cannot be read"` | passed |  | regression | regression |
| lasting-decisions | criterion | The guard lets an archive close the gate of another change | An archive closes a gate, With the owner's label, In GitHub Actions, A file of the other change differs, Canonical text the archive did not write, Two archives in one pull request, A change bound to a whole intent | passed | yes |  |  |
| lasting-decisions | scenario | An archive closes a gate | `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes"` | passed |  | regression | regression |
| lasting-decisions | scenario | With the owner's label | `npx vitest run tests/lasting-decisions/guard.test.ts -t "the notice is printed with the label too"` | passed |  | regression | regression |
| lasting-decisions | scenario | In GitHub Actions | `npx vitest run tests/lasting-decisions/guard.test.ts -t "in GitHub Actions the notice is an annotation"` | passed |  | regression | regression |
| lasting-decisions | scenario | A file of the other change differs | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|differs only in bytes that are not text\|the label does not turn an edited change"` | passed |  | regression | regression |
| lasting-decisions | scenario | Canonical text the archive did not write | `npx vitest run tests/lasting-decisions/guard.test.ts -t "canonical text the archive did not write\|an intent that was altered before it was archived"` | passed |  | regression | regression |
| lasting-decisions | scenario | Two archives in one pull request | `npx vitest run tests/lasting-decisions/guard.test.ts -t "two archives in one pull request"` | passed |  | regression | regression |
| lasting-decisions | scenario | A change bound to a whole intent | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a change bound to a whole canonical intent is reported"` | passed |  | regression | regression |
| lasting-decisions | criterion | The agent may correct a moved intent | A moved item, The decision is still a person's, An edit made to open the door, A gate that is open or closed for another reason, An older approval, A complete intent, Files that cannot be read | passed | yes |  |  |
| lasting-decisions | scenario | A moved item | `npx vitest run tests/lasting-decisions/hook.test.ts -t "once a moved item closed the gate the agent may correct the intents"` | passed |  | regression | regression |
| lasting-decisions | scenario | The decision is still a person's | `npx vitest run tests/lasting-decisions/hook.test.ts -t "change.yaml stays protected, the gate stays closed"` | passed |  | regression | regression |
| lasting-decisions | scenario | An edit made to open the door | `npx vitest run tests/lasting-decisions/hook.test.ts -t "an agent cannot open the door with an edit"` | passed |  | regression | regression |
| lasting-decisions | scenario | A gate that is open or closed for another reason | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason"` | passed |  | regression | regression |
| lasting-decisions | scenario | An older approval | `npx vitest run tests/lasting-decisions/hook.test.ts -t "an older approval opens the door only when the history"` | passed |  | regression | regression |
| lasting-decisions | scenario | A complete intent | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change with a complete intent may be corrected"` | passed |  | regression | regression |
| lasting-decisions | scenario | Files that cannot be read | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change whose files cannot be read keeps its intents protected"` | passed |  | regression | regression |
| lasting-decisions | criterion | A repeated question ends with what moved | The first approval, Only the replaced text moved, The intent was corrected, A section, the risk or a capability changed, An edit that changes no item, Nothing differs, The earlier text is gone, Every waiting approval in one sitting, Text that moves again while the person is asked, An acceptance asked again, An acceptance after a fix, or one that recorded less | passed |  |  |  |
| lasting-decisions | scenario | The first approval | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a first approval shows nothing about an earlier one"` | passed |  | regression | regression |
| lasting-decisions | scenario | Only the replaced text moved | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when a moved item is all that changed"` | passed |  | regression | regression |
| lasting-decisions | scenario | The intent was corrected | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a corrected delta shows the old and the new text"` | passed |  | regression | regression |
| lasting-decisions | scenario | A section, the risk or a capability changed | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edited section, a setting and a capability"` | passed |  | regression | regression |
| lasting-decisions | scenario | An edit that changes no item | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edit that changes no item"` | passed |  | regression | regression |
| lasting-decisions | scenario | Nothing differs | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an intent sent back and unchanged says that nothing differs"` | passed |  | regression | regression |
| lasting-decisions | scenario | The earlier text is gone | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when the earlier text cannot be found"` | passed |  | regression | regression |
| lasting-decisions | scenario | Every waiting approval in one sitting | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "approve --all shows the same block"` | passed |  | regression | regression |
| lasting-decisions | scenario | Text that moves again while the person is asked | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "text that moves again after the prompt was shown"` | passed |  | regression | regression |
| lasting-decisions | scenario | An acceptance asked again | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked again ends with the names of what changed"` | passed |  | regression | regression |
| lasting-decisions | scenario | An acceptance after a fix, or one that recorded less | `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked after a fix, and one whose text was not recorded"` | passed |  | regression | regression |
| lasting-decisions | criterion | A branch that archived follows the default branch | During the merge, After the merge is committed, Another conflict style, Several archives and several merges, A verdict on the default branch, For a program, Nothing to put in order | passed |  |  |  |
| lasting-decisions | scenario | During the merge | `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed |  | regression | regression |
| lasting-decisions | scenario | After the merge is committed | `npx vitest run tests/lasting-decisions/follow.test.ts -t "after the merge is committed with both lines kept"` | passed |  | regression | regression |
| lasting-decisions | scenario | Another conflict style | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a conflict git shows with the text both sides started from"` | passed |  | regression | regression |
| lasting-decisions | scenario | Several archives and several merges | `npx vitest run tests/lasting-decisions/follow.test.ts -t "it follows as often as the default branch moves"` | passed |  | regression | regression |
| lasting-decisions | scenario | A verdict on the default branch | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a verdict on the default branch publishes nothing"` | passed |  | regression | regression |
| lasting-decisions | scenario | For a program | `npx vitest run tests/lasting-decisions/follow.test.ts -t "with --json it says that the line was moved"` | passed |  | regression | regression |
| lasting-decisions | scenario | Nothing to put in order | `npx vitest run tests/lasting-decisions/follow.test.ts -t "an archive whose ledger is in order is left alone"` | passed |  | regression | regression |
| lasting-decisions | criterion | A branch that cannot follow is told how to start over | One capability on both sides, during the merge, One capability on both sides, after a merge that kept the branch's files, One capability on both sides, with both lines kept, A line of the default branch is gone or altered, The default branch moved again, What cannot be told apart | passed |  |  |  |
| lasting-decisions | scenario | One capability on both sides, during the merge | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"` | passed |  | regression | regression |
| lasting-decisions | scenario | One capability on both sides, after a merge that kept the branch's files | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses after a merge"` | passed |  | regression | regression |
| lasting-decisions | scenario | One capability on both sides, with both lines kept | `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses with both lines kept"` | passed |  | regression | regression |
| lasting-decisions | scenario | A line of the default branch is gone or altered | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a line of the default branch that is missing or altered"` | passed |  | regression | regression |
| lasting-decisions | scenario | The default branch moved again | `npx vitest run tests/lasting-decisions/follow.test.ts -t "a merge of an older default branch is refused"` | passed |  | regression | regression |
| lasting-decisions | scenario | What cannot be told apart | `npx vitest run tests/lasting-decisions/follow.test.ts -t "what cannot be told apart is refused\|a line of the default branch without content is refused"` | passed |  | regression | regression |
| lasting-decisions | criterion | The documentation says how long a decision lasts | The workflow page, The pages of the decisions, The pages of archive and guard, The agent's instructions | passed |  |  |  |
| lasting-decisions | scenario | The workflow page | `npx vitest run tests/lasting-decisions/docs.test.ts -t "docs/workflow.md says what ends a decision"` | passed |  | regression | regression |
| lasting-decisions | scenario | The pages of the decisions | `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of approve and accept"` | passed |  | regression | regression |
| lasting-decisions | scenario | The pages of archive and guard | `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of archive and guard"` | passed |  | regression | regression |
| lasting-decisions | scenario | The agent's instructions | `npx vitest run tests/lasting-decisions/docs.test.ts -t "CLAUDE.md says what an agent does"` | passed |  | regression | regression |
| lasting-decisions | criterion | An unchecked scenario is bound to its own words | A sibling scenario is edited, A sibling scenario the change names is edited, The unchecked scenario or its criterion is edited, A sibling becomes unchecked, An acceptance recorded before the narrowing | passed |  |  |  |
| lasting-decisions | scenario | A sibling scenario is edited | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario is edited"` | passed |  | regression | regression |
| lasting-decisions | scenario | A sibling scenario the change names is edited | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario the change names is edited"` | passed |  | regression | regression |
| lasting-decisions | scenario | The unchecked scenario or its criterion is edited | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "the unchecked scenario or its criterion is edited"` | passed |  | regression | regression |
| lasting-decisions | scenario | A sibling becomes unchecked | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling becomes unchecked"` | passed |  | regression | regression |
| lasting-decisions | scenario | An acceptance recorded before the narrowing | `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "an acceptance recorded before the narrowing"` | passed |  | regression | regression |
| lasting-decisions | constraint | A person or the owner's policy opens every intent gate | The guard lets an archive close the gate of another change, The agent may correct a moved intent | passed | yes |  |  |
| lasting-decisions | constraint | Nothing is decided unseen | An acceptance ends when what it was made on changed, A repeated question ends with what moved | passed |  |  |  |
| lasting-decisions | constraint | Only passing checks publish a change | An acceptance is bound to what it was made on, A branch that archived follows the default branch | passed |  |  |  |
| lasting-decisions | constraint | Records on the default branch only grow | A branch that archived follows the default branch, A branch that cannot follow is told how to start over | passed |  |  |  |
| lasting-decisions | constraint | Recorded decisions keep their state | `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an acceptance recorded without what it was made on\|a fix answer still closes the gate"`, `npx vitest run tests/close-in-one-pr/self.test.ts` | passed |  | regression | regression |
| lasting-decisions | constraint | Nothing new for a person to do | `npx vitest run tests/lasting-decisions/docs.test.ts -t "nothing new is asked of a person\|no label is named that was not there"` | passed |  | regression | regression |
| lasting-decisions | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| lasting-decisions | constraint | Narrowing ends no acceptance | An unchecked scenario is bound to its own words | passed |  |  |  |
| lasting-decisions | assumption | A named item that moved ends an acceptance even when the merged text is the same |  |  |  |  |  |
| lasting-decisions | assumption | A replaced section is no named item |  |  |  |  |  |
| lasting-decisions | assumption | The archived change is the one the base branch holds |  |  |  |  |  |
| lasting-decisions | assumption | A change sent back with revise-intent stays protected |  |  |  |  |  |
| lasting-decisions | assumption | A merge that dropped a line of the default branch is refused |  |  |  |  |  |
| lasting-decisions | assumption | The prompts are checked as the text their functions build |  |  |  |  |  |
| risk-policy | outcome | The required sections per class are a setting | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists | passed |  |  |  |
| risk-policy | outcome | A project can add its own section | A project section is read, required, written and shown like the others | passed |  |  |  |
| risk-policy | outcome | When an acceptance is asked is a setting per class | The policy is read per class with today's rules as defaults, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | outcome | The policy is checked | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | outcome | A weaker policy needs the owner | A weaker policy is a finding only the owner's label waives, Some steps never go to the policy | passed | yes |  |  |
| risk-policy | outcome | The README documents the policy | The documentation describes the policy | passed |  |  |  |
| risk-policy | outcome | The person steps are listed | The person steps are documented | passed | yes |  |  |
| risk-policy | outcome | The intent approval is a setting per class | The intent rule opens the gate per class, Some steps never go to the policy | passed | yes |  |  |
| risk-policy | outcome | Lights off is possible | A lights-off change needs nobody | passed | yes |  |  |
| risk-policy | outcome | The record says a policy opened it | A policy-opened gate is recorded as such | passed | yes |  |  |
| risk-policy | outcome | The setting counts from the default branch | Only the default branch's policy opens a gate | passed | yes |  |  |
| risk-policy | outcome | Open changes follow a new setting | A new setting moves open changes | passed | yes |  |  |
| risk-policy | outcome | What passed without a person stays visible | Policy-opened changes are shown | passed | yes |  |  |
| risk-policy | outcome | Nobody to hand to, still blocked | The agent still blocks and marks its calls | passed | yes |  |  |
| risk-policy | outcome | An intent without a person | The agent still blocks and marks its calls | passed | yes |  |  |
| risk-policy | criterion | The policy is read per class with today's rules as defaults | No map, A partial map, Names | passed |  |  |  |
| risk-policy | scenario | No map | `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed |  | regression | regression |
| risk-policy | scenario | A partial map | `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"`, `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed |  | regression | regression |
| risk-policy | scenario | Names | `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed |  | regression | regression |
| risk-policy | criterion | validate requires the sections the policy lists | Without a map the issues are today's, A listed section, A shorter list and the outcome rule | passed |  |  |  |
| risk-policy | scenario | Without a map the issues are today's | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed |  | regression | regression |
| risk-policy | scenario | A listed section | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed |  | regression | regression |
| risk-policy | scenario | A shorter list and the outcome rule | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed |  | regression | regression |
| risk-policy | criterion | A project section is read, required, written and shown like the others | Read and required, A delta, new, show and approve | passed |  |  |  |
| risk-policy | scenario | Read and required | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed |  | regression | regression |
| risk-policy | scenario | A delta | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed |  | regression | regression |
| risk-policy | scenario | new | `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"`, `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed |  | regression | regression |
| risk-policy | scenario | show and approve | `npx vitest run tests/project-sections.test.ts -t "show: a project section"`, `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed |  | regression | regression |
| risk-policy | criterion | The acceptance rule decides when a person is asked | always, never, when-unchecked at another class, No map, What approve says | passed |  |  |  |
| risk-policy | scenario | always | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed |  | regression | regression |
| risk-policy | scenario | never | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed |  | regression | regression |
| risk-policy | scenario | when-unchecked at another class | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed |  | regression | regression |
| risk-policy | scenario | No map | `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed |  | regression | regression |
| risk-policy | scenario | What approve says | `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed |  | regression | regression |
| risk-policy | criterion | validate reports a policy it cannot use | Each bad value with its line, Through validate | passed |  |  |  |
| risk-policy | scenario | Each bad value with its line | `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"`, `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed |  | regression | regression |
| risk-policy | scenario | Through validate | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed |  | regression | regression |
| risk-policy | criterion | A weaker policy is a finding only the owner's label waives | Weaker, Not weaker, The owner's label | passed |  |  |  |
| risk-policy | scenario | Weaker | `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"`, `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"`, `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed |  | regression | regression |
| risk-policy | scenario | Not weaker | `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed |  | regression | regression |
| risk-policy | scenario | The owner's label | `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed |  | regression | regression |
| risk-policy | criterion | Approved and canonical intents stay valid under a stricter policy | Settled intents | passed |  |  |  |
| risk-policy | scenario | Settled intents | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed |  | regression | regression |
| risk-policy | criterion | The documentation describes the policy | The pages | passed |  |  |  |
| risk-policy | scenario | The pages | `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed |  | regression | regression |
| risk-policy | criterion | The person steps are documented | The documentation lists the steps | passed | yes |  |  |
| risk-policy | scenario | The documentation lists the steps | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the person steps are documented"` | passed | yes | new | run 1 |
| risk-policy | criterion | The intent rule opens the gate per class | Policy at standard, person at high, No intent rule, An unknown value | passed | yes |  |  |
| risk-policy | scenario | Policy at standard, person at high | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed | yes | new | run 1 |
| risk-policy | scenario | No intent rule | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"` | passed | yes | new | run 1 |
| risk-policy | scenario | An unknown value | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: an unknown intent rule"` | passed | yes | new | run 1 |
| risk-policy | criterion | A lights-off change needs nobody | From new to archive at every class, A failing check still refuses | passed | yes |  |  |
| risk-policy | scenario | From new to archive at every class | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: lights off from new to archive"` | passed | yes | new | run 1 |
| risk-policy | scenario | A failing check still refuses | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: checks still decide"` | passed | yes | new | run 1 |
| risk-policy | criterion | A policy-opened gate is recorded as such | The records | passed | yes |  |  |
| risk-policy | scenario | The records | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"` | passed | yes | new | run 1 |
| risk-policy | criterion | Only the default branch's policy opens a gate | A pull request hands its own step over | passed | yes |  |  |
| risk-policy | scenario | A pull request hands its own step over | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | yes | new | run 1 |
| risk-policy | criterion | A new setting moves open changes | Stronger, then weaker | passed | yes |  |  |
| risk-policy | scenario | Stronger, then weaker | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"` | passed | yes | new | run 1 |
| risk-policy | criterion | Policy-opened changes are shown | Status and ledger | passed | yes |  |  |
| risk-policy | scenario | Status and ledger | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"` | passed | yes | new | run 1 |
| risk-policy | criterion | The agent still blocks and marks its calls | Blocked in a lights-off project, The instructions | passed | yes |  |  |
| risk-policy | scenario | Blocked in a lights-off project | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"` | passed | yes | new | run 1 |
| risk-policy | scenario | The instructions | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"` | passed | yes | new | run 1 |
| risk-policy | criterion | Some steps never go to the policy | A change that lowers a risk, A lower declared class, The hook | passed | yes |  |  |
| risk-policy | scenario | A change that lowers a risk | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"` | passed | yes | new | run 1 |
| risk-policy | scenario | A lower declared class | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"` | passed | yes | new | run 1 |
| risk-policy | scenario | The hook | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the hook refuses a weaker policy"` | passed | yes | new | run 1 |
| risk-policy | constraint | A project without a risk map behaves as before | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | constraint | The three classes stay | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | constraint | Existing records stay valid | Approved and canonical intents stay valid under a stricter policy | passed |  |  |  |
| risk-policy | constraint | No new step for a person unless the project asks for one | The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | constraint | Never an agent-settable bypass | A weaker policy is a finding only the owner's label waives | passed |  |  |  |
| risk-policy | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| risk-policy | constraint | Checks never switch off | A lights-off change needs nobody | passed | yes |  |  |
| risk-policy | constraint | Some steps are always a person's | Some steps never go to the policy | passed | yes |  |  |
| risk-policy | constraint | The default is today | The intent rule opens the gate per class | passed | yes |  |  |
| risk-policy | constraint | A policy is never a person | A policy-opened gate is recorded as such | passed | yes |  |  |
| risk-policy | assumption | The README's part is in docs/ |  |  |  |  |  |
| risk-policy | assumption | An unusable value is weaker if it lowers the bar |  |  |  |  |  |
| risk-policy | assumption | The ledger records an acceptance where the rule may ask for one |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| Gates read the policy from the default branch | project | added | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | red |
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: intent-first-workflow#R4 "One approval covers the intent"
- Revises criterion: lasting-decisions#R3 "The guard lets an archive close the gate of another change"
- Revises criterion: lasting-decisions#R4 "The agent may correct a moved intent"

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/intent/intent-file.test.ts tests/commands/validate.test.ts -t "scenario-in-intent\|lower-case given/when/then and prose are not scenarios\|flow 2: a scenario in the intent is an error on its line"` | passed | 0 | 988 ms | 6 |
| `npx vitest run tests/intent/intent-file.test.ts -t "no-outcome at standard and high\|standard without Domain Context is missing-element\|standard does not require Constraints"` | passed | 0 | 647 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|no-outcome-or-constraint at low\|low does not require Domain Context or Outcomes"` | passed | 0 | 633 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "high requires all six\|high with an empty Out of Scope is empty-element"` | passed | 0 | 646 ms | 2 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts tests/risk-policy.test.ts -t "required sections: without a risk map the issues are today\|reading the policy: no risk map gives today"` | passed | 0 | 680 ms | 2 |
| `npx vitest run tests/intent/spec-file.test.ts -t "outcome-not-served at standard and high\|at low an unserved outcome is not an error"` | passed | 0 | 662 ms | 2 |
| `npx vitest run tests/intent/spec-file.test.ts -t "criterion-without-serves\|unknown-serves\|served names match outcomes and constraints"` | passed | 0 | 646 ms | 4 |
| `npx vitest run tests/intent/spec-file.test.ts -t "scenario-check-none, at the check line\|scenario-without-check\|criterion-without-scenario"` | passed | 0 | 651 ms | 3 |
| `npx vitest run tests/intent/spec-file.test.ts -t "constraint-not-covered\|a constraint served by a criterion needs no constraint check\|a constraint check of none .reason. is accepted"` | passed | 0 | 663 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds a criterion with its scenarios after the last criterion\|adds, modifies and removes a criterion with scenarios"` | passed | 0 | 672 ms | 2 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|replaces the prose section"` | passed | 0 | 677 ms | 5 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "checking delta-item\|flow 2: delta issues are reported against the delta with their line"` | passed | 0 | 772 ms | 1 |
| `npx vitest run tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a delta against an old-format c\|an old-format capability needs a complete\|complete new files over an old-format capability are fine\|a complete intent may replace an old-format canonical intent"` | passed | 0 | 857 ms | 6 |
| `npx vitest run tests/commands/validate.test.ts -t "with one old-format warning"` | passed | 0 | 754 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md\|of an approved flow 2 change passes"` | passed | 0 | 832 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing\|flow 2: the intent gate, closed and open"` | passed | 0 | 780 ms | 3 |
| `npx vitest run tests/change/hashes.test.ts -t "changes approval\|does not change approval\|editing implementer or performers changes no hash"` | passed | 0 | 664 ms | 10 |
| `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent\|a named item altered by another archive closes the gate"` | passed | 0 | 757 ms | 2 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 742 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed | 0 | 707 ms | 6 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed | 0 | 918 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|^without a terminal: exit 2\|the CLI registers accept and refuses input\|piped input through the binary: exit 2"` | passed | 0 | 1018 ms | 5 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: a low change on a high capability shows the effective risk\|the prompt says what is asked next"` | passed | 0 | 978 ms | 4 |
| `npx vitest run tests/public-interfaces.test.ts tests/invariants/labelled.test.ts tests/commands/approve.test.ts -t "no recording function is exported or reachable\|no file records an approval, a decision or a review itself\|the published package contains no test helpers"` | passed | 0 | 3823 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: choice 2 records nothing\|input that ends before the confirmation records nothing\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 879 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts -t "all checks pass: exit 0"` | passed | 0 | 734 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "one command named by three scenarios runs once\|runChecks runs each distinct command once"` | passed | 0 | 776 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "a spec whose only check is none: no check ran, exit 1"` | passed | 0 | 838 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec\|one failing check: exit 1"` | passed | 0 | 810 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts tests/archive/verified.test.ts -t "a validation error runs nothing and writes nothing\|a capability with an intent and no spec is refused\|an intent without a spec is refused before anything runs"` | passed | 0 | 1196 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "a timed-out check fails the run\|shellRunner: pass, fail, timeout\|a check stopped at the time limit leaves no process running"` | passed | 0 | 5018 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts -t "verify.timeout_seconds sets the limit"` | passed | 0 | 1718 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "project: a failing canonical check fails it\|project: canonical checks pass"` | passed | 0 | 2314 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "project: a failure in a capability an approved flow-2 change touches is pending\|project: with that change unapproved"` | passed | 0 | 2431 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "project: nothing to verify exits 0\|project: nothing is written"` | passed | 0 | 2321 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: a low change on a capability stored high\|accept: open after accept\|high with an unchecked row and no decision is refused\|a high change with an unchecked row archives with its review"` | passed | 0 | 3148 ms | 5 |
| `npx vitest run tests/change/gates.test.ts tests/commands/status.test.ts -t "accept: not asked at high risk when every row is checked\|flow 2, high with every row checked: no acceptance is asked"` | passed | 0 | 3242 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: closed after fix, also when every row is checked\|fix, then refused until a newer run"` | passed | 0 | 2797 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: stale after editing the spec, when a row is unchecked\|a decision stays current after another verify run\|a decision goes stale after an edit"` | passed | 0 | 2816 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: not asked below high risk\|below high effective risk no acceptance is asked"` | passed | 0 | 1911 ms | 2 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance: without a risk map the rule is today"` | passed | 0 | 2417 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published, folder moved, one v 3 line\|a second archive is a no-op"` | passed | 0 | 2862 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a check failing at archive time: exit 1\|a failed latest run is not published on"` | passed | 0 | 2441 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|an edit to the intent after approval is refused\|high with an unchecked row and no decision is refused before anything runs"` | passed | 0 | 2892 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed\|since the run"` | passed | 0 | 3915 ms | 6 |
| `npx vitest run tests/archive/verified.test.ts -t "a spec edited while the checks run is refused\|edited while the checks run is refused"` | passed | 0 | 2614 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a change that only changes the spec of an existing capability still verifies\|a spec-only change takes the canonical intent\|flow 2: a spec-only change checks the inherited intent"` | passed | 0 | 2490 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/archive/archive-folder.test.ts -t "a folder in the way of one capability refuses the whole archive\|a dangling link at a publish target refuses\|openintend/intents linked to a folder outside the project refuses every capability\|the archive-folder refusal is listed with the other refusals"` | passed | 0 | 2578 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts -t "a failed earlier run is counted\|v 3 archive and verdict lines have the fixed key order\|a high-risk archive line keeps its review and corrects"` | passed | 0 | 2560 ms | 3 |
| `npx vitest run tests/verify/report.test.ts -t "countChanged counts only added and modified items"` | passed | 0 | 1595 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts tests/commands/ledger.test.ts -t "the verdict is picked from three numbered choices\|a later verdict is appended and wins\|the latest verdict for an ID wins"` | passed | 0 | 1852 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "an open change: exit 1, nothing written\|an ID that was never archived"` | passed | 0 | 2187 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts -t "mixed ledger: both listed\|summarise: a v 2 row keeps its overall\|summarise: legacy and unknown lines\|verdict and unknown lines among archive lines"` | passed | 0 | 2163 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts tests/verdict-evidence.test.ts -t "a performer named as a person is refused\|an implementer with a name after the agent name is refused\|nobody is named"` | passed | 0 | 3032 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts tests/commands/verify.test.ts tests/change/answers.test.ts tests/commands/verdict.test.ts -t "with one old-format warning\|project: old-format and spec-less capabilities are skipped\|an earlier accept-deviation opens the accept gate\|a v 2 archived change can be given a verdict"` | passed | 0 | 3147 ms | 4 |
| `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts tests/commands/ledger.test.ts -t "an archived change is written as corrects\|corrects naming an archived change is written to the line\|a corrected row names what corrected it"` | passed | 0 | 2476 ms | 3 |
| `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts -t "is refused with exit 1 and nothing written\|corrects naming a change that is not archived is refused\|a verdict line alone does not make a change archived"` | passed | 0 | 2093 ms | 5 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change"` | passed | 0 | 19599 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts -t "the README asks the person for an approval per change\|the README walks from new to ledger"` | passed | 0 | 1913 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name\|returns the configured name of a repository"` | passed | 0 | 2249 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"` | passed | 0 | 2522 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/gates.test.ts -t "with no git name a name must be typed\|returns null without a name\|returns null when git cannot be run\|recordIntentApproval refuses an empty name"` | passed | 0 | 2353 ms | 4 |
| `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"` | passed | 0 | 1842 ms | 1 |
| `npx vitest run tests/prompt.test.ts tests/commands/approve.test.ts tests/commands/accept.test.ts -t "three invalid answers give up\|approve --all: three invalid answers record nothing\|a decision typed as a word, an empty answer or a number outside the list records nothing"` | passed | 0 | 2910 ms | 3 |
| `npx vitest run tests/commands/gate.test.ts tests/change/gates.test.ts -t "flow 2: the intent gate, closed and open\|intent: stale after editing an intent file"` | passed | 0 | 1704 ms | 2 |
| `npx vitest run tests/commands/gate.test.ts -t "flow 2: accept below high risk is open\|flow 2: accept at high risk without an approval\|flow 2: the archive gate reads the last recorded verify run"` | passed | 0 | 2551 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot\|the decision is three numbered choices"` | passed | 0 | 2678 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/change/answers.test.ts -t "recordDecision stores the hashes and the run\|recordDecision refuses what accept refuses\|an earlier record is never rewritten"` | passed | 0 | 2891 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts tests/archive/archive.test.ts -t "a second archive is a no-op\|archiving again exits 0 and writes nothing"` | passed | 0 | 2527 ms | 2 |
| `npx vitest run tests/archive/archive.test.ts -t "existing ledger lines are untouched"` | passed | 0 | 2415 ms | 1 |
| `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk\|a new capability gets an intent template\|intent describes outcomes and Out of Scope\|spec --json has a template with CHECK"` | passed | 0 | 1821 ms | 4 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"` | passed | 0 | 4409 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed | 0 | 1831 ms | 2 |
| `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail\|through the built binary, with the real runner"` | passed | 0 | 3958 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"` | passed | 0 | 1662 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | passed | 0 | 1708 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive leaves the acceptance current and the checks must pass again"` | passed | 0 | 3317 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an unrelated archive of another capability the change touches"` | passed | 0 | 2453 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that is no longer unchecked ends no acceptance"` | passed | 0 | 1848 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "the five acceptances of docs-split"` | passed | 0 | 3662 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the change's own files ends the acceptance"` | passed | 0 | 2125 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an edit of the intent ends the acceptance"` | passed | 0 | 2146 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a criterion the change names, altered, removed or added"` | passed | 0 | 2733 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an outcome the change names that moved ends the acceptance"` | passed | 0 | 2817 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a constraint and the constraint check of the same name are told apart"` | passed | 0 | 2607 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a row that became unchecked, or is unchecked in other words"` | passed | 0 | 3370 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a change with complete files is bound to the whole canonical files"` | passed | 0 | 1745 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "several reasons are all named"` | passed | 0 | 2073 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "canonical text that moved since the prompt was shown is another prompt"` | passed | 0 | 1716 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "a record of what an acceptance was made on that cannot be read"` | passed | 0 | 2024 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes"` | passed | 0 | 4729 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "the notice is printed with the label too"` | passed | 0 | 4859 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "in GitHub Actions the notice is an annotation"` | passed | 0 | 4700 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|differs only in bytes that are not text\|the label does not turn an edited change"` | passed | 0 | 13867 ms | 3 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "canonical text the archive did not write\|an intent that was altered before it was archived"` | passed | 0 | 10565 ms | 2 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "two archives in one pull request"` | passed | 0 | 5165 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a change bound to a whole canonical intent is reported"` | passed | 0 | 4511 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "once a moved item closed the gate the agent may correct the intents"` | passed | 0 | 2808 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "change.yaml stays protected, the gate stays closed"` | passed | 0 | 2820 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "an agent cannot open the door with an edit"` | passed | 0 | 2829 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason"` | passed | 0 | 2267 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "an older approval opens the door only when the history"` | passed | 0 | 2504 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change with a complete intent may be corrected"` | passed | 0 | 2054 ms | 1 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change whose files cannot be read keeps its intents protected"` | passed | 0 | 1876 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a first approval shows nothing about an earlier one"` | passed | 0 | 2080 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when a moved item is all that changed"` | passed | 0 | 3171 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "a corrected delta shows the old and the new text"` | passed | 0 | 3988 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edited section, a setting and a capability"` | passed | 0 | 2678 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an edit that changes no item"` | passed | 0 | 2434 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an intent sent back and unchanged says that nothing differs"` | passed | 0 | 3682 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "when the earlier text cannot be found"` | passed | 0 | 3451 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "approve --all shows the same block"` | passed | 0 | 2419 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "text that moves again after the prompt was shown"` | passed | 0 | 1615 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked again ends with the names of what changed"` | passed | 0 | 1593 ms | 1 |
| `npx vitest run tests/lasting-decisions/prompt.test.ts -t "an acceptance asked after a fix, and one whose text was not recorded"` | passed | 0 | 1910 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed | 0 | 5814 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "after the merge is committed with both lines kept"` | passed | 0 | 6955 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a conflict git shows with the text both sides started from"` | passed | 0 | 4202 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "it follows as often as the default branch moves"` | passed | 0 | 4662 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a verdict on the default branch publishes nothing"` | passed | 0 | 2776 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "with --json it says that the line was moved"` | passed | 0 | 5129 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "an archive whose ledger is in order is left alone"` | passed | 0 | 3348 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses during the merge"` | passed | 0 | 3418 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses after a merge"` | passed | 0 | 3321 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "when both published one capability it refuses with both lines kept"` | passed | 0 | 2523 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a line of the default branch that is missing or altered"` | passed | 0 | 2572 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "a merge of an older default branch is refused"` | passed | 0 | 3374 ms | 1 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "what cannot be told apart is refused\|a line of the default branch without content is refused"` | passed | 0 | 8753 ms | 2 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "docs/workflow.md says what ends a decision"` | passed | 0 | 739 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of approve and accept"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "the pages of archive and guard"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "CLAUDE.md says what an agent does"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario is edited"` | passed | 0 | 776 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario the change names is edited"` | passed | 0 | 812 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "the unchecked scenario or its criterion is edited"` | passed | 0 | 777 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling becomes unchecked"` | passed | 0 | 778 ms | 1 |
| `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "an acceptance recorded before the narrowing"` | passed | 0 | 766 ms | 1 |
| `npx vitest run tests/lasting-decisions/acceptance.test.ts -t "an acceptance recorded without what it was made on\|a fix answer still closes the gate"` | passed | 0 | 1004 ms | 2 |
| `npx vitest run tests/close-in-one-pr/self.test.ts` | passed | 0 | 2032 ms | 1 |
| `npx vitest run tests/lasting-decisions/docs.test.ts -t "nothing new is asked of a person\|no label is named that was not there"` | passed | 0 | 651 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 644 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed | 0 | 772 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed | 0 | 952 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed | 0 | 920 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed | 0 | 948 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed | 0 | 966 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"` | passed | 0 | 985 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "show: a project section"` | passed | 0 | 744 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed | 0 | 734 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed | 0 | 1281 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed | 0 | 1123 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed | 0 | 1038 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed | 0 | 1624 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed | 0 | 1398 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"` | passed | 0 | 1043 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed | 0 | 1208 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed | 0 | 1297 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"` | passed | 0 | 1198 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"` | passed | 0 | 835 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed | 0 | 886 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed | 0 | 862 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed | 0 | 914 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed | 0 | 1138 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the person steps are documented"` | passed | 0 | 845 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"` | passed | 0 | 1374 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: an unknown intent rule"` | passed | 0 | 836 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: lights off from new to archive"` | passed | 0 | 1737 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: checks still decide"` | passed | 0 | 1120 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"` | passed | 0 | 1203 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1088 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"` | passed | 0 | 1692 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"` | passed | 0 | 1755 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"` | passed | 0 | 1219 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"` | passed | 0 | 783 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"` | passed | 0 | 795 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"` | passed | 0 | 827 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the hook refuses a weaker policy"` | passed | 0 | 860 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1079 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1434 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 919 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1343 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 833 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2234 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 747 ms | 1 |

## Dropped checks

None.

## Failures

None.
