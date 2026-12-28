# Spec: decision-prompts

## Criteria

### Criterion: Each prompt shows a summary of what is decided
Serves: The summary is in the prompt, The decision is tied to what was shown
Before it asks anything, `approve` SHALL show for every capability whose intent the change holds: whether it is new or changes the canonical intent, and the path to the full text; for a new one the first paragraph of its Intent element and every outcome and constraint with its statement; for an existing one, with `approve <change>`, what the change adds, alters and removes. `accept` SHALL show the verify run, the counts, every `unchecked` row with the reason the spec gives, the assumptions the change adds or modifies and the path to `fidelity.md`. `verdict` SHALL show the ledger facts, the outcomes in the archived change's folder and the path to it. Each summary SHALL be built from the merged files the decision is bound to, and a decision SHALL be refused when what was shown changed before it was recorded.

#### Scenario: The approval summary
- GIVEN a change with a new capability, a change that modifies a canonical intent, and a change that holds a delta
- WHEN the approval prompt is shown
- THEN before the name is asked it holds the path, for the new capability the purpose and each outcome and constraint with its statement, and for an existing one the new, changed and removed items with their marks and not the unchanged ones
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

### Criterion: The documentation states the rule and the prompts
Serves: A person is asked only when there is a real choice, The summary is in the prompt
The documentation (`README.md` and the pages under `docs/`) SHALL state when an acceptance is asked and describe the three prompts; the walkthrough's README SHALL be replayable with the prompts as they are; the invariant list SHALL quote sentences the documentation holds.

#### Scenario: The walkthrough and the invariant list follow the README
- GIVEN the documentation, the walkthrough and the invariant list
- WHEN the walkthrough is replayed and the invariant list is checked against the documentation
- THEN the replay passes with numbered answers and every quoted sentence is in the README or a page under `docs/`
- CHECK: `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts`

### Criterion: Approve all asks about each change
Serves: Every pending approval in one sitting, Each intent is still approved on its own
`ivk approve --all` SHALL list every open change with `flow: 2` whose `intent` gate is closed, skip with a reason each whose intent does not validate, list as skipped with its `ivk approve <change>` command each change whose loop stopped, list as skipped with the message of the removed workflow each change without `flow: 2`, ask about none of those, ask the name once, then for each change show its ID, risk, purpose, outcome and constraint names and the path to its full text, and offer the numbered choices `1` approve and `2` skip, as *A decision is a numbered choice* requires. After the last answer it SHALL record an approval for each change answered `1`. After three invalid answers to any change, or when input ends, or when a change shown was edited before the approvals are recorded, it SHALL record nothing for any change and exit `1`.

#### Scenario: Two changes, one approved
- GIVEN two open changes with pending intent approvals
- WHEN the person answers `1` to the first and `2` to the second
- THEN only the first has an approval, and the output names both outcomes
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"`

#### Scenario: An old change is skipped with the message
- GIVEN an open change with `flow: 2` waiting for approval, and an open change without `flow: 2`
- WHEN the person runs `approve --all`
- THEN only the first is asked about, and the second is listed as skipped with the message that the earlier workflow is removed and how to go on, and nothing is recorded for it
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"`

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

### Criterion: Only a person at a terminal decides
Serves: Agents still never record a decision
`approve --all` SHALL exit `2` and write nothing without an interactive terminal. The Claude Code hook SHALL refuse `openintend approve --all`, and the CI guard SHALL treat approvals and reviews it records as it treats any other.

#### Scenario: Piped input
- GIVEN an open change with a pending approval
- WHEN `approve --all` runs with piped input, through the built binary
- THEN it exits `2` and no `change.yaml` is changed
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"`

#### Scenario: The hook refuses it
- GIVEN the Claude Code hook
- WHEN a shell command runs `openintend approve --all`
- THEN it is refused under Rule 1
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"`

### Criterion: An owner step opens its own pull request
Serves: An owner step opens its own pull request, Only what the step wrote is committed, The checkout is left as it was once the pull request is open
After `approve`, `approve --all`, `accept` or `verdict` records a decision in a git repository with a remote `origin` and a logged-in `gh`, the command SHALL fetch `origin`, create the branch `owner-step/<change>-<step>` (`owner-step/approve-all` for `--all`, with `-2`, `-3` … added when the name exists) from the tip of the default branch named by `origin/HEAD`, commit on it the step's record laid onto the tip's version of each file the step writes, and, for an approval of an intent-driven change whose folder is absent from the tip, that change's approved files as they were shown, and nothing else, with the subject `change: <step> <change>` (`change: approve <n> intents` for `--all`, the changes listed in the body), push it, open a pull request against the default branch with the label `owner-step`, and print the pull request's link. Once it is open, each file the step wrote in the checkout that still holds exactly what the step wrote SHALL be put back as it was before the step (the files of a change new to the default branch that git does not track SHALL be removed instead, as the criterion on publishing such a change says), and each file it created removed; a file changed since SHALL be left as it is and named with the command that restores it; the owner's current branch, `HEAD`, index and every other file SHALL be as before. `approve --all` SHALL make one commit and one pull request for every approval it recorded, and none when it recorded none. No command SHALL merge the pull request.

#### Scenario: An approval is published
- GIVEN a change waiting for approval in a clone of a bare repository, and a `gh` stub on `PATH` that records its arguments
- WHEN the person approves it
- THEN the bare repository has a branch `owner-step/<change>-intent` whose one commit on top of the default branch changes only `change.yaml`, `gh pr create` was called with the default branch as base and the label `owner-step`, the link is printed, and the clone's branch, `HEAD`, index and `change.yaml` are as before the approval
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`

#### Scenario: A file edited before the restore is kept
- GIVEN an approval being published, and `change.yaml` in the clone edited again after the step wrote it and before the pull request opened
- WHEN the pull request is open
- THEN that `change.yaml` is left as it is, the output names it with the command that restores it, and no other file is touched
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"`

#### Scenario: Every owner step publishes
- GIVEN the same set-up for an acceptance (`accept`) and a verdict
- WHEN each records its decision
- THEN each opens a pull request whose commit holds only that step's record: in `change.yaml` and the acceptance's files under `reviews/`, in the ledger for the verdict
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"`
- BASELINE: an acceptance and a verdict have been published this way since `owner-step-pr`; only the removed review left the check

