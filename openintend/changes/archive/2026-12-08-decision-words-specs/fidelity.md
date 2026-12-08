# Fidelity: decision-words-specs

Verified: run 5 at 2026-12-08T06:44:31.256Z, 109 of 109 checks passed

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| decision-prompts | outcome | A person is asked only when there is a real choice | The documentation states the rule and the prompts, An acceptance is asked only when a row is unchecked, Status and approve say whether an acceptance will be asked | passed | yes |  |
| decision-prompts | outcome | The record shows whether a person decided | An archive nobody accepted is recorded as not accepted | passed | yes |  |
| decision-prompts | outcome | The summary is in the prompt | Each prompt shows a summary of what is decided, The documentation states the rule and the prompts | passed | yes |  |
| decision-prompts | outcome | A decision is picked from a few options | A decision is a numbered choice | passed |  |  |
| decision-prompts | outcome | A reason is picked, not composed | Reasons are offered from the files | passed |  |  |
| decision-prompts | outcome | The record still reads in words | The record holds words in the unchanged formats | passed |  |  |
| decision-prompts | outcome | No ratings | A decision is a numbered choice, The earlier-workflow review asks no scores | passed |  |  |
| decision-prompts | outcome | A plain accept asks for nothing more | The earlier-workflow review asks no scores | passed |  |  |
| decision-prompts | outcome | Known findings do not block an accept | Recorded findings let the person accept | passed |  |  |
| decision-prompts | outcome | Every pending approval in one sitting | Approve all asks about each change | passed |  |  |
| decision-prompts | outcome | An earlier-workflow change closes with one owner command | The earlier-workflow close is one owner command | passed |  |  |
| decision-prompts | outcome | An owner step opens its own pull request | An owner step opens its own pull request | passed |  |  |
| decision-prompts | outcome | The tests use the words of the decision | The tests of accept say accept | passed | yes |  |
| decision-prompts | criterion | Each prompt shows a summary of what is decided | The approval summary, The acceptance summary, The verdict summary, What was shown changed | passed | yes |  |
| decision-prompts | scenario | The approval summary | `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed |  | regression |
| decision-prompts | scenario | The acceptance summary | `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | yes | new |
| decision-prompts | scenario | The verdict summary | `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed |  | regression |
| decision-prompts | scenario | What was shown changed | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | yes | new |
| decision-prompts | criterion | A decision is a numbered choice | The choices of approve, The choices of accept, The choices of verdict, The helpers take only a number of the list | passed | yes |  |
| decision-prompts | scenario | The choices of approve | `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed |  | regression |
| decision-prompts | scenario | The choices of accept | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | yes | new |
| decision-prompts | scenario | The choices of verdict | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed |  | regression |
| decision-prompts | scenario | The helpers take only a number of the list | `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed |  | regression |
| decision-prompts | criterion | Reasons are offered from the files | Reasons of an acceptance, Reasons of a verdict, The wording is the tool's | passed | yes |  |
| decision-prompts | scenario | Reasons of an acceptance | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | yes | new |
| decision-prompts | scenario | Reasons of a verdict | `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed |  | regression |
| decision-prompts | scenario | The wording is the tool's | `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | yes | new |
| decision-prompts | criterion | The record holds words in the unchanged formats | The acceptance entry, The verdict line, Earlier records | passed | yes |  |
| decision-prompts | scenario | The acceptance entry | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | yes | new |
| decision-prompts | scenario | The verdict line | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed |  | regression |
| decision-prompts | scenario | Earlier records | `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | yes | new |
| decision-prompts | criterion | Failed checks stop the archive whatever was answered | Checks fail when archive runs them, Accept after a failed run | passed | yes |  |
| decision-prompts | scenario | Checks fail when archive runs them | `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed |  | regression |
| decision-prompts | scenario | Accept after a failed run | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | yes | new |
| decision-prompts | criterion | The intent approval and the terminal check stay | No approval, no open gate, Without a terminal | passed | yes |  |
| decision-prompts | scenario | No approval, no open gate | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | yes | new |
| decision-prompts | scenario | Without a terminal | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | yes | new |
| decision-prompts | criterion | The earlier workflow keeps its prompts | Approvals of a governed change | passed |  |  |
| decision-prompts | scenario | Approvals of a governed change | `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|the step digests of a change without flow: 2 are byte-identical to before\|a change without flow: 2 archives as before"` | passed |  | regression |
| decision-prompts | criterion | The documentation states the rule and the prompts | The walkthrough and the invariant list follow the README | passed | yes |  |
| decision-prompts | scenario | The walkthrough and the invariant list follow the README | `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed |  | regression |
| decision-prompts | criterion | The earlier-workflow review asks no scores | A plain accept, A reason only when it is not a plain accept | passed |  |  |
| decision-prompts | scenario | A plain accept | `npx vitest run tests/commands/fidelity.test.ts -t "review: a plain accept asks no score and no reason"` | passed |  | regression |
| decision-prompts | scenario | A reason only when it is not a plain accept | `npx vitest run tests/commands/fidelity.test.ts -t "review: accept-deviation offers the rows not met as reasons"` | passed |  | regression |
| decision-prompts | criterion | Recorded findings let the person accept | Every row not met is a finding, A row no finding covers | passed |  |  |
| decision-prompts | scenario | Every row not met is a finding | `npx vitest run tests/commands/fidelity.test.ts tests/fidelity/review.test.ts -t "findings: accept on recorded findings is recorded as accept-deviation naming the rows"` | passed |  | regression |
| decision-prompts | scenario | A row no finding covers | `npx vitest run tests/fidelity/review.test.ts -t "findings: a row not met without a finding still refuses accept"` | passed |  | regression |
| decision-prompts | criterion | Approve all asks about each change | Two changes, one approved, An earlier-workflow change is left to approve, No default answer, A change edited while asked | passed |  |  |
| decision-prompts | scenario | Two changes, one approved | `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed |  | regression |
| decision-prompts | scenario | An earlier-workflow change is left to approve | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | passed |  | regression |
| decision-prompts | scenario | No default answer | `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed |  | regression |
| decision-prompts | scenario | A change edited while asked | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed |  | regression |
| decision-prompts | criterion | The earlier-workflow close is one owner command | Accept then archive, Correct records no archive approval | passed |  |  |
| decision-prompts | scenario | Accept then archive | `npx vitest run tests/commands/fidelity.test.ts -t "close: an accept also approves the archive"` | passed |  | regression |
| decision-prompts | scenario | Correct records no archive approval | `npx vitest run tests/commands/fidelity.test.ts -t "close: correct approves no archive"` | passed |  | regression |
| decision-prompts | criterion | Only a person at a terminal decides | Piped input, The hook refuses it | passed |  |  |
| decision-prompts | scenario | Piped input | `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed |  | regression |
| decision-prompts | scenario | The hook refuses it | `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed |  | regression |
| decision-prompts | criterion | An owner step opens its own pull request | An approval is published, A file edited before the restore is kept, Every owner step publishes, Approve all is one pull request, Unrelated changes stay put | passed |  |  |
| decision-prompts | scenario | An approval is published | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed |  | regression |
| decision-prompts | scenario | A file edited before the restore is kept | `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed |  | regression |
| decision-prompts | scenario | Every owner step publishes | `npx vitest run tests/commands/publish.test.ts -t "publish: accept, verdict and fidelity --review each publish the files they wrote"` | passed |  | regression |
| decision-prompts | scenario | Approve all is one pull request | `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed |  | regression |
| decision-prompts | scenario | Unrelated changes stay put | `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed |  | regression |
| decision-prompts | criterion | The record is laid onto the default branch's files | A checkout that is behind, A second decision before the first is merged, The intent differs from the default branch | passed |  |  |
| decision-prompts | scenario | A checkout that is behind | `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed |  | regression |
| decision-prompts | scenario | A second decision before the first is merged | `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed |  | regression |
| decision-prompts | scenario | The intent differs from the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed |  | regression |
| decision-prompts | criterion | Without git, a remote or gh the commands are printed | Not a git repository, No remote, no gh, or --no-pr, The push is refused | passed |  |  |
| decision-prompts | scenario | Not a git repository | `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed |  | regression |
| decision-prompts | scenario | No remote, no gh, or --no-pr | `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed |  | regression |
| decision-prompts | scenario | The push is refused | `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed |  | regression |
| decision-prompts | criterion | Only the owner's run publishes and labels | Piped input publishes nothing, The hook refuses the label | passed |  |  |
| decision-prompts | scenario | Piped input publishes nothing | `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed |  | regression |
| decision-prompts | scenario | The hook refuses the label | `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed |  | regression |
| decision-prompts | criterion | The tests of accept say accept | Where the tests are | passed | yes |  |
| decision-prompts | scenario | Where the tests are | `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | yes | new |
| decision-prompts | criterion | An acceptance is asked only when a row is unchecked | Every row checked at high risk, A row left unchecked at high risk, Accept refuses when nothing is asked, After a fix a person is asked again, A revise-intent is answered by the new approval, Generated sequences agree with the rule | passed | yes |  |
| decision-prompts | scenario | Every row checked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | yes | new |
| decision-prompts | scenario | A row left unchecked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | yes | new |
| decision-prompts | scenario | Accept refuses when nothing is asked | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | yes | new |
| decision-prompts | scenario | After a fix a person is asked again | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | yes | new |
| decision-prompts | scenario | A revise-intent is answered by the new approval | `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | yes | new |
| decision-prompts | scenario | Generated sequences agree with the rule | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | yes | new |
| decision-prompts | criterion | Status and approve say whether an acceptance will be asked | Status at high risk, The approval prompt says what follows | passed | yes |  |
| decision-prompts | scenario | Status at high risk | `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | yes | new |
| decision-prompts | scenario | The approval prompt says what follows | `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | yes | new |
| decision-prompts | criterion | An archive nobody accepted is recorded as not accepted | Archived with nobody asked, Archived after an acceptance | passed | yes |  |
| decision-prompts | scenario | Archived with nobody asked | `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | yes | new |
| decision-prompts | scenario | Archived after an acceptance | `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | yes | new |
| decision-prompts | constraint | Failed checks are never a person's choice | Failed checks stop the archive whatever was answered | passed |  |  |
| decision-prompts | constraint | The intent is always approved by a person | The intent approval and the terminal check stay | passed |  |  |
| decision-prompts | constraint | A person's act still needs a terminal | The intent approval and the terminal check stay | passed | yes |  |
| decision-prompts | constraint | Nothing is chosen for the person | A decision is a numbered choice | passed |  |  |
| decision-prompts | constraint | The decision is tied to what was shown | Each prompt shows a summary of what is decided | passed |  |  |
| decision-prompts | constraint | Offered reasons come from the files, not from an agent | Reasons are offered from the files | passed |  |  |
| decision-prompts | constraint | The formats of the records are unchanged | The record holds words in the unchanged formats, The earlier-workflow review asks no scores | passed | yes |  |
| decision-prompts | constraint | The earlier workflow is unchanged | The earlier workflow keeps its prompts, The earlier-workflow close is one owner command | passed |  |  |
| decision-prompts | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression |
| decision-prompts | constraint | Agents still never record a decision | Only a person at a terminal decides, Only the owner's run publishes and labels | passed |  |  |
| decision-prompts | constraint | Only what the step wrote is committed | An owner step opens its own pull request, The record is laid onto the default branch's files | passed |  |  |
| decision-prompts | constraint | The checkout is left as it was once the pull request is open | An owner step opens its own pull request | passed |  |  |
| decision-prompts | constraint | Git and gh stay optional | Without git, a remote or gh the commands are printed | passed |  |  |
| decision-prompts | constraint | The owner-step label still means the owner did it | Only the owner's run publishes and labels | passed |  |  |
| decision-prompts | constraint | Each intent is still approved on its own | Approve all asks about each change | passed |  |  |
| decision-prompts | constraint | An accept that relied on findings says so | Recorded findings let the person accept | passed |  |  |
| decision-prompts | constraint | Every check still tests something | `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | yes | new |
| decision-prompts | assumption | Unchecked means the row's status |  |  |  |  |
| decision-prompts | assumption | A named verdict is confirmed |  |  |  |  |
| decision-prompts | assumption | Met needs no note |  |  |  |  |
| decision-prompts | assumption | Statements are shown in full |  |  |  |  |
| decision-prompts | assumption | Status adds a line |  |  | yes |  |
| decision-prompts | assumption | The verdict shows the archived intent |  |  |  |  |
| decision-prompts | assumption | Fix keeps a person in the loop |  |  | yes |  |
| decision-prompts | assumption | A revise-intent is answered by the approval |  |  | yes |  |
| decision-prompts | assumption | Fix offers the outcomes too |  |  | yes |  |
| decision-words | outcome | Each decision has one word | The second decision is recorded with accept, Status, gate and the instructions name accept, The documents use the three words | passed |  |  |
| decision-words | outcome | The word says when and what | Each command's help says when and what | passed |  |  |
| decision-words | outcome | An answer says what happens next | The answers say what happens next | passed |  |  |
| decision-words | outcome | The old word leads to the new one | The old command names the new one | passed |  |  |
| decision-words | criterion | The second decision is recorded with accept | Accepting with an unchecked row, The refusals use the new word | passed |  |  |
| decision-words | scenario | Accepting with an unchecked row | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed | yes | new |
| decision-words | scenario | The refusals use the new word | `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed | yes | new |
| decision-words | criterion | Status, gate and the instructions name accept | A change waiting for the owner, The instructions, Status walks a change through every answer | passed |  |  |
| decision-words | scenario | A change waiting for the owner | `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed |  | regression |
| decision-words | scenario | The instructions | `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed |  | regression |
| decision-words | scenario | Status walks a change through every answer | `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed | yes | new |
| decision-words | criterion | The documents use the three words | The documents | passed |  |  |
| decision-words | scenario | The documents | `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`, `npx vitest run tests/walkthrough.test.ts` | passed |  | regression |
| decision-words | criterion | Each command's help says when and what | The list of commands | passed |  |  |
| decision-words | scenario | The list of commands | `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"`, `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"` | passed |  | regression |
| decision-words | criterion | The answers say what happens next | The prompt, Each answer leads where it says, The README table | passed |  |  |
| decision-words | scenario | The prompt | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed | yes | new |
| decision-words | scenario | Each answer leads where it says | `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"`, `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed | yes | new |
| decision-words | scenario | The README table | `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed |  | regression |
| decision-words | criterion | The old command names the new one | review on an intent-first change | passed |  |  |
| decision-words | scenario | review on an intent-first change | `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-first change\|the old word through the CLI"` | passed |  | regression |
| decision-words | criterion | Earlier acceptances are read as before | The three earlier words, Records stay as written | passed |  |  |
| decision-words | scenario | The three earlier words | `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed |  | regression |
| decision-words | scenario | Records stay as written | `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"`, `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed |  | regression |
| decision-words | criterion | The guards refuse accept | The hook, The CI guard, The guard table | passed |  |  |
| decision-words | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed |  | regression |
| decision-words | scenario | The CI guard | `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed |  | regression |
| decision-words | scenario | The guard table | `npx vitest run tests/evals/guards.test.ts`, `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed |  | regression |
| decision-words | constraint | Decisions already recorded still count | Earlier acceptances are read as before | passed |  |  |
| decision-words | constraint | Only the words change | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts`, `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed |  | regression |
| decision-words | constraint | A person's act still needs a terminal | `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed | yes | new |
| decision-words | constraint | The guards know the new word | The guards refuse accept | passed |  |  |
| decision-words | constraint | The earlier workflow is unchanged | `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"`, `npx vitest run tests/fidelity/review.test.ts tests/commands/accept.test.ts tests/commands/review.test.ts -t "fidelity\|accept-deviation without a reason\|reopen closes the intent gate\|old-flow change\|earlier-workflow change"` | passed | yes | new |
| decision-words | constraint | The project's conventions | `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"`, `npx vitest run tests/invariants/command-exits.test.ts` | passed |  | regression |
| decision-words | assumption | The record keeps its keys |  |  |  |  |
| decision-words | assumption | Old records are shown in the new words |  |  |  |  |
| decision-words | assumption | The old gate step and command exit 2 |  |  |  |  |
| task-planning | outcome | A change needs no task list | Every step works without a task list | passed | yes |  |
| task-planning | outcome | A new change starts without one | New writes no task list | passed |  |  |
| task-planning | outcome | Status reports tasks only where there are tasks | Status counts tasks only when there is a progress file | passed |  |  |
| task-planning | outcome | Splitting the work still works | A task list still gives task issues, and its absence is named | passed |  |  |
| task-planning | outcome | The documentation presents tasks as a choice | The documentation says a task list is optional | passed |  |  |
| task-planning | outcome | A change needs no design | Every step works without a design | passed | yes |  |
| task-planning | outcome | A new change starts without a design | New writes no task list, The design template is given on request | passed |  |  |
| task-planning | outcome | The guidance says when a design is worth writing | The guidance says when a design is worth writing | passed |  |  |
| task-planning | criterion | Every step works without a task list | From new to archive at standard risk, Accepted at high risk | passed | yes |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed |  | regression |
| task-planning | scenario | Accepted at high risk | `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"` | passed | yes | new |
| task-planning | criterion | New writes no task list | The files of a new change, The template on request | passed |  |  |
| task-planning | scenario | The files of a new change | `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed |  | regression |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed |  | regression |
| task-planning | criterion | Status counts tasks only when there is a progress file | No progress file, A progress file with two tasks done, A progress file with no task done yet | passed |  |  |
| task-planning | scenario | No progress file | `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed |  | regression |
| task-planning | scenario | A progress file with two tasks done | `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed |  | regression |
| task-planning | scenario | A progress file with no task done yet | `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed |  | regression |
| task-planning | criterion | A task list still gives task issues, and its absence is named | A change with a task list, A change without a task list, A change with a task list is verified and archived | passed |  |  |
| task-planning | scenario | A change with a task list | `npx vitest run tests/task-issues.test.ts` | passed |  | regression |
| task-planning | scenario | A change without a task list | `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed |  | regression |
| task-planning | scenario | A change with a task list is verified and archived | `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed |  | regression |
| task-planning | criterion | A governed change reads as before | Status of a governed change without a progress file, Digests and the tasks gate, Editing a governed design closes its gate | passed |  |  |
| task-planning | scenario | Status of a governed change without a progress file | `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"` | passed |  | regression |
| task-planning | scenario | Digests and the tasks gate | `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before\|progress.md does not affect any gate\|human output shows gates, review, scores and tasks done\|--json has gates, review, report, progress and next"` | passed |  | regression |
| task-planning | scenario | Editing a governed design closes its gate | `npx vitest run tests/change/approvals.test.ts -t "editing an artefact makes its approval and later ones stale"` | passed |  | regression |
| task-planning | criterion | The documentation says a task list is optional | The README and the agent instructions, The tool's own explanation, The walkthrough still replays | passed |  |  |
| task-planning | scenario | The README and the agent instructions | `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed |  | regression |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed |  | regression |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression |
| task-planning | criterion | Every step works without a design | From new to archive at standard risk, At low and at high risk | passed | yes |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed |  | regression |
| task-planning | scenario | At low and at high risk | `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"` | passed | yes | new |
| task-planning | criterion | The design template is given on request | The template on request | passed |  |  |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed |  | regression |
| task-planning | criterion | The guidance says when a design is worth writing | The tool's own explanation, The README, the agent instructions and the walkthrough, The walkthrough still replays | passed |  |  |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed |  | regression |
| task-planning | scenario | The README, the agent instructions and the walkthrough | `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed |  | regression |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression |
| task-planning | criterion | A design, where there is one, keeps working | Edited, verified and archived, The design is not part of the approval | passed |  |  |
| task-planning | scenario | Edited, verified and archived | `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed |  | regression |
| task-planning | scenario | The design is not part of the approval | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed |  | regression |
| task-planning | constraint | Governed changes are unaffected | A governed change reads as before | passed |  |  |
| task-planning | constraint | Nothing about approval changes | A design, where there is one, keeps working, `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts` | passed | yes | regression |
| task-planning | constraint | Changes that have a task list keep working | Status counts tasks only when there is a progress file, A task list still gives task issues, and its absence is named | passed |  |  |
| task-planning | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression |
| task-planning | constraint | Changes that have a design keep working | A design, where there is one, keeps working | passed |  |  |
| task-planning | assumption | The JSON key stays and holds null |  |  |  |  |
| task-planning | assumption | An empty progress file still counts |  |  |  |  |
| task-planning | assumption | Governed status always shows the count |  |  |  |  |
| task-planning | assumption | New has no option for a task list |  |  |  |  |
| task-planning | assumption | The progress file has no template |  |  |  |  |
| task-planning | assumption | The missing task list is a usage error |  |  |  |  |
| task-planning | assumption | Open changes of this repository are left as they are |  |  |  |  |
| task-planning | assumption | The design template stays and says when to write it |  |  |  |  |
| task-planning | assumption | Archived and open designs are left alone |  |  |  |  |
| task-planning | assumption | Rule 5 of the agent instructions covers flow 2 designs |  |  |  |  |

## Baselines

None.

## Failures

None.
