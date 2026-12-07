# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: The tests of accept say accept
Serves: The tests use the words of the decision
The tests of `openintend accept` SHALL be in `tests/commands/accept.test.ts`, with titles that use accept, `accept-with-gaps`, `fix` and `revise-intent` for the second decision of an intent-first change. `tests/commands/review.test.ts` SHALL hold only tests of the old name `review`. The titles of the tests of that decision in `tests/change/gates.test.ts`, `tests/commands/status.test.ts` and `tests/task-planning.test.ts` SHALL use the same words. `fidelity --review` of the earlier workflow keeps its word.

#### Scenario: Where the tests are
- GIVEN the test files of this repository
- WHEN the titles of the tests of the second decision are read
- THEN they are in `tests/commands/accept.test.ts` and use the new words, `tests/commands/review.test.ts` holds only tests of the old name, and no title of the second decision in the other three files says review, `accept-deviation`, `correct` or `reopen`
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"`

### Criterion: An acceptance is asked only when a row is unchecked
Serves: A person is asked only when there is a real choice
At `high` effective risk the `accept` gate of an intent-first change SHALL be open without an acceptance, with the note `not asked: every row is checked`, when its intent gate is open, no row of its merged intent and spec is `unchecked` and its latest acceptance did not answer `fix`. It SHALL be closed until a person accepts when a row is `unchecked` or the latest acceptance answered `fix`. Below `high` it SHALL be open as before. `accept` SHALL refuse with exit `1` and `<id>: no acceptance is asked: every row is checked` when no acceptance is asked, and SHALL write nothing.

#### Scenario: Every row checked at high risk
- GIVEN a high-risk change with an approved intent whose spec gives every outcome and constraint a check
- WHEN its gates are read, before and after a passing verify run
- THEN the `accept` gate is open with the note `not asked: every row is checked` and, after the run, so is the `archive` gate
- CHECK: `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked|archive: open at high risk without an acceptance when every row is checked"`

#### Scenario: A row left unchecked at high risk
- GIVEN a high-risk change with an approved intent whose spec declares a constraint `CHECK: none`, or that has no spec yet
- WHEN its gates are read
- THEN the `accept` gate is closed with `no acceptance`, also for a lower-risk change on a capability stored `high`
- CHECK: `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked|accept: asked at high risk before there is a spec|accept: a low change on a capability stored high asks for it when a row is unchecked"`

#### Scenario: Accept refuses when nothing is asked
- GIVEN a verified high-risk change in which every row is checked
- WHEN a person runs `accept`, or a decision is recorded through the internal function
- THEN it exits `1` with `no acceptance is asked: every row is checked`, shows no prompt and writes nothing
- CHECK: `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written|recordDecision refuses a verified high change in which every row is checked"`

#### Scenario: After a fix a person is asked again
- GIVEN a high-risk change whose latest acceptance answered `fix`, fixed so that every row is checked and verified again
- WHEN its gates are read and the person runs `accept`
- THEN the `accept` gate is closed with `answered fix` until the person accepts, and `accept` is then offered and recorded
- CHECK: `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works|recordDecision: after a fix, an acceptance is asked again even when every row is checked|accept: closed after fix, also when every row is checked"`

#### Scenario: A revise-intent is answered by the new approval
- GIVEN a high-risk change answered `revise-intent` and approved again
- WHEN its gates are read
- THEN the `accept` gate is open when every row is checked and closed when one is unchecked
- CHECK: `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked|accept: an acceptance that went stale is not needed when every row is checked"`

#### Scenario: Generated sequences agree with the rule
- GIVEN generated sequences of edits, checks given and taken away, approvals, verify runs, decisions and archives, at every risk
- WHEN the gates and the exit of `archive` are compared with a reference model written from the README after every step
- THEN they agree, and the sequences reach an `accept` gate that is open at high risk with nobody asked
- CHECK: `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts`

### Criterion: Status and approve say whether an acceptance will be asked
Serves: A person is asked only when there is a real choice
`status <change>` of an intent-first change at `high` effective risk SHALL print an `Accept:` line saying whether a person will be asked and why, and SHALL name `openintend accept <id>` as the next step only while the `accept` gate is closed. The approval prompt at `high` SHALL say that the person is asked once more only if the agent leaves something unchecked.

#### Scenario: Status at high risk
- GIVEN high-risk changes without a spec, with an unchecked row, and with every row checked and verified
- WHEN `status` runs
- THEN the `Accept:` line reads `asked only if the spec leaves a row unchecked`, `asked: 1 row(s) not shown by any check` and `not asked: every row is checked`, the last one's next step is `archive`, and a standard change has no such line
- CHECK: `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so|flow 2, high: status says whether an acceptance will be asked|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"`