#### Scenario: Approve all is one pull request
- GIVEN three changes waiting for approval, answered `1`, `2` and `1`
- WHEN the approvals are recorded
- THEN one branch `owner-step/approve-all` holds one commit with the two `change.yaml` files answered `1`, and one pull request is opened
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"`

#### Scenario: Unrelated changes stay put
- GIVEN a checkout with an unrelated file edited, another staged, and a branch other than the default checked out
- WHEN an approval is published
- THEN the commit holds only `change.yaml`, and the edited file, the staged file and the checked-out branch are as before
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"`

### Criterion: The record is laid onto the default branch's files
Serves: Only what the step wrote is committed
The commit SHALL hold the tip's version of each file the step writes with only the step's record added: the approval, acceptance or review entry, numbered after the tip's last entry, in `change.yaml`, and the verdict line at the end of the ledger. Other content of the owner's copy of those files SHALL NOT be committed. When a file the decision was made on differs between the checkout and the tip, is on one of them only, or a file the step creates already exists on the tip, the command SHALL record the decision, create no branch or commit, push nothing, name each such file and print the commands that would publish it. For `approve --all` one such file SHALL stop the publishing of every approval of the run. The files of an approved intent-driven change whose folder has no file on the tip SHALL NOT count as differing: that change's `change.yaml`, with the approval, and each `intent.md` and `delta.md` of a capability under its `intents/` (the files the approval hashes) SHALL be committed as they were shown, and a change of which some file is on the tip SHALL be compared file by file as before. When publishing is on and `gh` lists an open pull request labelled `owner-step` that changes a file the step would write, the step SHALL, before asking anything, name that pull request, say to merge it first and run the step again, record nothing and exit `1`; `approve --all` SHALL instead list that change as skipped with the same reason.

#### Scenario: A checkout that is behind
- GIVEN a clone whose default branch has since gained a commit that adds an approval of a different step to the change's `change.yaml` and a line to the ledger
- WHEN the person approves the change in the clone, and gives a verdict on an archived change
- THEN each pull request's commit holds the tip's file with only the new entry or line added, the tip's other content kept
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"`

#### Scenario: A second decision before the first is merged
- GIVEN an approval of a change already published in an open pull request labelled `owner-step`, its `change.yaml` restored in the clone, and a `gh` stub that lists that pull request with its files
- WHEN the person runs `accept` on the same change, and `approve --all` with that change and another waiting
- THEN `accept` asks nothing, records nothing, names the open pull request, says to merge it first and run the step again, and exits `1`; `approve --all` lists the change as skipped with that reason and asks about the other
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"`

#### Scenario: The intent differs from the default branch
- GIVEN a clone whose default branch has since gained a commit that edits the change's intent
- WHEN the person approves the change in the clone
- THEN the approval is written to the clone's `change.yaml`, no branch is pushed, `gh` is not called, and the output names the intent file
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"`

### Criterion: Only the owner's run publishes and labels
Serves: Agents still never record a decision, The owner-step label still means the owner did it
No command or option SHALL commit, push or open a pull request except at the end of a run that recorded a person's decision at an interactive terminal; without a terminal the owner steps SHALL exit `2` and run no git or `gh` command. A pull request a command labels `owner-step` SHALL hold only the files the person's answer wrote and, for an intent-driven change new to the default branch, that change's `change.yaml` and the files under its `intents/` that the answer approved. The Claude Code hook SHALL refuse a shell command that adds the label `owner-step`.

#### Scenario: Piped input publishes nothing
- GIVEN a change waiting for approval in a clone with a remote and a `gh` stub
- WHEN `approve` runs with piped input through the built binary
- THEN it exits `2`, no branch is pushed and `gh` is not called
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"`

#### Scenario: The hook refuses the label
- GIVEN the Claude Code hook
- WHEN a shell command runs `gh pr create --label owner-step` or `gh pr edit --add-label owner-step`
- THEN it is refused, naming Rule 1
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"`

#### Scenario: A new change's pull request holds only what was approved
- GIVEN a change new to the default branch with a `specs/` file and a `design.md` beside its intent
- WHEN the person approves it with publishing on
- THEN the pull request labelled `owner-step` adds only `change.yaml`, with the approval, and the intent file
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"`

### Criterion: The tests of accept say accept
Serves: The tests use the words of the decision
The tests of `ivk accept` SHALL be in `tests/commands/accept.test.ts`, with titles that use accept, `accept-with-gaps`, `fix` and `revise-intent` for the second decision of an intent-driven change. No test file SHALL be left for the old name `review`, which is no command any more. The titles of the tests of that decision in `tests/change/gates.test.ts`, `tests/commands/status.test.ts` and `tests/task-planning.test.ts` SHALL use the same words.

#### Scenario: Where the tests are
- GIVEN the test files of this repository
- WHEN the titles of the tests of the second decision are read
- THEN they are the tests of the command accept and use the new words, the old name has no tests, and no title of the second decision elsewhere says review, `accept-deviation`, `correct` or `reopen`
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"`
- BASELINE: it is about the test files alone: the file of the old name is deleted with this spec, before any product code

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

### Criterion: The approval summary is set out in numbered sections
Serves: The approval summary reads as sections, Only the layout changes
For each capability `approve` SHALL show the headings of the parts it shows, such as `Purpose`, `Outcomes` and `Constraints`, on lines of their own, each followed by its text indented beneath it; each outcome and constraint shown SHALL be numbered from 1 within its section, with its name and its `[new]`, `[changed]` or `[removed]` mark on the numbered line and its text on the lines after it; items SHALL be separated by a blank line; the `Full text:` paths SHALL follow the sections. `approve --all` SHALL show the purpose under its heading and the names of the outcomes and constraints numbered under theirs. Joining the wrapped lines of every statement or sentence shown SHALL give the text of the file, word for word, in the same order.

#### Scenario: A new capability
- GIVEN a change whose intent is a new capability with two outcomes and one constraint
- WHEN the approval prompt is shown
- THEN it holds the three headings, the items numbered 1 and 2 under Outcomes and 1 under Constraints, each name on its own line followed by its statement, a blank line between items and the path last
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"`

