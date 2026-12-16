# Fidelity: newcomer-fixes

Verified: run 6 at 2026-12-16T14:50:26.680Z, 105 of 105 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| change-authoring | outcome | A change can be started with one command | New scaffolds a change | passed |  |  |  |
| change-authoring | outcome | Starting never overwrites | New never overwrites | passed |  |  |  |
| change-authoring | outcome | A fresh change is not yet valid | A fresh change is not yet valid | passed |  |  |  |
| change-authoring | outcome | Status says where a change stands and what is next | Status says where a change stands | passed |  |  |  |
| change-authoring | outcome | Status lists open changes | Status lists open changes | passed |  |  |  |
| change-authoring | outcome | Instructions come from the tool | Instructions come from the tool | passed |  |  |  |
| change-authoring | outcome | An intent can be seen in outline | An intent can be seen in outline | passed |  |  |  |
| change-authoring | outcome | Agents can read every answer | Agents can read every answer | passed |  |  |  |
| change-authoring | outcome | A rule set starts from a rule-set template | New writes a rule-set template for a rule set | passed | yes |  |  |
| change-authoring | criterion | New scaffolds a change | A new capability, An existing capability, Risk and implementer, The same capability twice, and a nested one, Filled in and valid | passed |  |  |  |
| change-authoring | scenario | A new capability | `npx vitest run tests/commands/new.test.ts -t "a new capability gets an intent template"` | passed |  | regression | regression |
| change-authoring | scenario | An existing capability | `npx vitest run tests/commands/new.test.ts -t "a new-format capability gets a delta template\|an old-format capability gets a complete intent"` | passed |  | regression | regression |
| change-authoring | scenario | Risk and implementer | `npx vitest run tests/commands/new.test.ts -t "risk and implementer are recorded with an empty approvals list\|change.yaml has flow 2 right after risk\|defaults are the project default risk"` | passed |  | regression | regression |
| change-authoring | scenario | The same capability twice, and a nested one | `npx vitest run tests/commands/new.test.ts -t "the same capability twice is created once\|a nested capability creates nested folders"` | passed |  | regression | regression |
| change-authoring | scenario | Filled in and valid | `npx vitest run tests/commands/new.test.ts -t "the intent template passes validate at low\|the delta template passes validate at low"` | passed |  | regression | regression |
| change-authoring | criterion | New never overwrites | The ID was archived before, The ID is open, Names that are not valid | passed |  |  |  |
| change-authoring | scenario | The ID was archived before | `npx vitest run tests/commands/new.test.ts -t "an ID in the ledger\|an ID with an archive folder but no ledger event\|an archive folder of a longer ID does not count"` | passed |  | regression | regression |
| change-authoring | scenario | The ID is open | `npx vitest run tests/commands/new.test.ts -t "an open change ID"` | passed |  | regression | regression |
| change-authoring | scenario | Names that are not valid | `npx vitest run tests/commands/new.test.ts -t "is a usage error and writes nothing"` | passed |  | regression | regression |
| change-authoring | criterion | A fresh change is not yet valid | Validating straight after `new`, A project's own template | passed |  |  |  |
| change-authoring | scenario | Validating straight after `new` | `npx vitest run tests/commands/new.test.ts -t "a new capability fails validate with empty required elements\|fails validate as delta-empty\|a high-risk new capability fails validate too"` | passed |  | regression | regression |
| change-authoring | scenario | A project's own template | `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed |  | regression | regression |
| change-authoring | criterion | Status says where a change stands | From approval to archive, The owner's decisions, The intent does not validate, Never the wrong hands, An archived ID | passed |  |  |  |
| change-authoring | scenario | From approval to archive | `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive\|flow 2: human output shows the three gates"` | passed |  | regression | regression |
| change-authoring | scenario | The owner's decisions | `npx vitest run tests/commands/status.test.ts -t "flow 2, high with an unchecked row: walked through"` | passed |  | regression | regression |
| change-authoring | scenario | The intent does not validate | `npx vitest run tests/commands/status.test.ts -t "an intent with validation errors: fix them first\|a delta that does not fit: fix it first\|flow 2: validation errors come first"` | passed |  | regression | regression |
| change-authoring | scenario | Never the wrong hands | `npx vitest run tests/status.test.ts -t "s step is never reported as the implementer"` | passed |  | regression | regression |
| change-authoring | scenario | An archived ID | `npx vitest run tests/commands/status.test.ts -t "an archived ID says when it was archived"` | passed |  | regression | regression |
| change-authoring | criterion | Status lists open changes | Two open changes, No open change, One that cannot be read | passed |  |  |  |
| change-authoring | scenario | Two open changes | `npx vitest run tests/commands/status.test.ts -t "the list form with two open changes, sorted by ID\|the list form with one open change"` | passed |  | regression | regression |
| change-authoring | scenario | No open change | `npx vitest run tests/commands/status.test.ts -t "the list form with no open changes"` | passed |  | regression | regression |
| change-authoring | scenario | One that cannot be read | `npx vitest run tests/commands/status.test.ts -t "does not stop the list"` | passed |  | regression | regression |
| change-authoring | criterion | Instructions come from the tool | Asking about a delta, Every artefact, No copies in the project | passed |  |  |  |
| change-authoring | scenario | Asking about a delta | `npx vitest run tests/commands/instructions.test.ts -t "delta names every operation and every delta issue code"` | passed |  | regression | regression |
| change-authoring | scenario | Every artefact | `npx vitest run tests/commands/instructions.test.ts -t "prints its template\|the intent and delta templates are the ones\|the artefacts include spec\|instructions loop prints the contract\|elicit tells the agent"` | passed |  | regression | regression |
| change-authoring | scenario | No copies in the project | `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders\|the built-in templates as project templates are valid"` | passed |  | regression | regression |
| change-authoring | criterion | An intent can be seen in outline | A capability, A scenario under the wrong criterion, Outline of a change with a delta, One name for two things | passed |  |  |  |
| change-authoring | scenario | A capability | `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a capability: its name, then an unmarked outline\|a new-format capability: outcomes, constraints, then criteria\|outcomes, constraints, then criteria with what they serve\|lists criteria with their scenarios, then constraints"` | passed |  | regression | regression |
| change-authoring | scenario | A scenario under the wrong criterion | `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a misplaced scenario is shown under the criterion it sits in\|a misplaced scenario is listed under the criterion it sits in"` | passed |  | regression | regression |
| change-authoring | scenario | Outline of a change with a delta | `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a change with a delta: markers\|a modified criterion is marked\|a flow 2 change with deltas marks what it adds\|a flow 2 change removing a constraint marks it removed\|added, modified and removed outcomes"` | passed |  | regression | regression |
| change-authoring | scenario | One name for two things | `npx vitest run tests/commands/show.test.ts -t "a name that is both a change and a capability shows the change"` | passed |  | regression | regression |
| change-authoring | criterion | Agents can read every answer | Status as JSON, Instructions and outlines as JSON, An unknown artefact, Outside a project, or a name that is not there | passed |  |  |  |
| change-authoring | scenario | Status as JSON | `npx vitest run tests/commands/status.test.ts -t "flow 2: --json has change, risk, flow, gates\|the built binary prints status as JSON"` | passed |  | regression | regression |
| change-authoring | scenario | Instructions and outlines as JSON | `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts -t "json prints the instructions object with keys in order\|--json for a capability\|--json for a change\|a new-format capability as JSON\|a flow 2 change as JSON"` | passed |  | regression | regression |
| change-authoring | scenario | An unknown artefact | `npx vitest run tests/commands/instructions.test.ts -t "an unknown artefact is a usage error that lists the artefacts"` | passed |  | regression | regression |
| change-authoring | scenario | Outside a project, or a name that is not there | `npx vitest run tests/commands/new.test.ts tests/commands/status.test.ts tests/commands/instructions.test.ts tests/commands/show.test.ts -t "outside a project exits 2\|outside a project is a usage error\|an unknown ID and a folder outside a project exit 2\|an unknown name is a usage error"` | passed |  | regression | regression |
| change-authoring | criterion | New writes a rule-set template for a rule set | The project rule set, A context's rule set, The interview asks only what a rule set has, The documentation names the command | passed | yes |  |  |
| change-authoring | scenario | The project rule set | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: project rule-set template"` | passed | yes | new | run 1 |
| change-authoring | scenario | A context's rule set | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: context rule-set template"` | passed | yes | new | run 1 |
| change-authoring | scenario | The interview asks only what a rule set has | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: rule-set interview"` | passed | yes | new | run 1 |
| change-authoring | scenario | The documentation names the command | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: rule-set start documented"` | passed | yes | new | run 1 |
| change-authoring | constraint | Read or scaffold only | `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts tests/commands/status.test.ts -t "writes nothing"`, `npx vitest run tests/commands/new.test.ts -t "stdout lists the created paths"` | passed |  | regression | regression |
| change-authoring | constraint | Guidance lives in the code | Instructions come from the tool | passed |  |  |  |
| change-authoring | constraint | Plain files and existing dependencies | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| change-authoring | constraint | Runtime | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| change-authoring | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| intent-format | outcome | Six elements recognised | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Itemised criteria and constraints | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Code blocks ignored | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Canonical capabilities keep their validation risk | A capability is checked at its own risk | passed |  |  |  |
| intent-format | outcome | Stored risk never falls | A capability is checked at its own risk | passed |  |  |  |
| intent-format | outcome | A delta is applied to the canonical intent | Deltas are applied as text | passed |  |  |  |
| intent-format | outcome | Deltas that do not fit are reported | Deltas that do not fit are reported | passed |  |  |  |
| intent-format | outcome | The merged intent is what is validated | Deltas that do not fit are reported | passed |  |  |  |
| intent-format | outcome | Structural mistakes reported | Structural mistakes are errors | passed |  |  |  |
| intent-format | outcome | An old-format canonical intent is named, not judged | An old-format canonical intent is named, not judged | passed |  |  |  |
| intent-format | outcome | Machine-readable results | Results are readable by tools | passed |  |  |  |
| intent-format | outcome | Self-validation | The repository checks itself | passed |  |  |  |
| intent-format | outcome | An item with no text or a placeholder name is refused | An empty or placeholder item is an error in a change | passed | yes |  |  |
| intent-format | criterion | Old-format files are parsed into elements and items | Windows line endings and lower-case heading, A criterion with two scenarios, An example inside a fence, Empty or misplaced text | passed |  |  |  |
| intent-format | scenario | Windows line endings and lower-case heading | `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated\|title and six elements"` | passed |  | regression | regression |
| intent-format | scenario | A criterion with two scenarios | `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios\|constraints are itemised"` | passed |  | regression | regression |
| intent-format | scenario | An example inside a fence | `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored\|a fence line with an info string does not close\|a fence closes only with the same character\|up to three spaces of indent"` | passed |  | regression | regression |
| intent-format | scenario | Empty or misplaced text | `npx vitest run tests/intent/parse.test.ts -t "empty input\|a criterion outside Success Criteria is not an item"` | passed |  | regression | regression |
| intent-format | criterion | A capability is checked at its own risk | A low-risk capability in a standard-default project, A capability without stored risk, Stored risk that is not a risk class, The risk option, A low-risk edit to a standard capability, A new capability keeps the change's risk, An approved statement lowers it | passed |  |  |  |
| intent-format | scenario | A low-risk capability in a standard-default project | `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"` | passed |  | regression | regression |
| intent-format | scenario | A capability without stored risk | `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default\|default risk comes from config.yaml"` | passed |  | regression | regression |
| intent-format | scenario | Stored risk that is not a risk class | `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"` | passed |  | regression | regression |
| intent-format | scenario | The risk option | `npx vitest run tests/commands/validate.test.ts -t "risk overrides\|invalid --risk exits 2\|risk comes from change.yaml"` | passed |  | regression | regression |
| intent-format | scenario | A low-risk edit to a standard capability | `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls\|a replaced capability with no stored risk keeps at least the project default\|storedRisk never falls"` | passed |  | regression | regression |
| intent-format | scenario | A new capability keeps the change's risk | `npx vitest run tests/change/merged.test.ts -t "storedRisk never falls below the canonical risk"` | passed |  | regression | regression |
| intent-format | scenario | An approved statement lowers it | `npx vitest run tests/stored-risk.test.ts -t "a statement lowers the stored risk"` | passed |  | regression | regression |
| intent-format | criterion | Deltas that do not fit are reported | Modifying something that is not there, Each other way a delta does not fit, Delta for a new capability, Delta for an old-format capability, Both files in one folder, A delta that removes the only outcome, The risk of the merged intent | passed |  |  |  |
| intent-format | scenario | Modifying something that is not there | `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing\|delta issues are reported against the delta file"` | passed |  | regression | regression |
| intent-format | scenario | Each other way a delta does not fit | `npx vitest run tests/intent/section-delta.test.ts -t "delta-item-exists\|delta-removal-without-reason\|delta-unknown-operation\|delta-replace-not-allowed"` | passed |  | regression | regression |
| intent-format | scenario | Delta for a new capability | `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability\|a delta for a capability that does not exist is reported"` | passed |  | regression | regression |
| intent-format | scenario | Delta for an old-format capability | `npx vitest run tests/commands/validate.test.ts -t "a delta against an old-format canonical intent is refused"` | passed |  | regression | regression |
| intent-format | scenario | Both files in one folder | `npx vitest run tests/commands/validate.test.ts -t "intent.md and delta.md together are reported"` | passed |  | regression | regression |
| intent-format | scenario | A delta that removes the only outcome | `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only outcome is reported for the merged intent"` | passed |  | regression | regression |
| intent-format | scenario | The risk of the merged intent | `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"` | passed |  | regression | regression |
| intent-format | criterion | Structural mistakes are errors | An item heading at the wrong level, An unfilled template, Duplicates and a missing title | passed |  |  |  |
| intent-format | scenario | An item heading at the wrong level | `npx vitest run tests/intent/intent-file.test.ts -t "mislevelled-heading"` | passed |  | regression | regression |
| intent-format | scenario | An unfilled template | `npx vitest run tests/intent/intent-file.test.ts -t "empty-element"` | passed |  | regression | regression |
| intent-format | scenario | Duplicates and a missing title | `npx vitest run tests/intent/intent-file.test.ts -t "duplicate-element\|duplicate-item for outcomes and for constraints\|missing-title"` | passed |  | regression | regression |
| intent-format | criterion | Results are readable by tools | Run outside a project, Warnings only, Errors, The JSON document | passed |  |  |  |
| intent-format | scenario | Run outside a project | `npx vitest run tests/commands/validate.test.ts -t "outside a project exits 2\|unreadable config exits 2 without a stack trace\|missing path exits 2"` | passed |  | regression | regression |
| intent-format | scenario | Warnings only | `npx vitest run tests/commands/validate.test.ts -t "warnings alone exit 0\|clean project exits 0"` | passed |  | regression | regression |
| intent-format | scenario | Errors | `npx vitest run tests/commands/validate.test.ts -t "errors exit 1 and name the file\|issue lines carry path, line, level and code"` | passed |  | regression | regression |
| intent-format | scenario | The JSON document | `npx vitest run tests/commands/validate.test.ts -t "json shape is stable and files are sorted"` | passed |  | regression | regression |
| intent-format | criterion | The repository checks itself | The repository checks itself | passed |  |  |  |
| intent-format | scenario | The repository checks itself | `npx vitest run tests/self.test.ts -t "own repository validates"` | passed |  | regression | regression |
| intent-format | criterion | An old-format canonical intent is named, not judged | An old-format intent with an element missing | passed |  |  |  |
| intent-format | scenario | An old-format intent with an element missing | `npx vitest run tests/earlier-workflow.test.ts -t "an old-format canonical intent gets one warning and is outlined"` | passed |  | regression | regression |
| intent-format | criterion | Deltas are applied as text | Add, modify and remove, Replace a prose element, Bytes that are kept, A delta that does not fit | passed |  |  |  |
| intent-format | scenario | Add, modify and remove | `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|removes an outcome\|modifies an intent constraint"` | passed |  | regression | regression |
| intent-format | scenario | Replace a prose element | `npx vitest run tests/intent/section-delta.test.ts -t "replaces the prose section"` | passed |  | regression | regression |
| intent-format | scenario | Bytes that are kept | `npx vitest run tests/intent/section-delta.test.ts -t "CRLF canonical with an LF delta\|a canonical without a final newline\|an item followed by a fenced block"` | passed |  | regression | regression |
| intent-format | scenario | A delta that does not fit | `npx vitest run tests/intent/section-delta.test.ts -t "a delta that does not fit leaves the canonical text unchanged"` | passed |  | regression | regression |
| intent-format | criterion | An empty or placeholder item is an error in a change | A template outcome left unfilled, A named constraint with no text, A canonical file is warned, not failed | passed | yes |  |  |
| intent-format | scenario | A template outcome left unfilled | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: placeholder outcome"` | passed | yes | new | run 1 |
| intent-format | scenario | A named constraint with no text | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: empty constraint"` | passed | yes | new | run 1 |
| intent-format | scenario | A canonical file is warned, not failed | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: canonical empty item warns"` | passed | yes | new | run 1 |
| intent-format | constraint | Pure core | `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"` | passed |  | regression | regression |
| intent-format | constraint | No Markdown library | `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module\|runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| intent-format | constraint | Complete files remain valid | `npx vitest run tests/commands/validate.test.ts tests/archive/archive.test.ts -t "a complete intent may replace an old-format canonical intent\|one change with a delta for one capability and a complete file for another"` | passed |  | regression | regression |
| intent-format | constraint | Applying is text surgery, not regeneration | Deltas are applied as text | passed |  |  |  |
| intent-format | constraint | One line on failure | `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed |  | regression | regression |
| intent-format | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| intent-format | assumption | A canonical intent in neither format |  |  |  |  |  |
| ivk | outcome | Intent lives in the repository | Intent and spec live in the repository | passed |  |  |  |
| ivk | outcome | Every change follows one workflow | Every change follows one workflow | passed |  |  |  |
| ivk | outcome | A person's decisions are enforced by gates | A person's decisions are enforced by gates | passed |  |  |  |
| ivk | outcome | Every archived change is checked and recorded | Every archived change is checked and recorded | passed |  |  |  |
| ivk | outcome | What is asked scales with risk | What is asked scales with risk | passed |  |  |  |
| ivk | outcome | The tool is built with itself | The tool is built with itself | passed |  |  |  |
| ivk | outcome | Wrong usage exits 2 for every command | Every usage error exits 2 | passed | yes |  |  |
| ivk | criterion | Intent and spec live in the repository | A capability is described | passed |  |  |  |
| ivk | scenario | A capability is described | `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed |  | regression | regression |
| ivk | criterion | Every change follows one workflow | A change from start to finish, A change is archived, A delta is merged | passed |  |  |  |
| ivk | scenario | A change from start to finish | `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed |  | regression | regression |
| ivk | scenario | A change is archived | `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed |  | regression | regression |
| ivk | scenario | A delta is merged | `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed |  | regression | regression |
| ivk | criterion | A person's decisions are enforced by gates | Approval is missing, Edited after approval, Something no check shows, An agent tries to decide, Any order of steps | passed |  |  |  |
| ivk | scenario | Approval is missing | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed |  | regression | regression |
| ivk | scenario | Edited after approval | `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed |  | regression | regression |
| ivk | scenario | Something no check shows | `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed |  | regression | regression |
| ivk | scenario | An agent tries to decide | `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed |  | regression | regression |
| ivk | scenario | Any order of steps | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| ivk | criterion | Every archived change is checked and recorded | Archive of failing work, Archive refused before its checks, One line per archived change, A human and an agent, A command that cannot run, A write that is interrupted | passed |  |  |  |
| ivk | scenario | Archive of failing work | `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed |  | regression | regression |
| ivk | scenario | Archive refused before its checks | `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed |  | regression | regression |
| ivk | scenario | One line per archived change | `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed |  | regression | regression |
| ivk | scenario | A human and an agent | `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed |  | regression | regression |
| ivk | scenario | A command that cannot run | `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed |  | regression | regression |
| ivk | scenario | A write that is interrupted | `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed |  | regression | regression |
| ivk | criterion | What is asked scales with risk | A low-risk change, Who accepts | passed |  |  |  |
| ivk | scenario | A low-risk change | `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed |  | regression | regression |
| ivk | scenario | Who accepts | `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed |  | regression | regression |
| ivk | criterion | The tool is built with itself | The repository checks itself, Every capability came through a change, A step done by hand is listed | passed |  |  |  |
| ivk | scenario | The repository checks itself | `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed |  | regression | regression |
| ivk | scenario | Every capability came through a change | `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed |  | regression | regression |
| ivk | scenario | A step done by hand is listed | `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed |  | regression | regression |
| ivk | criterion | Every usage error exits 2 | A typo in loop is not keep working, Each kind of parser error, JSON, help and version, The documentation says so | passed | yes |  |  |
| ivk | scenario | A typo in loop is not keep working | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: loop typo exits 2"` | passed | yes | new | run 1 |
| ivk | scenario | Each kind of parser error | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: parser errors exit 2"` | passed | yes | new | run 1 |
| ivk | scenario | JSON, help and version | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: json help version"` | passed | yes | new | run 1 |
| ivk | scenario | The documentation says so | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: usage exit documented"` | passed | yes | new | run 1 |
| ivk | constraint | No OpenSpec dependency | `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed |  | regression | regression |
| ivk | constraint | Platform | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| ivk | constraint | Minimal dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| ivk | constraint | Plain files only | `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"`, `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote, without gh"`, `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands\|publish.via command runs the publish command and nothing else publishes"` | passed |  | regression | regression |
| ivk | constraint | Agent-drivable | `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed |  | regression | regression |
| ivk | constraint | Failures are clear and leave nothing half-written | Every archived change is checked and recorded | passed |  |  |  |
| ivk | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| ivk | assumption | Building with the tool is shown by its traces |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/new.test.ts -t "a new capability gets an intent template"` | passed | 0 | 857 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "a new-format capability gets a delta template\|an old-format capability gets a complete intent"` | passed | 0 | 738 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "risk and implementer are recorded with an empty approvals list\|change.yaml has flow 2 right after risk\|defaults are the project default risk"` | passed | 0 | 751 ms | 3 |
| `npx vitest run tests/commands/new.test.ts -t "the same capability twice is created once\|a nested capability creates nested folders"` | passed | 0 | 811 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "the intent template passes validate at low\|the delta template passes validate at low"` | passed | 0 | 1212 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "an ID in the ledger\|an ID with an archive folder but no ledger event\|an archive folder of a longer ID does not count"` | passed | 0 | 1401 ms | 3 |
| `npx vitest run tests/commands/new.test.ts -t "an open change ID"` | passed | 0 | 1377 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "is a usage error and writes nothing"` | passed | 0 | 1068 ms | 16 |
| `npx vitest run tests/commands/new.test.ts -t "a new capability fails validate with empty required elements\|fails validate as delta-empty\|a high-risk new capability fails validate too"` | passed | 0 | 1064 ms | 3 |
| `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed | 0 | 959 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive\|flow 2: human output shows the three gates"` | passed | 0 | 1077 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with an unchecked row: walked through"` | passed | 0 | 1141 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "an intent with validation errors: fix them first\|a delta that does not fit: fix it first\|flow 2: validation errors come first"` | passed | 0 | 894 ms | 3 |
| `npx vitest run tests/status.test.ts -t "s step is never reported as the implementer"` | passed | 0 | 757 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "an archived ID says when it was archived"` | passed | 0 | 823 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "the list form with two open changes, sorted by ID\|the list form with one open change"` | passed | 0 | 872 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "the list form with no open changes"` | passed | 0 | 798 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "does not stop the list"` | passed | 0 | 818 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "delta names every operation and every delta issue code"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "prints its template\|the intent and delta templates are the ones\|the artefacts include spec\|instructions loop prints the contract\|elicit tells the agent"` | passed | 0 | 872 ms | 10 |
| `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders\|the built-in templates as project templates are valid"` | passed | 0 | 775 ms | 2 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a capability: its name, then an unmarked outline\|a new-format capability: outcomes, constraints, then criteria\|outcomes, constraints, then criteria with what they serve\|lists criteria with their scenarios, then constraints"` | passed | 0 | 732 ms | 4 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a misplaced scenario is shown under the criterion it sits in\|a misplaced scenario is listed under the criterion it sits in"` | passed | 0 | 746 ms | 2 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a change with a delta: markers\|a modified criterion is marked\|a flow 2 change with deltas marks what it adds\|a flow 2 change removing a constraint marks it removed\|added, modified and removed outcomes"` | passed | 0 | 740 ms | 4 |
| `npx vitest run tests/commands/show.test.ts -t "a name that is both a change and a capability shows the change"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2: --json has change, risk, flow, gates\|the built binary prints status as JSON"` | passed | 0 | 950 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts -t "json prints the instructions object with keys in order\|--json for a capability\|--json for a change\|a new-format capability as JSON\|a flow 2 change as JSON"` | passed | 0 | 723 ms | 5 |
| `npx vitest run tests/commands/instructions.test.ts -t "an unknown artefact is a usage error that lists the artefacts"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/commands/new.test.ts tests/commands/status.test.ts tests/commands/instructions.test.ts tests/commands/show.test.ts -t "outside a project exits 2\|outside a project is a usage error\|an unknown ID and a folder outside a project exit 2\|an unknown name is a usage error"` | passed | 0 | 946 ms | 5 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: project rule-set template"` | passed | 0 | 1649 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: context rule-set template"` | passed | 0 | 1095 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: rule-set interview"` | passed | 0 | 873 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: rule-set start documented"` | passed | 0 | 737 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts tests/commands/status.test.ts -t "writes nothing"` | passed | 0 | 834 ms | 4 |
| `npx vitest run tests/commands/new.test.ts -t "stdout lists the created paths"` | passed | 0 | 722 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated\|title and six elements"` | passed | 0 | 728 ms | 2 |
| `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios\|constraints are itemised"` | passed | 0 | 730 ms | 2 |
| `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored\|a fence line with an info string does not close\|a fence closes only with the same character\|up to three spaces of indent"` | passed | 0 | 708 ms | 5 |
| `npx vitest run tests/intent/parse.test.ts -t "empty input\|a criterion outside Success Criteria is not an item"` | passed | 0 | 752 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"` | passed | 0 | 926 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default\|default risk comes from config.yaml"` | passed | 0 | 1074 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"` | passed | 0 | 848 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "risk overrides\|invalid --risk exits 2\|risk comes from change.yaml"` | passed | 0 | 844 ms | 4 |
| `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls\|a replaced capability with no stored risk keeps at least the project default\|storedRisk never falls"` | passed | 0 | 901 ms | 4 |
| `npx vitest run tests/change/merged.test.ts -t "storedRisk never falls below the canonical risk"` | passed | 0 | 655 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a statement lowers the stored risk"` | passed | 0 | 843 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing\|delta issues are reported against the delta file"` | passed | 0 | 890 ms | 2 |
| `npx vitest run tests/intent/section-delta.test.ts -t "delta-item-exists\|delta-removal-without-reason\|delta-unknown-operation\|delta-replace-not-allowed"` | passed | 0 | 741 ms | 4 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability\|a delta for a capability that does not exist is reported"` | passed | 0 | 904 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "a delta against an old-format canonical intent is refused"` | passed | 0 | 859 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "intent.md and delta.md together are reported"` | passed | 0 | 872 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only outcome is reported for the merged intent"` | passed | 0 | 1028 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"` | passed | 0 | 890 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "mislevelled-heading"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "empty-element"` | passed | 0 | 684 ms | 2 |
| `npx vitest run tests/intent/intent-file.test.ts -t "duplicate-element\|duplicate-item for outcomes and for constraints\|missing-title"` | passed | 0 | 695 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "outside a project exits 2\|unreadable config exits 2 without a stack trace\|missing path exits 2"` | passed | 0 | 877 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "warnings alone exit 0\|clean project exits 0"` | passed | 0 | 857 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "errors exit 1 and name the file\|issue lines carry path, line, level and code"` | passed | 0 | 856 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "json shape is stable and files are sorted"` | passed | 0 | 832 ms | 1 |
| `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | 0 | 1102 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "an old-format canonical intent gets one warning and is outlined"` | passed | 0 | 1207 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|removes an outcome\|modifies an intent constraint"` | passed | 0 | 731 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "replaces the prose section"` | passed | 0 | 757 ms | 4 |
| `npx vitest run tests/intent/section-delta.test.ts -t "CRLF canonical with an LF delta\|a canonical without a final newline\|an item followed by a fenced block"` | passed | 0 | 736 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "a delta that does not fit leaves the canonical text unchanged"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: placeholder outcome"` | passed | 0 | 1146 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: empty constraint"` | passed | 0 | 1313 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: canonical empty item warns"` | passed | 0 | 1342 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"` | passed | 0 | 826 ms | 1 |
| `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module\|runtime dependencies are commander and yaml"` | passed | 0 | 753 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts tests/archive/archive.test.ts -t "a complete intent may replace an old-format canonical intent\|one change with a delta for one capability and a complete file for another"` | passed | 0 | 833 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | 0 | 3029 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed | 0 | 1008 ms | 3 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed | 0 | 8832 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed | 0 | 763 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed | 0 | 724 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed | 0 | 891 ms | 110 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed | 0 | 5659 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed | 0 | 898 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed | 0 | 900 ms | 8 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed | 0 | 824 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed | 0 | 843 ms | 11 |
| `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed | 0 | 770 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed | 0 | 639 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed | 0 | 711 ms | 3 |
| `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed | 0 | 944 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: loop typo exits 2"` | passed | 0 | 924 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: parser errors exit 2"` | passed | 0 | 1616 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: json help version"` | passed | 0 | 1209 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: usage exit documented"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed | 0 | 667 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"` | passed | 0 | 673 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote, without gh"` | passed | 0 | 2504 ms | 2 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands\|publish.via command runs the publish command and nothing else publishes"` | passed | 0 | 1569 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed | 0 | 5955 ms | 2 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 674 ms | 1 |

## Dropped checks

None.

## Failures

None.
