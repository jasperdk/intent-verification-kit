# Spec delta: decision-prompts

## MODIFIED Criteria

### Criterion: A decision is a numbered choice
Serves: A decision is picked from a few options, Nothing is chosen for the person, No ratings
Every decision asked by `approve`, `accept` and `verdict` on an intent-driven change SHALL be offered as a numbered list of two or three choices, each followed by what it leads to, and answered with the number of a choice. No choice SHALL be preselected: an empty answer, a word, or a number outside the list SHALL be explained and asked again, and after three such answers, or when input ends, nothing SHALL be recorded and the command SHALL exit `1`. No prompt SHALL ask for a number on a scale.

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

### Criterion: The intent approval and the terminal check stay
Serves: The intent is always approved by a person, A person's act still needs a terminal
Every intent-driven change SHALL need a recorded approval of its intent before its `intent` gate opens, at every risk. `approve`, `accept` and `verdict` SHALL exit `2` without an interactive terminal before anything is shown or read, and SHALL write nothing when they refuse or when the answers stop before the end.

#### Scenario: No approval, no open gate
- GIVEN intent-driven changes at any risk without an approval, or whose approved files were edited
- WHEN their gates are read and `archive` runs
- THEN the `intent` gate is closed and nothing is archived
- CHECK: `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval|accept: intent closed|without an approval is refused before anything runs|gate"`

#### Scenario: Without a terminal
- GIVEN input that is not an interactive terminal
- WHEN `approve`, `accept` or `verdict` runs, through the function and through the built binary
- THEN each exits `2` and no file changes
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing|without a terminal: exit 2|refuses input that is not a terminal|piped input through the binary"`

### Criterion: Approve all asks about each change
Serves: Every pending approval in one sitting, Each intent is still approved on its own
`openintend approve --all` SHALL list every open change with `flow: 2` whose `intent` gate is closed, skip with a reason each whose intent does not validate, list as skipped with its `openintend approve <change>` command each change without `flow: 2` that has a step to approve and each change whose loop stopped, ask about none of those, ask the name once, then for each change show its ID, risk, purpose, outcome and constraint names and the path to its full text, and offer the numbered choices `1` approve and `2` skip, as *A decision is a numbered choice* requires. After the last answer it SHALL record an approval for each change answered `1`. After three invalid answers to any change, or when input ends, or when a change shown was edited before the approvals are recorded, it SHALL record nothing for any change and exit `1`.

#### Scenario: Two changes, one approved
- GIVEN two open changes with pending intent approvals
- WHEN the person answers `1` to the first and `2` to the second
- THEN only the first has an approval, and the output names both outcomes
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"`

#### Scenario: An earlier-workflow change is left to approve
- GIVEN an open change with `flow: 2` waiting for approval, and a `high` change without `flow: 2` whose archive is waiting for approval
- WHEN the person runs `approve --all`
- THEN only the first is asked about, and the second is listed as skipped with `openintend approve <change>`, its archive approval not recorded
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"`

#### Scenario: No default answer
- GIVEN two open changes with pending approvals, the first answered `1`
- WHEN the person answers the second with an empty line three times
- THEN nothing is recorded for either and it exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"`

#### Scenario: A change edited while asked
- GIVEN two changes answered `1`, one of whose intent is edited before the end
- WHEN the approvals would be recorded
- THEN nothing is recorded, the edited change is named and it exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"`

### Criterion: The tests of accept say accept
Serves: The tests use the words of the decision
The tests of `openintend accept` SHALL be in `tests/commands/accept.test.ts`, with titles that use accept, `accept-with-gaps`, `fix` and `revise-intent` for the second decision of an intent-driven change. `tests/commands/review.test.ts` SHALL hold only tests of the old name `review`. The titles of the tests of that decision in `tests/change/gates.test.ts`, `tests/commands/status.test.ts` and `tests/task-planning.test.ts` SHALL use the same words. `fidelity --review` of the earlier workflow keeps its word.

#### Scenario: Where the tests are
- GIVEN the test files of this repository
- WHEN the titles of the tests of the second decision are read
- THEN they are in `tests/commands/accept.test.ts` and use the new words, `tests/commands/review.test.ts` holds only tests of the old name, and no title of the second decision in the other three files says review, `accept-deviation`, `correct` or `reopen`
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"`

### Criterion: An acceptance is asked only when a row is unchecked
Serves: A person is asked only when there is a real choice
At `high` effective risk the `accept` gate of an intent-driven change SHALL be open without an acceptance, with the note `not asked: every row is checked`, when its intent gate is open, no row of its merged intent and spec is `unchecked` and its latest acceptance did not answer `fix`. It SHALL be closed until a person accepts when a row is `unchecked` or the latest acceptance answered `fix`. Below `high` it SHALL be open as before. `accept` SHALL refuse with exit `1` and `<id>: no acceptance is asked: every row is checked` when no acceptance is asked, and SHALL write nothing.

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
`status <change>` of an intent-driven change at `high` effective risk SHALL print an `Accept:` line saying whether a person will be asked and why, and SHALL name `openintend accept <id>` as the next step only while the `accept` gate is closed. The approval prompt at `high` SHALL say that the person is asked once more only if the agent leaves something unchecked.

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