#### Scenario: A delta to a canonical intent
- GIVEN a change that holds a delta adding, modifying and removing items of a canonical intent
- WHEN the approval prompt is shown
- THEN the `[new]`, `[changed]` and `[removed]` marks stand on the numbered lines
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "marks stand on the numbered lines"`

#### Scenario: Nothing but layout is added
- GIVEN every outcome and constraint statement of this repository's canonical intents, and a long statement in an approval prompt
- WHEN each is wrapped at 40, 60 and 80 columns and the indentation and line breaks are removed
- THEN the words are those of the statement, in the same order
- CHECK: `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes|readable-approve: a new capability is shown in numbered sections"`

#### Scenario: Approve all
- GIVEN two changes waiting for approval
- WHEN `approve --all` shows them
- THEN each shows its purpose under a heading and its outcome and constraint names numbered
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"`

### Criterion: Prompt text is wrapped to a bounded width
Serves: Long text is wrapped to the terminal, Only the layout changes
The text `approve`, `approve --all`, `accept` and `verdict` take from the files SHALL be wrapped at spaces so that no line is wider than the width: the terminal's columns, at most 80 and at least 40, or 80 when standard output is not a terminal. A word longer than the width SHALL stand on a line of its own, unbroken, and a code span in backticks that fits on one line SHALL not be split. `README.md` SHALL show the prompts in this layout.

#### Scenario: Widths
- GIVEN a statement of 300 characters
- WHEN it is wrapped for a terminal of 120, 60 and 20 columns, and for output that is not a terminal
- THEN no line is wider than 80, 60, 40 and 80 columns, and the words are those of the statement in order
- CHECK: `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths|readable-approve: a terminal reports its width"`

#### Scenario: Long words and code spans
- GIVEN a statement holding a path longer than the width and a code span with spaces
- WHEN it is wrapped
- THEN the path stands unbroken on its own line and the code span is on one line
- CHECK: `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"`

#### Scenario: Every decision prompt wraps
- GIVEN an intent, an unchecked row, an assumption and an archived outcome each with a statement longer than 80 characters
- WHEN `approve`, `accept` and `verdict` show them without a terminal on standard output, and on terminals of other widths
- THEN no line of the prompt above the name and the choices is wider than the width, except a line holding one word
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"`

#### Scenario: The README shows the prompts as they are
- GIVEN the `approve` and `approve --all` examples in `README.md`
- WHEN the same change is asked about by `approve` and `approve --all`
- THEN the README holds the prompts they show, line for line
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"`

### Criterion: A resize is not an edit
Serves: A resize does not void a decision, an edit still does
Every decision prompt (`approve`, `approve --all`, `accept`, `verdict`) that binds its decision by comparing what it showed with what it would show now SHALL make that comparison at the width it showed it, and one that binds it by hashes of the files SHALL not include the width in them. A change in the terminal's width between showing the prompt and recording the decision SHALL not refuse it, and an edit to a shown file SHALL still refuse it.

#### Scenario: The terminal is resized while the person answers
- GIVEN an `approve` prompt, an `approve --all` run over two changes, an `accept` prompt and a `verdict` prompt, each shown at 100 columns
- WHEN the terminal reports 50 columns before the decision is recorded
- THEN each decision is recorded
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"`

#### Scenario: An edit is still refused
- GIVEN an `approve` prompt, an `approve --all` run, an `accept` prompt and a `verdict` prompt being answered
- WHEN a file shown in it (the intent, the spec or `fidelity.md`, or the ledger entry or archived intent) is edited before the decision is recorded
- THEN nothing is recorded and the command exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved|while the person was asked: refused|readable-approve: an edit is still refused"`

### Criterion: A change new to the default branch is published with its approval
Serves: Approving a change that is new to the default branch publishes it, Nothing new is asked
When `approve` or `approve --all` records the approval of an intent-driven change whose folder is absent from the tip of the default branch, and publishing is on, the command SHALL commit on the owner-step branch the change's `change.yaml` with the approval and each `intent.md` and `delta.md` of a capability under its `intents/` (the files the approval hashes), as they were shown, and nothing else, and SHALL open the pull request with the label `owner-step` and a body that says it opens the change and approves it. Any other file in the change's folder SHALL stay in the checkout and be named in the output. Once the pull request is open, each published file that git does not track in the checkout and that still holds what was published SHALL be removed from the checkout, so that the merge can be pulled, and named; one changed since SHALL be left and named with the command that removes it. The prompt, its choices, the recorded approval and the exit code SHALL be those of an approval of a change that is on the default branch.

#### Scenario: A new change is approved
- GIVEN a clone whose default branch does not hold the change's folder, and the change with `change.yaml` and one intent in the checkout
- WHEN the intent is approved with publishing on
- THEN the bare repository has a branch `owner-step/<change>-intent` whose one commit on top of the default branch adds exactly `change.yaml`, holding the approval, and the intent file, `gh pr create` was called with the label `owner-step` and a body that says the change is opened, and the link is printed
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"`

#### Scenario: Other files of the folder stay behind
- GIVEN the same change with a `specs/` file and a `design.md` in its folder
- WHEN the intent is approved with publishing on
- THEN the commit holds neither file, both are still in the checkout, and the output names them as not published
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"`

#### Scenario: Files under intents/ the approval does not hash stay behind
- GIVEN a new change whose `intents/` also holds a `notes.md` and a `capability.yaml` beside the intent, and a script at its top
- WHEN the intent is approved with publishing on, and once with `--no-pr`
- THEN the commit holds only `change.yaml` and the intent file, the other three files stay in the checkout and are named as not published, and the printed `git add` names only `change.yaml` and the intent file
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"`

#### Scenario: The merge can be pulled
- GIVEN a new change approved with publishing on, its files untracked in the checkout
- WHEN the pull request's branch is merged into the checkout
- THEN the merge goes through without a file removed by hand, the checkout then holds the approval, and the files the approval does not cover are still there; a published file edited after the step is left and named with the `rm` command that removes it
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"`

#### Scenario: Approve all with a new change and a known one
- GIVEN one change that is on the default branch and one that is not, both waiting for approval
- WHEN `approve --all` records both
- THEN one branch `owner-step/approve-all` holds one commit that adds the new change's approved files and changes only `change.yaml` of the other
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"`