#### Scenario: The approval prompt says what follows
- GIVEN changes at `low`, `standard` and `high` effective risk
- WHEN the approval prompt is shown
- THEN below `high` it says the person is not asked again, and at `high` that they are asked once more only if the agent leaves something unchecked
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next|a low change on a high capability shows the effective risk and the high sentence"`

### Criterion: An archive nobody accepted is recorded as not accepted
Serves: The record shows whether a person decided
`archive` of a high-risk change in which no acceptance was asked SHALL succeed without one and SHALL write `"review":null` in its ledger line, as for a standard-risk change. The archived `change.yaml` SHALL hold no acceptance entry and the archive folder no `reviews/` folder. The ledger line SHALL hold an acceptance, under its key `review`, only when a person's answer opened the `accept` gate.

#### Scenario: Archived with nobody asked
- GIVEN a high-risk change with an approved intent in which every row is checked
- WHEN it is archived
- THEN it exits `0`, the ledger line has `risk: high` and `review: null`, nobody is named as accepting, and the archived change has no acceptance entry and no `reviews/` folder
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"`

#### Scenario: Archived after an acceptance
- GIVEN a high-risk change with an unchecked row, accepted by a person
- WHEN it is archived
- THEN the ledger line holds that answer and the number of acceptances
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review|a standard change on a capability stored high is a high change"`

## REMOVED Criteria

### Criterion: A review is asked only when a row is unchecked
Renamed to "An acceptance is asked only when a row is unchecked": the second decision is `accept`, and its checks name the renamed tests.

### Criterion: Status and approve say whether a review will be asked
Renamed to "Status and approve say whether an acceptance will be asked", with the `Accept:` line and the renamed tests.

### Criterion: An unreviewed archive is recorded as not reviewed
Renamed to "An archive nobody accepted is recorded as not accepted". The ledger key `review` is unchanged.

## MODIFIED Criteria

### Criterion: Each prompt shows a summary of what is decided
Serves: The summary is in the prompt, The decision is tied to what was shown
Before it asks anything, `approve` SHALL show for every capability whose intent the change holds: whether it is new or changes the canonical intent, the first paragraph of its Intent element, every outcome and constraint with its statement (marked `[new]` or `[changed]` against a canonical intent), what the change removes, and the path to the full text. `accept` SHALL show the verify run, the counts, every `unchecked` row with the reason the spec gives, the assumptions the change adds or modifies and the path to `fidelity.md`. `verdict` SHALL show the ledger facts, the outcomes in the archived change's folder and the path to it. Each summary SHALL be built from the merged files the decision is bound to, and a decision SHALL be refused when what was shown changed before it was recorded.

#### Scenario: The approval summary
- GIVEN a change with a new capability, a change that modifies a canonical intent, and a change that holds a delta
- WHEN the approval prompt is shown
- THEN it holds the purpose, each outcome and constraint with its statement, the `[new]` and `[changed]` marks, the removed items and the path, before the name is asked
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full|a change to a canonical intent marks what is new and changed and names what is removed|a delta is summarised as the intent it results in|approve lists change.yaml and the intent files"`

#### Scenario: The acceptance summary
- GIVEN a verified high-risk change with an unchecked constraint and an assumption
- WHEN the acceptance prompt is shown
- THEN it holds the run, the counts, the unchecked row with the spec's reason, the assumption with its statement and the path to `fidelity.md`
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"`

#### Scenario: The verdict summary
- GIVEN an archived change whose archive folder holds its intent, as a complete file, as a delta or in the earlier format
- WHEN the verdict prompt is shown
- THEN it holds the ledger facts, each outcome (or criterion) with its statement and the path to the archived intents
- CHECK: `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change|an archived change whose folder holds a delta|a v 2 archived change can be given a verdict"`

#### Scenario: What was shown changed
- GIVEN a person being asked by `approve`, `accept` or `verdict`
- WHEN the intent, the canonical intent, the risk, the spec, the verify runs, `fidelity.md`, the ledger entry or the archived intent changes before the answer is recorded
- THEN nothing is recorded and the command exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved|raised during confirmation is not approved|while the person was asked: refused"`

### Criterion: A decision is a numbered choice
Serves: A decision is picked from a few options, Nothing is chosen for the person, No ratings
Every decision asked by `approve`, `accept` and `verdict` on an intent-first change SHALL be offered as a numbered list of two or three choices, each followed by what it leads to, and answered with the number of a choice. No choice SHALL be preselected: an empty answer, a word, or a number outside the list SHALL be explained and asked again, and after three such answers, or when input ends, nothing SHALL be recorded and the command SHALL exit `1`. No prompt SHALL ask for a number on a scale.

