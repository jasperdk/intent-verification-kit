# Fidelity: lower-risks

Verified: run 2 at 2026-12-14T20:25:02.631Z, 183 of 183 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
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
| guided-intent | outcome | A person at a terminal is asked | The dialogue follows the template, Outcomes and constraints one by one, The capability is asked for when none is given | passed |  |  |  |
| guided-intent | outcome | Answers are written as given | Answers are written as given | passed |  |  |  |
| guided-intent | outcome | An empty answer leaves the element to fill | An empty answer is skipped | passed |  |  |  |
| guided-intent | outcome | Ctrl+C writes nothing | An interrupted dialogue writes nothing | passed |  |  |  |
| guided-intent | outcome | Without a terminal nothing changes | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | The dialogue can be skipped | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | An agent runs the same dialogue | The elicit guide | passed |  |  |  |
| guided-intent | outcome | The README says how | The README describes it | passed |  |  |  |
| guided-intent | criterion | The dialogue follows the template | Every element in order, Required elements are marked, Socratic follow-ups | passed |  |  |  |
| guided-intent | scenario | Every element in order | `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed |  | regression | regression |
| guided-intent | scenario | Required elements are marked | `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed |  | regression | regression |
| guided-intent | scenario | Socratic follow-ups | `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed |  | regression | regression |
| guided-intent | criterion | Outcomes and constraints one by one | Two outcomes, then none | passed |  |  |  |
| guided-intent | scenario | Two outcomes, then none | `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed |  | regression | regression |
| guided-intent | criterion | The capability is asked for when none is given | A name is asked, An invalid name, No capability | passed |  |  |  |
| guided-intent | scenario | A name is asked | `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | passed |  | regression | regression |
| guided-intent | scenario | An invalid name | `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed |  | regression | regression |
| guided-intent | scenario | No capability | `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | passed |  | regression | regression |
| guided-intent | criterion | Answers are written as given | Answers under their elements, Several lines, The whole change from the answers, No suggested answer | passed |  |  |  |
| guided-intent | scenario | Answers under their elements | `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed |  | regression | regression |
| guided-intent | scenario | Several lines | `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed |  | regression | regression |
| guided-intent | scenario | The whole change from the answers | `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed |  | regression | regression |
| guided-intent | scenario | No suggested answer | `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed |  | regression | regression |
| guided-intent | criterion | An empty answer is skipped | Nothing answered, Required and empty | passed |  |  |  |
| guided-intent | scenario | Nothing answered | `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed |  | regression | regression |
| guided-intent | scenario | Required and empty | `npx vitest run tests/guide.test.ts -t "names the required elements still empty"`, `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed |  | regression | regression |
| guided-intent | criterion | An interrupted dialogue writes nothing | End of input, Ctrl+C, Refused before asking | passed |  |  |  |
| guided-intent | scenario | End of input | `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed |  | regression | regression |
| guided-intent | scenario | Ctrl+C | `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"` | passed |  | regression | regression |
| guided-intent | scenario | Refused before asking | `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed |  | regression | regression |
| guided-intent | criterion | Without a terminal nothing changes | When to guide, A script runs new, --no-guide, A delta | passed |  |  |  |
| guided-intent | scenario | When to guide | `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed |  | regression | regression |
| guided-intent | scenario | A script runs new | `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed |  | regression | regression |
| guided-intent | scenario | --no-guide | `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed |  | regression | regression |
| guided-intent | scenario | A delta | `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed |  | regression | regression |
| guided-intent | criterion | The elicit guide | What the guide says, Same questions, JSON | passed |  |  |  |
| guided-intent | scenario | What the guide says | `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed |  | regression | regression |
| guided-intent | scenario | Same questions | `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed |  | regression | regression |
| guided-intent | scenario | JSON | `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed |  | regression | regression |
| guided-intent | criterion | The README describes it | README | passed |  |  |  |
| guided-intent | scenario | README | `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed |  | regression | regression |
| guided-intent | constraint | No model and no new dependency | `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed |  | regression | regression |
| guided-intent | constraint | Nothing is decided for the person | Answers are written as given | passed |  |  |  |
| guided-intent | constraint | The template and the dialogue do not drift | The dialogue follows the template, The elicit guide | passed |  |  |  |
| guided-intent | assumption | Interrupted means exit 1 on stderr |  |  |  |  |  |
| guided-intent | assumption | Required-and-empty is told on stdout |  |  |  |  |  |
| guided-intent | assumption | A follow-up answer needs no label |  |  |  |  |  |
| invariant-tests | outcome | The rules are written down as rules | The invariants are listed in one file | passed |  |  |  |
| invariant-tests | outcome | Gates hold for step sequences nobody wrote by hand | The intent gate follows what the approval covers, A later gate is never open while an earlier one is closed | passed |  |  |  |
| invariant-tests | outcome | Nothing unverified is published | Archive publishes only what was approved, verified and reviewed, A refused archive publishes nothing, The ledger only grows and stored risk never falls | passed |  |  |  |
| invariant-tests | outcome | Parsers survive any text | Parsers never throw, Commands that read generated files exit 0, 1 or 2 | passed |  |  |  |
| invariant-tests | outcome | A failure can be replayed and is kept | A failure reports its seed and its smallest case, Failing cases are kept as pinned cases | passed |  |  |  |
| invariant-tests | outcome | A passing run says how much it tried | A run reports how much it exercised and fails when that is too little | passed |  |  |  |
| invariant-tests | criterion | The invariants are listed in one file | Every listed invariant has a test, A test for an unlisted invariant | passed |  |  |  |
| invariant-tests | scenario | Every listed invariant has a test | `npx vitest run tests/invariants/list.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | A test for an unlisted invariant | `npx vitest run tests/invariants/list.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | The intent gate follows what the approval covers | An edit to something the approval covers, An edit to something the approval does not cover, After a reopen | passed |  |  |  |
| invariant-tests | scenario | An edit to something the approval covers | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | An edit to something the approval does not cover | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | After a reopen | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | A later gate is never open while an earlier one is closed | Generated records, not generated steps, Along a generated sequence of steps | passed |  |  |  |
| invariant-tests | scenario | Generated records, not generated steps | `npx vitest run tests/invariants/gate-order.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | Along a generated sequence of steps | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | Archive publishes only what was approved, verified and reviewed | Archive attempted at every point of a sequence, What is published is what was approved, Archive on an earlier run, and on its own | passed |  |  |  |
| invariant-tests | scenario | Archive attempted at every point of a sequence | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | What is published is what was approved | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | Archive on an earlier run, and on its own | `npx vitest run tests/invariants/archive-sequences.test.ts`, `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run\|archive: it runs the checks when the last run failed"` | passed |  | regression | regression |
| invariant-tests | criterion | A refused archive publishes nothing | Refused before any check ran, Refused because a check failed | passed |  |  |  |
| invariant-tests | scenario | Refused before any check ran | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | Refused because a check failed | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | The ledger only grows and stored risk never falls | Two changes on one capability at generated risks, Steps that are not an archive, A second change with a generated risk statement | passed |  |  |  |
| invariant-tests | scenario | Two changes on one capability at generated risks | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | Steps that are not an archive | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | A second change with a generated risk statement | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | Parsers never throw | Arbitrary text, Ledger text, Nearly valid files | passed |  |  |  |
| invariant-tests | scenario | Arbitrary text | `npx vitest run tests/invariants/parsers.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | Ledger text | `npx vitest run tests/invariants/parsers.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | Nearly valid files | `npx vitest run tests/invariants/parsers.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | Commands that read generated files exit 0, 1 or 2 | Read-only commands on a damaged project | passed |  |  |  |
| invariant-tests | scenario | Read-only commands on a damaged project | `npx vitest run tests/invariants/command-exits.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | A failure reports its seed and its smallest case | A deliberately broken rule, Replaying the seed | passed |  |  |  |
| invariant-tests | scenario | A deliberately broken rule | `npx vitest run tests/invariants/harness.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | Replaying the seed | `npx vitest run tests/invariants/harness.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | Failing cases are kept as pinned cases | An approval that ties with a reopen | passed |  |  |  |
| invariant-tests | scenario | An approval that ties with a reopen | `npx vitest run tests/invariants/pinned.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | A run reports how much it exercised and fails when that is too little | A property whose cases are nearly all skipped, A sequence test that never archives, The real tests print their line | passed |  |  |  |
| invariant-tests | scenario | A property whose cases are nearly all skipped | `npx vitest run tests/invariants/harness.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | A sequence test that never archives | `npx vitest run tests/invariants/harness.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | The real tests print their line | `npx vitest run tests/invariants/report.test.ts` | passed |  | regression | regression |
| invariant-tests | criterion | The same seed gives the same cases | Generating twice, A sequence replayed under another clock | passed |  |  |  |
| invariant-tests | scenario | Generating twice | `npx vitest run tests/invariants/determinism.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | A sequence replayed under another clock | `npx vitest run tests/invariants/determinism.test.ts` | passed |  | regression | regression |
| invariant-tests | constraint | Tests only | `npx vitest run tests/invariant-tests-scope.test.ts -t "nothing outside the tests uses the invariant tests"` | passed |  | regression | regression |
| invariant-tests | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| invariant-tests | constraint | The model is not a copy of the code | `npx vitest run tests/invariants/model-independence.test.ts` | passed |  | regression | regression |
| invariant-tests | constraint | Approvals in tests stay labelled | `npx vitest run tests/invariants/labelled.test.ts` | passed |  | regression | regression |
| invariant-tests | constraint | Deterministic and within the time CI has | The same seed gives the same cases, `node tests/invariants/support/budget.mjs` | passed |  | regression | regression |
| invariant-tests | assumption | What a refused archive leaves alone |  |  |  |  |  |
| invariant-tests | assumption | One check per test file |  |  |  |  |  |
| invariant-tests | assumption | A fresh seed on every run |  |  |  |  |  |
| invariant-tests | assumption | The list lives beside the tests |  |  |  |  |  |
| invariant-tests | assumption | Commands run in process |  |  |  |  |  |
| invariant-tests | assumption | The ledger reader may refuse |  |  |  |  |  |
| invariant-tests | assumption | Interactive commands are outside the sequences |  |  |  |  |  |
| invariant-tests | assumption | What "not a copy" can be checked for |  |  |  |  |  |
| invariant-tests | assumption | Two minutes is measured on the suite alone |  |  |  |  |  |
| invariant-tests | assumption | The library is fast-check, used without its vitest plug-in |  |  |  |  |  |
| invariant-tests | assumption | The model's checked state is the files a sequence edits |  |  |  |  |  |
| loop-progress | outcome | A loop that makes no progress hands back to the owner | The same failing checks for the set number of rounds stop the loop, The owner is asked about a loop stopped for no progress | passed |  |  |  |
| loop-progress | outcome | The stop ends when the runs change or the owner approves again | A stop for no progress ends when the runs change or the owner approves, The owner is asked about a loop stopped for no progress | passed |  |  |  |
| loop-progress | outcome | A round records what was failing | A round records what was failing | passed |  |  |  |
| loop-progress | outcome | The owner sees a loop that stopped for no progress | Status and the ledger show stops for no progress | passed |  |  |  |
| loop-progress | outcome | The agent is told the rule | The agent is told the rule | passed |  |  |  |
| loop-progress | criterion | The same failing checks for the set number of rounds stop the loop | Three rounds with the same failing checks, Exactly at the limit and one short of it, A round without a run does not count, The number of rounds is a project setting | passed |  |  |  |
| loop-progress | scenario | Three rounds with the same failing checks | `npx vitest run tests/commands/loop-progress.test.ts -t "loop stops for no progress after three rounds and names the checks"` | passed |  | regression | regression |
| loop-progress | scenario | Exactly at the limit and one short of it | `npx vitest run tests/loop/progress.test.ts -t "three rounds failing the same checks are no progress\|two rounds failing the same checks are not yet"` | passed |  | regression | regression |
| loop-progress | scenario | A round without a run does not count | `npx vitest run tests/loop/progress.test.ts -t "a round without a run does not count"` | passed |  | regression | regression |
| loop-progress | scenario | The number of rounds is a project setting | `npx vitest run tests/commands/loop-progress.test.ts -t "loop.no_progress_rounds sets the number of rounds"` | passed |  | regression | regression |
| loop-progress | criterion | A stop for no progress ends when the runs change or the owner approves | Another set of failing checks, A passing run, The owner approves again, The same run asked again, The counting rule | passed |  |  |  |
| loop-progress | scenario | Another set of failing checks | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run fails other checks"` | passed |  | regression | regression |
| loop-progress | scenario | A passing run | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run passes"` | passed |  | regression | regression |
| loop-progress | scenario | The owner approves again | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when the owner approves again"` | passed |  | regression | regression |
| loop-progress | scenario | The same run asked again | `npx vitest run tests/commands/loop-progress.test.ts -t "the stop stands while the same checks fail"` | passed |  | regression | regression |
| loop-progress | scenario | The counting rule | `npx vitest run tests/loop/progress.test.ts -t "another set of failing checks starts the count afresh\|another spec starts the count afresh\|a passing run is never no progress\|rounds before the owner's latest record do not count\|the latest run must still fail the same checks"` | passed |  | regression | regression |
| loop-progress | criterion | A round records what was failing | A round holds the failing checks and the spec, Which checks failed, A file with failing and spec | passed |  |  |  |
| loop-progress | scenario | A round holds the failing checks and the spec | `npx vitest run tests/commands/loop-progress.test.ts -t "loop records the failing checks and the spec in each round"` | passed |  | regression | regression |
| loop-progress | scenario | Which checks failed | `npx vitest run tests/loop/progress.test.ts -t "failing checks are those that did not pass, once each"` | passed |  | regression | regression |
| loop-progress | scenario | A file with failing and spec | `npx vitest run tests/loop/record.test.ts -t "a round may hold failing and spec"` | passed |  | regression | regression |
| loop-progress | criterion | Status and the ledger show stops for no progress | Status and loop agree, The ledger counts the stops | passed |  |  |  |
| loop-progress | scenario | Status and loop agree | `npx vitest run tests/commands/loop-progress.test.ts -t "status shows a stop for no progress"` | passed |  | regression | regression |
| loop-progress | scenario | The ledger counts the stops | `npx vitest run tests/commands/loop-progress.test.ts -t "the archive line counts the stops for no progress"` | passed |  | regression | regression |
| loop-progress | criterion | The agent is told the rule | Instructions and README | passed |  |  |  |
| loop-progress | scenario | Instructions and README | `npx vitest run tests/commands/loop-progress.test.ts -t "instructions loop states the rule\|the README states the rule"` | passed |  | regression | regression |
| loop-progress | criterion | The owner is asked about a loop stopped for no progress | Approve answers the stop | passed |  |  |  |
| loop-progress | scenario | Approve answers the stop | `npx vitest run tests/commands/approve.test.ts -t "approve asks about a loop stopped for no progress"` | passed |  | regression | regression |
| loop-progress | constraint | The four exits stay | The same failing checks for the set number of rounds stop the loop, Status and the ledger show stops for no progress | passed |  |  |  |
| loop-progress | constraint | No progress is not a gate | `npx vitest run tests/commands/loop-progress.test.ts -t "gate, verify and archive do not read a stop for no progress"` | passed |  | regression | regression |
| loop-progress | constraint | No progress is judged from recorded runs only | `npx vitest run tests/loop/progress.test.ts -t "only the recorded rounds and the latest run decide"` | passed |  | regression | regression |
| loop-progress | constraint | The budget still holds | `npx vitest run tests/commands/loop-progress.test.ts -t "the budget still stops a loop whose failing checks change"` | passed |  | regression | regression |
| loop-progress | constraint | Earlier records stay readable | `npx vitest run tests/loop/progress.test.ts -t "rounds recorded before failing was recorded never count"`, `npx vitest run tests/commands/loop-progress.test.ts -t "an earlier loop.yaml is read as before\|a ledger line without the count shows it as unknown"` | passed |  | regression | regression |
| loop-progress | constraint | No new step for a person in a loop that moves | `npx vitest run tests/commands/loop-progress.test.ts -t "a loop whose failing checks change asks the owner nothing"` | passed |  | regression | regression |
| loop-progress | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed |  | regression | regression |
| loop-progress | assumption | A changed spec is movement |  |  |  |  |  |
| loop-progress | assumption | A failed check is any status but passed |  |  |  |  |  |
| loop-progress | assumption | The setting is read when the loop is asked |  |  |  |  |  |
| loop-progress | assumption | The budget wins when both hold |  |  |  |  |  |
| project-init | outcome | One command creates a project | init creates the project files | passed |  |  |  |
| project-init | outcome | Agents are told the rules | init writes the instructions block | passed |  |  |  |
| project-init | outcome | Running it again is safe | init is safe to run again | passed |  |  |  |
| project-init | outcome | It shows what it will do | init shows what it will do | passed |  |  |  |
| project-init | outcome | It names the next steps | init names the next steps | passed |  |  |  |
| project-init | outcome | The README documents it | The README documents init | passed |  |  |  |
| project-init | criterion | init creates the project files | A new project validates and takes a change, The risk option sets the default risk, Inside another project | passed |  |  |  |
| project-init | scenario | A new project validates and takes a change | `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"` | passed |  | regression | regression |
| project-init | scenario | The risk option sets the default risk | `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"` | passed |  | regression | regression |
| project-init | scenario | Inside another project | `npx vitest run tests/commands/init.test.ts -t "inside another project"` | passed |  | regression | regression |
| project-init | criterion | init writes the instructions block | The block states the rules and commands, The block names nobody, A CLAUDE.md that does not point to AGENTS.md, Instruction-file notes come from the shipped adapters | passed |  |  |  |
| project-init | scenario | The block states the rules and commands | `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"` | passed |  | regression | regression |
| project-init | scenario | The block names nobody | `npx vitest run tests/commands/init.test.ts -t "the block names nobody"` | passed |  | regression | regression |
| project-init | scenario | A CLAUDE.md that does not point to AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"` | passed |  | regression | regression |
| project-init | scenario | Instruction-file notes come from the shipped adapters | `npx vitest run tests/commands/init.test.ts -t "instruction-file notes come from the shipped adapters"`, `npx vitest run tests/loop/no-harness.test.ts` | passed |  | regression | regression |
| project-init | criterion | init is safe to run again | A second run does nothing, An existing project keeps its files, An outdated block is replaced and the rest is kept, An AGENTS.md without a block | passed |  |  |  |
| project-init | scenario | A second run does nothing | `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"` | passed |  | regression | regression |
| project-init | scenario | An existing project keeps its files | `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"` | passed |  | regression | regression |
| project-init | scenario | An outdated block is replaced and the rest is kept | `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"` | passed |  | regression | regression |
| project-init | scenario | An AGENTS.md without a block | `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"` | passed |  | regression | regression |
| project-init | criterion | init shows what it will do | A dry run writes nothing, JSON lists the same files | passed |  |  |  |
| project-init | scenario | A dry run writes nothing | `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"` | passed |  | regression | regression |
| project-init | scenario | JSON lists the same files | `npx vitest run tests/commands/init.test.ts -t "json lists the same files"` | passed |  | regression | regression |
| project-init | criterion | init names the next steps | Next steps after writing, The hook installer is named when the CLI has one, The line-ending line | passed |  |  |  |
| project-init | scenario | Next steps after writing | `npx vitest run tests/commands/init.test.ts -t "next steps after writing"` | passed |  | regression | regression |
| project-init | scenario | The hook installer is named when the CLI has one | `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"` | passed |  | regression | regression |
| project-init | scenario | The line-ending line | `npx vitest run tests/commands/init.test.ts -t "the line-ending line"` | passed |  | regression | regression |
| project-init | criterion | The README documents init | README sections | passed |  |  |  |
| project-init | scenario | README sections | `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed |  | regression | regression |
| project-init | criterion | The block and the tool agree | The block names only commands the CLI has, The block carries the instructions text, The hook agrees with the block, The hook refuses the paths the block forbids | passed |  |  |  |
| project-init | scenario | The block names only commands the CLI has | `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"` | passed |  | regression | regression |
| project-init | scenario | The block carries the instructions text | `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"` | passed |  | regression | regression |
| project-init | scenario | The hook agrees with the block | `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"` | passed |  | regression | regression |
| project-init | scenario | The hook refuses the paths the block forbids | `npx vitest run tests/commands/init.test.ts -t "the hook refuses an edit to every path the block says is never edited"` | passed |  | regression | regression |
| project-init | criterion | Damaged input is left alone | Damaged markers, An unreadable AGENTS.md | passed |  |  |  |
| project-init | scenario | Damaged markers | `npx vitest run tests/commands/init.test.ts -t "damaged markers"` | passed |  | regression | regression |
| project-init | scenario | An unreadable AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"` | passed |  | regression | regression |
| project-init | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| project-init | constraint | Nothing existing is lost | init is safe to run again, Damaged input is left alone | passed |  |  |  |
| project-init | constraint | The block and the tool agree | The block and the tool agree | passed |  |  |  |
| project-init | constraint | Existing commands behave as before | `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"`, `npx vitest run tests/commands/instructions.test.ts` | passed |  | regression | regression |
| project-init | assumption | Empty folders are enough |  |  |  |  |  |
| project-init | assumption | What counts as the line-ending line |  |  |  |  |  |
| project-init | assumption | The pointer line for CLAUDE.md |  |  |  |  |  |
| project-init | assumption | Refusal inside another project is exit 1 |  |  |  |  |  |
| project-init | assumption | A run writes all or nothing |  |  |  |  |  |
| project-init | assumption | Harness text ships outside src/ |  |  |  |  |  |
| scenario-classes | outcome | Every item of a change has a class | Each item gets exactly one class | passed |  |  |  |
| scenario-classes | outcome | A baseline is declared in the spec with a reason | A baseline is declared with a reason, on a changed item | passed |  |  |  |
| scenario-classes | outcome | The owner sees the class where they read the result | The fidelity report shows the classes and the reasons, show and status carry the classes | passed |  |  |  |
| scenario-classes | outcome | The ledger counts the baselines of a change | The ledger counts baselines | passed |  |  |  |
| scenario-classes | outcome | A capability archived for the first time can adopt existing tests | A first archive can adopt existing tests | passed |  |  |  |
| scenario-classes | criterion | Each item gets exactly one class | A capability without a canonical spec, An unchanged item is a regression, a changed check is not, A declared baseline, A published baseline line | passed |  |  |  |
| scenario-classes | scenario | A capability without a canonical spec | `npx vitest run tests/change/classes.test.ts -t "without a canonical spec every item is new"` | passed |  | regression | regression |
| scenario-classes | scenario | An unchanged item is a regression, a changed check is not | `npx vitest run tests/change/classes.test.ts -t "unchanged item is a regression\|changed CHECK line makes"` | passed |  | regression | regression |
| scenario-classes | scenario | A declared baseline | `npx vitest run tests/change/classes.test.ts -t "BASELINE line makes a changed item a baseline"` | passed |  | regression | regression |
| scenario-classes | scenario | A published baseline line | `npx vitest run tests/change/classes.test.ts -t "canonical BASELINE line keeps"` | passed |  | regression | regression |
| scenario-classes | criterion | A baseline is declared with a reason, on a changed item | Errors in a complete spec, A baseline on an unchanged item, in a delta, A valid baseline | passed |  |  |  |
| scenario-classes | scenario | Errors in a complete spec | `npx vitest run tests/commands/validate.test.ts -t "baseline without a reason\|misplaced and repeated baselines"` | passed |  | regression | regression |
| scenario-classes | scenario | A baseline on an unchanged item, in a delta | `npx vitest run tests/commands/validate.test.ts -t "baseline on an unchanged item"` | passed |  | regression | regression |
| scenario-classes | scenario | A valid baseline | `npx vitest run tests/commands/validate.test.ts -t "a baseline with a reason on a new item is valid"` | passed |  | regression | regression |
| scenario-classes | criterion | The fidelity report shows the classes and the reasons | Rows and baselines | passed |  |  |  |
| scenario-classes | scenario | Rows and baselines | `npx vitest run tests/verify/report.test.ts -t "fidelity shows the class\|fidelity lists each baseline"` | passed |  | regression | regression |
| scenario-classes | criterion | show and status carry the classes | show, status | passed |  |  |  |
| scenario-classes | scenario | show | `npx vitest run tests/commands/show.test.ts -t "show marks the class"` | passed |  | regression | regression |
| scenario-classes | scenario | status | `npx vitest run tests/commands/status.test.ts -t "status carries the classes"` | passed |  | regression | regression |
| scenario-classes | criterion | The ledger counts baselines | Archive and ledger | passed |  |  |  |
| scenario-classes | scenario | Archive and ledger | `npx vitest run tests/archive/verified.test.ts -t "archive line counts the baselines"`, `npx vitest run tests/commands/ledger.test.ts -t "ledger shows the baselines"` | passed |  | regression | regression |
| scenario-classes | criterion | A first archive can adopt existing tests | Adopting a passing test | passed |  |  |  |
| scenario-classes | scenario | Adopting a passing test | `npx vitest run tests/archive/verified.test.ts -t "a first archive adopts a passing test as a baseline"` | passed |  | regression | regression |
| scenario-classes | constraint | Classes change no gate | `npx vitest run tests/archive/verified.test.ts -t "any mix of classes verifies and archives"`, `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"` | passed |  | regression | regression |
| scenario-classes | constraint | A spec without a baseline behaves as before | `npx vitest run tests/archive/verified.test.ts tests/commands/validate.test.ts` | passed |  | regression | regression |
| scenario-classes | constraint | Existing records stay valid | `npx vitest run tests/commands/ledger.test.ts -t "a line without baselines shows -"`, `npx vitest run tests/ledger.test.ts` | passed |  | regression | regression |
| scenario-classes | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/commands/validate.test.ts -t "a change without flow 2 ignores BASELINE lines"` | passed |  | regression | regression |
| scenario-classes | constraint | No new step for a person | `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"` | passed |  | regression | regression |
| scenario-classes | assumption | Baseline lines stay in the canonical spec |  |  |  |  |  |
| scenario-classes | assumption | A baseline is not a reason for a review |  |  |  |  |  |
| scenario-classes | assumption | Baseline errors stop verify and archive |  |  |  |  |  |
| spec-serves | outcome | A criterion can serve a comma name | A Serves line is read against the intent's names, Validate accepts a served comma name | passed |  |  |  |
| spec-serves | outcome | A comma name can be served together with other names | A Serves line is read against the intent's names | passed |  |  |  |
| spec-serves | outcome | Every command reads a Serves line the same way | Coverage, the report and show agree with validate | passed |  |  |  |
| spec-serves | outcome | A name the intent lacks is still reported | An unknown part is still reported | passed |  |  |  |
| spec-serves | criterion | A Serves line is read against the intent's names | A comma name alone, A comma name between other names, Case and whitespace, The longest name wins, No comma names, A quoted name | passed |  |  |  |
| spec-serves | scenario | A comma name alone | `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"` | passed |  | regression | regression |
| spec-serves | scenario | A comma name between other names | `npx vitest run tests/intent/serves.test.ts -t "between other names"` | passed |  | regression | regression |
| spec-serves | scenario | Case and whitespace | `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"` | passed |  | regression | regression |
| spec-serves | scenario | The longest name wins | `npx vitest run tests/intent/serves.test.ts -t "longest name wins"` | passed |  | regression | regression |
| spec-serves | scenario | No comma names | `npx vitest run tests/intent/serves.test.ts -t "no comma names"` | passed |  | regression | regression |
| spec-serves | scenario | A quoted name | `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"` | passed |  | regression | regression |
| spec-serves | criterion | Validate accepts a served comma name | The loop-contract outcome as first approved, A comma constraint served by a criterion, A comma name in the intent itself | passed |  |  |  |
| spec-serves | scenario | The loop-contract outcome as first approved | `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"` | passed |  | regression | regression |
| spec-serves | scenario | A comma constraint served by a criterion | `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"` | passed |  | regression | regression |
| spec-serves | scenario | A comma name in the intent itself | `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed |  | regression | regression |
| spec-serves | criterion | An unknown part is still reported | A misspelt comma name | passed |  |  |  |
| spec-serves | scenario | A misspelt comma name | `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed |  | regression | regression |
| spec-serves | criterion | Coverage, the report and show agree with validate | Coverage, The fidelity report, show | passed |  |  |  |
| spec-serves | scenario | Coverage | `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed |  | regression | regression |
| spec-serves | scenario | The fidelity report | `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed |  | regression | regression |
| spec-serves | scenario | show | `npx vitest run tests/outline.test.ts -t "comma name"` | passed |  | regression | regression |
| spec-serves | constraint | Comma names stay valid | Validate accepts a served comma name | passed |  |  |  |
| spec-serves | constraint | Specs that are valid today read the same | `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts`, `npx vitest run tests/self.test.ts -t "own repository validates"` | passed |  | regression | regression |
| spec-serves | constraint | The project's conventions | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`, none (that the parser and validator stay pure and that the documentation (README.md or the page under docs/ that covers it) describes the rule is read in review) | passed |  | regression | regression |
| spec-serves | assumption | The longest name wins |  |  |  |  |  |
| spec-serves | assumption | The matching lives outside the parser |  |  |  |  |  |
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
| task-planning | constraint | Nothing about approval changes | A design, where there is one, keeps working, `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/load.test.ts` | passed |  | regression | regression |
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
| verdict-evidence | outcome | Verdict figures per risk class | Figures per effective risk class | passed |  |  |  |
| verdict-evidence | outcome | Rates count only what a person judged | Shares are taken over what was judged | passed |  |  |  |
| verdict-evidence | outcome | The count stands beside every rate | Every share carries its counts | passed |  |  |  |
| verdict-evidence | outcome | Each class is placed against IDD's thresholds | Each class stands against IDD's thresholds | passed |  |  |  |
| verdict-evidence | outcome | The same figures as JSON | The same figures as JSON | passed |  |  |  |
| verdict-evidence | outcome | The README explains the figures and their limits | The README explains the figures | passed |  |  |  |
| verdict-evidence | criterion | Figures per effective risk class | Three classes, An empty ledger | passed |  |  |  |
| verdict-evidence | scenario | Three classes | `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"` | passed |  | regression | regression |
| verdict-evidence | scenario | An empty ledger | `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"` | passed |  | regression | regression |
| verdict-evidence | criterion | Shares are taken over what was judged | Unknown changes are left out of the share met, A corrected change keeps its verdict | passed |  |  |  |
| verdict-evidence | scenario | Unknown changes are left out of the share met | `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"` | passed |  | regression | regression |
| verdict-evidence | scenario | A corrected change keeps its verdict | `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"` | passed |  | regression | regression |
| verdict-evidence | criterion | Every share carries its counts | At the minimum, Rounding never shows more than there is | passed |  |  |  |
| verdict-evidence | scenario | At the minimum | `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"` | passed |  | regression | regression |
| verdict-evidence | scenario | Rounding never shows more than there is | `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"` | passed |  | regression | regression |
| verdict-evidence | criterion | Each class stands against IDD's thresholds | At and below 20 verdicts, At and below 85%, At and below 50 verdicts, at and below 95%, A corrected met does not count toward the standing, The thresholds are named as IDD's | passed |  |  |  |
| verdict-evidence | scenario | At and below 20 verdicts | `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"` | passed |  | regression | regression |
| verdict-evidence | scenario | At and below 85% | `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"` | passed |  | regression | regression |
| verdict-evidence | scenario | At and below 50 verdicts, at and below 95% | `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"` | passed |  | regression | regression |
| verdict-evidence | scenario | A corrected met does not count toward the standing | `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"` | passed |  | regression | regression |
| verdict-evidence | scenario | The thresholds are named as IDD's | `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"` | passed |  | regression | regression |
| verdict-evidence | criterion | The same figures as JSON | The JSON entry | passed |  |  |  |
| verdict-evidence | scenario | The JSON entry | `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"` | passed |  | regression | regression |
| verdict-evidence | criterion | Earlier and unknown lines are counted | Mixed versions and a line without risk | passed |  |  |  |
| verdict-evidence | scenario | Mixed versions and a line without risk | `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"` | passed |  | regression | regression |
| verdict-evidence | criterion | Nobody is named in the figures | Two implementers | passed |  |  |  |
| verdict-evidence | scenario | Two implementers | `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"` | passed |  | regression | regression |
| verdict-evidence | criterion | A report only | Figures above every threshold | passed |  |  |  |
| verdict-evidence | scenario | Figures above every threshold | `npx vitest run tests/verdict-evidence.test.ts -t "report only"` | passed |  | regression | regression |
| verdict-evidence | criterion | The README explains the figures | The README section | passed |  |  |  |
| verdict-evidence | scenario | The README section | `npx vitest run tests/readme.test.ts -t "verdict rates"` | passed |  | regression | regression |
| verdict-evidence | constraint | A report, never a decision | A report only | passed |  |  |  |
| verdict-evidence | constraint | Unknown is never met | Shares are taken over what was judged, Every share carries its counts | passed |  |  |  |
| verdict-evidence | constraint | Computed from the ledger as it is | Figures per effective risk class, Earlier and unknown lines are counted | passed |  |  |  |
| verdict-evidence | constraint | Earlier lines are counted, not refused | Earlier and unknown lines are counted | passed |  |  |  |
| verdict-evidence | constraint | Nobody is named | Nobody is named in the figures | passed |  |  |  |
| verdict-evidence | constraint | No new dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| verdict-evidence | assumption | The minimum governs the whole class line |  |  |  |  |  |
| verdict-evidence | assumption | The share met is rounded down |  |  |  |  |  |
| verdict-evidence | assumption | The class line follows the totals |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed | 0 | 1137 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed | 0 | 1107 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed | 0 | 10126 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed | 0 | 1479 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed | 0 | 8924 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 1352 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 1188 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed | 0 | 7592 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed | 0 | 920 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed | 0 | 908 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed | 0 | 886 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts` | passed | 0 | 4695 ms | 112 |
| `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | 0 | 1016 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed | 0 | 1046 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed | 0 | 1259 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed | 0 | 1168 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed | 0 | 2028 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"` | passed | 0 | 1280 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed | 0 | 1414 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts` | passed | 0 | 16613 ms | 4 |
| `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed | 0 | 1085 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed | 0 | 978 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed | 0 | 838 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed | 0 | 753 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | passed | 0 | 861 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed | 0 | 876 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | passed | 0 | 969 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed | 0 | 1137 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed | 0 | 895 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed | 0 | 945 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed | 0 | 1015 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed | 0 | 1809 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "names the required elements still empty"` | passed | 0 | 2160 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed | 0 | 2844 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed | 0 | 3241 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"` | passed | 0 | 2717 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed | 0 | 2960 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed | 0 | 2734 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed | 0 | 2833 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed | 0 | 2811 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed | 0 | 2838 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed | 0 | 2664 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed | 0 | 2768 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed | 0 | 2785 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed | 0 | 2559 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed | 0 | 2150 ms | 1 |
| `npx vitest run tests/invariants/list.test.ts` | passed | 0 | 2915 ms | 12 |
| `npx vitest run tests/invariants/gate-sequences.test.ts` | passed | 0 | 10390 ms | 1 |
| `npx vitest run tests/invariants/gate-order.test.ts` | passed | 0 | 4077 ms | 1 |
| `npx vitest run tests/invariants/archive-sequences.test.ts` | passed | 0 | 11753 ms | 1 |
| `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run\|archive: it runs the checks when the last run failed"` | passed | 0 | 923 ms | 2 |
| `npx vitest run tests/invariants/ledger-risk.test.ts` | passed | 0 | 12622 ms | 1 |
| `npx vitest run tests/invariants/parsers.test.ts` | passed | 0 | 1033 ms | 4 |
| `npx vitest run tests/invariants/command-exits.test.ts` | passed | 0 | 11474 ms | 1 |
| `npx vitest run tests/invariants/harness.test.ts` | passed | 0 | 848 ms | 14 |
| `npx vitest run tests/invariants/pinned.test.ts` | passed | 0 | 922 ms | 3 |
| `npx vitest run tests/invariants/report.test.ts` | passed | 0 | 17354 ms | 6 |
| `npx vitest run tests/invariants/determinism.test.ts` | passed | 0 | 3022 ms | 34 |
| `npx vitest run tests/invariant-tests-scope.test.ts -t "nothing outside the tests uses the invariant tests"` | passed | 0 | 869 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 817 ms | 2 |
| `npx vitest run tests/invariants/model-independence.test.ts` | passed | 0 | 981 ms | 5 |
| `npx vitest run tests/invariants/labelled.test.ts` | passed | 0 | 961 ms | 5 |
| `node tests/invariants/support/budget.mjs` | passed | 0 | 27024 ms | - |
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop stops for no progress after three rounds and names the checks"` | passed | 0 | 1157 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "three rounds failing the same checks are no progress\|two rounds failing the same checks are not yet"` | passed | 0 | 859 ms | 2 |
| `npx vitest run tests/loop/progress.test.ts -t "a round without a run does not count"` | passed | 0 | 729 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop.no_progress_rounds sets the number of rounds"` | passed | 0 | 1015 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run fails other checks"` | passed | 0 | 1164 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run passes"` | passed | 0 | 977 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when the owner approves again"` | passed | 0 | 975 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the stop stands while the same checks fail"` | passed | 0 | 927 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "another set of failing checks starts the count afresh\|another spec starts the count afresh\|a passing run is never no progress\|rounds before the owner's latest record do not count\|the latest run must still fail the same checks"` | passed | 0 | 815 ms | 5 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop records the failing checks and the spec in each round"` | passed | 0 | 1040 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "failing checks are those that did not pass, once each"` | passed | 0 | 916 ms | 1 |
| `npx vitest run tests/loop/record.test.ts -t "a round may hold failing and spec"` | passed | 0 | 901 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "status shows a stop for no progress"` | passed | 0 | 1040 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the archive line counts the stops for no progress"` | passed | 0 | 1135 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "instructions loop states the rule\|the README states the rule"` | passed | 0 | 2326 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "approve asks about a loop stopped for no progress"` | passed | 0 | 1205 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "gate, verify and archive do not read a stop for no progress"` | passed | 0 | 1560 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "only the recorded rounds and the latest run decide"` | passed | 0 | 979 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the budget still stops a loop whose failing checks change"` | passed | 0 | 1151 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "rounds recorded before failing was recorded never count"` | passed | 0 | 894 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "an earlier loop.yaml is read as before\|a ledger line without the count shows it as unknown"` | passed | 0 | 1071 ms | 2 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a loop whose failing checks change asks the owner nothing"` | passed | 0 | 1126 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed | 0 | 843 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"` | passed | 0 | 1935 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"` | passed | 0 | 1250 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "inside another project"` | passed | 0 | 1091 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"` | passed | 0 | 1155 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block names nobody"` | passed | 0 | 1117 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"` | passed | 0 | 1229 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "instruction-file notes come from the shipped adapters"` | passed | 0 | 1107 ms | 1 |
| `npx vitest run tests/loop/no-harness.test.ts` | passed | 0 | 976 ms | 2 |
| `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"` | passed | 0 | 1998 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"` | passed | 0 | 1640 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"` | passed | 0 | 1911 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"` | passed | 0 | 1852 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"` | passed | 0 | 1445 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "json lists the same files"` | passed | 0 | 1501 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "next steps after writing"` | passed | 0 | 1396 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"` | passed | 0 | 1668 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the line-ending line"` | passed | 0 | 1398 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"` | passed | 0 | 1269 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"` | passed | 0 | 1286 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"` | passed | 0 | 1428 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook refuses an edit to every path the block says is never edited"` | passed | 0 | 2088 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "damaged markers"` | passed | 0 | 1294 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"` | passed | 0 | 1388 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 1016 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"` | passed | 0 | 1255 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts` | passed | 0 | 1480 ms | 32 |
| `npx vitest run tests/change/classes.test.ts -t "without a canonical spec every item is new"` | passed | 0 | 1131 ms | 1 |
| `npx vitest run tests/change/classes.test.ts -t "unchanged item is a regression\|changed CHECK line makes"` | passed | 0 | 1171 ms | 2 |
| `npx vitest run tests/change/classes.test.ts -t "BASELINE line makes a changed item a baseline"` | passed | 0 | 1077 ms | 1 |
| `npx vitest run tests/change/classes.test.ts -t "canonical BASELINE line keeps"` | passed | 0 | 1071 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "baseline without a reason\|misplaced and repeated baselines"` | passed | 0 | 1265 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "baseline on an unchanged item"` | passed | 0 | 1184 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a baseline with a reason on a new item is valid"` | passed | 0 | 1207 ms | 1 |
| `npx vitest run tests/verify/report.test.ts -t "fidelity shows the class\|fidelity lists each baseline"` | passed | 0 | 1188 ms | 2 |
| `npx vitest run tests/commands/show.test.ts -t "show marks the class"` | passed | 0 | 1467 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "status carries the classes"` | passed | 0 | 1184 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "archive line counts the baselines"` | passed | 0 | 1216 ms | 1 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows the baselines"` | passed | 0 | 1167 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a first archive adopts a passing test as a baseline"` | passed | 0 | 1332 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "any mix of classes verifies and archives"` | passed | 0 | 1230 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"` | passed | 0 | 1167 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/validate.test.ts` | passed | 0 | 5854 ms | 143 |
| `npx vitest run tests/commands/ledger.test.ts -t "a line without baselines shows -"` | passed | 0 | 1039 ms | 1 |
| `npx vitest run tests/ledger.test.ts` | passed | 0 | 1088 ms | 11 |
| `npx vitest run tests/commands/validate.test.ts -t "a change without flow 2 ignores BASELINE lines"` | passed | 0 | 1457 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"` | passed | 0 | 1030 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "between other names"` | passed | 0 | 979 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"` | passed | 0 | 956 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "longest name wins"` | passed | 0 | 1029 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "no comma names"` | passed | 0 | 939 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"` | passed | 0 | 840 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"` | passed | 0 | 892 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"` | passed | 0 | 907 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed | 0 | 970 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed | 0 | 1075 ms | 1 |
| `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed | 0 | 1142 ms | 1 |
| `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed | 0 | 1003 ms | 1 |
| `npx vitest run tests/outline.test.ts -t "comma name"` | passed | 0 | 883 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts` | passed | 0 | 1117 ms | 84 |
| `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | 0 | 1212 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed | 0 | 1384 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"` | passed | 0 | 1453 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed | 0 | 1160 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed | 0 | 1198 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed | 0 | 1251 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed | 0 | 1323 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed | 0 | 1141 ms | 1 |
| `npx vitest run tests/task-issues.test.ts` | passed | 0 | 17988 ms | 52 |
| `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed | 0 | 1448 ms | 2 |
| `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed | 0 | 1079 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed | 0 | 1034 ms | 4 |
| `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed | 0 | 1010 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed | 0 | 1391 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"` | passed | 0 | 1332 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed | 0 | 1487 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed | 0 | 1164 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed | 0 | 1332 ms | 3 |
| `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed | 0 | 1354 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed | 0 | 1231 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/load.test.ts` | passed | 0 | 2109 ms | 94 |
| `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"` | passed | 0 | 1769 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"` | passed | 0 | 1349 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"` | passed | 0 | 1182 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"` | passed | 0 | 1045 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"` | passed | 0 | 1427 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"` | passed | 0 | 1106 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"` | passed | 0 | 1095 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"` | passed | 0 | 1033 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"` | passed | 0 | 1006 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"` | passed | 0 | 1063 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"` | passed | 0 | 1190 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"` | passed | 0 | 1365 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"` | passed | 0 | 1064 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"` | passed | 0 | 1090 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "report only"` | passed | 0 | 1479 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "verdict rates"` | passed | 0 | 1211 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 1044 ms | 1 |

## Dropped checks

None.

## Failures

None.