#### Scenario: Nothing new is asked
- GIVEN the same intent once in a change that is on the default branch and once in one that is not
- WHEN each is approved with the same answers
- THEN the prompts are the same line for line, the recorded approvals differ only in time and digest base, and both exit `0`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"`

### Criterion: A change on the default branch is published as before
Serves: A change that is on the default branch is published as before
When any file of the change's folder is on the tip of the default branch, every owner step SHALL commit, refuse and print exactly what it did before this change: a change wholly on the tip gets a commit that changes only the files the step wrote, and a change of which only some approved files are on the tip, or whose approved file differs there, gets no branch and no commit, with the file named and the commands printed.

#### Scenario: A change wholly on the default branch
- GIVEN a change whose `change.yaml` and intent are on the default branch as in the checkout
- WHEN the intent is approved with publishing on
- THEN the one commit on the owner-step branch changes only `change.yaml`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"`

#### Scenario: A change partly on the default branch
- GIVEN a change whose `change.yaml` is on the default branch and whose intent file is not
- WHEN the intent is approved with publishing on
- THEN the approval is recorded, no branch or commit is made, nothing is pushed, the intent file is named and the commands are printed
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"`

### Criterion: Printed commands commit only the named files
Serves: Printed commands commit only the files they name
The commands an owner step prints in place of publishing SHALL, run as printed, give one commit that holds the files they name and no other file, whatever is staged in the checkout. For an intent-driven change whose folder is absent from the tip of the default branch, the printed commands SHALL name `change.yaml` and each `intent.md` and `delta.md` of a capability under the change's `intents/` (the files the approval hashes).

#### Scenario: Another file is staged
- GIVEN a clone with an unrelated new file staged, and an approval recorded with `--no-pr`
- WHEN the printed git commands are run as printed against the clone
- THEN the commit they make holds only the files the commands name, and the unrelated file is still staged and in no commit
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"`

#### Scenario: A new change without a pull request
- GIVEN a change whose folder is absent from the default branch, approved with `--no-pr`
- WHEN the printed git commands are run as printed against the clone
- THEN the commit adds exactly `change.yaml` with the approval and the intent file
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"`

### Criterion: The README describes publishing a new change
Serves: The README describes the new case
`README.md` SHALL say that `approve` publishes a change that is new to the default branch together with its approved files, which files those are, and that a change partly on the default branch is not published; the printed commands it shows SHALL be those the command prints.

#### Scenario: The README holds the printed commands
- GIVEN the section of `README.md` on owner steps and an approval recorded with `--no-pr` in a project like the README's example
- WHEN the printed commands are compared with the README
- THEN the README names the new case and holds the commands as printed
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"`

### Criterion: The prompt shows the differences of an existing capability
Serves: An approval shows what it changes, Nothing that changes is left out
For a capability with a canonical intent in the present format, `approve <change>` SHALL compare
the resulting intent with the canonical one and SHALL show each new outcome and
constraint whole, and of each changed item and each changed section every sentence that
differs, whole, marked as before or after, with the unchanged sentence before it. When
an item or section cannot be compared sentence by sentence, its whole text before and
after SHALL be shown.

#### Scenario: One sentence of an item changes
- GIVEN a delta that restates an outcome of five sentences and alters the fourth
- WHEN the approval prompt is shown
- THEN it holds the third sentence, the fourth as it was and as it will be, and none of the other three
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "one sentence of an item changes"`

#### Scenario: A section changes
- GIVEN a delta that replaces Intent beyond its first paragraph, Domain Context, Out of Scope and Ethical Considerations
- WHEN the approval prompt is shown
- THEN every sentence that differs in each of them is shown as it was and as it will be
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "a section changes"`

#### Scenario: No changed word is missing
- GIVEN every archived and open change of this repository that alters an existing capability, and generated edits of an intent
- WHEN the summary of each is made
- THEN each word the change adds, alters or removes is in the summary
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "no changed word is missing"`

#### Scenario: Only the layout of an item differs
- GIVEN a delta that restates one item with other line breaks and one with another comment
- WHEN the approval prompt is shown
- THEN it names both items and says that only their layout or a comment differs
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "only the layout of an item differs"`

#### Scenario: The documentation shows it as it is
- GIVEN the example of a changed capability on the documentation page of `approve`
- WHEN the same change is asked about
- THEN the page holds the prompt line for line
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "the documentation shows the prompt of a changed capability"`

### Criterion: A removed item is shown with its text and reason
Serves: What is removed can be read, Nothing that changes is left out
`approve <change>` SHALL show each outcome and constraint the change removes with its canonical
text and, when the change is a delta, the reason the delta gives.

#### Scenario: Removed by a delta and by a complete intent
- GIVEN one change that removes a constraint in a delta and one whose complete intent leaves an outcome out
- WHEN each approval prompt is shown
- THEN both show the removed text, and the first also shows the reason
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "a removed item is shown"`

### Criterion: The unchanged text is counted and located
Serves: What stays is counted
For each existing capability `approve <change>` SHALL state how many outcomes, constraints and
sections are unchanged and the paths that hold their full text, and within a changed item
or section how many sentences are not shown.

#### Scenario: Counts and paths
- GIVEN a canonical intent of six outcomes and a delta that restates two of them and alters one of those
- WHEN the approval prompt is shown
- THEN it says five outcomes are unchanged, and names the delta and the canonical intent
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "unchanged text is counted"`

### Criterion: A summary shows a stored risk that moves
Serves: Only the layout changes
Besides text from the intent, the spec or the ledger, `approve` and `approve --all` SHALL show only these words of their own for a stored risk: the capability, its classes now and after, the reason a risk statement states, and that the change's risk raises it. Every other line of both prompts SHALL be as before.

#### Scenario: A change without statements and without a rise
- GIVEN a change that raises no stored risk and holds no risk statement
- WHEN its approval prompt and its `approve --all` prompt are built
- THEN neither has a stored-risk section, and each is as it was before this change
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"`
- BASELINE: the prompts of a change that moves no stored risk have no stored-risk section today

#### Scenario: A change with a statement
- GIVEN a change with a statement and its reason
- WHEN both prompts are built
- THEN each shows the statement's capability, classes and reason word for word
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"`