#### Scenario: The choices of approve
- GIVEN an unapproved change
- WHEN the approval prompt is answered `1`, `2`, with words, with empty lines, with numbers outside the list, or not at all
- THEN `1` records the approval, `2` records nothing with `not approved`, and every other answer records nothing; the prompt has no `[y/N]` question
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files|flow 2: choice 2 records nothing|flow 2: nothing is preselected|flow 2: an invalid choice is explained and asked again"`

#### Scenario: The choices of accept
- GIVEN a verified high-risk change with an unchecked row
- WHEN the acceptance prompt is shown and answered
- THEN it offers `accept-with-gaps`, `fix` and `revise-intent` as `1` to `3`, each with what it leads to and no rating; an answer typed as a word, an empty answer or a number outside the list records nothing
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed|a decision typed as a word, an empty answer or a number outside the list records nothing|an invalid choice is asked again and explained"`

#### Scenario: The choices of verdict
- GIVEN an archived change
- WHEN `verdict` runs without a verdict argument, and with one
- THEN without it `met`, `partly` and `missed` are offered as `1` to `3`; with it the person confirms with `1` or declines with `2`; no answer, a word or a number outside the list writes nothing; no rating is asked
- CHECK: `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices|no choice, a word, or a number outside the list: nothing is written|a verdict named on the command line is confirmed with a numbered choice"`

#### Scenario: The helpers take only a number of the list
- GIVEN a list of choices and a list of offered reasons
- WHEN they are answered with numbers, words, empty lines and numbers outside the list
- THEN only numbers of the list are taken, and three invalid answers or the end of input give nothing
- CHECK: `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list|askReasons takes nothing by default"`

### Criterion: Reasons are offered from the files
Serves: "A reason is picked, not composed", "Offered reasons come from the files, not from an agent"
Where a reason or note is kept, `accept` and `verdict` SHALL offer numbered reasons the tool words itself from the intent, the spec and the archived intent: the unchecked rows, the assumptions and the outcomes and constraints the change adds or modifies for an acceptance; the outcomes for a verdict. The person SHALL pick one or more by number, and `Write my own` SHALL be the last entry. Text taken from a file SHALL appear only as a quoted name or reason inside a sentence the tool words. `met` and the answer `accept` SHALL ask for no reason.

#### Scenario: Reasons of an acceptance
- GIVEN a verified high-risk change with an unchecked constraint and an assumption
- WHEN the person picks `accept-with-gaps`, `fix` or `revise-intent`
- THEN the offered reasons name the unchecked row with the spec's reason, the row and the assumption, or the outcomes and constraints of the intent; picking numbers records them, and writing one stays possible
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words|reasons are offered from the spec and picked by number; several are joined|writing a reason stays possible, alone or with picked ones|revise-intent offers the outcomes and constraints of the intent as reasons|no reason picked: nothing is recorded"`

#### Scenario: Reasons of a verdict
- GIVEN an archived change with an outcome
- WHEN the person picks `partly` or `missed`, or `met`
- THEN the outcome is offered as `Fell short`, picked reasons and a written one become the note, and `met` asks for none
- CHECK: `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note|the verdict is picked from three numbered choices|without an archive folder the verdict can still be given"`

#### Scenario: The wording is the tool's
- GIVEN a spec whose `CHECK: none` reason reads like a reason a person might give
- WHEN the acceptance prompt offers reasons
- THEN that text appears only quoted inside the tool's sentence, in the prompt and in the record
- CHECK: `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool|askReasons joins the picked reasons in list order, with a written one last"`

### Criterion: The record holds words in the unchanged formats
Serves: The record still reads in words, The formats of the records are unchanged
An acceptance entry under `reviews:` in `change.yaml` SHALL keep its keys, with `decision` holding the answer's name and `reason` the text of the reasons picked and written, joined with `; `. A verdict line SHALL keep its keys, with `verdict` holding the verdict's name and `note` the text. No number of a choice SHALL be recorded. Entries and ledger lines written before this capability SHALL read as before, and an accepting answer already recorded on an open change SHALL keep its `accept` gate open while the files it was given on are unchanged.

#### Scenario: The acceptance entry
- GIVEN an acceptance recorded by picking numbers
- WHEN `change.yaml` is read
- THEN the entry has exactly `seq`, `n`, `by`, `at`, `decision`, `reason`, `intent`, `spec` and `run`, with the answer and the reasons in words
- CHECK: `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words|recordDecision stores the hashes and the run"`

