# Fidelity: draft-checks

Verified: run 2 at 2026-12-22T21:07:30.391Z, 108 of 108 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| draft-checks | outcome | A draft's mechanical faults are named | Validate names a draft's mechanical faults | passed | yes |  |  |
| draft-checks | outcome | The changes in flight are listed | Status and new list the changes in flight | passed | yes |  |  |
| draft-checks | outcome | The guides say what to run before review | The guides name what to run before review | passed | yes |  |  |
| draft-checks | outcome | The documentation says what the check cannot judge | The documentation states what the check cannot judge | passed | yes |  |  |
| draft-checks | criterion | Validate names a draft's mechanical faults | An outcome that names nothing observable, An observable outcome, A vague word, A result that shows only after the merge, A zone path at and below high risk, A delta, Only drafts, What a finding shows | passed | yes |  |  |
| draft-checks | scenario | An outcome that names nothing observable | `npx vitest run tests/draft-checks.test.ts -t "draft finding: an outcome that names nothing observable"` | passed | yes | new | run 1 |
| draft-checks | scenario | An observable outcome | `npx vitest run tests/draft-checks.test.ts -t "draft finding: a term in backticks, a number or a seen word is observable"` | passed | yes | new | run 1 |
| draft-checks | scenario | A vague word | `npx vitest run tests/draft-checks.test.ts -t "draft finding: a vague word in an outcome or a constraint"` | passed | yes | new | run 1 |
| draft-checks | scenario | A result that shows only after the merge | `npx vitest run tests/draft-checks.test.ts -t "draft finding: an outcome whose only result shows after the merge"` | passed | yes | new | run 1 |
| draft-checks | scenario | A zone path at and below high risk | `npx vitest run tests/draft-checks.test.ts -t "draft finding: a zone path in a draft below high risk"` | passed | yes | new | run 1 |
| draft-checks | scenario | A delta | `npx vitest run tests/draft-checks.test.ts -t "draft finding: a delta is checked for what it adds or modifies"` | passed | yes | new | run 1 |
| draft-checks | scenario | Only drafts | `npx vitest run tests/draft-checks.test.ts -t "draft finding: an approved intent and a canonical intent get none"` | passed | yes | new | run 1 |
| draft-checks | scenario | What a finding shows | `npx vitest run tests/draft-checks.test.ts -t "draft finding: each finding has its code, its item and the agent's step, also with --json"` | passed | yes | new | run 1 |
| draft-checks | criterion | Status and new list the changes in flight | A shared capability, A shared zone, Nothing in flight, New prints the list | passed | yes |  |  |
| draft-checks | scenario | A shared capability | `npx vitest run tests/draft-checks.test.ts -t "in flight: a change that touches the same capability is listed"` | passed | yes | new | run 1 |
| draft-checks | scenario | A shared zone | `npx vitest run tests/draft-checks.test.ts -t "in flight: a change that names a path in the same zone is listed"` | passed | yes | new | run 1 |
| draft-checks | scenario | Nothing in flight | `npx vitest run tests/draft-checks.test.ts -t "in flight: status says when there are none"` | passed | yes | new | run 1 |
| draft-checks | scenario | New prints the list | `npx vitest run tests/draft-checks.test.ts -t "in flight: new prints the list after writing the change"` | passed | yes | new | run 1 |
| draft-checks | criterion | The guides name what to run before review | The rule in both guides | passed | yes |  |  |
| draft-checks | scenario | The rule in both guides | `npx vitest run tests/draft-checks.test.ts -t "guides: intent and elicit say what to run before review"` | passed | yes | new | run 1 |
| draft-checks | criterion | The documentation states what the check cannot judge | The three pages | passed | yes |  |  |
| draft-checks | scenario | The three pages | `npx vitest run tests/draft-checks.test.ts -t "docs: the pages list the findings and the in-flight list and say what they cannot judge"` | passed | yes | new | run 1 |
| draft-checks | criterion | Findings and the list change no decision | A faulty draft beside a clean one, No option turns a finding into an error | passed | yes |  |  |
| draft-checks | scenario | A faulty draft beside a clean one | `npx vitest run tests/draft-checks.test.ts -t "never a gate: a draft with every finding is decided like one with none"` | passed | yes | new | run 1 |
| draft-checks | scenario | No option turns a finding into an error | `npx vitest run tests/draft-checks.test.ts -t "never a gate: no option makes a finding an error"` | passed | yes | new | run 1 |
| draft-checks | criterion | The rules are fixed text read from the checkout | Every word of the dialogue's lists, Nothing is written, No model, no network, no new dependency | passed | yes |  |  |
| draft-checks | scenario | Every word of the dialogue's lists | `npx vitest run tests/draft-checks.test.ts -t "fixed rules: every word of the dialogue's lists is found"` | passed | yes | new | run 1 |
| draft-checks | scenario | Nothing is written | `npx vitest run tests/draft-checks.test.ts -t "fixed rules: validate and status write nothing"` | passed | yes | new | run 1 |
| draft-checks | scenario | No model, no network, no new dependency | `npx vitest run tests/draft-checks.test.ts -t "fixed rules: no model, no network, no new dependency"` | passed | yes | new | run 1 |
| draft-checks | constraint | A warning is never a gate | Findings and the list change no decision | passed | yes |  |  |
| draft-checks | constraint | Fixed rules from the checkout | The rules are fixed text read from the checkout | passed | yes |  |  |
| draft-checks | assumption | What an outcome's text is |  |  | yes |  |  |
| draft-checks | assumption | Terms in backticks are names |  |  | yes |  |  |
| draft-checks | assumption | One finding per item |  |  | yes |  |  |
| draft-checks | assumption | A delta's items |  |  | yes |  |  |
| draft-checks | assumption | The risk a zone path is judged at |  |  | yes |  |  |
| draft-checks | assumption | New is silent when nothing is in flight |  |  | yes |  |  |
| draft-checks | assumption | A change that cannot be read is still in flight |  |  | yes |  |  |
| draft-checks | assumption | The rule is in the delta guide too |  |  | yes |  |  |
| draft-checks | assumption | Where the unserved rule is lifted |  |  | yes |  |  |
| intent-first-workflow | outcome | An intent holds outcomes, not scenarios | An intent holds outcomes and is checked at its risk | passed |  |  |  |
| intent-first-workflow | outcome | Intent requirements scale with risk | An intent holds outcomes and is checked at its risk | passed |  |  |  |
| intent-first-workflow | outcome | A spec is checked against its intent | A spec is checked against its intent, An intent may stand without its spec | passed | yes |  |  |
| intent-first-workflow | outcome | Deltas work for intents and specs | Deltas work for intents and specs | passed |  |  |  |
| intent-first-workflow | outcome | Old-format capabilities are replaced whole | Deltas work for intents and specs | passed |  |  |  |
| intent-first-workflow | outcome | One approval covers the intent | One approval covers the intent | passed |  |  |  |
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
| intent-first-workflow | criterion | One approval covers the intent | The spec is edited after approval, The intent is edited after approval, What the approval covers, Another change is archived first, An unrelated archive, Approving something other than the intent, The policy opens it | passed |  |  |  |
| intent-first-workflow | scenario | The spec is edited after approval | `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md\|of an approved flow 2 change passes"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The intent is edited after approval | `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing\|flow 2: the intent gate, closed and open"` | passed |  | regression | regression |
| intent-first-workflow | scenario | What the approval covers | `npx vitest run tests/change/hashes.test.ts -t "changes approval\|does not change approval\|editing implementer or performers changes no hash"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Another change is archived first | `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent\|a named item altered by another archive closes the gate"` | passed |  | regression | regression |
| intent-first-workflow | scenario | An unrelated archive | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Approving something other than the intent | `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The policy opens it | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed |  | regression | regression |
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
| intent-first-workflow | criterion | An intent may stand without its spec | An intent delta without a spec delta, The intent-only state does not open a build, What the change leaves alone or removes is still reported | passed | yes |  |  |
| intent-first-workflow | scenario | An intent delta without a spec delta | `npx vitest run tests/commands/validate.test.ts -t "an intent may stand without its spec"` | passed | yes | new | run 1 |
| intent-first-workflow | scenario | The intent-only state does not open a build | `npx vitest run tests/commands/verify.test.ts -t "an intent without its spec is refused by verify"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | What the change leaves alone or removes is still reported | `npx vitest run tests/commands/validate.test.ts -t "an intent without its spec still reports what the change leaves alone or removes"` | passed | yes | new | run 1 |
| intent-first-workflow | constraint | The spec is never approved | One approval covers the intent | passed |  |  |  |
| intent-first-workflow | constraint | No person's act without a terminal | The owner's commands need a person | passed |  |  |  |
| intent-first-workflow | constraint | Nobody is named in the ledger | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | constraint | Plain files and existing dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed |  | regression | regression |
| intent-first-workflow | constraint | Commands run as the user | `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail\|through the built binary, with the real runner"`, `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"` | passed |  | regression | regression |
| intent-first-workflow | constraint | Old records stay readable | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | constraint | Git is optional for a name | A name is offered and answers are checked | passed |  |  |  |
| intent-first-workflow | constraint | Not safe against interruption or concurrent use | `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | passed |  | regression | regression |
| intent-first-workflow | constraint | Example data stays separate | The walkthrough is replayed | passed |  |  |  |
| intent-first-workflow | constraint | The intent-only state ends before a build counts | An intent may stand without its spec | passed | yes |  |  |
| intent-first-workflow | assumption | Existing tests, declared as baselines |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- intent-first-workflow / scenario / The intent-only state does not open a build: verify and the red run already refuse an uncovered changed item; this change keeps it so

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/draft-checks.test.ts -t "draft finding: an outcome that names nothing observable"` | passed | 0 | 3058 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "draft finding: a term in backticks, a number or a seen word is observable"` | passed | 0 | 3430 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "draft finding: a vague word in an outcome or a constraint"` | passed | 0 | 3140 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "draft finding: an outcome whose only result shows after the merge"` | passed | 0 | 2944 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "draft finding: a zone path in a draft below high risk"` | passed | 0 | 3315 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "draft finding: a delta is checked for what it adds or modifies"` | passed | 0 | 3102 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "draft finding: an approved intent and a canonical intent get none"` | passed | 0 | 3339 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "draft finding: each finding has its code, its item and the agent's step, also with --json"` | passed | 0 | 3201 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "in flight: a change that touches the same capability is listed"` | passed | 0 | 3048 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "in flight: a change that names a path in the same zone is listed"` | passed | 0 | 3552 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "in flight: status says when there are none"` | passed | 0 | 3137 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "in flight: new prints the list after writing the change"` | passed | 0 | 3392 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "guides: intent and elicit say what to run before review"` | passed | 0 | 2748 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "docs: the pages list the findings and the in-flight list and say what they cannot judge"` | passed | 0 | 2729 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "never a gate: a draft with every finding is decided like one with none"` | passed | 0 | 8608 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "never a gate: no option makes a finding an error"` | passed | 0 | 3999 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "fixed rules: every word of the dialogue's lists is found"` | passed | 0 | 3004 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "fixed rules: validate and status write nothing"` | passed | 0 | 3102 ms | 1 |
| `npx vitest run tests/draft-checks.test.ts -t "fixed rules: no model, no network, no new dependency"` | passed | 0 | 2759 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts tests/commands/validate.test.ts -t "scenario-in-intent\|lower-case given/when/then and prose are not scenarios\|flow 2: a scenario in the intent is an error on its line"` | passed | 0 | 3427 ms | 6 |
| `npx vitest run tests/intent/intent-file.test.ts -t "no-outcome at standard and high\|standard without Domain Context is missing-element\|standard does not require Constraints"` | passed | 0 | 2044 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|no-outcome-or-constraint at low\|low does not require Domain Context or Outcomes"` | passed | 0 | 2196 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "high requires all six\|high with an empty Out of Scope is empty-element"` | passed | 0 | 2248 ms | 2 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts tests/risk-policy.test.ts -t "required sections: without a risk map the issues are today\|reading the policy: no risk map gives today"` | passed | 0 | 2582 ms | 2 |
| `npx vitest run tests/intent/spec-file.test.ts -t "outcome-not-served at standard and high\|at low an unserved outcome is not an error"` | passed | 0 | 2100 ms | 2 |
| `npx vitest run tests/intent/spec-file.test.ts -t "criterion-without-serves\|unknown-serves\|served names match outcomes and constraints"` | passed | 0 | 2037 ms | 4 |
| `npx vitest run tests/intent/spec-file.test.ts -t "scenario-check-none, at the check line\|scenario-without-check\|criterion-without-scenario"` | passed | 0 | 2288 ms | 3 |
| `npx vitest run tests/intent/spec-file.test.ts -t "constraint-not-covered\|a constraint served by a criterion needs no constraint check\|a constraint check of none .reason. is accepted"` | passed | 0 | 2128 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds a criterion with its scenarios after the last criterion\|adds, modifies and removes a criterion with scenarios"` | passed | 0 | 2692 ms | 2 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|replaces the prose section"` | passed | 0 | 2874 ms | 5 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "checking delta-item\|flow 2: delta issues are reported against the delta with their line"` | passed | 0 | 3307 ms | 1 |
| `npx vitest run tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a delta against an old-format c\|an old-format capability needs a complete\|complete new files over an old-format capability are fine\|a complete intent may replace an old-format canonical intent"` | passed | 0 | 3626 ms | 6 |
| `npx vitest run tests/commands/validate.test.ts -t "with one old-format warning"` | passed | 0 | 3310 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md\|of an approved flow 2 change passes"` | passed | 0 | 3436 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing\|flow 2: the intent gate, closed and open"` | passed | 0 | 2942 ms | 3 |
| `npx vitest run tests/change/hashes.test.ts -t "changes approval\|does not change approval\|editing implementer or performers changes no hash"` | passed | 0 | 2480 ms | 10 |
| `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent\|a named item altered by another archive closes the gate"` | passed | 0 | 2985 ms | 2 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 3167 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed | 0 | 3119 ms | 6 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"` | passed | 0 | 3586 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|^without a terminal: exit 2\|the CLI registers accept and refuses input\|piped input through the binary: exit 2"` | passed | 0 | 4375 ms | 5 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: a low change on a high capability shows the effective risk\|the prompt says what is asked next"` | passed | 0 | 3697 ms | 4 |
| `npx vitest run tests/public-interfaces.test.ts tests/invariants/labelled.test.ts tests/commands/approve.test.ts -t "no recording function is exported or reachable\|no file records an approval, a decision or a review itself\|the published package contains no test helpers"` | passed | 0 | 12235 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: choice 2 records nothing\|input that ends before the confirmation records nothing\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 3193 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts -t "all checks pass: exit 0"` | passed | 0 | 3320 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "one command named by three scenarios runs once\|runChecks runs each distinct command once"` | passed | 0 | 2993 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "a spec whose only check is none: no check ran, exit 1"` | passed | 0 | 2897 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec\|one failing check: exit 1"` | passed | 0 | 3178 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts tests/archive/verified.test.ts -t "a validation error runs nothing and writes nothing\|a capability with an intent and no spec is refused\|an intent without a spec is refused before anything runs"` | passed | 0 | 3288 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "a timed-out check fails the run\|shellRunner: pass, fail, timeout\|a check stopped at the time limit leaves no process running"` | passed | 0 | 6313 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts -t "verify.timeout_seconds sets the limit"` | passed | 0 | 2931 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "project: a failing canonical check fails it\|project: canonical checks pass"` | passed | 0 | 3018 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "project: a failure in a capability an approved flow-2 change touches is pending\|project: with that change unapproved"` | passed | 0 | 3008 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "project: nothing to verify exits 0\|project: nothing is written"` | passed | 0 | 2950 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: a low change on a capability stored high\|accept: open after accept\|high with an unchecked row and no decision is refused\|a high change with an unchecked row archives with its review"` | passed | 0 | 3619 ms | 5 |
| `npx vitest run tests/change/gates.test.ts tests/commands/status.test.ts -t "accept: not asked at high risk when every row is checked\|flow 2, high with every row checked: no acceptance is asked"` | passed | 0 | 3712 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: closed after fix, also when every row is checked\|fix, then refused until a newer run"` | passed | 0 | 3654 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: stale after editing the spec, when a row is unchecked\|a decision stays current after another verify run\|a decision goes stale after an edit"` | passed | 0 | 3734 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: not asked below high risk\|below high effective risk no acceptance is asked"` | passed | 0 | 3286 ms | 2 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance: without a risk map the rule is today"` | passed | 0 | 3124 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published, folder moved, one v 3 line\|a second archive is a no-op"` | passed | 0 | 3421 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a check failing at archive time: exit 1\|a failed latest run is not published on"` | passed | 0 | 3609 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|an edit to the intent after approval is refused\|high with an unchecked row and no decision is refused before anything runs"` | passed | 0 | 3576 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed\|since the run"` | passed | 0 | 4708 ms | 6 |
| `npx vitest run tests/archive/verified.test.ts -t "a spec edited while the checks run is refused\|edited while the checks run is refused"` | passed | 0 | 3865 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a change that only changes the spec of an existing capability still verifies\|a spec-only change takes the canonical intent\|flow 2: a spec-only change checks the inherited intent"` | passed | 0 | 4139 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/archive/archive-folder.test.ts -t "a folder in the way of one capability refuses the whole archive\|a dangling link at a publish target refuses\|openintend/intents linked to a folder outside the project refuses every capability\|the archive-folder refusal is listed with the other refusals"` | passed | 0 | 3561 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts -t "a failed earlier run is counted\|v 3 archive and verdict lines have the fixed key order\|a high-risk archive line keeps its review and corrects"` | passed | 0 | 3587 ms | 3 |
| `npx vitest run tests/verify/report.test.ts -t "countChanged counts only added and modified items"` | passed | 0 | 2590 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts tests/commands/ledger.test.ts -t "the verdict is picked from three numbered choices\|a later verdict is appended and wins\|the latest verdict for an ID wins"` | passed | 0 | 2817 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "an open change: exit 1, nothing written\|an ID that was never archived"` | passed | 0 | 3026 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts -t "mixed ledger: both listed\|summarise: a v 2 row keeps its overall\|summarise: legacy and unknown lines\|verdict and unknown lines among archive lines"` | passed | 0 | 2920 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts tests/verdict-evidence.test.ts -t "a performer named as a person is refused\|an implementer with a name after the agent name is refused\|nobody is named"` | passed | 0 | 3935 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts tests/commands/verify.test.ts tests/change/answers.test.ts tests/commands/verdict.test.ts -t "with one old-format warning\|project: old-format and spec-less capabilities are skipped\|an earlier accept-deviation opens the accept gate\|a v 2 archived change can be given a verdict"` | passed | 0 | 4569 ms | 4 |
| `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts tests/commands/ledger.test.ts -t "an archived change is written as corrects\|corrects naming an archived change is written to the line\|a corrected row names what corrected it"` | passed | 0 | 3947 ms | 3 |
| `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts -t "is refused with exit 1 and nothing written\|corrects naming a change that is not archived is refused\|a verdict line alone does not make a change archived"` | passed | 0 | 3580 ms | 5 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change"` | passed | 0 | 28111 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts -t "the README asks the person for an approval per change\|the README walks from new to ledger"` | passed | 0 | 4006 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name\|returns the configured name of a repository"` | passed | 0 | 4108 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"` | passed | 0 | 3819 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/gates.test.ts -t "with no git name a name must be typed\|returns null without a name\|returns null when git cannot be run\|recordIntentApproval refuses an empty name"` | passed | 0 | 4527 ms | 4 |
| `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"` | passed | 0 | 3194 ms | 1 |
| `npx vitest run tests/prompt.test.ts tests/commands/approve.test.ts tests/commands/accept.test.ts -t "three invalid answers give up\|approve --all: three invalid answers record nothing\|a decision typed as a word, an empty answer or a number outside the list records nothing"` | passed | 0 | 5281 ms | 3 |
| `npx vitest run tests/commands/gate.test.ts tests/change/gates.test.ts -t "flow 2: the intent gate, closed and open\|intent: stale after editing an intent file"` | passed | 0 | 3922 ms | 2 |
| `npx vitest run tests/commands/gate.test.ts -t "flow 2: accept below high risk is open\|flow 2: accept at high risk without an approval\|flow 2: the archive gate reads the last recorded verify run"` | passed | 0 | 3081 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot\|the decision is three numbered choices"` | passed | 0 | 3876 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/change/answers.test.ts -t "recordDecision stores the hashes and the run\|recordDecision refuses what accept refuses\|an earlier record is never rewritten"` | passed | 0 | 3827 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts tests/archive/archive.test.ts -t "a second archive is a no-op\|archiving again exits 0 and writes nothing"` | passed | 0 | 3593 ms | 2 |
| `npx vitest run tests/archive/archive.test.ts -t "existing ledger lines are untouched"` | passed | 0 | 3134 ms | 1 |
| `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk\|a new capability gets an intent template\|intent describes outcomes and Out of Scope\|spec --json has a template with CHECK"` | passed | 0 | 2578 ms | 4 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"` | passed | 0 | 4130 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "an intent may stand without its spec"` | passed | 0 | 3722 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "an intent without its spec is refused by verify"` | passed | 0 | 3981 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "an intent without its spec still reports what the change leaves alone or removes"` | passed | 0 | 3652 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed | 0 | 3203 ms | 2 |
| `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail\|through the built binary, with the real runner"` | passed | 0 | 5803 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"` | passed | 0 | 2550 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | passed | 0 | 2424 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 4423 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4549 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 3420 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3840 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6812 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3272 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4292 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3037 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4612 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2733 ms | 1 |

## Dropped checks

None.

## Failures

None.