### Criterion: Without git or a remote the commands are printed
Serves: Git and gh stay optional
When the project is not in a git repository, the command SHALL record the decision and name the files written, and run no git or `gh` command that writes. When there is no remote `origin`, or `--no-pr` is given, it SHALL record the decision, make no branch, commit or push, leave the written files as written, and print the git and `gh` commands that publish it, with the branch, files, subject and label filled in, whether or not git has an identity and `gh` is there. The exit code SHALL be the one the decision gives.

#### Scenario: Not a git repository
- GIVEN a project outside any git repository
- WHEN the person approves a change
- THEN the approval is recorded, the output names `change.yaml`, and it exits `0`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"`
- BASELINE: unchanged since `owner-step-pr`

#### Scenario: No remote, or --no-pr
- GIVEN a git repository without a remote, and one with a remote and `gh`, run with `--no-pr`
- WHEN the person approves a change in each
- THEN the approval is recorded and stays in `change.yaml`, no branch or commit is made, and the output prints `git switch`, `git add`, `git commit`, `git push` and `gh pr create … --label owner-step` with the values filled in
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"`
- BASELINE: the two routes print as before; only the case without `gh` left this test

#### Scenario: The local route needs no identity
- GIVEN a repository without a remote, and one with a remote run with `--no-pr`, both where git has no identity and `gh` is not installed
- WHEN the person approves a change in each
- THEN the approval is recorded, the commands are printed, and it exits `0`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a remote or with --no-pr nothing is checked"`
- BASELINE: neither route reads the identity or `gh` today; the check guards that the new check stays off them

### Criterion: A step that cannot publish stops before it asks
Serves: A step that cannot publish asks nothing, Git and gh stay optional
On the `github` route in a git repository with a remote `origin` and without `--no-pr`, `approve`, `approve --all`, `accept`, `verdict` and `override` SHALL, before they show or ask anything, check that git has an author and a committer identity and that `gh` is installed and logged in. When one is missing, the step SHALL name each missing thing with the command that fixes it (`git config --global user.name`, `git config --global user.email`, installing `gh`, `gh auth login`), name `--no-pr` and `publish.via` as the ways to record without publishing, ask nothing, write nothing, run no git or `gh` command that writes, and exit `1`. The check SHALL run after the check for an interactive terminal: without a terminal the step SHALL exit `2` as before, check nothing and call no `gh`.

#### Scenario: No git identity
- GIVEN a clone with `origin` and a logged-in `gh`, where git has no identity, and a change waiting for approval, one waiting for acceptance, an archived one and a proposed replacement of an approved file
- WHEN the person runs `approve`, `accept`, `verdict` and `override`
- THEN each exits `1`, its output names the missing identity and `git config --global user.name` and `user.email`, nothing was asked, the change's files and the ledger are as before, and no branch exists here or on `origin`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a git identity no owner step asks or records"`

#### Scenario: Without a terminal nothing is checked
- GIVEN a clone with `origin`, where git has no identity and `gh` is not logged in
- WHEN `approve`, `approve --all`, `accept` and `verdict` are run with piped input
- THEN each exits `2` for the missing terminal, `gh` is never called, and nothing is recorded
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a terminal the check does not run"`
- BASELINE: the terminal check comes first today; the check guards that the new check keeps that order

#### Scenario: Half an identity
- GIVEN a clone where git has a name and no email
- WHEN the person approves
- THEN it exits `1` and names the email, not the name
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a name without an email is not an identity"`

#### Scenario: No gh, or gh not logged in
- GIVEN a clone with `origin` and an identity, one without `gh` on `PATH` and one whose `gh` is not logged in
- WHEN the person approves in each
- THEN each exits `1` before asking, names `gh` as not installed or `gh auth login`, and records nothing
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"`

#### Scenario: Everything missing at once
- GIVEN a clone with `origin`, no identity and no `gh`
- WHEN the person approves
- THEN the one message names the identity and `gh`, `--no-pr` and `publish.via`, and it exits `1`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: every missing thing is named at once"`

#### Scenario: Approve all
- GIVEN two changes waiting for approval in a clone without an identity
- WHEN the person runs `approve --all`
- THEN it exits `1` before listing or asking about either, and records nothing
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: approve --all asks nothing when it cannot publish"`

### Criterion: A publish that fails before the push takes the record back
Serves: A failed publish records nothing, The checkout is left as it was once the pull request is open
When a git command of the `github` route fails after the person answered and before the branch is on `origin` (the fetch, building the commit, creating the branch, the push), the step SHALL put back each file it wrote that still holds exactly what it wrote, remove each file it created, remove the branch it created here, say what failed, that nothing was recorded and to run the step again, and exit `1`. A file changed since SHALL be left and named, as when a pull request opens. When the branch is on `origin` and the label or the pull request then fails, the decision SHALL stay recorded, and the output SHALL say that it is recorded only in this checkout until the pull request is merged and print the commands that remain; the exit code SHALL be the decision's.

#### Scenario: The push is refused
- GIVEN a remote that rejects the push
- WHEN an approval, and in another clone a verdict, is published
- THEN `change.yaml` and the ledger are as before the step, no `owner-step/` branch is left here, the output says the push failed and that nothing was recorded, and each exits `1`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a refused push takes the record back"`

#### Scenario: The fetch fails
- GIVEN a clone whose `origin` cannot be reached
- WHEN the person approves
- THEN the approval is not in `change.yaml`, the output says the fetch failed and nothing was recorded, and it exits `1`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a failed fetch takes the record back"`

#### Scenario: After the push
- GIVEN a `gh` stub that pushes fine and fails `gh pr create`
- WHEN the person approves
- THEN the approval stays in `change.yaml`, the output says it is recorded only in this checkout until the pull request is merged and prints `gh pr create`, and it exits `0`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: after the push the record is said to be only here"`

### Criterion: A take-back that cannot put a file back says the decision is still there
Serves: A failed publish records nothing, The checkout is left as it was once the pull request is open
When publishing fails before the push and a file the step wrote changed after the step wrote it, the step SHALL leave that file as it is, SHALL NOT say that nothing was recorded, SHALL say that the decision is still in the named file or files and is not published, SHALL print the command that takes it back, and SHALL exit `1`.

