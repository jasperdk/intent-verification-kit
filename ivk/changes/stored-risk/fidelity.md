# Fidelity: stored-risk

Verified: run 4 at 2026-12-14T11:10:38.112Z, 146 of 146 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| decision-prompts | outcome | A person is asked only when there is a real choice | The documentation states the rule and the prompts, An acceptance is asked only when a row is unchecked, Status and approve say whether an acceptance will be asked | passed |  |  |  |
| decision-prompts | outcome | The record shows whether a person decided | An archive nobody accepted is recorded as not accepted | passed |  |  |  |
| decision-prompts | outcome | The summary is in the prompt | Each prompt shows a summary of what is decided, The documentation states the rule and the prompts | passed |  |  |  |
| decision-prompts | outcome | A decision is picked from a few options | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | outcome | A reason is picked, not composed | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | outcome | The record still reads in words | The record holds words in the unchanged formats | passed |  |  |  |
| decision-prompts | outcome | No ratings | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | outcome | Every pending approval in one sitting | Approve all asks about each change | passed |  |  |  |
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
| decision-prompts | criterion | Approve all asks about each change | Two changes, one approved, An old change is skipped with the message, No default answer, A change edited while asked | passed |  |  |  |
| decision-prompts | scenario | Two changes, one approved | `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed |  | regression | regression |
| decision-prompts | scenario | An old change is skipped with the message | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"` | passed |  | regression | regression |
| decision-prompts | scenario | No default answer | `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed |  | regression | regression |
| decision-prompts | scenario | A change edited while asked | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed |  | regression | regression |
| decision-prompts | criterion | Only a person at a terminal decides | Piped input, The hook refuses it | passed |  |  |  |
| decision-prompts | scenario | Piped input | `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed |  | regression | regression |
| decision-prompts | scenario | The hook refuses it | `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed |  | regression | regression |
| decision-prompts | criterion | An owner step opens its own pull request | An approval is published, A file edited before the restore is kept, Every owner step publishes, Approve all is one pull request, Unrelated changes stay put | passed |  |  |  |
| decision-prompts | scenario | An approval is published | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed |  | regression | regression |
| decision-prompts | scenario | A file edited before the restore is kept | `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed |  | regression | regression |
| decision-prompts | scenario | Every owner step publishes | `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"` | passed |  | regression | regression |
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
| decision-prompts | criterion | The tests of accept say accept | Where the tests are | passed |  |  |  |
| decision-prompts | scenario | Where the tests are | `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed |  | regression | regression |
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
| decision-prompts | criterion | A summary shows a stored risk that moves | A change without statements and without a rise, A change with a statement | passed | yes |  |  |
| decision-prompts | scenario | A change without statements and without a rise | `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"` | passed | yes | baseline | baseline |
| decision-prompts | scenario | A change with a statement | `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"` | passed | yes | new | run 1 |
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
| decision-prompts | constraint | Only the layout changes | The approval summary is set out in numbered sections, Prompt text is wrapped to a bounded width, A summary shows a stored risk that moves | passed | yes |  |  |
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
| decision-prompts | assumption | The test file of the old name goes with it |  |  |  |  |  |
| intent-format | outcome | Six elements recognised | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Itemised criteria and constraints | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Code blocks ignored | Old-format files are parsed into elements and items | passed |  |  |  |
| intent-format | outcome | Canonical capabilities keep their validation risk | A capability is checked at its own risk | passed |  |  |  |
| intent-format | outcome | Stored risk never falls | A capability is checked at its own risk | passed | yes |  |  |
| intent-format | outcome | A delta is applied to the canonical intent | Deltas are applied as text | passed |  |  |  |
| intent-format | outcome | Deltas that do not fit are reported | Deltas that do not fit are reported | passed |  |  |  |
| intent-format | outcome | The merged intent is what is validated | Deltas that do not fit are reported | passed |  |  |  |
| intent-format | outcome | Structural mistakes reported | Structural mistakes are errors | passed |  |  |  |
| intent-format | outcome | An old-format canonical intent is named, not judged | An old-format canonical intent is named, not judged | passed |  |  |  |
| intent-format | outcome | Machine-readable results | Results are readable by tools | passed |  |  |  |
| intent-format | outcome | Self-validation | The repository checks itself | passed |  |  |  |
| intent-format | criterion | Old-format files are parsed into elements and items | Windows line endings and lower-case heading, A criterion with two scenarios, An example inside a fence, Empty or misplaced text | passed |  |  |  |
| intent-format | scenario | Windows line endings and lower-case heading | `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated\|title and six elements"` | passed |  | regression | regression |
| intent-format | scenario | A criterion with two scenarios | `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios\|constraints are itemised"` | passed |  | regression | regression |
| intent-format | scenario | An example inside a fence | `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored\|a fence line with an info string does not close\|a fence closes only with the same character\|up to three spaces of indent"` | passed |  | regression | regression |
| intent-format | scenario | Empty or misplaced text | `npx vitest run tests/intent/parse.test.ts -t "empty input\|a criterion outside Success Criteria is not an item"` | passed |  | regression | regression |
| intent-format | criterion | A capability is checked at its own risk | A low-risk capability in a standard-default project, A capability without stored risk, Stored risk that is not a risk class, The risk option, A low-risk edit to a standard capability, A new capability keeps the change's risk, An approved statement lowers it | passed | yes |  |  |
| intent-format | scenario | A low-risk capability in a standard-default project | `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"` | passed |  | regression | regression |
| intent-format | scenario | A capability without stored risk | `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default\|default risk comes from config.yaml"` | passed |  | regression | regression |
| intent-format | scenario | Stored risk that is not a risk class | `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"` | passed |  | regression | regression |
| intent-format | scenario | The risk option | `npx vitest run tests/commands/validate.test.ts -t "risk overrides\|invalid --risk exits 2\|risk comes from change.yaml"` | passed |  | regression | regression |
| intent-format | scenario | A low-risk edit to a standard capability | `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls\|a replaced capability with no stored risk keeps at least the project default\|storedRisk never falls"` | passed |  | regression | regression |
| intent-format | scenario | A new capability keeps the change's risk | `npx vitest run tests/change/merged.test.ts -t "storedRisk never falls below the canonical risk"` | passed | yes | baseline | baseline |
| intent-format | scenario | An approved statement lowers it | `npx vitest run tests/stored-risk.test.ts -t "a statement lowers the stored risk"` | passed | yes | new | run 1 |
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
| intent-format | constraint | Pure core | `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"` | passed |  | regression | regression |
| intent-format | constraint | No Markdown library | `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module\|runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| intent-format | constraint | Complete files remain valid | `npx vitest run tests/commands/validate.test.ts tests/archive/archive.test.ts -t "a complete intent may replace an old-format canonical intent\|one change with a delta for one capability and a complete file for another"` | passed |  | regression | regression |
| intent-format | constraint | Applying is text surgery, not regeneration | Deltas are applied as text | passed |  |  |  |
| intent-format | constraint | One line on failure | `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed |  | regression | regression |
| intent-format | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| intent-format | assumption | A canonical intent in neither format |  |  |  |  |  |
| invariant-tests | outcome | The rules are written down as rules | The invariants are listed in one file | passed |  |  |  |
| invariant-tests | outcome | Gates hold for step sequences nobody wrote by hand | The intent gate follows what the approval covers, A later gate is never open while an earlier one is closed | passed |  |  |  |
| invariant-tests | outcome | Nothing unverified is published | Archive publishes only what was approved, verified and reviewed, A refused archive publishes nothing, The ledger only grows and stored risk never falls | passed | yes |  |  |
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
| invariant-tests | criterion | The ledger only grows and stored risk never falls | Two changes on one capability at generated risks, Steps that are not an archive, A second change with a generated risk statement | passed | yes |  |  |
| invariant-tests | scenario | Two changes on one capability at generated risks | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | Steps that are not an archive | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  | regression | regression |
| invariant-tests | scenario | A second change with a generated risk statement | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed | yes | new | run 1 |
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
| invariant-tests | constraint | Tests only | `npx vitest run tests/invariant-tests-scope.test.ts -t "nothing outside the tests uses the invariant tests"` | passed | yes | baseline | baseline |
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
| stored-risk | outcome | An approved change can state a lower risk | A risk statement sets the archived risk | passed | yes |  |  |
| stored-risk | outcome | One approval can lower many | A change of risk statements only | passed | yes |  |  |
| stored-risk | outcome | The owner sees every move | The prompts show every move | passed | yes |  |  |
| stored-risk | outcome | Agents propose it | Agents are told to propose a statement | passed | yes |  |  |
| stored-risk | criterion | A risk statement sets the archived risk | Lowered, Kept where the change would raise it, A statement that would raise, A malformed statement, A statement another archive overtook, Archived without a canonical intent | passed | yes |  |  |
| stored-risk | scenario | Lowered | `npx vitest run tests/stored-risk.test.ts -t "a statement lowers the stored risk"` | passed | yes | new | run 1 |
| stored-risk | scenario | Kept where the change would raise it | `npx vitest run tests/stored-risk.test.ts -t "a statement keeps a risk the change would raise"` | passed | yes | new | run 1 |
| stored-risk | scenario | A statement that would raise | `npx vitest run tests/stored-risk.test.ts -t "a statement may not raise"` | passed | yes | new | run 1 |
| stored-risk | scenario | A malformed statement | `npx vitest run tests/stored-risk.test.ts -t "malformed statements are reported"` | passed | yes | new | run 1 |
| stored-risk | scenario | A statement another archive overtook | `npx vitest run tests/stored-risk.test.ts -t "a statement another archive overtook is a warning"` | passed | yes | new | run 1 |
| stored-risk | scenario | Archived without a canonical intent | `npx vitest run tests/stored-risk.test.ts -t "archive refuses a statement for a capability that does not exist"` | passed | yes | new | run 1 |
| stored-risk | criterion | A change of risk statements only | Three capabilities lowered at once, Asked as today | passed | yes |  |  |
| stored-risk | scenario | Three capabilities lowered at once | `npx vitest run tests/stored-risk.test.ts -t "a change of statements only is validated, verified and archived"` | passed | yes | new | run 1 |
| stored-risk | scenario | Asked as today | `npx vitest run tests/stored-risk.test.ts -t "a change of statements only asks for an acceptance only as today"` | passed | yes | new | run 1 |
| stored-risk | criterion | The prompts show every move | A lowering and a rise | passed | yes |  |  |
| stored-risk | scenario | A lowering and a rise | `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"` | passed | yes | new | run 1 |
| stored-risk | criterion | Agents are told to propose a statement | The instructions | passed | yes |  |  |
| stored-risk | scenario | The instructions | `npx vitest run tests/stored-risk.test.ts -t "the instructions propose a statement"` | passed | yes | new | run 1 |
| stored-risk | constraint | Only the owner's approval lowers a risk | `npx vitest run tests/stored-risk.test.ts -t "editing a statement closes the intent gate"`, `npx vitest run tests/guard/approved-archive.test.ts -t "a stored risk lower than the approved statements give is a finding the label does not cover"` | passed | yes | new | run 1 |
| stored-risk | constraint | The owner decides on the risk they saw | `npx vitest run tests/stored-risk.test.ts -t "a stored risk that moved after the approval closes the gate"` | passed | yes | new | run 1 |
| stored-risk | constraint | The change itself gets no easier | `npx vitest run tests/stored-risk.test.ts -t "the change is held to the stored risk from before it"` | passed | yes | new | run 1 |
| stored-risk | constraint | No new routine step | `npx vitest run tests/stored-risk.test.ts -t "without statements the approval hash and the archive are as before"` | passed | yes | baseline | baseline |
| stored-risk | assumption | The statement is a list in change.yaml |  |  | yes |  |  |
| stored-risk | assumption | A capability named in a statement is touched |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- decision-prompts / scenario / A change without statements and without a rise: the prompts of a change that moves no stored risk have no stored-risk section today
- intent-format / scenario / A new capability keeps the change's risk: a new capability has been stored at the change's risk since `governed-walkthrough`
- invariant-tests / constraint / Tests only: nothing under src/, bin/ or scripts/ has used the invariant tests since generated-invariant-tests wrote them
- stored-risk / constraint / No new routine step: a change without risk statements is approved and archived today exactly as this test expects

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | 0 | 772 ms | 4 |
| `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | 0 | 772 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | 0 | 745 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | 0 | 839 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 810 ms | 7 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | 0 | 865 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | 0 | 792 ms | 3 |
| `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | 0 | 643 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | 0 | 1028 ms | 5 |
| `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | 0 | 740 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | 0 | 753 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | 0 | 741 ms | 2 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | 0 | 728 ms | 3 |
| `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | 0 | 782 ms | 14 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | 0 | 752 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | 0 | 732 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | 0 | 996 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | 0 | 984 ms | 5 |
| `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | 0 | 8705 ms | 30 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed | 0 | 918 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"` | passed | 0 | 911 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed | 0 | 747 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed | 0 | 724 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed | 0 | 1041 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed | 0 | 981 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 1354 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed | 0 | 1347 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"` | passed | 0 | 2074 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed | 0 | 1654 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed | 0 | 1359 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed | 0 | 1729 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed | 0 | 2412 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed | 0 | 2670 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | 0 | 1082 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed | 0 | 1954 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed | 0 | 1848 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed | 0 | 1720 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed | 0 | 1016 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed | 0 | 1269 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | 0 | 714 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | 0 | 766 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | 0 | 715 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | 0 | 813 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | 0 | 785 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | 0 | 5229 ms | 31 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | 0 | 1051 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | 0 | 784 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | 0 | 791 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | 0 | 888 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "marks stand on the numbered lines"` | passed | 0 | 682 ms | 1 |
| `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 703 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed | 0 | 783 ms | 1 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed | 0 | 722 ms | 2 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed | 0 | 803 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed | 0 | 946 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 799 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed | 0 | 904 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed | 0 | 934 ms | 9 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed | 0 | 1484 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed | 0 | 1509 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed | 0 | 1569 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed | 0 | 1269 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed | 0 | 1733 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed | 0 | 1266 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed | 0 | 1143 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed | 0 | 1055 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed | 0 | 1046 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 907 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "one sentence of an item changes"` | passed | 0 | 757 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "a section changes"` | passed | 0 | 775 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "no changed word is missing"` | passed | 0 | 1462 ms | 5 |
| `npx vitest run tests/approval-changes.test.ts -t "only the layout of an item differs"` | passed | 0 | 684 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "the documentation shows the prompt of a changed capability"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "a removed item is shown"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "unchanged text is counted"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"` | passed | 0 | 794 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 633 ms | 2 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | 0 | 673 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated\|title and six elements"` | passed | 0 | 681 ms | 2 |
| `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios\|constraints are itemised"` | passed | 0 | 647 ms | 2 |
| `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored\|a fence line with an info string does not close\|a fence closes only with the same character\|up to three spaces of indent"` | passed | 0 | 653 ms | 5 |
| `npx vitest run tests/intent/parse.test.ts -t "empty input\|a criterion outside Success Criteria is not an item"` | passed | 0 | 660 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"` | passed | 0 | 779 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default\|default risk comes from config.yaml"` | passed | 0 | 818 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "risk overrides\|invalid --risk exits 2\|risk comes from change.yaml"` | passed | 0 | 884 ms | 4 |
| `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls\|a replaced capability with no stored risk keeps at least the project default\|storedRisk never falls"` | passed | 0 | 824 ms | 4 |
| `npx vitest run tests/change/merged.test.ts -t "storedRisk never falls below the canonical risk"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a statement lowers the stored risk"` | passed | 0 | 747 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing\|delta issues are reported against the delta file"` | passed | 0 | 835 ms | 2 |
| `npx vitest run tests/intent/section-delta.test.ts -t "delta-item-exists\|delta-removal-without-reason\|delta-unknown-operation\|delta-replace-not-allowed"` | passed | 0 | 691 ms | 4 |
| `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability\|a delta for a capability that does not exist is reported"` | passed | 0 | 816 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "a delta against an old-format canonical intent is refused"` | passed | 0 | 1593 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "intent.md and delta.md together are reported"` | passed | 0 | 1231 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only outcome is reported for the merged intent"` | passed | 0 | 1289 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"` | passed | 0 | 1313 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "mislevelled-heading"` | passed | 0 | 916 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "empty-element"` | passed | 0 | 935 ms | 2 |
| `npx vitest run tests/intent/intent-file.test.ts -t "duplicate-element\|duplicate-item for outcomes and for constraints\|missing-title"` | passed | 0 | 924 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "outside a project exits 2\|unreadable config exits 2 without a stack trace\|missing path exits 2"` | passed | 0 | 1033 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "warnings alone exit 0\|clean project exits 0"` | passed | 0 | 880 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "errors exit 1 and name the file\|issue lines carry path, line, level and code"` | passed | 0 | 833 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "json shape is stable and files are sorted"` | passed | 0 | 824 ms | 1 |
| `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | 0 | 801 ms | 1 |
| `npx vitest run tests/earlier-workflow.test.ts -t "an old-format canonical intent gets one warning and is outlined"` | passed | 0 | 1086 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical\|removes an outcome\|modifies an intent constraint"` | passed | 0 | 734 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "replaces the prose section"` | passed | 0 | 697 ms | 4 |
| `npx vitest run tests/intent/section-delta.test.ts -t "CRLF canonical with an LF delta\|a canonical without a final newline\|an item followed by a fenced block"` | passed | 0 | 731 ms | 3 |
| `npx vitest run tests/intent/section-delta.test.ts -t "a delta that does not fit leaves the canonical text unchanged"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module\|runtime dependencies are commander and yaml"` | passed | 0 | 759 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts tests/archive/archive.test.ts -t "a complete intent may replace an old-format canonical intent\|one change with a delta for one capability and a complete file for another"` | passed | 0 | 810 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | 0 | 2860 ms | 2 |
| `npx vitest run tests/invariants/list.test.ts` | passed | 0 | 660 ms | 12 |
| `npx vitest run tests/invariants/gate-sequences.test.ts` | passed | 0 | 3126 ms | 1 |
| `npx vitest run tests/invariants/gate-order.test.ts` | passed | 0 | 1026 ms | 1 |
| `npx vitest run tests/invariants/archive-sequences.test.ts` | passed | 0 | 4034 ms | 1 |
| `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run\|archive: it runs the checks when the last run failed"` | passed | 0 | 616 ms | 2 |
| `npx vitest run tests/invariants/ledger-risk.test.ts` | passed | 0 | 7182 ms | 1 |
| `npx vitest run tests/invariants/parsers.test.ts` | passed | 0 | 767 ms | 4 |
| `npx vitest run tests/invariants/command-exits.test.ts` | passed | 0 | 8396 ms | 1 |
| `npx vitest run tests/invariants/harness.test.ts` | passed | 0 | 654 ms | 14 |
| `npx vitest run tests/invariants/pinned.test.ts` | passed | 0 | 743 ms | 3 |
| `npx vitest run tests/invariants/report.test.ts` | passed | 0 | 11895 ms | 6 |
| `npx vitest run tests/invariants/determinism.test.ts` | passed | 0 | 2112 ms | 34 |
| `npx vitest run tests/invariant-tests-scope.test.ts -t "nothing outside the tests uses the invariant tests"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/invariants/model-independence.test.ts` | passed | 0 | 611 ms | 5 |
| `npx vitest run tests/invariants/labelled.test.ts` | passed | 0 | 643 ms | 5 |
| `node tests/invariants/support/budget.mjs` | passed | 0 | 17466 ms | - |
| `npx vitest run tests/stored-risk.test.ts -t "a statement keeps a risk the change would raise"` | passed | 0 | 783 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a statement may not raise"` | passed | 0 | 718 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "malformed statements are reported"` | passed | 0 | 834 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a statement another archive overtook is a warning"` | passed | 0 | 732 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "archive refuses a statement for a capability that does not exist"` | passed | 0 | 691 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a change of statements only is validated, verified and archived"` | passed | 0 | 766 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a change of statements only asks for an acceptance only as today"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "the instructions propose a statement"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "editing a statement closes the intent gate"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "a stored risk lower than the approved statements give is a finding the label does not cover"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a stored risk that moved after the approval closes the gate"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "the change is held to the stored risk from before it"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "without statements the approval hash and the archive are as before"` | passed | 0 | 758 ms | 1 |

## Dropped checks

None.

## Failures

None.