#### Scenario: The verdict line
- GIVEN verdicts recorded by picking numbers
- WHEN the ledger is read, as a file and through `openintend ledger`'s summary
- THEN each line is `{"v":3,"type":"verdict","id","date","verdict","note"}` with the verdict and the note in words, and the summary shows them
- CHECK: `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices|partly and missed offer the outcomes as reasons; the picked text is the note|the prompt shows the current verdict, and a later verdict is appended and wins"`

#### Scenario: Earlier records
- GIVEN acceptance entries and ledger lines in the formats used before, and an open high-risk change with a recorded accepting answer
- WHEN they are loaded, listed and their gates read
- THEN they read as before and the accepting answer opens the `accept` gate
- CHECK: `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions|accept: open after accept and after accept-with-gaps|a decision stays current after another verify run|ledger|v 3|v 2"`

### Criterion: Failed checks stop the archive whatever was answered
Serves: Failed checks are never a person's choice
A change whose checks do not all pass SHALL NOT be archived, at any risk, whether or not an acceptance was asked or recorded. `accept` SHALL refuse a change whose latest verify run failed, also when every row is checked.

#### Scenario: Checks fail when archive runs them
- GIVEN high-risk changes, one with every row checked and one with an accepted unchecked row, whose checks fail when `archive` runs them
- WHEN `archive` runs
- THEN it exits `1`, the change stays open and the ledger is unchanged
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"`

#### Scenario: Accept after a failed run
- GIVEN high-risk changes whose latest verify run failed
- WHEN `accept` runs
- THEN it exits `1` with `the last verify run failed` and records nothing
- CHECK: `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked|archive: last verify run failed, judged by the latest run"`

### Criterion: The intent approval and the terminal check stay
Serves: The intent is always approved by a person, A person's act still needs a terminal
Every intent-first change SHALL need a recorded approval of its intent before its `intent` gate opens, at every risk. `approve`, `accept` and `verdict` SHALL exit `2` without an interactive terminal before anything is shown or read, and SHALL write nothing when they refuse or when the answers stop before the end.

#### Scenario: No approval, no open gate
- GIVEN intent-first changes at any risk without an approval, or whose approved files were edited
- WHEN their gates are read and `archive` runs
- THEN the `intent` gate is closed and nothing is archived
- CHECK: `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval|accept: intent closed|without an approval is refused before anything runs|gate"`

#### Scenario: Without a terminal
- GIVEN input that is not an interactive terminal
- WHEN `approve`, `accept` or `verdict` runs, through the function and through the built binary
- THEN each exits `2` and no file changes
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing|without a terminal: exit 2|refuses input that is not a terminal|piped input through the binary"`

### Criterion: The documentation states the rule and the prompts
Serves: A person is asked only when there is a real choice, The summary is in the prompt
`README.md` SHALL state when an acceptance is asked and describe the three prompts; the walkthrough's README SHALL be replayable with the prompts as they are; the invariant list SHALL quote sentences the README holds.

#### Scenario: The walkthrough and the invariant list follow the README
- GIVEN the README, the walkthrough and the invariant list
- WHEN the walkthrough is replayed and the invariant list is checked against the README
- THEN the replay passes with numbered answers and every quoted sentence is in the README
- CHECK: `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts`

## ADDED Constraint Checks

### Constraint: Every check still tests something
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test|a title selection is read alternative by alternative|a test made from a table is named by its title"`

## REMOVED Assumptions

### Assumption: Correct keeps a person in the loop
Renamed to "Fix keeps a person in the loop", in the words of the answers.

### Assumption: A reopen is answered by the approval
Renamed to "A revise-intent is answered by the approval", in the words of the answers.

### Assumption: Correct offers the outcomes too
Renamed to "Fix offers the outcomes too", in the words of the answers.

## ADDED Assumptions

### Assumption: Fix keeps a person in the loop
The intent says an acceptance is asked only when a row is unchecked. After an acceptance that answered `fix`, an acceptance is asked again even when every row is then checked: a person found the result wrong although its checks passed, so the checks alone cannot say it is right now.

### Assumption: A revise-intent is answered by the approval
After an acceptance that answered `revise-intent`, the new approval of the revised intent is the person's answer. No further acceptance is asked unless a row is unchecked.

### Assumption: Fix offers the outcomes too
For `fix` the offered reasons also name each outcome the change adds or modifies, so that a reason can be picked when no row is unchecked and there is no assumption.

## MODIFIED Assumptions

### Assumption: Status adds a line
"`status` says which it will be" is met by an `Accept:` line in the human output at `high` effective risk; the `--json` output keeps its keys and carries the same in the `accept` gate's note.