#### Scenario: The record changed before the take-back
- GIVEN a remote that refuses the push and, while it refuses it, edits the change's `change.yaml` in the clone
- WHEN the person approves
- THEN `change.yaml` keeps the approval and the edit, the output names it, says the decision is still in it and is not published, prints the `cp` command that takes it back, does not say that nothing was recorded, and it exits `1`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a record changed before the take-back is named, not denied"`

### Criterion: The documentation covers a sole code owner
Serves: A sole code owner merges their own step
The documentation page on owner steps SHALL say that where the default branch requires a code owner's review and the owner is the only code owner, GitHub does not let the owner approve their own `owner-step` pull request, that this is expected, and that the owner merges it as an administrator (`gh pr merge --admin`, or the bypass in the merge box) or lets the owner's role bypass the rule.

#### Scenario: The page says it
- GIVEN the documentation pages
- WHEN the page on owner steps is read
- THEN it names the case, says it is expected and gives `gh pr merge --admin`
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: the documentation covers a sole code owner"`

### Criterion: Several named changes are asked about in full, each on its own
Serves: One approve run asks about several named changes, Each approval is bound to its own change
`ivk approve <a> <b>` SHALL ask the name once, then show for each named change, in the order named, the prompt `ivk approve <change>` shows for it alone, with the choices `1` approve and `2` do not approve and nothing preselected. After the last answer it SHALL record for each change answered `1` the entry `ivk approve <change>` would record for it alone, and nothing for a change answered `2`. When no change is answered `1` it SHALL record nothing and exit `1`; `--all` beside a name SHALL be a usage error, exit `2`, before anything is asked.

#### Scenario: Two named changes, one approved
- GIVEN two open intent-driven changes whose intents wait for approval, and a third that waits too
- WHEN the owner runs `ivk approve` naming the first two and answers `1` to the first and `2` to the second
- THEN each prompt holds the whole summary of `ivk approve <change>` for its change, the third is not asked about, only the first has an approval, and its entry equals the one `ivk approve <first>` records
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: each named change is asked about in full and bound on its own"`

#### Scenario: Nothing approved, and --all beside names
- GIVEN two named changes whose intents wait
- WHEN the owner answers `2` to both, and in another run gives `--all` beside the two names
- THEN the first run records nothing and exits `1`, and the second asks nothing, records nothing and exits `2`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: nothing approved exits 1 and --all beside names is a usage error"`

### Criterion: The run publishes one pull request of change.yaml files
Serves: The run publishes one pull request
A run that records approvals for several named changes SHALL publish them in one commit and one pull request labelled `owner-step`; the tool SHALL commit only those changes' `change.yaml` files. With `--no-pr` it SHALL print the commands for that one commit instead, and a run that records nothing SHALL publish nothing.

#### Scenario: Two approvals, one pull request
- GIVEN a repository with a remote `origin` on the `github` route and two named changes on the default branch
- WHEN the owner approves both in one run
- THEN one branch is pushed with one commit holding the two `change.yaml` files and nothing else, and one pull request labelled `owner-step` lists both changes
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: one pull request holds the change.yaml of each approval"`

#### Scenario: Printed commands with --no-pr
- GIVEN the same two named changes
- WHEN the owner approves both with `--no-pr`
- THEN both approvals are recorded and the printed commands make one commit of the two `change.yaml` files
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: --no-pr prints the commands for one commit"`

### Criterion: A change that cannot be asked stops the whole run first
Serves: A named change that cannot be asked stops the run before it asks
When any named change would be refused by `ivk approve <change>`, has nothing to approve, or its folder is not on the default branch, the run SHALL ask nothing, record nothing, name every such change with its reason, and exit `1`. A name of no change SHALL be a usage error, exit `2`, naming it, before anything is asked.

#### Scenario: One of three named changes is refused
- GIVEN three named changes, the second of which has an intent that does not validate and the third nothing to approve
- WHEN the owner runs `ivk approve` naming all three
- THEN nothing is asked or recorded, the output names the second and the third each with its reason, and the exit code is `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: a change that cannot be asked stops the run before it asks"`

#### Scenario: A name of no change
- GIVEN one open change whose intent waits
- WHEN the owner runs `ivk approve` naming it and a name no change has
- THEN nothing is asked or recorded, the output names the unknown name, and the exit code is `2`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: a name of no change is a usage error"`

### Criterion: A failure after the answers records nothing for any change
Serves: A run records every chosen approval or none
When three invalid answers are given to any change, input ends, a change shown is edited or its loop moves before the approvals are recorded, the default branch's tip does not hold what was shown for any change, or a git command fails before the push, the run SHALL leave every named change's `change.yaml` as it was before the run, name the change and why, and exit `1`. Answering `2` to one change SHALL NOT keep the others from being recorded.

#### Scenario: One change is edited while the owner answers
- GIVEN two named changes, both answered `1`
- WHEN the intent of the second is edited before the approvals are recorded
- THEN neither change has an approval, the output names the second, and the exit code is `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: an edit to one change records nothing for any"`

#### Scenario: Invalid answers, ended input, a moved loop or a differing tip
- GIVEN two named changes, the first answered `1`
- WHEN, in separate runs, the second gets three invalid answers, input ends at the second, the second's loop moves before recording, or the default branch's tip holds another intent of the second than was shown
- THEN neither change has an approval in any run, each run names the cause, and each exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: invalid answers, ended input, a moved loop or a differing tip record nothing for any"`

#### Scenario: Git fails before the push
- GIVEN a repository with a remote `origin` on the `github` route and two named changes both answered `1`
- WHEN the commit or the push of the branch fails
- THEN both `change.yaml` files are as they were before the run, no branch is pushed, the output says nothing was recorded, and the exit code is `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve several: a git failure before the push takes back every approval"`

### Criterion: The guard judges the run's pull request as the single approvals
Serves: The guard lets nothing new through, It fits the open changes
The guard SHALL give a pull request that adds an approval to each of several `change.yaml` files a notice per approval with the `owner-step` label and a finding per approval without it, and SHALL still fail, label or not, what it fails beside one approval. It SHALL NOT check which files such a pull request holds, as today.

