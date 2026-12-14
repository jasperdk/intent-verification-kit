# Fidelity: remove-earlier-workflow

Verified: run 6 at 2026-12-11T06:56:56.234Z, 478 of 478 checks passed
Removed: 118 item(s), in the rows marked removed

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
| change-authoring | scenario | Two open changes | `npx vitest run tests/commands/status.test.ts -t "the list form with two open changes, sorted by ID\|the list form with one open change"` | passed | yes | baseline | baseline |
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
| change-authoring | scenario | Status as JSON | `npx vitest run tests/commands/status.test.ts -t "flow 2: --json has change, risk, flow, gates\|the built binary prints status as JSON"` | passed | yes | baseline | baseline |
| change-authoring | scenario | Instructions and outlines as JSON | `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts -t "json prints the instructions object with keys in order\|--json for a capability\|--json for a change\|a new-format capability as JSON\|a flow 2 change as JSON"` | passed |  | regression | regression |
| change-authoring | scenario | An unknown artefact | `npx vitest run tests/commands/instructions.test.ts -t "an unknown artefact is a usage error that lists the artefacts"` | passed |  | regression | regression |
| change-authoring | scenario | Outside a project, or a name that is not there | `npx vitest run tests/commands/new.test.ts tests/commands/status.test.ts tests/commands/instructions.test.ts tests/commands/show.test.ts -t "outside a project exits 2\|outside a project is a usage error\|an unknown ID and a folder outside a project exit 2\|an unknown name is a usage error"` | passed |  | regression | regression |
| change-authoring | constraint | Read or scaffold only | `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts tests/commands/status.test.ts -t "writes nothing"`, `npx vitest run tests/commands/new.test.ts -t "stdout lists the created paths"` | passed |  | regression | regression |
| change-authoring | constraint | Guidance lives in the code | Instructions come from the tool | passed |  |  |  |
| change-authoring | constraint | Plain files and existing dependencies | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| change-authoring | constraint | Runtime | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| change-authoring | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| check-evidence | outcome | A run records each check it ran | Each run records what every check did | passed |  |  |  |
| check-evidence | outcome | A run records how many tests a check ran, where that can be known | A test selection's count is recorded, and only a selection's | passed |  |  |  |
| check-evidence | outcome | A check that selects no test fails | A selection that ran no test fails | passed |  |  |  |
| check-evidence | outcome | The owner sees removed items where they read the result | Removed items are rows of the report | passed |  |  |  |
| check-evidence | outcome | The owner sees dropped and replaced checks | Dropped checks and lower counts are shown | passed |  |  |  |
| check-evidence | outcome | The ledger counts what a change removed | The ledger counts removed items | passed |  |  |  |
| check-evidence | outcome | Tools can read the same evidence | The JSON outputs carry the evidence | passed |  |  |  |
| check-evidence | criterion | Each run records what every check did | A run with a selection and another check | passed |  |  |  |
| check-evidence | scenario | A run with a selection and another check | `npx vitest run tests/verify/evidence.test.ts -t "verify records each check"` | passed |  | regression | regression |
| check-evidence | criterion | A test selection's count is recorded, and only a selection's | Counting a selection, No report, A vitest command that is no selection | passed |  |  |  |
| check-evidence | scenario | Counting a selection | `npx vitest run tests/verify/evidence.test.ts -t "a selection is run with the json reporter writing outside the project"` | passed |  | regression | regression |
| check-evidence | scenario | No report | `npx vitest run tests/verify/evidence.test.ts -t "a selection without a readable report"` | passed |  | regression | regression |
| check-evidence | scenario | A vitest command that is no selection | `npx vitest run tests/verify/evidence.test.ts -t "a command that mentions vitest but is no selection"` | passed |  | regression | regression |
| check-evidence | criterion | A selection that ran no test fails | Status no tests, Verify and archive refuse it | passed |  |  |  |
| check-evidence | scenario | Status no tests | `npx vitest run tests/verify/evidence.test.ts -t "a selection that ran no test has the status no tests"` | passed |  | regression | regression |
| check-evidence | scenario | Verify and archive refuse it | `npx vitest run tests/verify/evidence.test.ts -t "verify fails a selection that ran no test\|archive refuses a change whose selection ran no test"` | passed |  | regression | regression |
| check-evidence | criterion | Removed items are rows of the report | A removed criterion and scenario, A removed constraint check, Nothing removed | passed |  |  |  |
| check-evidence | scenario | A removed criterion and scenario | `npx vitest run tests/verify/evidence.test.ts -t "the report has a row for every removed item"` | passed |  | regression | regression |
| check-evidence | scenario | A removed constraint check | `npx vitest run tests/verify/evidence.test.ts -t "a removed constraint check is a removed item"` | passed |  | regression | regression |
| check-evidence | scenario | Nothing removed | `npx vitest run tests/verify/evidence.test.ts -t "a report in which nothing was removed says so"` | passed |  | regression | regression |
| check-evidence | criterion | Dropped checks and lower counts are shown | A replaced check, Fewer tests, Only runs with results count | passed |  |  |  |
| check-evidence | scenario | A replaced check | `npx vitest run tests/verify/evidence.test.ts -t "the report lists a check an earlier run ran"` | passed |  | regression | regression |
| check-evidence | scenario | Fewer tests | `npx vitest run tests/verify/evidence.test.ts -t "the report shows both numbers"` | passed |  | regression | regression |
| check-evidence | scenario | Only runs with results count | `npx vitest run tests/verify/evidence.test.ts -t "dropped and fewer are read only from runs that recorded results"` | passed |  | regression | regression |
| check-evidence | criterion | The ledger counts removed items | Archive and ledger, Key order | passed |  |  |  |
| check-evidence | scenario | Archive and ledger | `npx vitest run tests/verify/evidence.test.ts -t "the ledger shows the removed count"` | passed |  | regression | regression |
| check-evidence | scenario | Key order | `npx vitest run tests/verify/evidence.test.ts -t "an archive line with the removed key round-trips"` | passed |  | regression | regression |
| check-evidence | criterion | The JSON outputs carry the evidence | Status and verify JSON | passed |  |  |  |
| check-evidence | scenario | Status and verify JSON | `npx vitest run tests/verify/evidence.test.ts -t "status --json carries\|the report has a row for every removed item\|the report lists a check an earlier run ran"` | passed |  | regression | regression |
| check-evidence | constraint | No new step for a person | `npx vitest run tests/verify/evidence.test.ts -t "a removed item asks nobody for an acceptance\|a high change whose only change is a removal"` | passed |  | regression | regression |
| check-evidence | constraint | Only the no-tests rule changes what is accepted | A selection that ran no test fails | passed |  |  |  |
| check-evidence | constraint | A check that is not a test selection behaves as before | A test selection's count is recorded, and only a selection's | passed |  |  |  |
| check-evidence | constraint | The record holds no output of a check | Each run records what every check did | passed |  |  |  |
| check-evidence | constraint | Existing records stay valid | `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed\|the ledger shows the removed count\|an archive line with the removed key round-trips"`, `npx vitest run tests/verify/record.test.ts`, `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"` | passed |  | regression | regression |
| check-evidence | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"` | passed | yes | new | run 2 |
| check-evidence | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| check-evidence | assumption | How tests are counted |  |  |  |  |  |
| check-evidence | assumption | A report that cannot be read |  |  |  |  |  |
| check-evidence | assumption | The run before |  |  |  |  |  |
| check-reuse | outcome | Archive reuses a passing run of the same checked state | Archive publishes on the latest passing run without running a check | passed |  |  |  |
| check-reuse | outcome | Archive runs the checks when the checked state differs | Archive runs the checks when the run is not of the files as they are | passed |  |  |  |
| check-reuse | outcome | The record says which run was published on | The record names the run a change was published on | passed |  |  |  |
| check-reuse | outcome | The owner can ask for a fresh run | An option runs the checks again | passed |  |  |  |
| check-reuse | criterion | Archive publishes on the latest passing run without running a check | Nothing changed since a passing verify, A run records its checked state | passed |  |  |  |
| check-reuse | scenario | Nothing changed since a passing verify | `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed"` | passed |  | regression | regression |
| check-reuse | scenario | A run records its checked state | `npx vitest run tests/archive/reuse.test.ts -t "a run records the checked state it was made of"`, `npx vitest run tests/verify/state.test.ts` | passed |  | regression | regression |
| check-reuse | criterion | Archive runs the checks when the run is not of the files as they are | A file changed, added or removed, The design or the spec of the change edited, A run that recorded no checked state, Any generated sequence of steps | passed |  |  |  |
| check-reuse | scenario | A file changed, added or removed | `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when a file was"` | passed |  | regression | regression |
| check-reuse | scenario | The design or the spec of the change edited | `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when the design of the change was edited\|archive runs the checks when the spec was edited"` | passed |  | regression | regression |
| check-reuse | scenario | A run that recorded no checked state | `npx vitest run tests/archive/reuse.test.ts -t "a run whose checks changed a file records no checked state"` | passed |  | regression | regression |
| check-reuse | scenario | Any generated sequence of steps | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| check-reuse | criterion | The record names the run a change was published on | A reused run and a run archive made, The ledger line keeps its key order, The walkthrough shows it | passed |  |  |  |
| check-reuse | scenario | A reused run and a run archive made | `npx vitest run tests/archive/reuse.test.ts -t "a reused run is the run the record names\|archive --json says whether the run was reused\|archive reuses a passing run when no file has changed"`, `npx vitest run tests/archive/verified.test.ts -t "a standard change archives"` | passed |  | regression | regression |
| check-reuse | scenario | The ledger line keeps its key order | `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"` | passed |  | regression | regression |
| check-reuse | scenario | The walkthrough shows it | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | regression |
| check-reuse | criterion | An option runs the checks again | Fresh although the run could be reused | passed |  |  |  |
| check-reuse | scenario | Fresh although the run could be reused | `npx vitest run tests/archive/reuse.test.ts -t "archive --fresh"` | passed |  | regression | regression |
| check-reuse | constraint | What is published is what was verified | `npx vitest run tests/archive/verified.test.ts -t "while the checks run"`, `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when"`, `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| check-reuse | constraint | A review still binds to its run | `npx vitest run tests/archive/reuse.test.ts -t "a high change is reused after its review\|a high change without a review is refused"`, `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | regression |
| check-reuse | constraint | Reuse never hides a failure | `npx vitest run tests/archive/reuse.test.ts -t "a failed latest run"` | passed |  | regression | regression |
| check-reuse | constraint | Existing records stay valid | `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`, `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"`, `npx vitest run tests/verify/record.test.ts` | passed |  | regression | regression |
| check-reuse | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"` | passed | yes | new | run 2 |
| check-reuse | assumption | What the checked state leaves out |  |  |  |  |  |
| check-reuse | assumption | A run of files that changed under it records no state |  |  |  |  |  |
| check-reuse | assumption | Only the latest run is looked at |  |  |  |  |  |
| check-reuse | assumption | The published run is written into verify.yaml |  |  |  |  |  |
| check-reuse | assumption | The option is named --fresh |  |  |  |  |  |
| check-reuse | assumption | The invariant tests change with the rule |  |  |  |  |  |
| decision-prompts | outcome | A person is asked only when there is a real choice | The documentation states the rule and the prompts, An acceptance is asked only when a row is unchecked, Status and approve say whether an acceptance will be asked | passed |  |  |  |
| decision-prompts | outcome | The record shows whether a person decided | An archive nobody accepted is recorded as not accepted | passed |  |  |  |
| decision-prompts | outcome | The summary is in the prompt | Each prompt shows a summary of what is decided, The documentation states the rule and the prompts | passed |  |  |  |
| decision-prompts | outcome | A decision is picked from a few options | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | outcome | A reason is picked, not composed | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | outcome | The record still reads in words | The record holds words in the unchanged formats | passed |  |  |  |
| decision-prompts | outcome | No ratings | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | outcome | Every pending approval in one sitting | Approve all asks about each change | passed | yes |  |  |
| decision-prompts | outcome | An owner step opens its own pull request | An owner step opens its own pull request | passed |  |  |  |
| decision-prompts | outcome | The tests use the words of the decision | The tests of accept say accept | passed |  |  |  |
| decision-prompts | outcome | The approval summary reads as sections | The approval summary is set out in numbered sections | passed |  |  |  |
| decision-prompts | outcome | Long text is wrapped to the terminal | Prompt text is wrapped to a bounded width | passed |  |  |  |
| decision-prompts | outcome | Approving a change that is new to the default branch publishes it | A change new to the default branch is published with its approval | passed |  |  |  |
| decision-prompts | outcome | Printed commands commit only the files they name | Printed commands commit only the named files | passed |  |  |  |
| decision-prompts | outcome | The README describes the new case | The README describes publishing a new change | passed |  |  |  |
| decision-prompts | outcome | An approval shows what it changes | The prompt shows the differences of an existing capability | passed |  |  |  |
| decision-prompts | outcome | What is removed can be read | A removed item is shown with its text and reason | passed |  |  |  |
| decision-prompts | outcome | What stays is counted | The unchanged text is counted and located | passed |  |  |  |
| decision-prompts | criterion | Each prompt shows a summary of what is decided | The approval summary, The acceptance summary, The verdict summary, What was shown changed | passed |  |  |  |
| decision-prompts | scenario | The approval summary | `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed |  | regression | regression |
| decision-prompts | scenario | The acceptance summary | `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed |  | regression | regression |
| decision-prompts | scenario | The verdict summary | `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed |  | regression | regression |
| decision-prompts | scenario | What was shown changed | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed |  | regression | regression |
| decision-prompts | criterion | A decision is a numbered choice | The choices of approve, The choices of accept, The choices of verdict, The helpers take only a number of the list | passed |  |  |  |
| decision-prompts | scenario | The choices of approve | `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed |  | regression | regression |
| decision-prompts | scenario | The choices of accept | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed |  | regression | regression |
| decision-prompts | scenario | The choices of verdict | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed |  | regression | regression |
| decision-prompts | scenario | The helpers take only a number of the list | `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed |  | regression | regression |
| decision-prompts | criterion | Reasons are offered from the files | Reasons of an acceptance, Reasons of a verdict, The wording is the tool's | passed |  |  |  |
| decision-prompts | scenario | Reasons of an acceptance | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed |  | regression | regression |
| decision-prompts | scenario | Reasons of a verdict | `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed |  | regression | regression |
| decision-prompts | scenario | The wording is the tool's | `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed |  | regression | regression |
| decision-prompts | criterion | The record holds words in the unchanged formats | The acceptance entry, The verdict line, Earlier records | passed |  |  |  |
| decision-prompts | scenario | The acceptance entry | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed |  | regression | regression |
| decision-prompts | scenario | The verdict line | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed |  | regression | regression |
| decision-prompts | scenario | Earlier records | `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed |  | regression | regression |
| decision-prompts | criterion | Failed checks stop the archive whatever was answered | Checks fail when archive runs them, Accept after a failed run | passed |  |  |  |
| decision-prompts | scenario | Checks fail when archive runs them | `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed |  | regression | regression |
| decision-prompts | scenario | Accept after a failed run | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed |  | regression | regression |
| decision-prompts | criterion | The intent approval and the terminal check stay | No approval, no open gate, Without a terminal | passed |  |  |  |
| decision-prompts | scenario | No approval, no open gate | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed |  | regression | regression |
| decision-prompts | scenario | Without a terminal | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed |  | regression | regression |
| decision-prompts | criterion | The documentation states the rule and the prompts | The walkthrough and the invariant list follow the README | passed |  |  |  |
| decision-prompts | scenario | The walkthrough and the invariant list follow the README | `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed |  | regression | regression |
| decision-prompts | criterion | Approve all asks about each change | Two changes, one approved, An old change is skipped with the message, No default answer, A change edited while asked | passed | yes |  |  |
| decision-prompts | scenario | Two changes, one approved | `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed |  | regression | regression |
| decision-prompts | scenario | An old change is skipped with the message | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"` | passed | yes | new | run 2 |
| decision-prompts | scenario | No default answer | `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed |  | regression | regression |
| decision-prompts | scenario | A change edited while asked | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed |  | regression | regression |
| decision-prompts | criterion | Only a person at a terminal decides | Piped input, The hook refuses it | passed |  |  |  |
| decision-prompts | scenario | Piped input | `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed |  | regression | regression |
| decision-prompts | scenario | The hook refuses it | `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed |  | regression | regression |
| decision-prompts | criterion | An owner step opens its own pull request | An approval is published, A file edited before the restore is kept, Every owner step publishes, Approve all is one pull request, Unrelated changes stay put | passed | yes |  |  |
| decision-prompts | scenario | An approval is published | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed |  | regression | regression |
| decision-prompts | scenario | A file edited before the restore is kept | `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed |  | regression | regression |
| decision-prompts | scenario | Every owner step publishes | `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"` | passed | yes | baseline | baseline |
| decision-prompts | scenario | Approve all is one pull request | `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed |  | regression | regression |
| decision-prompts | scenario | Unrelated changes stay put | `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed |  | regression | regression |
| decision-prompts | criterion | The record is laid onto the default branch's files | A checkout that is behind, A second decision before the first is merged, The intent differs from the default branch | passed |  |  |  |
| decision-prompts | scenario | A checkout that is behind | `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed |  | regression | regression |
| decision-prompts | scenario | A second decision before the first is merged | `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed |  | regression | regression |
| decision-prompts | scenario | The intent differs from the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed |  | regression | regression |
| decision-prompts | criterion | Without git, a remote or gh the commands are printed | Not a git repository, No remote, no gh, or --no-pr, The push is refused | passed |  |  |  |
| decision-prompts | scenario | Not a git repository | `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed |  | regression | regression |
| decision-prompts | scenario | No remote, no gh, or --no-pr | `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed |  | regression | regression |
| decision-prompts | scenario | The push is refused | `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed |  | regression | regression |
| decision-prompts | criterion | Only the owner's run publishes and labels | Piped input publishes nothing, The hook refuses the label, A new change's pull request holds only what was approved | passed |  |  |  |
| decision-prompts | scenario | Piped input publishes nothing | `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed |  | regression | regression |
| decision-prompts | scenario | The hook refuses the label | `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed |  | regression | regression |
| decision-prompts | scenario | A new change's pull request holds only what was approved | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed |  | regression | regression |
| decision-prompts | criterion | The tests of accept say accept | Where the tests are | passed | yes |  |  |
| decision-prompts | scenario | Where the tests are | `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | yes | baseline | baseline |
| decision-prompts | criterion | An acceptance is asked only when a row is unchecked | Every row checked at high risk, A row left unchecked at high risk, Accept refuses when nothing is asked, After a fix a person is asked again, A revise-intent is answered by the new approval, Generated sequences agree with the rule | passed |  |  |  |
| decision-prompts | scenario | Every row checked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed |  | regression | regression |
| decision-prompts | scenario | A row left unchecked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed |  | regression | regression |
| decision-prompts | scenario | Accept refuses when nothing is asked | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed |  | regression | regression |
| decision-prompts | scenario | After a fix a person is asked again | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed |  | regression | regression |
| decision-prompts | scenario | A revise-intent is answered by the new approval | `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed |  | regression | regression |
| decision-prompts | scenario | Generated sequences agree with the rule | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed |  | regression | regression |
| decision-prompts | criterion | Status and approve say whether an acceptance will be asked | Status at high risk, The approval prompt says what follows | passed |  |  |  |
| decision-prompts | scenario | Status at high risk | `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed |  | regression | regression |
| decision-prompts | scenario | The approval prompt says what follows | `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed |  | regression | regression |
| decision-prompts | criterion | An archive nobody accepted is recorded as not accepted | Archived with nobody asked, Archived after an acceptance | passed |  |  |  |
| decision-prompts | scenario | Archived with nobody asked | `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed |  | regression | regression |
| decision-prompts | scenario | Archived after an acceptance | `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed |  | regression | regression |
| decision-prompts | criterion | The approval summary is set out in numbered sections | A new capability, A delta to a canonical intent, Nothing but layout is added, Approve all | passed |  |  |  |
| decision-prompts | scenario | A new capability | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed |  | regression | regression |
| decision-prompts | scenario | A delta to a canonical intent | `npx vitest run tests/approval-changes.test.ts -t "marks stand on the numbered lines"` | passed |  | regression | regression |
| decision-prompts | scenario | Nothing but layout is added | `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed |  | regression | regression |
| decision-prompts | scenario | Approve all | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed |  | regression | regression |
| decision-prompts | criterion | Prompt text is wrapped to a bounded width | Widths, Long words and code spans, Every decision prompt wraps, The README shows the prompts as they are | passed |  |  |  |
| decision-prompts | scenario | Widths | `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed |  | regression | regression |
| decision-prompts | scenario | Long words and code spans | `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed |  | regression | regression |
| decision-prompts | scenario | Every decision prompt wraps | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed |  | regression | regression |
| decision-prompts | scenario | The README shows the prompts as they are | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed |  | regression | regression |
| decision-prompts | criterion | A resize is not an edit | The terminal is resized while the person answers, An edit is still refused | passed |  |  |  |
| decision-prompts | scenario | The terminal is resized while the person answers | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed |  | regression | regression |
| decision-prompts | scenario | An edit is still refused | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed |  | regression | regression |
| decision-prompts | criterion | A change new to the default branch is published with its approval | A new change is approved, Other files of the folder stay behind, Files under intents/ the approval does not hash stay behind, The merge can be pulled, Approve all with a new change and a known one, Nothing new is asked | passed |  |  |  |
| decision-prompts | scenario | A new change is approved | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed |  | regression | regression |
| decision-prompts | scenario | Other files of the folder stay behind | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed |  | regression | regression |
| decision-prompts | scenario | Files under intents/ the approval does not hash stay behind | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed |  | regression | regression |
| decision-prompts | scenario | The merge can be pulled | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed |  | regression | regression |
| decision-prompts | scenario | Approve all with a new change and a known one | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed |  | regression | regression |
| decision-prompts | scenario | Nothing new is asked | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed |  | regression | regression |
| decision-prompts | criterion | A change on the default branch is published as before | A change wholly on the default branch, A change partly on the default branch | passed |  |  |  |
| decision-prompts | scenario | A change wholly on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed |  | regression | regression |
| decision-prompts | scenario | A change partly on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed |  | regression | regression |
| decision-prompts | criterion | Printed commands commit only the named files | Another file is staged, A new change without a pull request | passed |  |  |  |
| decision-prompts | scenario | Another file is staged | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed |  | regression | regression |
| decision-prompts | scenario | A new change without a pull request | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed |  | regression | regression |
| decision-prompts | criterion | The README describes publishing a new change | The README holds the printed commands | passed |  |  |  |
| decision-prompts | scenario | The README holds the printed commands | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed |  | regression | regression |
| decision-prompts | criterion | The prompt shows the differences of an existing capability | One sentence of an item changes, A section changes, No changed word is missing, Only the layout of an item differs, The documentation shows it as it is | passed |  |  |  |
| decision-prompts | scenario | One sentence of an item changes | `npx vitest run tests/approval-changes.test.ts -t "one sentence of an item changes"` | passed |  | regression | regression |
| decision-prompts | scenario | A section changes | `npx vitest run tests/approval-changes.test.ts -t "a section changes"` | passed |  | regression | regression |
| decision-prompts | scenario | No changed word is missing | `npx vitest run tests/approval-changes.test.ts -t "no changed word is missing"` | passed |  | regression | regression |
| decision-prompts | scenario | Only the layout of an item differs | `npx vitest run tests/approval-changes.test.ts -t "only the layout of an item differs"` | passed |  | regression | regression |
| decision-prompts | scenario | The documentation shows it as it is | `npx vitest run tests/approval-changes.test.ts -t "the documentation shows the prompt of a changed capability"` | passed |  | regression | regression |
| decision-prompts | criterion | A removed item is shown with its text and reason | Removed by a delta and by a complete intent | passed |  |  |  |
| decision-prompts | scenario | Removed by a delta and by a complete intent | `npx vitest run tests/approval-changes.test.ts -t "a removed item is shown"` | passed |  | regression | regression |
| decision-prompts | criterion | The unchanged text is counted and located | Counts and paths | passed |  |  |  |
| decision-prompts | scenario | Counts and paths | `npx vitest run tests/approval-changes.test.ts -t "unchanged text is counted"` | passed |  | regression | regression |
| decision-prompts | constraint | Failed checks are never a person's choice | Failed checks stop the archive whatever was answered | passed |  |  |  |
| decision-prompts | constraint | The intent is always approved by a person | The intent approval and the terminal check stay | passed |  |  |  |
| decision-prompts | constraint | A person's act still needs a terminal | The intent approval and the terminal check stay | passed |  |  |  |
| decision-prompts | constraint | Nothing is chosen for the person | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | constraint | The decision is tied to what was shown | Each prompt shows a summary of what is decided | passed |  |  |  |
| decision-prompts | constraint | Offered reasons come from the files, not from an agent | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | constraint | The formats of the records are unchanged | The record holds words in the unchanged formats | passed |  |  |  |
| decision-prompts | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| decision-prompts | constraint | Agents still never record a decision | Only a person at a terminal decides, Only the owner's run publishes and labels | passed |  |  |  |
| decision-prompts | constraint | Only what the step wrote is committed | An owner step opens its own pull request, The record is laid onto the default branch's files | passed |  |  |  |
| decision-prompts | constraint | The checkout is left as it was once the pull request is open | An owner step opens its own pull request | passed |  |  |  |
| decision-prompts | constraint | Git and gh stay optional | Without git, a remote or gh the commands are printed | passed |  |  |  |
| decision-prompts | constraint | The owner-step label still means the owner did it | Only the owner's run publishes and labels | passed |  |  |  |
| decision-prompts | constraint | Each intent is still approved on its own | Approve all asks about each change | passed |  |  |  |
| decision-prompts | constraint | Every check still tests something | `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed |  | regression | regression |
| decision-prompts | constraint | Only the layout changes | The approval summary is set out in numbered sections, Prompt text is wrapped to a bounded width | passed |  |  |  |
| decision-prompts | constraint | A resize does not void a decision, an edit still does | A resize is not an edit | passed |  |  |  |
| decision-prompts | constraint | A change that is on the default branch is published as before | A change on the default branch is published as before | passed |  |  |  |
| decision-prompts | constraint | Nothing new is asked | A change new to the default branch is published with its approval | passed |  |  |  |
| decision-prompts | constraint | Nothing that changes is left out | The prompt shows the differences of an existing capability, A removed item is shown with its text and reason | passed |  |  |  |
| decision-prompts | constraint | The approval covers the same files as before | `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"` | passed |  | regression | regression |
| decision-prompts | assumption | Unchecked means the row's status |  |  |  |  |  |
| decision-prompts | assumption | A named verdict is confirmed |  |  |  |  |  |
| decision-prompts | assumption | Met needs no note |  |  |  |  |  |
| decision-prompts | assumption | Statements are shown in full |  |  |  |  |  |
| decision-prompts | assumption | Status adds a line |  |  |  |  |  |
| decision-prompts | assumption | The verdict shows the archived intent |  |  |  |  |  |
| decision-prompts | assumption | Fix keeps a person in the loop |  |  |  |  |  |
| decision-prompts | assumption | A revise-intent is answered by the approval |  |  |  |  |  |
| decision-prompts | assumption | Fix offers the outcomes too |  |  |  |  |  |
| decision-prompts | assumption | A comment is named, not shown |  |  |  |  |  |
| decision-prompts | assumption | The test file of the old name goes with it |  |  | yes |  |  |
| decision-words | outcome | Each decision has one word | The second decision is recorded with accept, Status, gate and the instructions name accept, The documents use the three words | passed |  |  |  |
| decision-words | outcome | The word says when and what | Each command's help says when and what | passed |  |  |  |
| decision-words | outcome | An answer says what happens next | The answers say what happens next | passed |  |  |  |
| decision-words | criterion | The second decision is recorded with accept | Accepting with an unchecked row, The refusals use the new word | passed |  |  |  |
| decision-words | scenario | Accepting with an unchecked row | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed |  | regression | regression |
| decision-words | scenario | The refusals use the new word | `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed |  | regression | regression |
| decision-words | criterion | Status, gate and the instructions name accept | A change waiting for the owner, The instructions, Status walks a change through every answer | passed |  |  |  |
| decision-words | scenario | A change waiting for the owner | `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed |  | regression | regression |
| decision-words | scenario | The instructions | `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed |  | regression | regression |
| decision-words | scenario | Status walks a change through every answer | `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed |  | regression | regression |
| decision-words | criterion | The documents use the three words | The documents, The walkthrough | passed | yes |  |  |
| decision-words | scenario | The documents | `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"` | passed | yes | new | run 2 |
| decision-words | scenario | The walkthrough | `npx vitest run tests/walkthrough.test.ts` | passed | yes | baseline | baseline |
| decision-words | criterion | Each command's help says when and what | The list of commands, The old name of accept | passed | yes |  |  |
| decision-words | scenario | The list of commands | `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"` | passed | yes | baseline | baseline |
| decision-words | scenario | The old name of accept | `npx vitest run tests/earlier-workflow.test.ts -t "the removed commands are unknown"` | passed | yes | new | run 2 |
| decision-words | criterion | The answers say what happens next | The prompt, Each answer leads where it says, The README table | passed |  |  |  |
| decision-words | scenario | The prompt | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed |  | regression | regression |
| decision-words | scenario | Each answer leads where it says | `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"`, `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed |  | regression | regression |
| decision-words | scenario | The README table | `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed |  | regression | regression |
| decision-words | criterion | Earlier acceptances are read as before | The three earlier words, Records stay as written | passed |  |  |  |
| decision-words | scenario | The three earlier words | `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed |  | regression | regression |
| decision-words | scenario | Records stay as written | `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"`, `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed |  | regression | regression |
| decision-words | criterion | The guards refuse accept | The hook, The CI guard, The guard table | passed | yes |  |  |
| decision-words | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed |  | regression | regression |
| decision-words | scenario | The CI guard | `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed | yes | baseline | baseline |
| decision-words | scenario | The guard table | `npx vitest run tests/evals/guards.test.ts`, `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed |  | regression | regression |
| decision-words | constraint | Decisions already recorded still count | Earlier acceptances are read as before | passed |  |  |  |
| decision-words | constraint | Only the words change | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts`, `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed |  | regression | regression |
| decision-words | constraint | A person's act still needs a terminal | `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed |  | regression | regression |
| decision-words | constraint | The guards know the new word | The guards refuse accept | passed |  |  |  |
| decision-words | constraint | The project's conventions | `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"`, `npx vitest run tests/invariants/command-exits.test.ts` | passed |  | regression | regression |
| decision-words | assumption | The record keeps its keys |  |  | yes |  |  |
| decision-words | assumption | Old records are shown in the new words |  |  |  |  |  |
| documentation | outcome | The README is an overview | The README is a short overview | passed |  |  |  |
| documentation | outcome | Nothing documented is lost | Every documented detail is still documented | passed |  |  |  |
| documentation | outcome | Each detail has one home | The README summarises and links | passed |  |  |  |
| documentation | outcome | Every link resolves | Every link resolves | passed |  |  |  |
| documentation | outcome | The documentation can be browsed | The pages have an index | passed |  |  |  |
| documentation | outcome | Checks follow the text | The checks read the page the text moved to | passed |  |  |  |
| documentation | outcome | The documentation rule names the README and docs | The rule names the README and the pages | passed |  |  |  |
| documentation | outcome | Canonical intents point at the documentation | The canonical intents point at the documentation | passed |  |  |  |
| documentation | criterion | The README is a short overview | The overview's sections and links, Exactly at the line limit and just over it, A row for every command, The limits stay on the first page | passed |  |  |  |
| documentation | scenario | The overview's sections and links | `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed |  | regression | regression |
| documentation | scenario | Exactly at the line limit and just over it | `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed |  | regression | regression |
| documentation | scenario | A row for every command | `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed |  | regression | regression |
| documentation | scenario | The limits stay on the first page | `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed |  | regression | regression |
| documentation | criterion | Every documented detail is still documented | Every option is on its command's page, Output blocks keep their exact text | passed |  |  |  |
| documentation | scenario | Every option is on its command's page | `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed |  | regression | regression |
| documentation | scenario | Output blocks keep their exact text | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"`, `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed |  | regression | regression |
| documentation | criterion | The README summarises and links | The summaries link to the detail | passed |  |  |  |
| documentation | scenario | The summaries link to the detail | `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed |  | regression | regression |
| documentation | criterion | Every link resolves | Links and anchors | passed |  |  |  |
| documentation | scenario | Links and anchors | `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed |  | regression | regression |
| documentation | criterion | The pages have an index | The index, File names | passed |  |  |  |
| documentation | scenario | The index | `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed |  | regression | regression |
| documentation | scenario | File names | `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed |  | regression | regression |
| documentation | criterion | The checks read the page the text moved to | The re-pointed checks pass on the pages, No canonical check selects nothing | passed |  |  |  |
| documentation | scenario | The re-pointed checks pass on the pages | `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts`, `npx vitest run tests/commands/init.test.ts -t "readme documents init"`, `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed |  | regression | regression |
| documentation | scenario | No canonical check selects nothing | `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed |  | regression | regression |
| documentation | criterion | The rule names the README and the pages | CLAUDE.md | passed |  |  |  |
| documentation | scenario | CLAUDE.md | `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed |  | regression | regression |
| documentation | criterion | The canonical intents point at the documentation | Each README statement is re-pointed or met | passed |  |  |  |
| documentation | scenario | Each README statement is re-pointed or met | `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed |  | regression | regression |
| documentation | constraint | History is unchanged | `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"`, `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed |  | regression | regression |
| documentation | constraint | Documentation only | `npx vitest run tests/walkthrough.test.ts`, `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed |  | regression | regression |
| documentation | constraint | Plain Markdown, no new dependency | Every link resolves | passed |  |  |  |
| documentation | constraint | Page names hold no product name | The pages have an index | passed |  |  |  |
| documentation | constraint | The limits stay in the README | The README is a short overview | passed |  |  |  |
| documentation | assumption | "Archived after this one" counts from the day the intent was drafted |  |  |  |  |  |
| documentation | assumption | Zones belong to the workflow page |  |  |  |  |  |
| documentation | assumption | Nothing documented is lost is measured once, at build time |  |  |  |  |  |
| governed-workflow | outcome | No command offers the earlier workflow | The earlier workflow cannot be used | passed | yes |  |  |
| governed-workflow | outcome | An old change is refused with one message | An old change gets one message | passed | yes |  |  |
| governed-workflow | outcome | Archived changes stay readable | Old records are read as before | passed | yes |  |  |
| governed-workflow | outcome | Old ledger lines stay readable | Old records are read as before | passed | yes |  |  |
| governed-workflow | outcome | The documentation describes one workflow | One workflow is described | passed | yes |  |  |
| governed-workflow | outcome | The library reads the deltas the tool reads | The library checks an intent-driven delta | passed | yes |  |  |
| governed-workflow | criterion | The earlier workflow cannot be used | A removed command, The help, The steps of the gate | passed | yes |  |  |
| governed-workflow | scenario | A removed command | `npx vitest run tests/earlier-workflow.test.ts -t "the removed commands are unknown"` | passed | yes | new | run 2 |
| governed-workflow | scenario | The help | `npx vitest run tests/earlier-workflow.test.ts -t "no help offers an earlier step"` | passed | yes | new | run 2 |
| governed-workflow | scenario | The steps of the gate | `npx vitest run tests/earlier-workflow.test.ts -t "the gate names its three steps"` | passed | yes | new | run 2 |
| governed-workflow | criterion | An old change gets one message | Every command that takes an open change, One old change among others | passed | yes |  |  |
| governed-workflow | scenario | Every command that takes an open change | `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"` | passed | yes | new | run 2 |
| governed-workflow | scenario | One old change among others | `npx vitest run tests/earlier-workflow.test.ts -t "an old change does not hide the others"` | passed | yes | new | run 2 |
| governed-workflow | criterion | Old records are read as before | An archived old change, This repository's old lines | passed | yes |  |  |
| governed-workflow | scenario | An archived old change | `npx vitest run tests/earlier-workflow.test.ts -t "an archived old change is still known"` | passed | yes | baseline | baseline |
| governed-workflow | scenario | This repository's old lines | `npx vitest run tests/earlier-workflow.test.ts -t "this repository's old ledger lines are read"` | passed | yes | baseline | baseline |
| governed-workflow | criterion | One workflow is described | The pages, The first step | passed | yes |  |  |
| governed-workflow | scenario | The pages | `npx vitest run tests/earlier-workflow.test.ts -t "only one page describes the earlier workflow"` | passed | yes | new | run 2 |
| governed-workflow | scenario | The first step | `npx vitest run tests/earlier-workflow.test.ts -t "the agent instructions name the first step"` | passed | yes | new | run 2 |
| governed-workflow | criterion | The library checks an intent-driven delta | Deltas that fit and deltas that do not | passed | yes |  |  |
| governed-workflow | scenario | Deltas that fit and deltas that do not | `npx vitest run tests/public-interfaces.test.ts -t "the library checks intent-driven deltas as validate does"` | passed | yes | new | run 2 |
| governed-workflow | criterion | The guards still hold | Taking flow 2 out of an approved change, Records written by hand, The removed owner commands, Digests and gates | passed | yes |  |  |
| governed-workflow | scenario | Taking flow 2 out of an approved change | `npx vitest run tests/ci-guard.test.ts -t "removing flow: 2 from an approved change is refused"` | passed | yes | baseline | baseline |
| governed-workflow | scenario | Records written by hand | `npx vitest run tests/claude-hook.test.ts -t "writing approvals or reviews by hand is refused in any open change"`, `npx vitest run tests/ci-guard.test.ts -t "an approval written into a change of the earlier workflow is refused"` | passed | yes | baseline | baseline |
| governed-workflow | scenario | The removed owner commands | `npx vitest run tests/claude-hook.test.ts -t "a shell command that records a review is refused\|the old name of accept is refused as before"` | passed | yes | baseline | baseline |
| governed-workflow | scenario | Digests and gates | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts tests/invariants/pinned.test.ts` | passed | yes | baseline | baseline |
| governed-workflow | constraint | No record is rewritten | Old records are read as before | passed | yes |  |  |
| governed-workflow | constraint | No open change is stranded | `npx vitest run tests/earlier-workflow.test.ts -t "every open change of this repository is intent-driven"` | passed | yes | baseline | baseline |
| governed-workflow | constraint | Intent-driven changes are unaffected | The guards still hold | passed | yes |  |  |
| governed-workflow | constraint | The guards protect no less | The guards still hold | passed | yes |  |  |
| governed-workflow | constraint | No owner step is added | `npx vitest run tests/commands/status.test.ts -t "walked from approval to archive\|no acceptance is asked\|walked through accept, fix and revise-intent"` | passed | yes | baseline | baseline |
| governed-workflow | constraint | Plain files and existing dependencies | `npx vitest run tests/earlier-workflow.test.ts -t "runtime dependencies stay commander and yaml"` | passed | yes | baseline | baseline |
| governed-workflow | assumption | The way on is the owner's step |  |  | yes |  |  |
| governed-workflow | assumption | The hook keeps an old change's approved files |  |  | yes |  |  |
| governed-workflow | assumption | Removing an old change's folder is no finding |  |  | yes |  |  |
| governed-workflow | assumption | A folder with no change.yaml |  |  | yes |  |  |
| guard-hardening | outcome | A pull request is judged by the base branch's judge | The guard workflow runs the base branch's judge | passed |  |  |  |
| guard-hardening | outcome | The owner's label waives only owner-step findings | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | outcome | A hook that cannot do its job refuses | The tool-call hook fails closed, A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The hook covers every shell tool it has rules for | The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | outcome | An unapproved change.yaml cannot be given an approval by hand | Approvals are never written into a change.yaml by hand | passed |  |  |  |
| guard-hardening | outcome | The README says what binds | The documentation says what binds | passed |  |  |  |
| guard-hardening | outcome | A stale build does not lock the agent out | A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The refusal names the fix | The stale-build refusal names the fix | passed |  |  |  |
| guard-hardening | outcome | The README and CLAUDE.md describe the exception | The documentation describes the build exception | passed |  |  |  |
| guard-hardening | outcome | An approval is compared when its change is archived | The records of an archived change are compared with the base | passed |  |  |  |
| guard-hardening | outcome | A linked change folder hides nothing | A linked change folder is judged | passed |  |  |  |
| guard-hardening | criterion | The guard workflow runs the base branch's judge | The workflow text, A pull request that replaces its own judge, The head option | passed |  |  |  |
| guard-hardening | scenario | The workflow text | `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed |  | regression | regression |
| guard-hardening | scenario | A pull request that replaces its own judge | `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed |  | regression | regression |
| guard-hardening | scenario | The head option | `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed |  | regression | regression |
| guard-hardening | criterion | The label waives only owner-step findings | Owner steps pass with the label, Other findings fail with the label, The output names what the label covered | passed |  |  |  |
| guard-hardening | scenario | Owner steps pass with the label | `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed |  | regression | regression |
| guard-hardening | scenario | Other findings fail with the label | `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed |  | regression | regression |
| guard-hardening | scenario | The output names what the label covered | `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed |  | regression | regression |
| guard-hardening | criterion | The tool-call hook fails closed | Input the hook cannot read, A hook that fails while deciding, Not built and unreadable | passed |  |  |  |
| guard-hardening | scenario | Input the hook cannot read | `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that fails while deciding | `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed |  | regression | regression |
| guard-hardening | scenario | Not built and unreadable | `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed |  | regression | regression |
| guard-hardening | criterion | The matcher covers every shell tool | PowerShell, The matcher and the checked tools agree | passed |  |  |  |
| guard-hardening | scenario | PowerShell | `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed |  | regression | regression |
| guard-hardening | scenario | The matcher and the checked tools agree | `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed |  | regression | regression |
| guard-hardening | criterion | Approvals are never written into a change.yaml by hand | An unapproved change | passed |  |  |  |
| guard-hardening | scenario | An unapproved change | `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation says what binds | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts` | passed |  | regression | regression |
| guard-hardening | criterion | A stale build lets only the build through | The fault of #323, Everything else is refused, A built CLI that throws on load, Unreadable input with a stale build, A hook that loads and then fails still refuses the build, Nothing widens the build commands | passed |  |  |  |
| guard-hardening | scenario | The fault of #323 | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed |  | regression | regression |
| guard-hardening | scenario | Everything else is refused | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed |  | regression | regression |
| guard-hardening | scenario | A built CLI that throws on load | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed |  | regression | regression |
| guard-hardening | scenario | Unreadable input with a stale build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that loads and then fails still refuses the build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed |  | regression | regression |
| guard-hardening | scenario | Nothing widens the build commands | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed |  | regression | regression |
| guard-hardening | criterion | The stale-build refusal names the fix | The message, Stopping | passed |  |  |  |
| guard-hardening | scenario | The message | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed |  | regression | regression |
| guard-hardening | scenario | Stopping | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation describes the build exception | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed |  | regression | regression |
| guard-hardening | criterion | An archive and a moved item are the only exceptions | Every other closed gate is a finding, Every other approved file is protected | passed |  |  |  |
| guard-hardening | scenario | Every other closed gate is a finding | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed |  | regression | regression |
| guard-hardening | scenario | Every other approved file is protected | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed |  | regression | regression |
| guard-hardening | criterion | The records of an archived change are compared with the base | An approval or an acceptance added on the way, A record altered or removed on the way, An approval added after an undone archive, A change the base does not have | passed |  |  |  |
| guard-hardening | scenario | An approval or an acceptance added on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | passed | yes | baseline | baseline |
| guard-hardening | scenario | A record altered or removed on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"` | passed |  | regression | regression |
| guard-hardening | scenario | An approval added after an undone archive | `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"` | passed |  | regression | regression |
| guard-hardening | scenario | A change the base does not have | `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"` | passed |  | regression | regression |
| guard-hardening | criterion | A linked change folder is judged | An approval behind a link | passed |  |  |  |
| guard-hardening | scenario | An approval behind a link | `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"` | passed |  | regression | regression |
| guard-hardening | constraint | No new step for a person | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | constraint | No finding is lost | The label waives only owner-step findings, Approvals are never written into a change.yaml by hand, A stale build lets only the build through, An archive and a moved item are the only exceptions | passed |  |  |  |
| guard-hardening | constraint | Never an agent-settable bypass | The guard workflow runs the base branch's judge, The label waives only owner-step findings, The tool-call hook fails closed, An archive and a moved item are the only exceptions | passed |  |  |  |
| guard-hardening | constraint | One source for the rules | The guard workflow runs the base branch's judge, The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| guard-hardening | constraint | The exception cannot be widened | A stale build lets only the build through | passed |  |  |  |
| guard-hardening | constraint | Archiving approved work needs no label | `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"` | passed |  | regression | regression |
| intent-first-workflow | outcome | An intent holds outcomes, not scenarios | An intent holds outcomes and is checked at its risk | passed |  |  |  |
| intent-first-workflow | outcome | Intent requirements scale with risk | An intent holds outcomes and is checked at its risk | passed |  |  |  |
| intent-first-workflow | outcome | A spec is checked against its intent | A spec is checked against its intent | passed |  |  |  |
| intent-first-workflow | outcome | Deltas work for intents and specs | Deltas work for intents and specs | passed |  |  |  |
| intent-first-workflow | outcome | Old-format capabilities are replaced whole | Deltas work for intents and specs | passed |  |  |  |
| intent-first-workflow | outcome | One approval covers the intent | One approval covers the intent | passed |  |  |  |
| intent-first-workflow | outcome | The approval is tied to the canonical intent | One approval covers the intent | passed |  |  |  |
| intent-first-workflow | outcome | Approval is a person's act in every new command | The owner's commands need a person | passed | yes |  |  |
| intent-first-workflow | outcome | The reviewer's name is offered, not retyped | A name is offered and answers are checked | passed | yes |  |  |
| intent-first-workflow | outcome | Answers are checked as they are typed | A name is offered and answers are checked | passed | yes |  |  |
| intent-first-workflow | outcome | The gate answers by exit code | The gate answers by exit code | passed | yes |  |  |
| intent-first-workflow | outcome | The approval prompt says what follows | The owner's commands need a person | passed |  |  |  |
| intent-first-workflow | outcome | Verify runs every check once | Verify runs every check once | passed |  |  |  |
| intent-first-workflow | outcome | An invalid spec runs nothing | Verify runs every check once | passed |  |  |  |
| intent-first-workflow | outcome | A check has a time limit | Verify runs every check once | passed |  |  |  |
| intent-first-workflow | outcome | Project-wide verify shows drift | Project-wide verify shows drift | passed |  |  |  |
| intent-first-workflow | outcome | A high-risk result is accepted when there is something to decide | A result is accepted when there is something to decide | passed | yes |  |  |
| intent-first-workflow | outcome | Every acceptance is kept | Every acceptance is kept | passed | yes |  |  |
| intent-first-workflow | outcome | Archive publishes only verified work | Archive publishes only verified work | passed |  |  |  |
| intent-first-workflow | outcome | Archiving twice changes nothing | Archiving twice changes nothing | passed | yes |  |  |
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
| intent-first-workflow | criterion | One approval covers the intent | The spec is edited after approval, The intent is edited after approval, What the approval covers, Another change is archived first, An unrelated archive, Approving something other than the intent | passed |  |  |  |
| intent-first-workflow | scenario | The spec is edited after approval | `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md\|of an approved flow 2 change passes"` | passed |  | regression | regression |
| intent-first-workflow | scenario | The intent is edited after approval | `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing\|flow 2: the intent gate, closed and open"` | passed |  | regression | regression |
| intent-first-workflow | scenario | What the approval covers | `npx vitest run tests/change/hashes.test.ts -t "changes approval\|does not change approval\|editing implementer or performers changes no hash"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Another change is archived first | `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent\|a named item altered by another archive closes the gate"` | passed |  | regression | regression |
| intent-first-workflow | scenario | An unrelated archive | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Approving something other than the intent | `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed |  | regression | regression |
| intent-first-workflow | criterion | The owner's commands need a person | Piped input, A low change on a high capability, Nothing records one by another way, No choice, no record | passed | yes |  |  |
| intent-first-workflow | scenario | Piped input | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|^without a terminal: exit 2\|the CLI registers accept and refuses input\|piped input through the binary: exit 2"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A low change on a high capability | `npx vitest run tests/commands/approve.test.ts -t "flow 2: a low change on a high capability shows the effective risk\|the prompt says what is asked next"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Nothing records one by another way | `npx vitest run tests/public-interfaces.test.ts tests/invariants/labelled.test.ts tests/commands/approve.test.ts -t "no recording function is exported or reachable\|no file records an approval, a decision or a review itself\|the published package contains no test helpers"` | passed |  | regression | regression |
| intent-first-workflow | scenario | No choice, no record | `npx vitest run tests/commands/approve.test.ts -t "flow 2: choice 2 records nothing\|input that ends before the confirmation records nothing\|flow 2: an invalid choice is explained and asked again"` | passed | yes | baseline | baseline |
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
| intent-first-workflow | scenario | A place that cannot be written | `npx vitest run tests/archive/archive.test.ts tests/archive/archive-folder.test.ts -t "a folder in the way of one capability refuses the whole archive\|a dangling link at a publish target refuses\|openintend/intents linked to a folder outside the project refuses every capability\|the archive-folder refusal is listed with the other refusals"` | passed | yes | baseline | baseline |
| intent-first-workflow | criterion | The ledger records the work and the verdict | A standard change, What a change added, A verdict, A change that is still open, Mixed ledger, A name in the record, Records of before | passed |  |  |  |
| intent-first-workflow | scenario | A standard change | `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts -t "a failed earlier run is counted\|v 3 archive and verdict lines have the fixed key order\|a high-risk archive line keeps its review and corrects"` | passed |  | regression | regression |
| intent-first-workflow | scenario | What a change added | `npx vitest run tests/verify/report.test.ts -t "countChanged counts only added and modified items"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A verdict | `npx vitest run tests/commands/verdict.test.ts tests/commands/ledger.test.ts -t "the verdict is picked from three numbered choices\|a later verdict is appended and wins\|the latest verdict for an ID wins"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A change that is still open | `npx vitest run tests/commands/verdict.test.ts -t "an open change: exit 1, nothing written\|an ID that was never archived"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Mixed ledger | `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts -t "mixed ledger: both listed\|summarise: a v 2 row keeps its overall\|summarise: legacy and unknown lines\|verdict and unknown lines among archive lines"` | passed |  | regression | regression |
| intent-first-workflow | scenario | A name in the record | `npx vitest run tests/archive/verified.test.ts tests/verdict-evidence.test.ts -t "a performer named as a person is refused\|an implementer with a name after the agent name is refused\|nobody is named"` | passed |  | regression | regression |
| intent-first-workflow | scenario | Records of before | `npx vitest run tests/commands/validate.test.ts tests/commands/verify.test.ts tests/change/answers.test.ts tests/commands/verdict.test.ts -t "with one old-format warning\|project: old-format and spec-less capabilities are skipped\|an earlier accept-deviation opens the accept gate\|a v 2 archived change can be given a verdict"` | passed | yes | baseline | baseline |
| intent-first-workflow | criterion | A change can name what it corrects | Correcting an archived change, An ID that is not archived | passed |  |  |  |
| intent-first-workflow | scenario | Correcting an archived change | `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts tests/commands/ledger.test.ts -t "an archived change is written as corrects\|corrects naming an archived change is written to the line\|a corrected row names what corrected it"` | passed |  | regression | regression |
| intent-first-workflow | scenario | An ID that is not archived | `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts -t "is refused with exit 1 and nothing written\|corrects naming a change that is not archived is refused\|a verdict line alone does not make a change archived"` | passed |  | regression | regression |
| intent-first-workflow | criterion | The walkthrough is replayed | Finished walkthrough, What a person is asked | passed |  |  |  |
| intent-first-workflow | scenario | Finished walkthrough | `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change"` | passed |  | regression | regression |
| intent-first-workflow | scenario | What a person is asked | `npx vitest run tests/walkthrough.test.ts -t "the README asks the person for an approval per change\|the README walks from new to ledger"` | passed |  | regression | regression |
| intent-first-workflow | criterion | A name is offered and answers are checked | Git name present, A different name typed, No name to offer, Corrected on the second try, Three invalid answers | passed | yes |  |  |
| intent-first-workflow | scenario | Git name present | `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name\|returns the configured name of a repository"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | A different name typed | `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | No name to offer | `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/gates.test.ts -t "with no git name a name must be typed\|returns null without a name\|returns null when git cannot be run\|recordIntentApproval refuses an empty name"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | Corrected on the second try | `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | Three invalid answers | `npx vitest run tests/prompt.test.ts tests/commands/approve.test.ts tests/commands/accept.test.ts -t "three invalid answers give up\|approve --all: three invalid answers record nothing\|a decision typed as a word, an empty answer or a number outside the list records nothing"` | passed | yes | baseline | baseline |
| intent-first-workflow | criterion | The gate answers by exit code | Closed, then open, The other steps | passed | yes |  |  |
| intent-first-workflow | scenario | Closed, then open | `npx vitest run tests/commands/gate.test.ts tests/change/gates.test.ts -t "flow 2: the intent gate, closed and open\|intent: stale after editing an intent file"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | The other steps | `npx vitest run tests/commands/gate.test.ts -t "flow 2: accept below high risk is open\|flow 2: accept at high risk without an approval\|flow 2: the archive gate reads the last recorded verify run"` | passed | yes | baseline | baseline |
| intent-first-workflow | criterion | Every acceptance is kept | An acceptance with gaps, A second acceptance | passed | yes |  |  |
| intent-first-workflow | scenario | An acceptance with gaps | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot\|the decision is three numbered choices"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | A second acceptance | `npx vitest run tests/change/gates.test.ts tests/change/answers.test.ts -t "recordDecision stores the hashes and the run\|recordDecision refuses what accept refuses\|an earlier record is never rewritten"` | passed | yes | baseline | baseline |
| intent-first-workflow | criterion | Archiving twice changes nothing | A second archive, Earlier lines | passed | yes |  |  |
| intent-first-workflow | scenario | A second archive | `npx vitest run tests/archive/verified.test.ts tests/archive/archive.test.ts -t "a second archive is a no-op\|archiving again exits 0 and writes nothing"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | Earlier lines | `npx vitest run tests/archive/archive.test.ts -t "existing ledger lines are untouched"` | passed | yes | baseline | baseline |
| intent-first-workflow | criterion | New changes are intent-driven | A new change, Status after approval | passed | yes |  |  |
| intent-first-workflow | scenario | A new change | `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk\|a new capability gets an intent template\|intent describes outcomes and Out of Scope\|spec --json has a template with CHECK"` | passed | yes | baseline | baseline |
| intent-first-workflow | scenario | Status after approval | `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"` | passed | yes | baseline | baseline |
| intent-first-workflow | constraint | The spec is never approved | One approval covers the intent | passed |  |  |  |
| intent-first-workflow | constraint | No person's act without a terminal | The owner's commands need a person | passed |  |  |  |
| intent-first-workflow | constraint | Nobody is named in the ledger | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | constraint | Plain files and existing dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed |  | regression | regression |
| intent-first-workflow | constraint | Commands run as the user | `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail\|through the built binary, with the real runner"`, `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"` | passed |  | regression | regression |
| intent-first-workflow | constraint | Old records stay readable | The ledger records the work and the verdict | passed |  |  |  |
| intent-first-workflow | constraint | Git is optional for a name | A name is offered and answers are checked | passed | yes |  |  |
| intent-first-workflow | constraint | Not safe against interruption or concurrent use | `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | passed | yes | baseline | baseline |
| intent-first-workflow | constraint | Example data stays separate | The walkthrough is replayed | passed |  |  |  |
| intent-first-workflow | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| intent-format | outcome | Six elements recognised | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Itemised criteria and constraints | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Code blocks ignored | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Canonical capabilities keep their validation risk | A capability is checked at its own risk | passed |  |  |  |
| intent-format | outcome | Stored risk never falls | A capability is checked at its own risk | passed |  |  |  |
| intent-format | outcome | A delta is applied to the canonical intent | Deltas are applied as text | passed | yes |  |  |
| intent-format | outcome | Deltas that do not fit are reported | Deltas that do not fit are reported | passed | yes |  |  |
| intent-format | outcome | The merged intent is what is validated | Deltas that do not fit are reported | passed |  |  |  |
| intent-format | outcome | Structural mistakes reported | Structural mistakes are errors | passed | yes |  |  |
| intent-format | outcome | An old-format canonical intent is named, not judged | An old-format canonical intent is named, not judged | passed | yes |  |  |
| intent-format | outcome | Machine-readable results | Results are readable by tools | passed |  |  |  |
| intent-format | outcome | Self-validation | The repository checks itself | passed |  |  |  |
| intent-format | criterion | Old-format files are parsed into elements and items | Windows line endings and lower-case heading, A criterion with two scenarios, An example inside a fence, Empty or misplaced text | passed | yes |  |  |
| intent-format | scenario | Windows line endings and lower-case heading | `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated\|title and six elements"` | passed |  | regression | regression |
| intent-format | scenario | A criterion with two scenarios | `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios\|constraints are itemised"` | passed |  | regression | regression |
| intent-format | scenario | An example inside a fence | `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored\|a fence line with an info string does not close\|a fence closes only with the same character\|up to three spaces of indent"` | passed |  | regression | regression |
| intent-format | scenario | Empty or misplaced text | `npx vitest run tests/intent/parse.test.ts -t "empty input\|a criterion outside Success Criteria is not an item"` | passed |  | regression | regression |
| intent-format | criterion | A capability is checked at its own risk | A low-risk capability in a standard-default project, A capability without stored risk, Stored risk that is not a risk class, The risk option, A low-risk edit to a standard capability | passed |  |  |  |
| intent-format | scenario | A low-risk capability in a standard-default project | `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"` | passed |  | regression | regression |
| intent-format | scenario | A capability without stored risk | `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default\|default risk comes from config.yaml"` | passed |  | regression | regression |
| intent-format | scenario | Stored risk that is not a risk class | `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"` | passed |  | regression | regression |
| intent-format | scenario | The risk option | `npx vitest run tests/commands/validate.test.ts -t "risk overrides\|invalid --risk exits 2\|risk comes from change.yaml"` | passed |  | regression | regression |
| intent-format | scenario | A low-risk edit to a standard capability | `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls\|a replaced capability with no stored risk keeps at least the project default\|storedRisk never falls"` | passed |  | regression | regression |
| intent-format | criterion | Deltas that do not fit are reported | Modifying something that is not there, Each other way a delta does not fit, Delta for a new capability, Delta for an old-format capability, Both files in one folder, A delta that removes the only outcome, The risk of the merged intent | passed |  |  |  |
| intent-format | scenario | Modifying something that is not there | `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing\|delta issues are reported against the delta file"` | passed | yes | baseline | baseline |
| intent-format | scenario | Each other way a delta does not fit | `npx vitest run tests/intent/section-delta.test.ts -t "delta-item-exists\|delta-removal-without-reason\|delta-unknown-operation\|delta-replace-not-allowed"` | passed | yes | baseline | baseline |
| intent-format | scenario | Delta for a new capability | `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability\|a delta for a capability that does not exist is reported"` | passed | yes | baseline | baseline |
| intent-format | scenario | Delta for an old-format capability | `npx vitest run tests/commands/validate.test.ts -t "a delta against an old-format canonical intent is refused"` | passed | yes | baseline | baseline |
| intent-format | scenario | Both files in one folder | `npx vitest run tests/commands/validate.test.ts -t "intent.md and delta.md together are reported"` | passed | yes | baseline | baseline |
| intent-format | scenario | A delta that removes the only outcome | `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only outcome is reported for the merged intent"` | passed | yes | baseline | baseline |
| intent-format | scenario | The risk of the merged intent | `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"` | passed | yes | regression | regression |
| intent-format | criterion | Structural mistakes are errors | An item heading at the wrong level, An unfilled template, Duplicates and a missing title | passed | yes |  |  |
| intent-format | scenario | An item heading at the wrong level | `npx vitest run tests/intent/intent-file.test.ts -t "mislevelled-heading"` | passed | yes | baseline | baseline |
| intent-format | scenario | An unfilled template | `npx vitest run tests/intent/intent-file.test.ts -t "empty-element"` | passed | yes | baseline | baseline |
| intent-format | scenario | Duplicates and a missing title | `npx vitest run tests/intent/intent-file.test.ts -t "duplicate-element\|duplicate-item for outcomes and for constraints\|missing-title"` | passed | yes | baseline | baseline |
| intent-format | criterion | Results are readable by tools | Run outside a project, Warnings only, Errors, The JSON document | passed |  |  |  |
| intent-format | scenario | Run outside a project | `npx vitest run tests/commands/validate.test.ts -t "outside a project exits 2\|unreadable config exits 2 without a stack trace\|missing path exits 2"` | passed |  | regression | regression |
| intent-format | scenario | Warnings only | `npx vitest run tests/commands/validate.test.ts -t "warnings alone exit 0\|clean project exits 0"` | passed |  | regression | regression |
| intent-format | scenario | Errors | `npx vitest run tests/commands/validate.test.ts -t "errors exit 1 and name the file\|issue lines carry path, line, level and code"` | passed |  | regression | regression |
| intent-format | scenario | The JSON document | `npx vitest run tests/commands/validate.test.ts -t "json shape is stable and files are sorted"` | passed |  | regression | regression |
| intent-format | criterion | The repository checks itself | The repository checks itself | passed |  |  |  |
| intent-format | scenario | The repository checks itself | `npx vitest run tests/self.test.ts -t "own repository validates"` | passed |  | regression | regression |
| intent-format | criterion | An old-format canonical intent is named, not judged | An old-format intent with an element missing | passed | yes |  |  |
| intent-format | scenario | An old-format intent with an element missing | `npx vitest run tests/earlier-workflow.test.ts -t "an old-format canonical intent gets one warning and is outlined"` | passed | yes | new | run 2 |
| intent-format | criterion | Deltas are applied as text | Add, modify and remove, Replace a prose element, Bytes that are kept, A delta that does not fit | passed | yes |  |  |
| intent-format | scenario | Add, modify and remove | `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|removes an outcome\|modifies an intent constraint"` | passed | yes | baseline | baseline |
| intent-format | scenario | Replace a prose element | `npx vitest run tests/intent/section-delta.test.ts -t "replaces the prose section"` | passed | yes | baseline | baseline |
| intent-format | scenario | Bytes that are kept | `npx vitest run tests/intent/section-delta.test.ts -t "CRLF canonical with an LF delta\|a canonical without a final newline\|an item followed by a fenced block"` | passed | yes | baseline | baseline |
| intent-format | scenario | A delta that does not fit | `npx vitest run tests/intent/section-delta.test.ts -t "a delta that does not fit leaves the canonical text unchanged"` | passed | yes | baseline | baseline |
| intent-format | constraint | Pure core | `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"` | passed |  | regression | regression |
| intent-format | constraint | No Markdown library | `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module\|runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| intent-format | constraint | Complete files remain valid | `npx vitest run tests/commands/validate.test.ts tests/archive/archive.test.ts -t "a complete intent may replace an old-format canonical intent\|one change with a delta for one capability and a complete file for another"` | passed | yes | baseline | baseline |
| intent-format | constraint | Applying is text surgery, not regeneration | Deltas are applied as text | passed |  |  |  |
| intent-format | constraint | One line on failure | `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed |  | regression | regression |
| intent-format | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| intent-format | assumption | A canonical intent in neither format |  |  | yes |  |  |
| naming | outcome | The practice has one name, written one way | Current text writes the practice one way, IDD is kept to the README, docs and one label | passed |  |  |  |
| naming | outcome | The workflow is named after the method | The CLI says intent-driven, The old workflow name is gone from current text | passed |  |  |  |
| naming | outcome | The README says what the earlier name was | The README gives the earlier name once | passed |  |  |  |
| naming | outcome | The README says which IDD it means | The README says which IDD it means | passed |  |  |  |
| naming | outcome | Canonical text uses the new name where a delta can reach it | Canonical text is reworded through deltas | passed |  |  |  |
| naming | outcome | A check keeps the old name from coming back | IDD is kept to the README, docs and one label, The old workflow name is gone from current text | passed |  |  |  |
| naming | outcome | The README maps the framework's terms to Intent Verification Kit's | The README maps the framework's terms | passed |  |  |  |
| naming | criterion | Current text writes the practice one way | Every spelling in current text | passed |  |  |  |
| naming | scenario | Every spelling in current text | `npx vitest run tests/naming.test.ts -t "the practice is written one way"` | passed |  | regression | regression |
| naming | criterion | IDD is kept to the README, docs and one label | Current text passes, Where IDD is and is not allowed | passed |  |  |  |
| naming | scenario | Current text passes | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed |  | regression | regression |
| naming | scenario | Where IDD is and is not allowed | `npx vitest run tests/naming.test.ts -t "naming check: IDD only in the README, docs and the label"` | passed |  | regression | regression |
| naming | criterion | The CLI says intent-driven | The refusal of an old change, The help | passed | yes |  |  |
| naming | scenario | The refusal of an old change | `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"` | passed | yes | new | run 2 |
| naming | scenario | The help | `npx vitest run tests/help.test.ts -t "new and approve help speak of an intent-driven change"`, `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed | yes | baseline | baseline |
| naming | criterion | The old workflow name is gone from current text | Current text passes, The shipped schemas use the new name, Any capitalisation outside the README fails, A second README line fails, Identifiers are not findings, History and canonical text are outside it | passed |  |  |  |
| naming | scenario | Current text passes | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed |  | regression | regression |
| naming | scenario | The shipped schemas use the new name | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD\|naming check: canonical text and history are not read"`, `npx vitest run tests/public-interfaces.test.ts` | passed |  | regression | regression |
| naming | scenario | Any capitalisation outside the README fails | `npx vitest run tests/naming.test.ts -t "naming check: the old name outside the README fails in any capitalisation"` | passed |  | regression | regression |
| naming | scenario | A second README line fails | `npx vitest run tests/naming.test.ts -t "naming check: a second README line with the old name fails"` | passed |  | regression | regression |
| naming | scenario | Identifiers are not findings | `npx vitest run tests/naming.test.ts -t "naming check: identifiers keep the old name"` | passed |  | regression | regression |
| naming | scenario | History and canonical text are outside it | `npx vitest run tests/naming.test.ts -t "naming check: canonical text and history are not read"` | passed |  | regression | regression |
| naming | criterion | The README gives the earlier name once | The README's one line, Headings and links | passed |  |  |  |
| naming | scenario | The README's one line | `npx vitest run tests/naming.test.ts -t "the README gives the earlier name once"` | passed |  | regression | regression |
| naming | scenario | Headings and links | `npx vitest run tests/naming.test.ts -t "the documentation names the intent-driven workflow"`, `npx vitest run tests/docs.test.ts` | passed |  | regression | regression |
| naming | criterion | The README maps the framework's terms | Every row | passed |  |  |  |
| naming | scenario | Every row | `npx vitest run tests/naming.test.ts -t "the README maps the framework's terms"` | passed |  | regression | regression |
| naming | criterion | The README says which IDD it means | The unrelated IDDs | passed |  |  |  |
| naming | scenario | The unrelated IDDs | `npx vitest run tests/naming.test.ts -t "the README says which IDD it means"` | passed |  | regression | regression |
| naming | criterion | Terms for what is not built stay in the table | Current text outside the table | passed |  |  |  |
| naming | scenario | Current text outside the table | `npx vitest run tests/naming.test.ts -t "framework terms for what OpenIntend does not build appear only in the terminology section"` | passed |  | regression | regression |
| naming | criterion | Canonical text is reworded through deltas | The merged specs are valid and their selections match | passed |  |  |  |
| naming | scenario | The merged specs are valid and their selections match | `npx vitest run tests/self.test.ts -t "own repository validates"`, `npx vitest run tests/decision-words-specs.test.ts` | passed |  | regression | regression |
| naming | constraint | History stays as it was written | `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"`, `npx vitest run tests/docs.test.ts -t "history is unchanged"` | passed |  | regression | regression |
| naming | constraint | Identifiers keep their exact text | `npx vitest run tests/naming.test.ts -t "the identifiers keep their exact text"` | passed |  | regression | regression |
| naming | constraint | Every approval still holds | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts` | passed | yes | baseline | baseline |
| naming | constraint | Every renamed check still selects a test | Canonical text is reworded through deltas | passed |  |  |  |
| naming | constraint | No term claims what the tool does not do | The README maps the framework's terms, Terms for what is not built stay in the table | passed |  |  |  |
| naming | constraint | Behaviour does not change | The CLI says intent-driven | passed |  |  |  |
| naming | assumption | The README and the docs pages share the README's place |  |  |  |  |  |
| naming | assumption | The verdict rates page keeps the framework but not its dials |  |  |  |  |  |
| naming | assumption | Intent Shaping has no row |  |  |  |  |  |
| naming | assumption | The shipped schemas are current text |  |  |  |  |  |
| owner-step-publishing | outcome | The publish route is a setting | publish.via chooses the route of an owner step | passed |  |  |  |
| owner-step-publishing | outcome | A publish command gets the step as JSON on stdin | The publish command reads the step as JSON | passed |  |  |  |
| owner-step-publishing | outcome | The outcome of a publish command is reported | The step reports how the publish command ended | passed |  |  |  |
| owner-step-publishing | outcome | The setting is checked | validate checks the publish map, An owner step stops on an unknown publish key | passed |  |  |  |
| owner-step-publishing | outcome | An agent cannot change the route | The guard reports a changed route | passed |  |  |  |
| owner-step-publishing | outcome | The README has a recipe for one other host | The documentation describes the routes | passed |  |  |  |
| owner-step-publishing | criterion | publish.via chooses the route of an owner step | none prints the commands, command runs the publish command, github is what a project without the setting gets, --no-pr wins over every setting, A project outside git, A setting that cannot be used | passed |  |  |  |
| owner-step-publishing | scenario | none prints the commands | `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands"` | passed |  | regression | regression |
| owner-step-publishing | scenario | command runs the publish command | `npx vitest run tests/publish-providers.test.ts -t "publish.via command runs the publish command and nothing else publishes"` | passed |  | regression | regression |
| owner-step-publishing | scenario | github is what a project without the setting gets | `npx vitest run tests/publish-providers.test.ts -t "publish.via github opens the labelled pull request"` | passed |  | regression | regression |
| owner-step-publishing | scenario | --no-pr wins over every setting | `npx vitest run tests/publish-providers.test.ts -t "the no-pr option prints the commands whatever the route is"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A project outside git | `npx vitest run tests/publish-providers.test.ts -t "the command route works outside a git repository"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A setting that cannot be used | `npx vitest run tests/publish-providers.test.ts -t "an unusable publish setting stops the step before it asks"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The publish command reads the step as JSON | The payload of an approval, A change new to the default branch, Every owner step, A branch name already taken | passed |  |  |  |
| owner-step-publishing | scenario | The payload of an approval | `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A change new to the default branch | `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"` | passed |  | regression | regression |
| owner-step-publishing | scenario | Every owner step | `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"` | passed | yes | baseline | baseline |
| owner-step-publishing | scenario | A branch name already taken | `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The step reports how the publish command ended | The command fails, The program is not there, The command runs out of time, Long output | passed |  |  |  |
| owner-step-publishing | scenario | The command fails | `npx vitest run tests/publish-providers.test.ts -t "a failing publish command is reported and the decision stands"` | passed |  | regression | regression |
| owner-step-publishing | scenario | The program is not there | `npx vitest run tests/publish-providers.test.ts -t "a missing publish program is reported"` | passed |  | regression | regression |
| owner-step-publishing | scenario | The command runs out of time | `npx vitest run tests/publish-providers.test.ts -t "a publish command past the time limit is stopped and reported"` | passed |  | regression | regression |
| owner-step-publishing | scenario | Long output | `npx vitest run tests/publish-providers.test.ts -t "the report shows the last 20 lines of output"` | passed |  | regression | regression |
| owner-step-publishing | criterion | validate checks the publish map | Values that are refused, A key that is not known, Values that pass, The published schema agrees | passed |  |  |  |
| owner-step-publishing | scenario | Values that are refused | `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A key that is not known | `npx vitest run tests/publish-providers.test.ts -t "validate reports an unknown publish key as an error"` | passed |  | regression | regression |
| owner-step-publishing | scenario | Values that pass | `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes"` | passed |  | regression | regression |
| owner-step-publishing | scenario | The published schema agrees | `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The guard reports a changed route | The setting changes, A file the command names, An npm script, Only the owner's label waives it, A config that cannot be read | passed |  |  |  |
| owner-step-publishing | scenario | The setting changes | `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed publish route or command"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A file the command names | `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed file the publish command names"` | passed |  | regression | regression |
| owner-step-publishing | scenario | An npm script | `npx vitest run tests/publish-providers.test.ts -t "guard names package.json when the publish command is an npm script"` | passed |  | regression | regression |
| owner-step-publishing | scenario | Only the owner's label waives it | `npx vitest run tests/publish-providers.test.ts -t "only the owner-step label waives a changed publish route"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A config that cannot be read | `npx vitest run tests/publish-providers.test.ts -t "guard reports a head whose publish route cannot be read"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The documentation describes the routes | README and the pages, The recipe works | passed |  |  |  |
| owner-step-publishing | scenario | README and the pages | `npx vitest run tests/publish-providers.test.ts -t "the documentation describes the publish routes"` | passed |  | regression | regression |
| owner-step-publishing | scenario | The recipe works | `npx vitest run tests/publish-providers.test.ts -t "the GitLab recipe publishes an approval"` | passed |  | regression | regression |
| owner-step-publishing | criterion | Nothing is published before a person answered | No terminal, no answer, then an answer | passed |  |  |  |
| owner-step-publishing | scenario | No terminal, no answer, then an answer | `npx vitest run tests/publish-providers.test.ts -t "the publish command runs only after a person answered"` | passed |  | regression | regression |
| owner-step-publishing | criterion | The record is written before the publish command runs | The command reads the records | passed |  |  |  |
| owner-step-publishing | scenario | The command reads the records | `npx vitest run tests/publish-providers.test.ts -t "a publish command sees the records already written"` | passed |  | regression | regression |
| owner-step-publishing | criterion | A project without the setting is unchanged | The github route and its fallbacks, validate and the guard | passed |  |  |  |
| owner-step-publishing | scenario | The github route and its fallbacks | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`, `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed |  | regression | regression |
| owner-step-publishing | scenario | validate and the guard | `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"` | passed |  | regression | regression |
| owner-step-publishing | criterion | An owner step stops on an unknown publish key | A misspelled key stops the step, A decision can still be recorded | passed |  |  |  |
| owner-step-publishing | scenario | A misspelled key stops the step | `npx vitest run tests/publish-providers.test.ts -t "an unknown publish key stops the step before it asks"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A decision can still be recorded | `npx vitest run tests/publish-providers.test.ts -t "with an unknown publish key the no-pr option still records"` | passed |  | regression | regression |
| owner-step-publishing | constraint | Publishing only after a person answered | Nothing is published before a person answered | passed |  |  |  |
| owner-step-publishing | constraint | A project without the setting behaves as before | A project without the setting is unchanged | passed |  |  |  |
| owner-step-publishing | constraint | The owner's label stays unforgeable | The guard reports a changed route | passed |  |  |  |
| owner-step-publishing | constraint | Records are written before publishing | The record is written before the publish command runs | passed |  |  |  |
| owner-step-publishing | constraint | No new runtime dependency | `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| owner-step-publishing | assumption | A setting the step cannot use is refused before asking |  |  |  |  |  |
| owner-step-publishing | assumption | The command is the one read when the step starts |  |  |  |  |  |
| owner-step-publishing | assumption | The files are those the github route would commit |  |  |  |  |  |
| owner-step-publishing | assumption | The command route reads git and changes nothing in it |  |  |  |  |  |
| owner-step-publishing | assumption | The guard compares the keys as written |  |  |  |  |  |
| owner-step-publishing | assumption | An empty value is refused |  |  |  |  |  |
| owner-step-publishing | assumption | The README names the setting and the page holds the detail |  |  |  |  |  |
| record-hardening | outcome | A verify record that is not whole is refused | A run that disagrees with itself is refused, A run with a missing or mistyped field is refused | passed |  |  |  |
| record-hardening | outcome | An interrupted write leaves the old record | Records are written atomically | passed |  |  |  |
| record-hardening | outcome | The checks of a change can be listed without running them | verify --list prints the check list | passed |  |  |  |
| record-hardening | outcome | Help text describes the commands as they are | Help names the steps the code knows | passed |  |  |  |
| record-hardening | criterion | A run that disagrees with itself is refused | ok is true while a check failed, Every command that reads the record exits 2 | passed |  |  |  |
| record-hardening | scenario | ok is true while a check failed | `npx vitest run tests/verify/record.test.ts -t "a run whose ok disagrees with its counts is refused"` | passed |  | regression | regression |
| record-hardening | scenario | Every command that reads the record exits 2 | `npx vitest run tests/verify/strict-commands.test.ts` | passed |  | regression | regression |
| record-hardening | criterion | A run with a missing or mistyped field is refused | A field is missing or has the wrong type, Results that disagree with the counts, published names no run | passed |  |  |  |
| record-hardening | scenario | A field is missing or has the wrong type | `npx vitest run tests/verify/record.test.ts -t "a run with a missing or mistyped field is refused"` | passed |  | regression | regression |
| record-hardening | scenario | Results that disagree with the counts | `npx vitest run tests/verify/record.test.ts -t "results must be whole and agree with the counts"` | passed |  | regression | regression |
| record-hardening | scenario | published names no run | `npx vitest run tests/verify/record.test.ts -t "published must name a recorded run"` | passed |  | regression | regression |
| record-hardening | criterion | Records are written atomically | A write that fails half way, A process killed while writing, Every record writer writes atomically | passed |  |  |  |
| record-hardening | scenario | A write that fails half way | `npx vitest run tests/atomic.test.ts -t "a write that fails half way leaves every record as it was"` | passed |  | regression | regression |
| record-hardening | scenario | A process killed while writing | `npx vitest run tests/atomic.test.ts -t "a process killed while writing leaves either the old record or the new one"` | passed |  | regression | regression |
| record-hardening | scenario | Every record writer writes atomically | `npx vitest run tests/atomic.test.ts -t "every record writer in src writes through writeAtomic\|writeAtomic replaces the whole file"` | passed |  | regression | regression |
| record-hardening | criterion | verify --list prints the check list | A check shared by two items, JSON, Nothing changes, No checks, wrong usage | passed | yes |  |  |
| record-hardening | scenario | A check shared by two items | `npx vitest run tests/verify/list.test.ts -t "verify --list prints each distinct check"` | passed |  | regression | regression |
| record-hardening | scenario | JSON | `npx vitest run tests/verify/list.test.ts -t "verify --list --json gives the check list as JSON"` | passed |  | regression | regression |
| record-hardening | scenario | Nothing changes | `npx vitest run tests/verify/list.test.ts -t "verify --list writes no file, records no run and leaves the loop untouched"` | passed |  | regression | regression |
| record-hardening | scenario | No checks, wrong usage | `npx vitest run tests/verify/list.test.ts -t "a change without checks, and wrong usage"` | passed | yes | baseline | baseline |
| record-hardening | criterion | Help names the steps the code knows | gate and approve, archive and the package | passed | yes |  |  |
| record-hardening | scenario | gate and approve | `npx vitest run tests/help.test.ts -t "gate help names the steps\|approve help names the intent"` | passed | yes | new | run 2 |
| record-hardening | scenario | archive and the package | `npx vitest run tests/help.test.ts -t "archive help names what opens it\|the package description"` | passed | yes | new | run 2 |
| record-hardening | constraint | Valid records stay valid | `npx vitest run tests/verify/record.test.ts -t "strict reading accepts every verify.yaml OpenIntend wrote"`, `npx vitest run tests/loop`, `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`, `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed"` | passed |  | regression | regression |
| record-hardening | constraint | Decisions and exit codes are unchanged | `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/loop.test.ts tests/commands/block.test.ts`, `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts` | passed |  | regression | regression |
| record-hardening | constraint | Listing has no effect | verify --list prints the check list | passed |  |  |  |
| record-hardening | constraint | No new runtime dependency | `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node"` | passed |  | regression | regression |
| record-hardening | assumption | What agreeing with itself means |  |  |  |  |  |
| record-hardening | assumption | What strict reading leaves alone |  |  |  |  |  |
| record-hardening | assumption | Which writes are atomic |  |  |  |  |  |
| record-hardening | assumption | --list reads no run |  |  |  |  |  |
| red-before-green | outcome | The agent can record a red run | A red run runs the new and baseline items and records what each did | passed |  |  |  |
| red-before-green | outcome | A new check that passes before the code is a finding | A check that does not do what its class says is named | passed |  |  |  |
| red-before-green | outcome | A bound change is not verified or archived without red | A bound change needs every new item seen red to verify, open the archive gate and archive | passed |  |  |  |
| red-before-green | outcome | An edit after red takes the red away | Red is bound to the item's text and CHECK lines | passed |  |  |  |
| red-before-green | outcome | status and loop name red as the step before the code | status and loop name the red run before the code | passed |  |  |  |
| red-before-green | outcome | The owner reads red where they read the result | The fidelity report and the ledger show red | passed |  |  |  |
| red-before-green | outcome | The guard table shows what the rule catches | The guard rows the rule stops are caught by the CLI | passed |  |  |  |
| red-before-green | outcome | A correcting change shows the fault | A correcting change needs one new item seen red | passed |  |  |  |
| red-before-green | outcome | A correction that only removes needs no reproduction | A correction that only removes passes without a reproduction | passed |  |  |  |
| red-before-green | outcome | The agent starts with the reproduction | The next step of a correcting change is the reproduction | passed |  |  |  |
| red-before-green | criterion | A red run runs the new and baseline items and records what each did | Every new item fails and every baseline passes, A red run writes no fidelity report, Wrong usage, Nothing to show red | passed |  |  |  |
| red-before-green | scenario | Every new item fails and every baseline passes | `npx vitest run tests/verify/red.test.ts -t "a red run records each item"` | passed |  | regression | regression |
| red-before-green | scenario | A red run writes no fidelity report | `npx vitest run tests/verify/red.test.ts -t "a red run writes no fidelity report"` | passed |  | regression | regression |
| red-before-green | scenario | Wrong usage | `npx vitest run tests/verify/red.test.ts -t "red is wrong usage with list, results or no change"` | passed |  | regression | regression |
| red-before-green | scenario | Nothing to show red | `npx vitest run tests/verify/red.test.ts -t "a red run with nothing to run records nothing"` | passed |  | regression | regression |
| red-before-green | criterion | A check that does not do what its class says is named | A new check passes before the code, A timed-out check and a selection that ran no test are not red, A baseline that fails | passed |  |  |  |
| red-before-green | scenario | A new check passes before the code | `npx vitest run tests/verify/red.test.ts -t "a new check that passes is a finding"` | passed |  | regression | regression |
| red-before-green | scenario | A timed-out check and a selection that ran no test are not red | `npx vitest run tests/verify/red.test.ts -t "timed out and no tests are not red"` | passed |  | regression | regression |
| red-before-green | scenario | A baseline that fails | `npx vitest run tests/verify/red.test.ts -t "a failing baseline is a finding"` | passed |  | regression | regression |
| red-before-green | criterion | A bound change needs every new item seen red to verify, open the archive gate and archive | verify of a bound change without red, verify after red, The archive gate and archive, A bound change with red archives, new writes the mark, An unknown value, The mark is part of the approval | passed |  |  |  |
| red-before-green | scenario | verify of a bound change without red | `npx vitest run tests/verify/red.test.ts -t "verify of a bound change without red exits 1"` | passed |  | regression | regression |
| red-before-green | scenario | verify after red | `npx vitest run tests/verify/red.test.ts -t "verify after red passes"` | passed |  | regression | regression |
| red-before-green | scenario | The archive gate and archive | `npx vitest run tests/verify/red.test.ts -t "archive gate and archive refuse without red"` | passed |  | regression | regression |
| red-before-green | scenario | A bound change with red archives | `npx vitest run tests/verify/red.test.ts -t "a bound change with red archives"` | passed |  | regression | regression |
| red-before-green | scenario | new writes the mark | `npx vitest run tests/commands/new.test.ts -t "new binds the change to red before green"` | passed |  | regression | regression |
| red-before-green | scenario | An unknown value | `npx vitest run tests/commands/validate.test.ts -t "an unknown red value is an error"` | passed |  | regression | regression |
| red-before-green | scenario | The mark is part of the approval | `npx vitest run tests/change/hashes.test.ts -t "the red mark is part of the approval"` | passed |  | regression | regression |
| red-before-green | criterion | Red is bound to the item's text and CHECK lines | A command edited after red, A BASELINE line does not change the hash, A new item turned baseline after red | passed |  |  |  |
| red-before-green | scenario | A command edited after red | `npx vitest run tests/verify/red.test.ts -t "an edit after red makes it stale"` | passed |  | regression | regression |
| red-before-green | scenario | A BASELINE line does not change the hash | `npx vitest run tests/change/classes.test.ts -t "item hash leaves BASELINE lines out"` | passed |  | regression | regression |
| red-before-green | scenario | A new item turned baseline after red | `npx vitest run tests/verify/red.test.ts -t "a new item turned baseline is counted"` | passed |  | regression | regression |
| red-before-green | criterion | status and loop name the red run before the code | status and loop, instructions | passed |  |  |  |
| red-before-green | scenario | status and loop | `npx vitest run tests/verify/red.test.ts -t "status and loop name the red run"` | passed |  | regression | regression |
| red-before-green | scenario | instructions | `npx vitest run tests/commands/instructions.test.ts -t "spec and loop instructions name the red run"` | passed |  | regression | regression |
| red-before-green | criterion | The fidelity report and the ledger show red | The Red column, The ledger, show and status | passed |  |  |  |
| red-before-green | scenario | The Red column | `npx vitest run tests/verify/red.test.ts -t "fidelity shows the red column"` | passed |  | regression | regression |
| red-before-green | scenario | The ledger | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed |  | regression | regression |
| red-before-green | scenario | show and status | `npx vitest run tests/verify/red.test.ts -t "show and status carry red"` | passed |  | regression | regression |
| red-before-green | criterion | The guard rows the rule stops are caught by the CLI | The table and the observed layers agree | passed |  |  |  |
| red-before-green | scenario | The table and the observed layers agree | `npx vitest run tests/evals/guards.test.ts` | passed |  | regression | regression |
| red-before-green | criterion | A correcting change needs one new item seen red | Only baselines, A new item with nothing to run, One new item seen red, A new item still waiting for red, Where the reproduction stands, in JSON | passed |  |  |  |
| red-before-green | scenario | Only baselines | `npx vitest run tests/verify/reproduction.test.ts -t "a correction with only baselines is refused"` | passed |  | regression | regression |
| red-before-green | scenario | A new item with nothing to run | `npx vitest run tests/verify/reproduction.test.ts -t "an item without a command is no reproduction"` | passed |  | regression | regression |
| red-before-green | scenario | One new item seen red | `npx vitest run tests/verify/reproduction.test.ts -t "a correction with a reproduction archives"` | passed |  | regression | regression |
| red-before-green | scenario | A new item still waiting for red | `npx vitest run tests/verify/reproduction.test.ts -t "a missing red is named once"` | passed |  | regression | regression |
| red-before-green | scenario | Where the reproduction stands, in JSON | `npx vitest run tests/verify/reproduction.test.ts -t "json says where the reproduction stands"` | passed |  | regression | regression |
| red-before-green | criterion | A correction that only removes passes without a reproduction | One scenario of a criterion is dropped, A constraint is dropped with its check, Something is removed and something else changed | passed |  |  |  |
| red-before-green | scenario | One scenario of a criterion is dropped | `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only removes archives"` | passed |  | regression | regression |
| red-before-green | scenario | A constraint is dropped with its check | `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only drops a constraint archives"` | passed |  | regression | regression |
| red-before-green | scenario | Something is removed and something else changed | `npx vitest run tests/verify/reproduction.test.ts -t "a removal beside another change needs a reproduction"` | passed |  | regression | regression |
| red-before-green | criterion | The next step of a correcting change is the reproduction | Before the spec, with only baselines and with nothing to run, The spec instructions | passed |  |  |  |
| red-before-green | scenario | Before the spec, with only baselines and with nothing to run | `npx vitest run tests/verify/reproduction.test.ts -t "status and loop name the reproduction first"` | passed |  | regression | regression |
| red-before-green | scenario | The spec instructions | `npx vitest run tests/commands/instructions.test.ts -t "spec instructions start a correction with the reproduction"` | passed |  | regression | regression |
| red-before-green | constraint | Regressions and baselines never need a failing run | `npx vitest run tests/verify/red.test.ts -t "regressions and baselines need no red"` | passed |  | regression | regression |
| red-before-green | constraint | A red run is never a passing run | `npx vitest run tests/verify/red.test.ts -t "a red run is never the passing run"` | passed |  | regression | regression |
| red-before-green | constraint | Unbound changes behave as before | `npx vitest run tests/verify/red.test.ts -t "an unbound change needs no red"` | passed | yes | regression | regression |
| red-before-green | constraint | The rule binds at every risk | `npx vitest run tests/verify/red.test.ts -t "the rule binds at every risk"` | passed |  | regression | regression |
| red-before-green | constraint | Existing records stay valid | `npx vitest run tests/verify/red.test.ts -t "runs without kind read as before"`, `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed |  | regression | regression |
| red-before-green | constraint | No new step for a person | `npx vitest run tests/verify/red.test.ts -t "red adds no owner step"` | passed |  | regression | regression |
| red-before-green | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| red-before-green | constraint | Only bound correcting changes are asked for a reproduction | `npx vitest run tests/verify/reproduction.test.ts -t "no reproduction is asked without corrects or the red mark"` | passed |  | regression | regression |
| red-before-green | constraint | A correction of the spec alone is bound too | `npx vitest run tests/verify/reproduction.test.ts -t "a correction of the spec alone needs a reproduction"` | passed |  | regression | regression |
| red-before-green | assumption | A red run needs a check to run |  |  |  |  |  |
| red-before-green | assumption | Red runs are left out of the run counts |  |  |  |  |  |
| red-before-green | assumption | A stale red is any red run that holds the item with another hash |  |  |  |  |  |
| red-before-green | assumption | The next-step note names what to do with a stale red |  |  |  |  |  |
| red-before-green | assumption | One reproduction is enough for several corrected changes |  |  |  |  |  |
| red-before-green | assumption | A complete intent.md adds or modifies every outcome and constraint in it |  |  |  |  |  |
| red-before-green | assumption | A fault no command can show goes to the owner |  |  |  |  |  |
| task-planning | outcome | A change needs no task list | Every step works without a task list | passed |  |  |  |
| task-planning | outcome | A new change starts without one | New writes no task list | passed |  |  |  |
| task-planning | outcome | Status reports tasks only where there are tasks | Status counts tasks only when there is a progress file | passed |  |  |  |
| task-planning | outcome | Splitting the work still works | A task list still gives task issues, and its absence is named | passed |  |  |  |
| task-planning | outcome | The documentation presents tasks as a choice | The documentation says a task list is optional | passed |  |  |  |
| task-planning | outcome | A change needs no design | Every step works without a design | passed |  |  |  |
| task-planning | outcome | A new change starts without a design | New writes no task list, The design template is given on request | passed |  |  |  |
| task-planning | outcome | The guidance says when a design is worth writing | The guidance says when a design is worth writing | passed |  |  |  |
| task-planning | criterion | Every step works without a task list | From new to archive at standard risk, Accepted at high risk | passed |  |  |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed |  | regression | regression |
| task-planning | scenario | Accepted at high risk | `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"` | passed |  | regression | regression |
| task-planning | criterion | New writes no task list | The files of a new change, The template on request | passed |  |  |  |
| task-planning | scenario | The files of a new change | `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed |  | regression | regression |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed |  | regression | regression |
| task-planning | criterion | Status counts tasks only when there is a progress file | No progress file, A progress file with two tasks done, A progress file with no task done yet | passed |  |  |  |
| task-planning | scenario | No progress file | `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed |  | regression | regression |
| task-planning | scenario | A progress file with two tasks done | `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed |  | regression | regression |
| task-planning | scenario | A progress file with no task done yet | `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed |  | regression | regression |
| task-planning | criterion | A task list still gives task issues, and its absence is named | A change with a task list, A change without a task list, A change with a task list is verified and archived | passed |  |  |  |
| task-planning | scenario | A change with a task list | `npx vitest run tests/task-issues.test.ts` | passed |  | regression | regression |
| task-planning | scenario | A change without a task list | `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed |  | regression | regression |
| task-planning | scenario | A change with a task list is verified and archived | `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed |  | regression | regression |
| task-planning | criterion | The documentation says a task list is optional | The README and the agent instructions, The tool's own explanation, The walkthrough still replays | passed |  |  |  |
| task-planning | scenario | The README and the agent instructions | `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed |  | regression | regression |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed |  | regression | regression |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | regression |
| task-planning | criterion | Every step works without a design | From new to archive at standard risk, At low and at high risk | passed |  |  |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed |  | regression | regression |
| task-planning | scenario | At low and at high risk | `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"` | passed |  | regression | regression |
| task-planning | criterion | The design template is given on request | The template on request | passed |  |  |  |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed |  | regression | regression |
| task-planning | criterion | The guidance says when a design is worth writing | The tool's own explanation, The README, the agent instructions and the walkthrough, The walkthrough still replays | passed |  |  |  |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed |  | regression | regression |
| task-planning | scenario | The README, the agent instructions and the walkthrough | `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed |  | regression | regression |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | regression |
| task-planning | criterion | A design, where there is one, keeps working | Edited, verified and archived, The design is not part of the approval | passed |  |  |  |
| task-planning | scenario | Edited, verified and archived | `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed |  | regression | regression |
| task-planning | scenario | The design is not part of the approval | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed |  | regression | regression |
| task-planning | constraint | Nothing about approval changes | A design, where there is one, keeps working, `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/load.test.ts` | passed | yes | baseline | baseline |
| task-planning | constraint | Changes that have a task list keep working | Status counts tasks only when there is a progress file, A task list still gives task issues, and its absence is named | passed |  |  |  |
| task-planning | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| task-planning | constraint | Changes that have a design keep working | A design, where there is one, keeps working | passed |  |  |  |
| task-planning | assumption | The JSON key stays and holds null |  |  |  |  |  |
| task-planning | assumption | An empty progress file still counts |  |  |  |  |  |
| task-planning | assumption | New has no option for a task list |  |  |  |  |  |
| task-planning | assumption | The progress file has no template |  |  |  |  |  |
| task-planning | assumption | The missing task list is a usage error |  |  |  |  |  |
| task-planning | assumption | Open changes of this repository are left as they are |  |  |  |  |  |
| task-planning | assumption | The design template stays and says when to write it |  |  |  |  |  |
| task-planning | assumption | Archived and open designs are left alone |  |  |  |  |  |
| task-planning | assumption | Rule 5 of the agent instructions covers flow 2 designs |  |  |  |  |  |
| change-authoring | scenario | A change of the earlier workflow | `npx vitest run tests/commands/status.test.ts -t "no approvals: the owner approves the plan\|plan approved, no report\|work accepted: the owner approves the archive\|intent reopened: shows the reason"` | removed | yes |  |  |
| decision-prompts | criterion | The earlier workflow keeps its prompts | Approvals of a governed change | removed | yes |  |  |
| decision-prompts | scenario | Approvals of a governed change | `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|the step digests of a change without flow: 2 are byte-identical to before\|a change without flow: 2 archives as before"` | removed | yes |  |  |
| decision-prompts | criterion | The earlier-workflow review asks no scores | A plain accept, A reason only when it is not a plain accept | removed | yes |  |  |
| decision-prompts | scenario | A plain accept | `npx vitest run tests/commands/fidelity.test.ts -t "review: a plain accept asks no score and no reason"` | removed | yes |  |  |
| decision-prompts | scenario | A reason only when it is not a plain accept | `npx vitest run tests/commands/fidelity.test.ts -t "review: accept-deviation offers the rows not met as reasons"` | removed | yes |  |  |
| decision-prompts | criterion | Recorded findings let the person accept | Every row not met is a finding, A row no finding covers | removed | yes |  |  |
| decision-prompts | scenario | Every row not met is a finding | `npx vitest run tests/commands/fidelity.test.ts tests/fidelity/review.test.ts -t "findings: accept on recorded findings is recorded as accept-deviation naming the rows"` | removed | yes |  |  |
| decision-prompts | scenario | A row no finding covers | `npx vitest run tests/fidelity/review.test.ts -t "findings: a row not met without a finding still refuses accept"` | removed | yes |  |  |
| decision-prompts | scenario | An earlier-workflow change is left to approve | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | removed | yes |  |  |
| decision-prompts | criterion | The earlier-workflow close is one owner command | Accept then archive, Correct records no archive approval | removed | yes |  |  |
| decision-prompts | scenario | Accept then archive | `npx vitest run tests/commands/fidelity.test.ts -t "close: an accept also approves the archive"` | removed | yes |  |  |
| decision-prompts | scenario | Correct records no archive approval | `npx vitest run tests/commands/fidelity.test.ts -t "close: correct approves no archive"` | removed | yes |  |  |
| decision-words | criterion | The old command names the new one | review on an intent-driven change | removed | yes |  |  |
| decision-words | scenario | review on an intent-driven change | `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-driven change\|the old word through the CLI"` | removed | yes |  |  |
| decision-words | constraint | The earlier workflow is unchanged | `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"`, `npx vitest run tests/fidelity/review.test.ts tests/commands/accept.test.ts tests/commands/review.test.ts -t "fidelity\|accept-deviation without a reason\|reopen closes the intent gate\|old-flow change\|earlier-workflow change"` | removed | yes |  |  |
| governed-workflow | criterion | Gates open only on current approvals | Unapproved draft, Approved, Edited after approval, A step without a person's approval | removed | yes |  |  |
| governed-workflow | scenario | Unapproved draft | `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "no approval"` | removed | yes |  |  |
| governed-workflow | scenario | Approved | `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "current approval exits 0\|a recorded approval is current"` | removed | yes |  |  |
| governed-workflow | scenario | Edited after approval | `npx vitest run tests/commands/gate.test.ts tests/change/approvals.test.ts -t "stale approval exits 1\|editing an artefact makes its approval and later ones stale"` | removed | yes |  |  |
| governed-workflow | scenario | A step without a person's approval | `npx vitest run tests/archive/archive.test.ts -t "refused without a current"` | removed | yes |  |  |
| governed-workflow | criterion | Upstream changes close downstream gates | Intent revised after everything was approved, Each input closes its own step and the later ones, Risk raised, A task is completed, A delta edited after approval, What is merged | removed | yes |  |  |
| governed-workflow | scenario | Intent revised after everything was approved | `npx vitest run tests/change/approvals.test.ts -t "editing intent closes every gate\|deleting an intent file makes the approval stale"` | removed | yes |  |  |
| governed-workflow | scenario | Each input closes its own step and the later ones | `npx vitest run tests/change/approvals.test.ts -t "each input changes its own step and every later one, and nothing earlier"` | removed | yes |  |  |
| governed-workflow | scenario | Risk raised | `npx vitest run tests/change/approvals.test.ts -t "raising risk closes the intent gate"` | removed | yes |  |  |
| governed-workflow | scenario | A task is completed | `npx vitest run tests/change/approvals.test.ts -t "progress.md does not affect any gate"` | removed | yes |  |  |
| governed-workflow | scenario | A delta edited after approval | `npx vitest run tests/change/approvals.test.ts -t "editing delta.md makes the intent approval stale"` | removed | yes |  |  |
| governed-workflow | scenario | What is merged | `npx vitest run tests/archive/archive.test.ts -t "a delta adding a criterion archives the merged text"` | removed | yes |  |  |
| governed-workflow | criterion | Approval is asked of a person | No terminal, Confirmation given or declined, Input ends early, Approving the archive of a high-risk change on its own, The published package, An approval not made by the CLI | removed | yes |  |  |
| governed-workflow | scenario | No terminal | `npx vitest run tests/commands/approve.test.ts -t "^without a terminal it exits 2 and changes nothing\|the built binary refuses piped input"` | removed | yes |  |  |
| governed-workflow | scenario | Confirmation given or declined | `npx vitest run tests/commands/approve.test.ts -t "confirms\|declines and records nothing"` | removed | yes |  |  |
| governed-workflow | scenario | Input ends early | `npx vitest run tests/commands/approve.test.ts -t "input that ends before the confirmation records nothing"` | removed | yes |  |  |
| governed-workflow | scenario | Approving the archive of a high-risk change on its own | `npx vitest run tests/commands/approve.test.ts -t "the archive of a high-risk change needs the change ID typed\|other approvals accept y"` | removed | yes |  |  |
| governed-workflow | scenario | The published package | `npx vitest run tests/commands/approve.test.ts -t "the published package contains no test helpers"` | removed | yes |  |  |
| governed-workflow | scenario | An approval not made by the CLI | `npx vitest run tests/hooks/rules.test.ts tests/claude-hook.test.ts -t "a shell command that records an approval is refused\|a shell command that records a review is refused"` | removed | yes |  |  |
| governed-workflow | criterion | One approval covers the plan | A new change, The plan is declined, Only the design changed, The plan is approved and the work accepted, Nothing to approve, One step by name, Approving out of order | removed | yes |  |  |
| governed-workflow | scenario | A new change | `npx vitest run tests/commands/approve.test.ts -t "no step: one confirmation approves the whole plan"` | removed | yes |  |  |
| governed-workflow | scenario | The plan is declined | `npx vitest run tests/commands/approve.test.ts -t "no step: declining records none of the plan"` | removed | yes |  |  |
| governed-workflow | scenario | Only the design changed | `npx vitest run tests/commands/approve.test.ts -t "no step: a stale design re-approves design and tasks only"` | removed | yes |  |  |
| governed-workflow | scenario | The plan is approved and the work accepted | `npx vitest run tests/commands/approve.test.ts -t "no step: with the work accepted it asks for the archive approval"` | removed | yes |  |  |
| governed-workflow | scenario | Nothing to approve | `npx vitest run tests/commands/approve.test.ts -t "no step: with the plan approved and no accepting review, nothing is recorded\|no step: when everything is approved it says so"` | removed | yes |  |  |
| governed-workflow | scenario | One step by name | `npx vitest run tests/commands/approve.test.ts -t "a named step approves exactly that step"` | removed | yes |  |  |
| governed-workflow | scenario | Approving out of order | `npx vitest run tests/commands/approve.test.ts tests/change/approvals.test.ts -t "approving a named step out of order is refused\|recordApproval refuses a step whose previous step is not approved"` | removed | yes |  |  |
| governed-workflow | criterion | The name is offered and answers are checked | Git name present, A different name typed, No name to offer, Corrected on the second try, Three invalid answers | removed | yes |  |  |
| governed-workflow | scenario | Git name present | `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name\|returns the configured name of a repository"` | removed | yes |  |  |
| governed-workflow | scenario | A different name typed | `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"` | removed | yes |  |  |
| governed-workflow | scenario | No name to offer | `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/approvals.test.ts -t "with no git name a name must be typed\|returns null without a name\|returns null when git cannot be run\|recordApproval refuses a blank reviewer"` | removed | yes |  |  |
| governed-workflow | scenario | Corrected on the second try | `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"` | removed | yes |  |  |
| governed-workflow | scenario | Three invalid answers | `npx vitest run tests/prompt.test.ts tests/fidelity/review.test.ts -t "three invalid answers give up\|three invalid decisions exit 1\|interactively, three invalid choices record nothing"` | removed | yes |  |  |
| governed-workflow | criterion | The report follows the intent | Report for a change with scenarios, A delta that modifies one criterion, A complete file that changes one constraint, No scenarios, Intent gains a criterion | removed | yes |  |  |
| governed-workflow | scenario | Report for a change with scenarios | `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "fidelity writes a report with rows and computed scores\|a new capability reports every row\|one row per criterion, scenario, constraint"` | removed | yes |  |  |
| governed-workflow | scenario | A delta that modifies one criterion | `npx vitest run tests/fidelity/review.test.ts -t "a delta modifying one criterion reports that criterion and its scenarios only"` | removed | yes |  |  |
| governed-workflow | scenario | A complete file that changes one constraint | `npx vitest run tests/fidelity/review.test.ts -t "a complete file differing from the canonical intent in one constraint reports one row"` | removed | yes |  |  |
| governed-workflow | scenario | No scenarios | `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "no scenarios: correctness"` | removed | yes |  |  |
| governed-workflow | scenario | Intent gains a criterion | `npx vitest run tests/fidelity/review.test.ts tests/fidelity/report.test.ts -t "re-running keeps evidence\|a criterion added to the intent appears as not addressed\|merge keeps entered evidence"` | removed | yes |  |  |
| governed-workflow | criterion | A person decides what happens to the work | No terminal, One decision and no score, No implementation reference, Rows that are not met, Input ends during the review, Accepted, Not accepted, Report edited after the review | removed | yes |  |  |
| governed-workflow | scenario | No terminal | `npx vitest run tests/fidelity/review.test.ts -t "review without a terminal exits 2 and writes nothing"` | removed | yes |  |  |
| governed-workflow | scenario | One decision and no score | `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "review asks the name first, then a numbered decision\|--review offers the git name\|no score is asked\|review: a plain accept asks no score and no reason"` | removed | yes |  |  |
| governed-workflow | scenario | No implementation reference | `npx vitest run tests/fidelity/review.test.ts -t "refused: no implementation reference\|refused: blank reviewer\|refused: unknown decision"` | removed | yes |  |  |
| governed-workflow | scenario | Rows that are not met | `npx vitest run tests/fidelity/review.test.ts -t "rows that are not met are shown before the first question\|when every row is met the review says so"` | removed | yes |  |  |
| governed-workflow | scenario | Input ends during the review | `npx vitest run tests/fidelity/review.test.ts -t "input that ends mid-review records nothing"` | removed | yes |  |  |
| governed-workflow | scenario | Accepted | `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "opens the fidelity gate for the reviewer\|close: an accept also approves the archive\|close: an accept-deviation also approves the archive"` | removed | yes |  |  |
| governed-workflow | scenario | Not accepted | `npx vitest run tests/fidelity/review.test.ts tests/commands/fidelity.test.ts -t "records no fidelity approval\|approves no archive"` | removed | yes |  |  |
| governed-workflow | scenario | Report edited after the review | `npx vitest run tests/fidelity/review.test.ts -t "editing the report after an accepted review closes the fidelity gate"` | removed | yes |  |  |
| governed-workflow | criterion | Each decision has its consequences | Passing tests miss the goal, Archive after a decision that does not accept, Implementation fixed, A decision without its reason, Accept with a row that is not met, Deviation accepted | removed | yes |  |  |
| governed-workflow | scenario | Passing tests miss the goal | `npx vitest run tests/fidelity/review.test.ts tests/change/approvals.test.ts -t "reopen closes the intent gate with no file edited\|an approval recorded before a reopen review is superseded"` | removed | yes |  |  |
| governed-workflow | scenario | Archive after a decision that does not accept | `npx vitest run tests/archive/archive.test.ts -t "refused when the latest review decided"` | removed | yes |  |  |
| governed-workflow | scenario | Implementation fixed | `npx vitest run tests/fidelity/review.test.ts tests/change/approvals.test.ts -t "correct keeps earlier gates open and needs a different implementation next time\|a correct review leaves earlier approvals current"` | removed | yes |  |  |
| governed-workflow | scenario | A decision without its reason | `npx vitest run tests/fidelity/review.test.ts -t "accept-deviation without a reason\|correct without a reason\|reopen without a reason"` | removed | yes |  |  |
| governed-workflow | scenario | Accept with a row that is not met | `npx vitest run tests/fidelity/review.test.ts -t "is refused and names accept-deviation\|a row not met without a finding still refuses accept"` | removed | yes |  |  |
| governed-workflow | scenario | Deviation accepted | `npx vitest run tests/archive/archive.test.ts -t "an accepted deviation is in the event and the archived review"` | removed | yes |  |  |
| governed-workflow | criterion | Every review is kept | Two reviews | removed | yes |  |  |
| governed-workflow | scenario | Two reviews | `npx vitest run tests/archive/archive.test.ts tests/fidelity/review.test.ts -t "both revisions are archived after a reopen\|keeps the first intent\|a revision snapshot"` | removed | yes |  |  |
| governed-workflow | criterion | Archive checks before it writes | Missing archive approval or review, Stale base, An intent that does not validate, A place that cannot be written | removed | yes |  |  |
| governed-workflow | scenario | Missing archive approval or review | `npx vitest run tests/archive/archive.test.ts -t "refused without a current\|refused with no review"` | removed | yes |  |  |
| governed-workflow | scenario | Stale base | `npx vitest run tests/archive/archive.test.ts -t "refused when the canonical base changed after archive approval\|a delta is refused when the canonical base changed"` | removed | yes |  |  |
| governed-workflow | scenario | An intent that does not validate | `npx vitest run tests/archive/archive.test.ts -t "refused when an intent does not validate at the risk it would be stored with\|a merged intent that does not validate at its stored risk is refused"` | removed | yes |  |  |
| governed-workflow | scenario | A place that cannot be written | `npx vitest run tests/archive/archive.test.ts -t "a folder in the way of one capability refuses the whole archive\|a dangling link at a publish target refuses\|are both refused in one run"` | removed | yes |  |  |
| governed-workflow | criterion | Archive publishes once and the ledger keeps its history | A new capability, Archive run twice, Replacing one capability and adding another, The first change's row, What an event holds | removed | yes |  |  |
| governed-workflow | scenario | A new capability | `npx vitest run tests/archive/archive.test.ts -t "a new capability is published with its risk, history and one ledger event"` | removed | yes |  |  |
| governed-workflow | scenario | Archive run twice | `npx vitest run tests/archive/archive.test.ts -t "archiving again exits 0 and writes nothing"` | removed | yes |  |  |
| governed-workflow | scenario | Replacing one capability and adding another | `npx vitest run tests/archive/archive.test.ts -t "replacing one capability and adding another\|one change with a delta for one capability and a complete file for another"` | removed | yes |  |  |
| governed-workflow | scenario | The first change's row | `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts -t "existing ledger lines are untouched and a legacy row\|first ledger line is read as a legacy row\|appending leaves earlier bytes unchanged"` | removed | yes |  |  |
| governed-workflow | scenario | What an event holds | `npx vitest run tests/archive/archive.test.ts tests/ledger.test.ts -t "low risk without scenarios archives unscored\|events have a fixed key order and keep nulls\|the ledger holds no reviewer names"` | removed | yes |  |  |
| governed-workflow | constraint | Not safe against interruption or concurrent use | `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | removed | yes |  |  |
| governed-workflow | constraint | Risk is declared, not derived | `npx vitest run tests/own-intents.test.ts -t "declared risk: a change keeps the risk of its"` | removed | yes |  |  |
| governed-workflow | constraint | Existing records stay valid | `npx vitest run tests/self.test.ts tests/change/load.test.ts -t "is still current\|are byte-identical to before\|a review record with a seq still loads\|bootstrap approvals without a digest are ignored"` | removed | yes |  |  |
| governed-workflow | constraint | Runtime | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | removed | yes |  |  |
| governed-workflow | constraint | Applies to changes without flow 2 | `npx vitest run tests/commands/verify.test.ts tests/commands/accept.test.ts -t "an old-flow change"`, `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a change without flow: 2 archives as before"`, `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | removed | yes |  |  |
| guard-hardening | scenario | An approval, an acceptance or a review added on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | removed | yes |  |  |
| intent-first-workflow | criterion | New changes are intent-driven and earlier ones unaffected | A new change, Status after approval, An approval recorded before this capability, The earlier workflow end to end | removed | yes |  |  |
| intent-first-workflow | scenario | A new change | `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk\|a new capability gets an intent template\|intent describes outcomes and Out of Scope\|spec --json has a template with CHECK"` | removed | yes |  |  |
| intent-first-workflow | scenario | Status after approval | `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"` | removed | yes |  |  |
| intent-first-workflow | scenario | An approval recorded before this capability | `npx vitest run tests/change/load.test.ts tests/self.test.ts -t "the step digests of a change without flow: 2 are byte-identical to before\|is still current"` | removed | yes |  |  |
| intent-first-workflow | scenario | The earlier workflow end to end | `npx vitest run tests/archive/verified.test.ts tests/fidelity/review.test.ts -t "a change without flow: 2 archives as before and runs no check\|plan approval, an accepting review and the archive approval are enough to archive"` | removed | yes |  |  |
| intent-format | criterion | Requirements follow the risk class | Two elements at low risk, The same file at standard risk, All six at high risk, A criterion without a scenario | removed | yes |  |  |
| intent-format | scenario | Two elements at low risk | `npx vitest run tests/intent/validate.test.ts -t "low risk needs only Intent and Constraints\|criterion without scenario is fine at low"` | removed | yes |  |  |
| intent-format | scenario | The same file at standard risk | `npx vitest run tests/intent/validate.test.ts -t "required elements by risk"` | removed | yes |  |  |
| intent-format | scenario | All six at high risk | `npx vitest run tests/intent/validate.test.ts -t "high risk requires Ethical Considerations\|complete fixture is clean at high"` | removed | yes |  |  |
| intent-format | scenario | A criterion without a scenario | `npx vitest run tests/intent/validate.test.ts -t "criterion without scenario at standard\|scenario without WHEN and THEN\|scenario keywords are case-insensitive"` | removed | yes |  |  |
| intent-format | criterion | Old-format deltas are read | One criterion added, one modified, A removal | removed | yes |  |  |
| intent-format | scenario | One criterion added, one modified | `npx vitest run tests/intent/delta.test.ts -t "one criterion added and one modified come back under their operations\|every operation is parsed with its items\|scenarios stay with the criterion"` | removed | yes |  |  |
| intent-format | scenario | A removal | `npx vitest run tests/intent/delta.test.ts -t "a removal keeps its name and reason"` | removed | yes |  |  |
| intent-format | criterion | Old-format deltas are applied as text | Modify one criterion, Add and remove, Replace a prose element, Bytes that are kept, A delta that does not fit | removed | yes |  |  |
| intent-format | scenario | Modify one criterion | `npx vitest run tests/intent/delta-apply.test.ts -t "modifies the second criterion and leaves the others byte-identical"` | removed | yes |  |  |
| intent-format | scenario | Add and remove | `npx vitest run tests/intent/delta-apply.test.ts -t "adds a criterion after the last one\|removes a criterion without leaving\|adds, modifies and removes a constraint\|several operations in one delta"` | removed | yes |  |  |
| intent-format | scenario | Replace a prose element | `npx vitest run tests/intent/delta-apply.test.ts -t "and keeps its heading"` | removed | yes |  |  |
| intent-format | scenario | Bytes that are kept | `npx vitest run tests/intent/delta-apply.test.ts -t "CRLF canonical with an LF delta\|replacing the last line of a file without a final newline\|an item followed by a fenced block\|removing the last two items"` | removed | yes |  |  |
| intent-format | scenario | A delta that does not fit | `npx vitest run tests/intent/delta-apply.test.ts -t "a delta that does not fit leaves the canonical text unchanged"` | removed | yes |  |  |
| intent-format | scenario | A delta that removes the only constraint | `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only constraint is reported for the merged intent"` | removed | yes |  |  |
| intent-format | scenario | A scenario with three hashes | `npx vitest run tests/intent/validate.test.ts -t "three-hash scenario is an error, not silence"` | removed | yes |  |  |
| intent-format | constraint | The old format only | `npx vitest run tests/commands/validate.test.ts tests/intent/intent-file.test.ts -t "old flow: a new-format intent or a spec is the wrong format\|an old-format intent in the change is the wrong format\|true for the old-format fixture"` | removed | yes |  |  |
| naming | scenario | The refusals of commands for flow 2 | `npx vitest run tests/commands/accept.test.ts tests/commands/verify.test.ts -t "an old-flow change: refused, pointing at fidelity --review\|an old-flow change is refused"`, `npx vitest run tests/commands/review.test.ts -t "the old word on an earlier-workflow change still points at fidelity --review"`, `npx vitest run tests/commands/loop.test.ts tests/commands/block.test.ts -t "exit 2: an unknown change, a change without flow 2 and a broken loop.yaml\|wrong usage is exit 2 and records nothing"`, `npx vitest run tests/verify/list.test.ts -t "verify --list: a change without checks, a change without flow 2, and wrong usage"`, `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | removed | yes |  |  |
| record-hardening | scenario | No checks, the earlier workflow, wrong usage | `npx vitest run tests/verify/list.test.ts -t "a change without checks, a change without flow 2, and wrong usage"` | removed | yes |  |  |
| task-planning | criterion | A governed change reads as before | Status of a governed change without a progress file, Digests and the tasks gate, Editing a governed design closes its gate | removed | yes |  |  |
| task-planning | scenario | Status of a governed change without a progress file | `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"` | removed | yes |  |  |
| task-planning | scenario | Digests and the tasks gate | `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before\|progress.md does not affect any gate\|human output shows gates, review, scores and tasks done\|--json has gates, review, report, progress and next"` | removed | yes |  |  |
| task-planning | scenario | Editing a governed design closes its gate | `npx vitest run tests/change/approvals.test.ts -t "editing an artefact makes its approval and later ones stale"` | removed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- change-authoring / scenario / Two open changes: the authoring commands have worked this way since `deltas-and-authoring`
- change-authoring / scenario / Status as JSON: the authoring commands have worked this way since `deltas-and-authoring`
- decision-prompts / scenario / Every owner step publishes: an acceptance and a verdict have been published this way since `owner-step-pr`; only the removed review left the check
- decision-prompts / scenario / Where the tests are: it is about the test files alone: the file of the old name is deleted with this spec, before any product code
- decision-words / scenario / The walkthrough: the walkthrough has been replayed this way since `intent-first`
- decision-words / scenario / The list of commands: the three lines have said this since `decision-words`
- decision-words / scenario / The CI guard: the guard has reported this since `decision-words`; only the name of the command is new
- governed-workflow / scenario / An archived old change: archived changes of the earlier workflow are read this way today; the check shows the removal leaves it so
- governed-workflow / scenario / This repository's old lines: the ledger reads every earlier format today; the check shows the removal leaves it so
- governed-workflow / scenario / Taking flow 2 out of an approved change: the guard has refused this since `intent-first`
- governed-workflow / scenario / Records written by hand: the hook and the guard refuse both today; the check shows the removal leaves it so
- governed-workflow / scenario / The removed owner commands: the hook has refused both since `process-hooks`
- governed-workflow / scenario / Digests and gates: these hashes and gates are computed this way today; the pinned values show the removal leaves them so
- governed-workflow / constraint / No open change is stranded: no open change here has been without `flow: 2` since the earlier one was archived; the check keeps it so
- governed-workflow / constraint / No owner step is added: the steps asked of the owner are these today; the check shows the removal adds none
- governed-workflow / constraint / Plain files and existing dependencies: the runtime dependencies have been these two from the start
- guard-hardening / scenario / An approval or an acceptance added on the way: the guard has judged both this way since `archived-approvals`; a change of the earlier workflow is archived no more, and `approved-archive` says an archive of one is always a finding
- intent-first-workflow / scenario / No choice, no record: the approval has asked for a numbered choice since `decision-prompts`
- intent-first-workflow / scenario / A place that cannot be written: archive has refused these since `governed-walkthrough`
- intent-first-workflow / scenario / Records of before: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Git name present: the name has been offered since `streamlined-approval`
- intent-first-workflow / scenario / A different name typed: the name has been offered since `streamlined-approval`
- intent-first-workflow / scenario / No name to offer: a name has been required since the first approval command
- intent-first-workflow / scenario / Corrected on the second try: questions have been asked again since `streamlined-approval`
- intent-first-workflow / scenario / Three invalid answers: questions have given up after three answers since `streamlined-approval`
- intent-first-workflow / scenario / Closed, then open: the gate has answered this way since `intent-first`
- intent-first-workflow / scenario / The other steps: the gate has answered this way since `intent-first`
- intent-first-workflow / scenario / An acceptance with gaps: acceptances have been kept with a copy since `intent-first`
- intent-first-workflow / scenario / A second acceptance: acceptances have been numbered since `intent-first`
- intent-first-workflow / scenario / A second archive: a second archive has written nothing since `governed-walkthrough`
- intent-first-workflow / scenario / Earlier lines: earlier lines have been left alone since `governed-walkthrough`
- intent-first-workflow / scenario / A new change: the commands have worked this way since `intent-first`
- intent-first-workflow / scenario / Status after approval: the commands have worked this way since `intent-first`
- intent-first-workflow / constraint / Not safe against interruption or concurrent use: the documentation has stated this limit and the checks by hand since `governed-walkthrough`
- intent-format / scenario / Modifying something that is not there: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / Each other way a delta does not fit: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / Delta for a new capability: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / Delta for an old-format capability: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / Both files in one folder: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / A delta that removes the only outcome: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / An item heading at the wrong level: intent-driven intents have been checked this way since `intent-first`
- intent-format / scenario / An unfilled template: intent-driven intents have been checked this way since `intent-first`
- intent-format / scenario / Duplicates and a missing title: intent-driven intents have been checked this way since `intent-first`
- intent-format / scenario / Add, modify and remove: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / Replace a prose element: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / Bytes that are kept: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / scenario / A delta that does not fit: deltas of intent-driven changes have worked this way since `intent-first`
- intent-format / constraint / Complete files remain valid: a change has been able to hold complete files since `intent-first`
- naming / scenario / The help: the help has said intent-driven since `intent-driven-naming`
- naming / constraint / Every approval still holds: the pinned hashes are older than this change, which only drops the tests of the removed digests from the check
- owner-step-publishing / scenario / Every owner step: each has named itself this way since `publish-providers`; only the removed review left the check
- record-hardening / scenario / No checks, wrong usage: both are answered this way today; only the case of the earlier workflow left the test
- task-planning / constraint / Nothing about approval changes: the approval of an intent-driven change is computed this way today; only the tests of the removed digests left the check

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/new.test.ts -t "a new capability gets an intent template"` | passed | 0 | 840 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "a new-format capability gets a delta template\|an old-format capability gets a complete intent"` | passed | 0 | 676 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "risk and implementer are recorded with an empty approvals list\|change.yaml has flow 2 right after risk\|defaults are the project default risk"` | passed | 0 | 654 ms | 3 |
| `npx vitest run tests/commands/new.test.ts -t "the same capability twice is created once\|a nested capability creates nested folders"` | passed | 0 | 679 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "the intent template passes validate at low\|the delta template passes validate at low"` | passed | 0 | 714 ms | 2 |
| `npx vitest run tests/commands/new.test.ts -t "an ID in the ledger\|an ID with an archive folder but no ledger event\|an archive folder of a longer ID does not count"` | passed | 0 | 690 ms | 3 |
| `npx vitest run tests/commands/new.test.ts -t "an open change ID"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "is a usage error and writes nothing"` | passed | 0 | 672 ms | 16 |
| `npx vitest run tests/commands/new.test.ts -t "a new capability fails validate with empty required elements\|fails validate as delta-empty\|a high-risk new capability fails validate too"` | passed | 0 | 729 ms | 3 |
| `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive\|flow 2: human output shows the three gates"` | passed | 0 | 811 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with an unchecked row: walked through"` | passed | 0 | 872 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "an intent with validation errors: fix them first\|a delta that does not fit: fix it first\|flow 2: validation errors come first"` | passed | 0 | 733 ms | 3 |
| `npx vitest run tests/status.test.ts -t "s step is never reported as the implementer"` | passed | 0 | 633 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "an archived ID says when it was archived"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "the list form with two open changes, sorted by ID\|the list form with one open change"` | passed | 0 | 691 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "the list form with no open changes"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "does not stop the list"` | passed | 0 | 682 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "delta names every operation and every delta issue code"` | passed | 0 | 652 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "prints its template\|the intent and delta templates are the ones\|the artefacts include spec\|instructions loop prints the contract\|elicit tells the agent"` | passed | 0 | 788 ms | 10 |
| `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders\|the built-in templates as project templates are valid"` | passed | 0 | 683 ms | 2 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a capability: its name, then an unmarked outline\|a new-format capability: outcomes, constraints, then criteria\|outcomes, constraints, then criteria with what they serve\|lists criteria with their scenarios, then constraints"` | passed | 0 | 636 ms | 4 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a misplaced scenario is shown under the criterion it sits in\|a misplaced scenario is listed under the criterion it sits in"` | passed | 0 | 631 ms | 2 |
| `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a change with a delta: markers\|a modified criterion is marked\|a flow 2 change with deltas marks what it adds\|a flow 2 change removing a constraint marks it removed\|added, modified and removed outcomes"` | passed | 0 | 745 ms | 4 |
| `npx vitest run tests/commands/show.test.ts -t "a name that is both a change and a capability shows the change"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2: --json has change, risk, flow, gates\|the built binary prints status as JSON"` | passed | 0 | 847 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts -t "json prints the instructions object with keys in order\|--json for a capability\|--json for a change\|a new-format capability as JSON\|a flow 2 change as JSON"` | passed | 0 | 663 ms | 5 |
| `npx vitest run tests/commands/instructions.test.ts -t "an unknown artefact is a usage error that lists the artefacts"` | passed | 0 | 629 ms | 1 |
| `npx vitest run tests/commands/new.test.ts tests/commands/status.test.ts tests/commands/instructions.test.ts tests/commands/show.test.ts -t "outside a project exits 2\|outside a project is a usage error\|an unknown ID and a folder outside a project exit 2\|an unknown name is a usage error"` | passed | 0 | 829 ms | 5 |
| `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts tests/commands/status.test.ts -t "writes nothing"` | passed | 0 | 692 ms | 4 |
| `npx vitest run tests/commands/new.test.ts -t "stdout lists the created paths"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 601 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "verify records each check"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection is run with the json reporter writing outside the project"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection without a readable report"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a command that mentions vitest but is no selection"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection that ran no test has the status no tests"` | passed | 0 | 673 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "verify fails a selection that ran no test\|archive refuses a change whose selection ran no test"` | passed | 0 | 700 ms | 2 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report has a row for every removed item"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a removed constraint check is a removed item"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a report in which nothing was removed says so"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report lists a check an earlier run ran"` | passed | 0 | 720 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report shows both numbers"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "dropped and fewer are read only from runs that recorded results"` | passed | 0 | 665 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the ledger shows the removed count"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "an archive line with the removed key round-trips"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "status --json carries\|the report has a row for every removed item\|the report lists a check an earlier run ran"` | passed | 0 | 715 ms | 3 |
| `npx vitest run tests/verify/evidence.test.ts -t "a removed item asks nobody for an acceptance\|a high change whose only change is a removal"` | passed | 0 | 717 ms | 2 |
| `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed\|the ledger shows the removed count\|an archive line with the removed key round-trips"` | passed | 0 | 719 ms | 3 |
| `npx vitest run tests/verify/record.test.ts` | passed | 0 | 1423 ms | 8 |
| `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"` | passed | 0 | 749 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "every command refuses an old change with the same message"` | passed | 0 | 2619 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 644 ms | 1 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/archive/reuse.test.ts -t "a run records the checked state it was made of"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/verify/state.test.ts` | passed | 0 | 618 ms | 8 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when a file was"` | passed | 0 | 803 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when the design of the change was edited\|archive runs the checks when the spec was edited"` | passed | 0 | 748 ms | 2 |
| `npx vitest run tests/archive/reuse.test.ts -t "a run whose checks changed a file records no checked state"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/invariants/archive-sequences.test.ts` | passed | 0 | 4427 ms | 1 |
| `npx vitest run tests/archive/reuse.test.ts -t "a reused run is the run the record names\|archive --json says whether the run was reused\|archive reuses a passing run when no file has changed"` | passed | 0 | 810 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives"` | passed | 0 | 715 ms | 1 |
| `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"` | passed | 0 | 608 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts` | passed | 0 | 8186 ms | 4 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive --fresh"` | passed | 0 | 742 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "while the checks run"` | passed | 0 | 771 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when"` | passed | 0 | 875 ms | 5 |
| `npx vitest run tests/archive/reuse.test.ts -t "a high change is reused after its review\|a high change without a review is refused"` | passed | 0 | 728 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts` | passed | 0 | 3154 ms | 1 |
| `npx vitest run tests/archive/reuse.test.ts -t "a failed latest run"` | passed | 0 | 751 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | 0 | 769 ms | 4 |
| `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | 0 | 702 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | 0 | 829 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 766 ms | 7 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | 0 | 831 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | 0 | 765 ms | 3 |
| `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | 0 | 638 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | 0 | 952 ms | 5 |
| `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | 0 | 692 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | 0 | 704 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | 0 | 715 ms | 2 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | 0 | 701 ms | 3 |
| `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | 0 | 751 ms | 14 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | 0 | 749 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | 0 | 725 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | 0 | 914 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | 0 | 906 ms | 5 |
| `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | 0 | 8237 ms | 30 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed | 0 | 691 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"` | passed | 0 | 725 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed | 0 | 785 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed | 0 | 757 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 1333 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed | 0 | 1198 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"` | passed | 0 | 1908 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed | 0 | 1462 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed | 0 | 1243 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed | 0 | 1457 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed | 0 | 1616 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed | 0 | 2415 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | 0 | 805 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed | 0 | 1747 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed | 0 | 1211 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed | 0 | 1387 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed | 0 | 810 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed | 0 | 1180 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | 0 | 833 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | 0 | 743 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | 0 | 728 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | 0 | 814 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | 0 | 865 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | 0 | 782 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | 0 | 4774 ms | 31 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | 0 | 922 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | 0 | 729 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | 0 | 800 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 780 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "marks stand on the numbered lines"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 674 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed | 0 | 622 ms | 2 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed | 0 | 624 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed | 0 | 759 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 707 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed | 0 | 749 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed | 0 | 826 ms | 9 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed | 0 | 1159 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed | 0 | 1269 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed | 0 | 1568 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed | 0 | 1250 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed | 0 | 1568 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed | 0 | 1183 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed | 0 | 1052 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed | 0 | 930 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed | 0 | 936 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 864 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "one sentence of an item changes"` | passed | 0 | 667 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "a section changes"` | passed | 0 | 667 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "no changed word is missing"` | passed | 0 | 1403 ms | 5 |
| `npx vitest run tests/approval-changes.test.ts -t "only the layout of an item differs"` | passed | 0 | 745 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "the documentation shows the prompt of a changed capability"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "a removed item is shown"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "unchanged text is counted"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 593 ms | 2 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | 0 | 666 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed | 0 | 746 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed | 0 | 828 ms | 4 |
| `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed | 0 | 850 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"` | passed | 0 | 773 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "the removed commands are unknown"` | passed | 0 | 1050 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"` | passed | 0 | 790 ms | 2 |
| `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed | 0 | 731 ms | 2 |
| `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed | 0 | 789 ms | 3 |
| `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"` | passed | 0 | 719 ms | 2 |
| `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed | 0 | 956 ms | 4 |
| `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed | 0 | 1334 ms | 83 |
| `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/evals/guards.test.ts` | passed | 0 | 18512 ms | 24 |
| `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed | 0 | 802 ms | 1 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts` | passed | 0 | 5472 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed | 0 | 2198 ms | 103 |
| `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed | 0 | 807 ms | 2 |
| `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/invariants/command-exits.test.ts` | passed | 0 | 6896 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed | 0 | 782 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed | 0 | 662 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed | 0 | 6174 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed | 0 | 828 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed | 0 | 6143 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed | 0 | 6462 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed | 0 | 759 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts` | passed | 0 | 3097 ms | 111 |
| `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed | 0 | 869 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "no help offers an earlier step"` | passed | 0 | 723 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "the gate names its three steps"` | passed | 0 | 1512 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "an old change does not hide the others"` | passed | 0 | 1321 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "an archived old change is still known"` | passed | 0 | 1117 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "this repository's old ledger lines are read"` | passed | 0 | 1052 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "only one page describes the earlier workflow"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "the agent instructions name the first step"` | passed | 0 | 798 ms | 1 |
| `npx vitest run tests/public-interfaces.test.ts -t "the library checks intent-driven deltas as validate does"` | passed | 0 | 3040 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "removing flow: 2 from an approved change is refused"` | passed | 0 | 695 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "writing approvals or reviews by hand is refused in any open change"` | passed | 0 | 767 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "an approval written into a change of the earlier workflow is refused"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "a shell command that records a review is refused\|the old name of accept is refused as before"` | passed | 0 | 650 ms | 44 |
| `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts tests/invariants/pinned.test.ts` | passed | 0 | 1209 ms | 60 |
| `npx vitest run tests/earlier-workflow.test.ts -t "every open change of this repository is intent-driven"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "walked from approval to archive\|no acceptance is asked\|walked through accept, fix and revise-intent"` | passed | 0 | 1055 ms | 3 |
| `npx vitest run tests/earlier-workflow.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed | 0 | 961 ms | 4 |
| `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed | 0 | 993 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed | 0 | 1024 ms | 1 |
| `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed | 0 | 884 ms | 12 |
| `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed | 0 | 783 ms | 7 |
| `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed | 0 | 1081 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed | 0 | 2661 ms | 9 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | 0 | 774 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed | 0 | 796 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed | 0 | 620 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed | 0 | 658 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed | 0 | 753 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts` | passed | 0 | 617 ms | 5 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed | 0 | 1425 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed | 0 | 1414 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed | 0 | 1019 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed | 0 | 958 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed | 0 | 734 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed | 0 | 771 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed | 0 | 756 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed | 0 | 747 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed | 0 | 592 ms | 2 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed | 0 | 3010 ms | 3 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed | 0 | 1061 ms | 3 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | passed | 0 | 783 ms | 2 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"` | passed | 0 | 1029 ms | 6 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"` | passed | 0 | 1115 ms | 1 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"` | passed | 0 | 743 ms | 2 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"` | passed | 0 | 1245 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts tests/commands/validate.test.ts -t "scenario-in-intent\|lower-case given/when/then and prose are not scenarios\|flow 2: a scenario in the intent is an error on its line"` | passed | 0 | 698 ms | 6 |
| `npx vitest run tests/intent/intent-file.test.ts -t "no-outcome at standard and high\|standard without Domain Context is missing-element\|standard does not require Constraints"` | passed | 0 | 612 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|no-outcome-or-constraint at low\|low does not require Domain Context or Outcomes"` | passed | 0 | 614 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "high requires all six\|high with an empty Out of Scope is empty-element"` | passed | 0 | 628 ms | 2 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts tests/risk-policy.test.ts -t "required sections: without a risk map the issues are today\|reading the policy: no risk map gives today"` | passed | 0 | 644 ms | 2 |
| `npx vitest run tests/intent/spec-file.test.ts -t "outcome-not-served at standard and high\|at low an unserved outcome is not an error"` | passed | 0 | 620 ms | 2 |
| `npx vitest run tests/intent/spec-file.test.ts -t "criterion-without-serves\|unknown-serves\|served names match outcomes and constraints"` | passed | 0 | 613 ms | 4 |
| `npx vitest run tests/intent/spec-file.test.ts -t "scenario-check-none, at the check line\|scenario-without-check\|criterion-without-scenario"` | passed | 0 | 623 ms | 3 |
| `npx vitest run tests/intent/spec-file.test.ts -t "constraint-not-covered\|a constraint served by a criterion needs no constraint check\|a constraint check of none .reason. is accepted"` | passed | 0 | 613 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds a criterion with its scenarios after the last criterion\|adds, modifies and removes a criterion with scenarios"` | passed | 0 | 655 ms | 2 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|replaces the prose section"` | passed | 0 | 646 ms | 5 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "checking delta-item\|flow 2: delta issues are reported against the delta with their line"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a delta against an old-format c\|an old-format capability needs a complete\|complete new files over an old-format capability are fine\|a complete intent may replace an old-format canonical intent"` | passed | 0 | 760 ms | 6 |
| `npx vitest run tests/commands/validate.test.ts -t "with one old-format warning"` | passed | 0 | 718 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md\|of an approved flow 2 change passes"` | passed | 0 | 738 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing\|flow 2: the intent gate, closed and open"` | passed | 0 | 681 ms | 3 |
| `npx vitest run tests/change/hashes.test.ts -t "changes approval\|does not change approval\|editing implementer or performers changes no hash"` | passed | 0 | 643 ms | 10 |
| `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent\|a named item altered by another archive closes the gate"` | passed | 0 | 686 ms | 2 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"` | passed | 0 | 686 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|^without a terminal: exit 2\|the CLI registers accept and refuses input\|piped input through the binary: exit 2"` | passed | 0 | 986 ms | 5 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: a low change on a high capability shows the effective risk\|the prompt says what is asked next"` | passed | 0 | 769 ms | 4 |
| `npx vitest run tests/public-interfaces.test.ts tests/invariants/labelled.test.ts tests/commands/approve.test.ts -t "no recording function is exported or reachable\|no file records an approval, a decision or a review itself\|the published package contains no test helpers"` | passed | 0 | 2958 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "flow 2: choice 2 records nothing\|input that ends before the confirmation records nothing\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 706 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts -t "all checks pass: exit 0"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "one command named by three scenarios runs once\|runChecks runs each distinct command once"` | passed | 0 | 667 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "a spec whose only check is none: no check ran, exit 1"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "a delta runs the checks of the whole merged spec\|one failing check: exit 1"` | passed | 0 | 672 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts tests/archive/verified.test.ts -t "a validation error runs nothing and writes nothing\|a capability with an intent and no spec is refused\|an intent without a spec is refused before anything runs"` | passed | 0 | 676 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts tests/verify/run.test.ts -t "a timed-out check fails the run\|shellRunner: pass, fail, timeout\|a check stopped at the time limit leaves no process running"` | passed | 0 | 3865 ms | 3 |
| `npx vitest run tests/commands/verify.test.ts -t "verify.timeout_seconds sets the limit"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "project: a failing canonical check fails it\|project: canonical checks pass"` | passed | 0 | 644 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "project: a failure in a capability an approved flow-2 change touches is pending\|project: with that change unapproved"` | passed | 0 | 667 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts -t "project: nothing to verify exits 0\|project: nothing is written"` | passed | 0 | 661 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: a low change on a capability stored high\|accept: open after accept\|high with an unchecked row and no decision is refused\|a high change with an unchecked row archives with its review"` | passed | 0 | 805 ms | 5 |
| `npx vitest run tests/change/gates.test.ts tests/commands/status.test.ts -t "accept: not asked at high risk when every row is checked\|flow 2, high with every row checked: no acceptance is asked"` | passed | 0 | 730 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: closed after fix, also when every row is checked\|fix, then refused until a newer run"` | passed | 0 | 744 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: stale after editing the spec, when a row is unchecked\|a decision stays current after another verify run\|a decision goes stale after an edit"` | passed | 0 | 759 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/commands/accept.test.ts -t "accept: not asked below high risk\|below high effective risk no acceptance is asked"` | passed | 0 | 702 ms | 2 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance: without a risk map the rule is today"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published, folder moved, one v 3 line\|a second archive is a no-op"` | passed | 0 | 747 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/archive/reuse.test.ts -t "a check failing at archive time: exit 1\|a failed latest run is not published on"` | passed | 0 | 707 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|an edit to the intent after approval is refused\|high with an unchecked row and no decision is refused before anything runs"` | passed | 0 | 723 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed\|since the run"` | passed | 0 | 909 ms | 6 |
| `npx vitest run tests/archive/verified.test.ts -t "a spec edited while the checks run is refused\|edited while the checks run is refused"` | passed | 0 | 740 ms | 2 |
| `npx vitest run tests/commands/verify.test.ts tests/change/capabilities.test.ts tests/commands/validate.test.ts -t "a change that only changes the spec of an existing capability still verifies\|a spec-only change takes the canonical intent\|flow 2: a spec-only change checks the inherited intent"` | passed | 0 | 730 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/archive/archive-folder.test.ts -t "a folder in the way of one capability refuses the whole archive\|a dangling link at a publish target refuses\|openintend/intents linked to a folder outside the project refuses every capability\|the archive-folder refusal is listed with the other refusals"` | passed | 0 | 720 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts -t "a failed earlier run is counted\|v 3 archive and verdict lines have the fixed key order\|a high-risk archive line keeps its review and corrects"` | passed | 0 | 743 ms | 3 |
| `npx vitest run tests/verify/report.test.ts -t "countChanged counts only added and modified items"` | passed | 0 | 625 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts tests/commands/ledger.test.ts -t "the verdict is picked from three numbered choices\|a later verdict is appended and wins\|the latest verdict for an ID wins"` | passed | 0 | 764 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "an open change: exit 1, nothing written\|an ID that was never archived"` | passed | 0 | 672 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts tests/ledger.test.ts -t "mixed ledger: both listed\|summarise: a v 2 row keeps its overall\|summarise: legacy and unknown lines\|verdict and unknown lines among archive lines"` | passed | 0 | 641 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts tests/verdict-evidence.test.ts -t "a performer named as a person is refused\|an implementer with a name after the agent name is refused\|nobody is named"` | passed | 0 | 717 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts tests/commands/verify.test.ts tests/change/answers.test.ts tests/commands/verdict.test.ts -t "with one old-format warning\|project: old-format and spec-less capabilities are skipped\|an earlier accept-deviation opens the accept gate\|a v 2 archived change can be given a verdict"` | passed | 0 | 753 ms | 4 |
| `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts tests/commands/ledger.test.ts -t "an archived change is written as corrects\|corrects naming an archived change is written to the line\|a corrected row names what corrected it"` | passed | 0 | 737 ms | 3 |
| `npx vitest run tests/commands/new.test.ts tests/archive/verified.test.ts -t "is refused with exit 1 and nothing written\|corrects naming a change that is not archived is refused\|a verdict line alone does not make a change archived"` | passed | 0 | 719 ms | 5 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change"` | passed | 0 | 8295 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts -t "the README asks the person for an approval per change\|the README walks from new to ledger"` | passed | 0 | 626 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts tests/git.test.ts -t "Enter accepts the git name\|returns the configured name of a repository"` | passed | 0 | 693 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "a typed name replaces the default"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/git.test.ts tests/change/gates.test.ts -t "with no git name a name must be typed\|returns null without a name\|returns null when git cannot be run\|recordIntentApproval refuses an empty name"` | passed | 0 | 713 ms | 4 |
| `npx vitest run tests/prompt.test.ts -t "an invalid answer is explained once and asked again"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/prompt.test.ts tests/commands/approve.test.ts tests/commands/accept.test.ts -t "three invalid answers give up\|approve --all: three invalid answers record nothing\|a decision typed as a word, an empty answer or a number outside the list records nothing"` | passed | 0 | 775 ms | 3 |
| `npx vitest run tests/commands/gate.test.ts tests/change/gates.test.ts -t "flow 2: the intent gate, closed and open\|intent: stale after editing an intent file"` | passed | 0 | 657 ms | 2 |
| `npx vitest run tests/commands/gate.test.ts -t "flow 2: accept below high risk is open\|flow 2: accept at high risk without an approval\|flow 2: the archive gate reads the last recorded verify run"` | passed | 0 | 672 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot\|the decision is three numbered choices"` | passed | 0 | 787 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/change/answers.test.ts -t "recordDecision stores the hashes and the run\|recordDecision refuses what accept refuses\|an earlier record is never rewritten"` | passed | 0 | 831 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts tests/archive/archive.test.ts -t "a second archive is a no-op\|archiving again exits 0 and writes nothing"` | passed | 0 | 723 ms | 2 |
| `npx vitest run tests/archive/archive.test.ts -t "existing ledger lines are untouched"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/commands/new.test.ts tests/commands/instructions.test.ts -t "change.yaml has flow 2 right after risk\|a new capability gets an intent template\|intent describes outcomes and Out of Scope\|spec --json has a template with CHECK"` | passed | 0 | 659 ms | 4 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|plain files: no source opens"` | passed | 0 | 642 ms | 2 |
| `npx vitest run tests/verify/run.test.ts tests/commands/verify.test.ts -t "shellRunner: pass, fail\|through the built binary, with the real runner"` | passed | 0 | 1711 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "documentation: checks run with the permissions"` | passed | 0 | 624 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "documentation: an archive is not safe against interruption"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated\|title and six elements"` | passed | 0 | 605 ms | 2 |
| `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios\|constraints are itemised"` | passed | 0 | 609 ms | 2 |
| `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored\|a fence line with an info string does not close\|a fence closes only with the same character\|up to three spaces of indent"` | passed | 0 | 596 ms | 5 |
| `npx vitest run tests/intent/parse.test.ts -t "empty input\|a criterion outside Success Criteria is not an item"` | passed | 0 | 594 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default\|default risk comes from config.yaml"` | passed | 0 | 722 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "risk overrides\|invalid --risk exits 2\|risk comes from change.yaml"` | passed | 0 | 718 ms | 4 |
| `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls\|a replaced capability with no stored risk keeps at least the project default\|storedRisk never falls"` | passed | 0 | 798 ms | 4 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing\|delta issues are reported against the delta file"` | passed | 0 | 702 ms | 2 |
| `npx vitest run tests/intent/section-delta.test.ts -t "delta-item-exists\|delta-removal-without-reason\|delta-unknown-operation\|delta-replace-not-allowed"` | passed | 0 | 642 ms | 4 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability\|a delta for a capability that does not exist is reported"` | passed | 0 | 708 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "a delta against an old-format canonical intent is refused"` | passed | 0 | 742 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "intent.md and delta.md together are reported"` | passed | 0 | 752 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only outcome is reported for the merged intent"` | passed | 0 | 734 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"` | passed | 0 | 717 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "mislevelled-heading"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "empty-element"` | passed | 0 | 645 ms | 2 |
| `npx vitest run tests/intent/intent-file.test.ts -t "duplicate-element\|duplicate-item for outcomes and for constraints\|missing-title"` | passed | 0 | 644 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "outside a project exits 2\|unreadable config exits 2 without a stack trace\|missing path exits 2"` | passed | 0 | 700 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "warnings alone exit 0\|clean project exits 0"` | passed | 0 | 720 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "errors exit 1 and name the file\|issue lines carry path, line, level and code"` | passed | 0 | 722 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "json shape is stable and files are sorted"` | passed | 0 | 725 ms | 1 |
| `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | 0 | 791 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "an old-format canonical intent gets one warning and is outlined"` | passed | 0 | 977 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|removes an outcome\|modifies an intent constraint"` | passed | 0 | 632 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "replaces the prose section"` | passed | 0 | 639 ms | 4 |
| `npx vitest run tests/intent/section-delta.test.ts -t "CRLF canonical with an LF delta\|a canonical without a final newline\|an item followed by a fenced block"` | passed | 0 | 635 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "a delta that does not fit leaves the canonical text unchanged"` | passed | 0 | 634 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module\|runtime dependencies are commander and yaml"` | passed | 0 | 626 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts tests/archive/archive.test.ts -t "a complete intent may replace an old-format canonical intent\|one change with a delta for one capability and a complete file for another"` | passed | 0 | 715 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | 0 | 2639 ms | 2 |
| `npx vitest run tests/naming.test.ts -t "the practice is written one way"` | passed | 0 | 714 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: IDD only in the README, docs and the label"` | passed | 0 | 593 ms | 1 |
| `npx vitest run tests/help.test.ts -t "new and approve help speak of an intent-driven change"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD\|naming check: canonical text and history are not read"` | passed | 0 | 644 ms | 2 |
| `npx vitest run tests/public-interfaces.test.ts` | passed | 0 | 25283 ms | 22 |
| `npx vitest run tests/naming.test.ts -t "naming check: the old name outside the README fails in any capitalisation"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: a second README line with the old name fails"` | passed | 0 | 594 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: identifiers keep the old name"` | passed | 0 | 588 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: canonical text and history are not read"` | passed | 0 | 599 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the README gives the earlier name once"` | passed | 0 | 599 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the documentation names the intent-driven workflow"` | passed | 0 | 626 ms | 1 |
| `npx vitest run tests/docs.test.ts` | passed | 0 | 6239 ms | 15 |
| `npx vitest run tests/naming.test.ts -t "the README maps the framework's terms"` | passed | 0 | 609 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the README says which IDD it means"` | passed | 0 | 606 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "framework terms for what OpenIntend does not build appear only in the terminology section"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts` | passed | 0 | 888 ms | 5 |
| `npx vitest run tests/docs.test.ts -t "history is unchanged"` | passed | 0 | 827 ms | 2 |
| `npx vitest run tests/naming.test.ts -t "the identifiers keep their exact text"` | passed | 0 | 606 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts` | passed | 0 | 1210 ms | 57 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands"` | passed | 0 | 1093 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via command runs the publish command and nothing else publishes"` | passed | 0 | 1075 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via github opens the labelled pull request"` | passed | 0 | 1379 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the no-pr option prints the commands whatever the route is"` | passed | 0 | 1189 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the command route works outside a git repository"` | passed | 0 | 863 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "an unusable publish setting stops the step before it asks"` | passed | 0 | 1252 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"` | passed | 0 | 1462 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"` | passed | 0 | 963 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"` | passed | 0 | 2028 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"` | passed | 0 | 1007 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a failing publish command is reported and the decision stands"` | passed | 0 | 1004 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a missing publish program is reported"` | passed | 0 | 1124 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a publish command past the time limit is stopped and reported"` | passed | 0 | 2896 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the report shows the last 20 lines of output"` | passed | 0 | 1318 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"` | passed | 0 | 867 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate reports an unknown publish key as an error"` | passed | 0 | 752 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes"` | passed | 0 | 778 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"` | passed | 0 | 1033 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed publish route or command"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed file the publish command names"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard names package.json when the publish command is an npm script"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "only the owner-step label waives a changed publish route"` | passed | 0 | 751 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a head whose publish route cannot be read"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the documentation describes the publish routes"` | passed | 0 | 747 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the GitLab recipe publishes an approval"` | passed | 0 | 1569 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the publish command runs only after a person answered"` | passed | 0 | 1128 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a publish command sees the records already written"` | passed | 0 | 1747 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"` | passed | 0 | 720 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "an unknown publish key stops the step before it asks"` | passed | 0 | 1143 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "with an unknown publish key the no-pr option still records"` | passed | 0 | 1278 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "a run whose ok disagrees with its counts is refused"` | passed | 0 | 625 ms | 1 |
| `npx vitest run tests/verify/strict-commands.test.ts` | passed | 0 | 1486 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "a run with a missing or mistyped field is refused"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "results must be whole and agree with the counts"` | passed | 0 | 624 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "published must name a recorded run"` | passed | 0 | 623 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "a write that fails half way leaves every record as it was"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "a process killed while writing leaves either the old record or the new one"` | passed | 0 | 776 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "every record writer in src writes through writeAtomic\|writeAtomic replaces the whole file"` | passed | 0 | 665 ms | 2 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list prints each distinct check"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list --json gives the check list as JSON"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list writes no file, records no run and leaves the loop untouched"` | passed | 0 | 1120 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "a change without checks, and wrong usage"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/help.test.ts -t "gate help names the steps\|approve help names the intent"` | passed | 0 | 667 ms | 2 |
| `npx vitest run tests/help.test.ts -t "archive help names what opens it\|the package description"` | passed | 0 | 792 ms | 2 |
| `npx vitest run tests/verify/record.test.ts -t "strict reading accepts every verify.yaml OpenIntend wrote"` | passed | 0 | 1352 ms | 1 |
| `npx vitest run tests/loop` | passed | 0 | 1083 ms | 69 |
| `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed"` | passed | 0 | 678 ms | 1 |
| `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/loop.test.ts tests/commands/block.test.ts` | passed | 0 | 1887 ms | 62 |
| `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts` | passed | 0 | 2050 ms | 54 |
| `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node"` | passed | 0 | 616 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run records each item"` | passed | 0 | 719 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run writes no fidelity report"` | passed | 0 | 740 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "red is wrong usage with list, results or no change"` | passed | 0 | 873 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run with nothing to run records nothing"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a new check that passes is a finding"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "timed out and no tests are not red"` | passed | 0 | 691 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a failing baseline is a finding"` | passed | 0 | 715 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "verify of a bound change without red exits 1"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "verify after red passes"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "archive gate and archive refuse without red"` | passed | 0 | 881 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a bound change with red archives"` | passed | 0 | 904 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "new binds the change to red before green"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "an unknown red value is an error"` | passed | 0 | 724 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts -t "the red mark is part of the approval"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "an edit after red makes it stale"` | passed | 0 | 937 ms | 1 |
| `npx vitest run tests/change/classes.test.ts -t "item hash leaves BASELINE lines out"` | passed | 0 | 637 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a new item turned baseline is counted"` | passed | 0 | 758 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "status and loop name the red run"` | passed | 0 | 1298 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "spec and loop instructions name the red run"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "fidelity shows the red column"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "show and status carry red"` | passed | 0 | 1265 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction with only baselines is refused"` | passed | 0 | 881 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "an item without a command is no reproduction"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction with a reproduction archives"` | passed | 0 | 1131 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a missing red is named once"` | passed | 0 | 707 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "json says where the reproduction stands"` | passed | 0 | 1537 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only removes archives"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only drops a constraint archives"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a removal beside another change needs a reproduction"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "status and loop name the reproduction first"` | passed | 0 | 1804 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "spec instructions start a correction with the reproduction"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "regressions and baselines need no red"` | passed | 0 | 746 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "a red run is never the passing run"` | passed | 0 | 1154 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "an unbound change needs no red"` | passed | 0 | 990 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "the rule binds at every risk"` | passed | 0 | 798 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "runs without kind read as before"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/verify/red.test.ts -t "red adds no owner step"` | passed | 0 | 1592 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "no reproduction is asked without corrects or the red mark"` | passed | 0 | 1296 ms | 1 |
| `npx vitest run tests/verify/reproduction.test.ts -t "a correction of the spec alone needs a reproduction"` | passed | 0 | 886 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed | 0 | 807 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"` | passed | 0 | 774 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed | 0 | 649 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed | 0 | 664 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed | 0 | 726 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/task-issues.test.ts` | passed | 0 | 12152 ms | 52 |
| `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed | 0 | 958 ms | 2 |
| `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed | 0 | 656 ms | 4 |
| `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed | 0 | 630 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed | 0 | 805 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"` | passed | 0 | 789 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed | 0 | 647 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed | 0 | 637 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed | 0 | 694 ms | 3 |
| `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed | 0 | 689 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/load.test.ts` | passed | 0 | 1276 ms | 94 |

## Dropped checks

- `npx vitest run tests/commands/approve.test.ts -t "readable-approve: marks and removed items are kept"`: last run in run 5, passed
- `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes and warns about an unknown key"`: last run in run 5, passed

## Failures

None.