#### Scenario: Several approvals with and without the label
- GIVEN a base branch with two open changes whose intents wait
- WHEN a pull request adds an approval to both `change.yaml` files, once with the owner's label, once without, and once with the label and an edit to a canonical intent under `ivk/intents/`
- THEN the first passes with two notices, the second fails with two findings, and the third fails on the canonical intent, as the same edit beside one approval fails
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "approve several: approvals of several changes are judged as the single approvals"`
- BASELINE: the guard is unchanged by this change and already judges a pull request change by change; the test only holds that it stays so for several approvals

### Criterion: The documentation shows the form with several changes
Serves: The run publishes one pull request, The documentation shows the run
`docs/commands/approve.md` SHALL describe `ivk approve <change> <change>...`, its prompt per change, when it stops before it asks and its one pull request, and the README's commands table and `docs/commands.md` SHALL give the form.

#### Scenario: The pages give the form
- GIVEN the documentation pages
- WHEN they are read
- THEN the approve page, the README's commands table and `docs/commands.md` give the form with several changes and the approve page says it publishes one pull request
- CHECK: `npx vitest run tests/docs.test.ts -t "approve with several changes is documented"`

### Criterion: An owner prompt is printed on request
Serves: An owner prompt can be read as JSON
`ivk show <change> --prompt approve|accept|verdict --json` SHALL print as JSON everything
the step would show and offer for the change, from its first line to its last question:
for an approval the outcomes and constraints with their text, what the approval changes
and the digest; for an acceptance the verify run, whether the files are the verified
ones, the counts, every row no check shows with its reason and the assumptions; for a
verdict the ledger row, the current verdict and the outcomes; for each, the answers and
the reasons on offer with what each leads to. It SHALL need no terminal and ask nothing.
Without `--json` it SHALL print the same as text. Where the step would refuse because of
the change, it SHALL print that reason and exit `1`.

#### Scenario: The approval prompt as JSON
- GIVEN a change with a new capability whose intent waits for approval
- WHEN its approval prompt is read as JSON
- THEN it holds each outcome and constraint with its text, the digest the approval would record, every line the prompt shows, that a name is asked, and Approve and Do not approve with what each leads to
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt as JSON"`

#### Scenario: The approval prompt of a change to an existing capability
- GIVEN a change that alters one outcome of a canonical capability and adds another
- WHEN its approval prompt is read as JSON
- THEN the added outcome is there with its text, the altered one is marked changed, and the lines hold what differs
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt of a change to an existing capability"`

#### Scenario: The acceptance prompt as JSON
- GIVEN a verified high-risk change with one constraint no check shows and one assumption
- WHEN its acceptance prompt is read as JSON
- THEN it holds the verify run, that the files are the verified ones, the counts, the unchecked row with its reason, the assumption, and the three answers each with what it leads to and the reasons it offers
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt as JSON"`

#### Scenario: The acceptance prompt after the files changed
- GIVEN a verified change, and a file of the project written after its verify run
- WHEN its acceptance prompt is read as JSON
- THEN the files are said to have changed since the run
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt after the files changed"`

#### Scenario: The verdict prompt as JSON
- GIVEN an archived change with an outcome and an earlier verdict in the ledger
- WHEN its verdict prompt is read as JSON
- THEN it holds the ledger row, the current verdict with its note, the outcome with its text, and met, partly and missed, the last two with a reason per outcome
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the verdict prompt as JSON"`

#### Scenario: Without --json the prompt is text
- GIVEN a change whose approval prompt can be shown
- WHEN it is shown without `--json`
- THEN the output is the prompt's lines, then its answers numbered as the terminal offers them
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "without --json the prompt is text"`

#### Scenario: A change the step would refuse
- GIVEN a change that changes nothing, a change whose intent is approved and whose loop runs, a change with no verify run, and a name that is not archived
- WHEN the approval, approval, acceptance and verdict prompts are read
- THEN each exits 1 with the reason the step gives, and with `--json` prints the error object
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "a change the step would refuse"`

#### Scenario: It needs no terminal and asks nothing
- GIVEN input that is not a terminal and holds an answer
- WHEN each prompt is read through the binary
- THEN it exits 0 and the answer is not read as one
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "it needs no terminal and asks nothing"`

#### Scenario: A step that is not one
- GIVEN an open change
- WHEN `--prompt` names `review`, or the change does not exist
- THEN it exits 2
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "a step that is not one"`

### Criterion: The terminal and the JSON come from one source
Serves: The JSON and the terminal say the same
What `approve`, `accept` and `verdict` print and offer SHALL be what the prompt's JSON holds:
a test SHALL fail when a prompt shows or offers something the JSON lacks, or the other way round.

#### Scenario: The terminal shows and offers what the JSON holds
- GIVEN a change for each step, and every answer of each
- WHEN the step is run at a terminal and answered, and the prompt is read as JSON
- THEN the terminal printed the JSON's lines before the first question, offered its answers in order with what each leads to, and after each answer offered its reasons
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"`

#### Scenario: The JSON holds nothing the terminal does not show
- GIVEN the prompts of the scenarios above
- WHEN each fact of the JSON is looked for in its lines
- THEN every outcome, constraint, text, digest, run, count, row, assumption, verdict and path is in them
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the JSON holds nothing the terminal does not show"`

### Criterion: The prompt shapes have schemas and a page
Serves: The prompt shapes have schemas and a page
Each of the three shapes SHALL have a JSON Schema under `schemas/json/` in the package, and
the page of `show` and the library page SHALL name them.

#### Scenario: Each prompt matches its schema
- GIVEN the prompts of the scenarios above and a refusal
- WHEN each is validated against its schema
- THEN each is valid, and a prompt of one step is not valid against the schema of another
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "each prompt matches its schema"`

#### Scenario: The pages name the schemas
- GIVEN the page of `show` and the library page
- WHEN they are read
- THEN each names the three schemas, and the package holds them
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the pages name the schemas"`

### Criterion: Reading a prompt records nothing
Serves: Reading a prompt records nothing
Reading a prompt SHALL write no file, commit, push or open nothing, and give no way to
answer. `approve`, `accept` and `verdict` SHALL still need a terminal. The tool-call hook
SHALL let an agent read a prompt. The pages SHALL say that a tool which shows a person
less than this output, or other words, lets them decide on what they did not see, and that
the output gives a tool that answers for a person nothing to answer with.

#### Scenario: Reading a prompt writes nothing
- GIVEN a project in a git repository with a change for each step
- WHEN every prompt is read, with and without `--json`
- THEN no file of the project and nothing in git changed
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "reading a prompt writes nothing"`

#### Scenario: The owner steps still need a terminal
- GIVEN the same changes and input that is not a terminal
- WHEN `approve`, `accept` and `verdict` are run through the binary
- THEN each exits 2 and nothing is recorded
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the owner steps still need a terminal"`
- BASELINE: the three steps refuse input that is not a terminal since decision-prompts; this change must leave that as it is

#### Scenario: The hook lets an agent read a prompt
- GIVEN the Claude Code hook
- WHEN an agent runs `ivk show <change> --prompt approve --json`, and the same for accept and verdict
- THEN the hook lets each call through, and still refuses `ivk approve <change>`
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the hook lets an agent read a prompt"`
- BASELINE: the hook refuses only the owner commands by name and lets `ivk show` through, as it does `ivk status`; this change keeps that and adds `--prompt`

#### Scenario: The pages warn a tool that shows less
- GIVEN the page of `show` and the library page
- WHEN they are read
- THEN each says that a tool showing a person less than this output, or other words, lets them decide on what they did not see, and that the output gives a tool nothing to answer with
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the pages warn a tool that shows less"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts`

### Constraint: Every check still tests something
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test|a title selection is read alternative by alternative|a test made from a table is named by its title"`

### Constraint: The approval covers the same files as before
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"`

### Constraint: A person's act still needs a terminal
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: owner steps still refuse without a terminal with the route on"`
- BASELINE: approve, accept and verdict already refuse without a terminal; the route changes none of them, and the test holds that with the route on

### Constraint: Agents still never record a decision
- CHECK: `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: no command records an approval by review"`
- BASELINE: no command records an approval by review before or after this change; the test keeps it so once the recording module exists

## Assumptions

### Assumption: Unchecked means the row's status
"A row is unchecked" is read as any row whose status would be `unchecked` after a passing run: a constraint whose only check is `CHECK: none`, and an outcome or constraint nothing in the spec serves. Before there is a spec every row is unchecked, so the gate stays closed until the spec exists.

### Assumption: A named verdict is confirmed
`verdict <change> <verdict>` keeps working. A verdict named on the command line was not picked from the list, so the person confirms it with a two-choice list instead of `[y/N]`.

### Assumption: Met needs no note
`met` asks for no note and records an empty one, as an empty answer did before.

### Assumption: Statements are shown in full
"Complete enough to decide on" is read as every outcome and constraint with its whole statement, wrapped to the width of the prompt, and the first paragraph of the Intent element as the purpose. Domain Context, Out of Scope and Ethical Considerations are reached through the path.

### Assumption: Status adds a line
"`status` says which it will be" is met by an `Accept:` line in the human output at `high` effective risk; the `--json` output keeps its keys and carries the same in the `accept` gate's note.

### Assumption: The verdict shows the archived intent
The outcomes shown and offered by `verdict` are those in the change's folder under `openintend/changes/archive/`; a change archived without such a folder is shown without them and a reason is then written.

### Assumption: Fix keeps a person in the loop
The intent says an acceptance is asked only when a row is unchecked. After an acceptance that answered `fix`, an acceptance is asked again even when every row is then checked: a person found the result wrong although its checks passed, so the checks alone cannot say it is right now.

### Assumption: A revise-intent is answered by the approval
After an acceptance that answered `revise-intent`, the new approval of the revised intent is the person's answer. No further acceptance is asked unless a row is unchecked.

### Assumption: Fix offers the outcomes too
For `fix` the offered reasons also name each outcome the change adds or modifies, so that a reason can be picked when no row is unchecked and there is no assumption.

### Assumption: A comment is named, not shown
The prompt has never shown the text of an HTML comment, and a comment is not a promise. The
intent says a difference in one is named, so the prompt says in which item or section a
comment differs, also when its words differ too, and leaves the comment to the file.

### Assumption: The test file of the old name goes with it
The outcome *The tests use the words of the decision* says `tests/commands/review.test.ts` keeps only the tests of the old name `review`. The command is removed, so the file has no test to keep and is deleted.

### Assumption: Nothing was recorded only when every file was put back
"A publish that fails before the push takes the record back" asks both that a file changed since is left and named and that the step says nothing was recorded. When the file left is the one that holds the record, both cannot hold. The intent's outcome "A failed publish records nothing" does not say what happens to such a file, and its *My call* rules out a record nobody else sees that reads as a decision that counts. So "says nothing was recorded" holds when every file was put back; otherwise the criterion "A take-back that cannot put a file back says the decision is still there" decides what is said.

### Assumption: An identity is what git would commit with
The identity counts as there when `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` both succeed in the repository, so the environment variables, the repository's and the global config all count, and git's guess from the host name counts only where git itself would accept it.

### Assumption: A refusal for an unready computer exits 1
Exit `2` is for wrong usage or a broken project file. The project files are sound here; the step refuses until the computer can publish, so it exits `1`, like the open owner-step pull request that stops a step before it asks.

### Assumption: A host other than GitHub sets its route
With an `origin` on another host and no `gh`, the step now stops where it printed commands before. The message names `publish.via` (`none` or `command`), which such a project sets once, and `--no-pr` for one run.

### Assumption: A step taken back exits 1
A step whose record was taken back recorded no decision, so it exits `1`, as a refusal does, whatever the answer was.

### Assumption: Publishing is not part of the prompt
The line `approve` prints about how the approval is published, and whether an owner
step's pull request is still open, depend on the computer, not on the change. The intent
says what the step asks of the computer is not asked here, so both are left out.

### Assumption: Nothing to approve exits 1
`approve` on a change whose intent is approved and whose loop runs prints "nothing to
approve" and exits 0, because it asks nothing. There is no prompt to show, so reading the
prompt prints that reason and exits 1, like a refusal, so a page does not show an empty
prompt.

### Assumption: One change, the verdict picked
The intent names `ivk show <change> --prompt <step>`: one change. The run over several
changes (`--all`, several names) and a verdict named on the command line are not shown;
their per-change lines are those of the one change.

### Assumption: Wrapped as for 80 columns
The lines are wrapped as the terminal wraps them for 80 columns, the width of output that
is not a terminal, so they are the same lines a person at a wide terminal reads.
