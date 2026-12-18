# Fidelity: owner-step-preflight

Verified: run 6 at 2026-12-18T07:14:38.404Z, 164 of 164 checks passed
Removed: 4 item(s), in the rows marked removed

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
| decision-prompts | outcome | A step that cannot publish asks nothing | A step that cannot publish stops before it asks | passed | yes |  |  |
| decision-prompts | outcome | A failed publish records nothing | A publish that fails before the push takes the record back, A take-back that cannot put a file back says the decision is still there | passed | yes |  |  |
| decision-prompts | outcome | A sole code owner merges their own step | The documentation covers a sole code owner | passed | yes |  |  |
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
| decision-prompts | scenario | Approve all | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed |  | regression | run 1 |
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
| decision-prompts | criterion | A summary shows a stored risk that moves | A change without statements and without a rise, A change with a statement | passed |  |  |  |
| decision-prompts | scenario | A change without statements and without a rise | `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"` | passed |  | regression | regression |
| decision-prompts | scenario | A change with a statement | `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"` | passed |  | regression | regression |
| decision-prompts | criterion | Without git or a remote the commands are printed | Not a git repository, No remote, or --no-pr, The local route needs no identity | passed | yes |  |  |
| decision-prompts | scenario | Not a git repository | `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | yes | baseline | baseline |
| decision-prompts | scenario | No remote, or --no-pr | `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"` | passed | yes | baseline | baseline |
| decision-prompts | scenario | The local route needs no identity | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a remote or with --no-pr nothing is checked"` | passed | yes | baseline | baseline |
| decision-prompts | criterion | A step that cannot publish stops before it asks | No git identity, Without a terminal nothing is checked, Half an identity, No gh, or gh not logged in, Everything missing at once, Approve all | passed | yes |  |  |
| decision-prompts | scenario | No git identity | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a git identity no owner step asks or records"` | passed | yes | new | run 1 |
| decision-prompts | scenario | Without a terminal nothing is checked | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a terminal the check does not run"` | passed | yes | baseline | baseline |
| decision-prompts | scenario | Half an identity | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a name without an email is not an identity"` | passed | yes | new | run 1 |
| decision-prompts | scenario | No gh, or gh not logged in | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"` | passed | yes | new | run 1 |
| decision-prompts | scenario | Everything missing at once | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: every missing thing is named at once"` | passed | yes | new | run 1 |
| decision-prompts | scenario | Approve all | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: approve --all asks nothing when it cannot publish"` | passed | yes | new | run 1 |
| decision-prompts | criterion | A publish that fails before the push takes the record back | The push is refused, The fetch fails, After the push | passed | yes |  |  |
| decision-prompts | scenario | The push is refused | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a refused push takes the record back"` | passed | yes | new | run 1 |
| decision-prompts | scenario | The fetch fails | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a failed fetch takes the record back"` | passed | yes | new | run 1 |
| decision-prompts | scenario | After the push | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: after the push the record is said to be only here"` | passed | yes | new | run 1 |
| decision-prompts | criterion | A take-back that cannot put a file back says the decision is still there | The record changed before the take-back | passed | yes |  |  |
| decision-prompts | scenario | The record changed before the take-back | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a record changed before the take-back is named, not denied"` | passed | yes | new | run 5 |
| decision-prompts | criterion | The documentation covers a sole code owner | The page says it | passed | yes |  |  |
| decision-prompts | scenario | The page says it | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: the documentation covers a sole code owner"` | passed | yes | new | run 1 |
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
| decision-prompts | constraint | The checkout is left as it was once the pull request is open | An owner step opens its own pull request, A publish that fails before the push takes the record back, A take-back that cannot put a file back says the decision is still there | passed | yes |  |  |
| decision-prompts | constraint | Git and gh stay optional | Without git or a remote the commands are printed, A step that cannot publish stops before it asks | passed | yes |  |  |
| decision-prompts | constraint | The owner-step label still means the owner did it | Only the owner's run publishes and labels | passed |  |  |  |
| decision-prompts | constraint | Each intent is still approved on its own | Approve all asks about each change | passed |  |  |  |
| decision-prompts | constraint | Every check still tests something | `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed |  | regression | regression |
| decision-prompts | constraint | Only the layout changes | The approval summary is set out in numbered sections, Prompt text is wrapped to a bounded width, A summary shows a stored risk that moves | passed |  |  |  |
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
| decision-prompts | assumption | Nothing was recorded only when every file was put back |  |  | yes |  |  |
| decision-prompts | assumption | An identity is what git would commit with |  |  | yes |  |  |
| decision-prompts | assumption | A refusal for an unready computer exits 1 |  |  | yes |  |  |
| decision-prompts | assumption | A host other than GitHub sets its route |  |  | yes |  |  |
| decision-prompts | assumption | A step taken back exits 1 |  |  | yes |  |  |
| ivk | outcome | Intent lives in the repository | Intent and spec live in the repository | passed |  |  |  |
| ivk | outcome | Every change follows one workflow | Every change follows one workflow | passed |  |  |  |
| ivk | outcome | A person's decisions are enforced by gates | A person's decisions are enforced by gates | passed |  |  |  |
| ivk | outcome | Every archived change is checked and recorded | Every archived change is checked and recorded | passed |  |  |  |
| ivk | outcome | What is asked scales with risk | What is asked scales with risk | passed |  |  |  |
| ivk | outcome | The tool is built with itself | The tool is built with itself | passed |  |  |  |
| ivk | outcome | Wrong usage exits 2 for every command | Every usage error exits 2 | passed |  |  |  |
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
| ivk | criterion | Every usage error exits 2 | A typo in loop is not keep working, Each kind of parser error, JSON, help and version, The documentation says so | passed |  |  |  |
| ivk | scenario | A typo in loop is not keep working | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: loop typo exits 2"` | passed |  | regression | regression |
| ivk | scenario | Each kind of parser error | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: parser errors exit 2"` | passed |  | regression | regression |
| ivk | scenario | JSON, help and version | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: json help version"` | passed |  | regression | regression |
| ivk | scenario | The documentation says so | `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: usage exit documented"` | passed |  | regression | regression |
| ivk | constraint | No OpenSpec dependency | `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed |  | regression | regression |
| ivk | constraint | Platform | `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| ivk | constraint | Minimal dependencies | `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed |  | regression | regression |
| ivk | constraint | Plain files only | `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"`, `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote or with --no-pr"`, `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands\|publish.via command runs the publish command and nothing else publishes"` | passed | yes | baseline | baseline |
| ivk | constraint | Agent-drivable | `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed |  | regression | regression |
| ivk | constraint | Failures are clear and leave nothing half-written | Every archived change is checked and recorded | passed |  |  |  |
| ivk | assumption | Existing tests, declared as baselines |  |  |  |  |  |
| ivk | assumption | Building with the tool is shown by its traces |  |  |  |  |  |
| owner-step-publishing | outcome | The publish route is a setting | publish.via chooses the route of an owner step, Only the github route checks git and gh before asking | passed | yes |  |  |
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
| owner-step-publishing | scenario | Every owner step | `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"` | passed |  | regression | regression |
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
| owner-step-publishing | criterion | A project without the setting is unchanged | The github route and its fallbacks, Without gh, validate and the guard | passed | yes |  |  |
| owner-step-publishing | scenario | The github route and its fallbacks | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`, `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"` | passed | yes | baseline | baseline |
| owner-step-publishing | scenario | Without gh | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"` | passed | yes | new | run 1 |
| owner-step-publishing | scenario | validate and the guard | `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"` | passed |  | regression | regression |
| owner-step-publishing | criterion | An owner step stops on an unknown publish key | A misspelled key stops the step, A decision can still be recorded | passed |  |  |  |
| owner-step-publishing | scenario | A misspelled key stops the step | `npx vitest run tests/publish-providers.test.ts -t "an unknown publish key stops the step before it asks"` | passed |  | regression | regression |
| owner-step-publishing | scenario | A decision can still be recorded | `npx vitest run tests/publish-providers.test.ts -t "with an unknown publish key the no-pr option still records"` | passed |  | regression | regression |
| owner-step-publishing | criterion | Only the github route checks git and gh before asking | github named, none and command check nothing | passed | yes |  |  |
| owner-step-publishing | scenario | github named | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: publish.via github checks before asking"` | passed | yes | new | run 1 |
| owner-step-publishing | scenario | none and command check nothing | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: publish.via none and command check nothing"` | passed | yes | baseline | baseline |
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
| decision-prompts | criterion | Without git, a remote or gh the commands are printed | Not a git repository, No remote, no gh, or --no-pr, The push is refused | removed | yes |  |  |
| decision-prompts | scenario | Not a git repository | `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | removed | yes |  |  |
| decision-prompts | scenario | No remote, no gh, or --no-pr | `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | removed | yes |  |  |
| decision-prompts | scenario | The push is refused | `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | removed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: owner-step-publishing#R9 "A project without the setting is unchanged"

## Baselines

- decision-prompts / scenario / Not a git repository: unchanged since `owner-step-pr`
- decision-prompts / scenario / No remote, or --no-pr: the two routes print as before; only the case without `gh` left this test
- decision-prompts / scenario / The local route needs no identity: neither route reads the identity or `gh` today; the check guards that the new check stays off them
- decision-prompts / scenario / Without a terminal nothing is checked: the terminal check comes first today; the check guards that the new check keeps that order
- ivk / constraint / Plain files only: state has been in plain files since the seed, and the publish route a setting since `publish-providers`; only a test title changed
- owner-step-publishing / scenario / The github route and its fallbacks: these tests describe the route as it was before the setting existed
- owner-step-publishing / scenario / none and command check nothing: neither route reads the identity or `gh` today; the check guards that the new check stays off them

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | 0 | 802 ms | 4 |
| `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | 0 | 772 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | 0 | 726 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | 0 | 863 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 844 ms | 7 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | 0 | 895 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | 0 | 797 ms | 3 |
| `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | 0 | 652 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | 0 | 1033 ms | 5 |
| `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | 0 | 723 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | 0 | 774 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | 0 | 774 ms | 2 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | 0 | 749 ms | 3 |
| `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | 0 | 818 ms | 14 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | 0 | 776 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | 0 | 762 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | 0 | 1406 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | 0 | 993 ms | 5 |
| `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | 0 | 8877 ms | 30 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed | 0 | 749 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"` | passed | 0 | 788 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed | 0 | 756 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed | 0 | 737 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed | 0 | 857 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed | 0 | 855 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 1320 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed | 0 | 1251 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"` | passed | 0 | 1986 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed | 0 | 1703 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed | 0 | 1300 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed | 0 | 1619 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed | 0 | 1856 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed | 0 | 2402 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed | 0 | 1505 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed | 0 | 814 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed | 0 | 1243 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | 0 | 713 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | 0 | 731 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | 0 | 741 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | 0 | 841 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | 0 | 784 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | 0 | 6109 ms | 31 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | 0 | 1021 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | 0 | 812 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | 0 | 777 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | 0 | 846 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "marks stand on the numbered lines"` | passed | 0 | 723 ms | 1 |
| `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 751 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed | 0 | 630 ms | 2 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed | 0 | 638 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed | 0 | 832 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 1047 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed | 0 | 824 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed | 0 | 833 ms | 9 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed | 0 | 1217 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed | 0 | 1440 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed | 0 | 1680 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed | 0 | 1344 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed | 0 | 1705 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed | 0 | 1239 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed | 0 | 1074 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed | 0 | 957 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed | 0 | 1664 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 1249 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "one sentence of an item changes"` | passed | 0 | 845 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "a section changes"` | passed | 0 | 877 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "no changed word is missing"` | passed | 0 | 2924 ms | 5 |
| `npx vitest run tests/approval-changes.test.ts -t "only the layout of an item differs"` | passed | 0 | 769 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "the documentation shows the prompt of a changed capability"` | passed | 0 | 729 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "a removed item is shown"` | passed | 0 | 754 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "unchanged text is counted"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | 0 | 751 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"` | passed | 0 | 1224 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a remote or with --no-pr nothing is checked"` | passed | 0 | 1015 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a git identity no owner step asks or records"` | passed | 0 | 1839 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a terminal the check does not run"` | passed | 0 | 1484 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a name without an email is not an identity"` | passed | 0 | 1006 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"` | passed | 0 | 1270 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: every missing thing is named at once"` | passed | 0 | 982 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: approve --all asks nothing when it cannot publish"` | passed | 0 | 1044 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a refused push takes the record back"` | passed | 0 | 1779 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a failed fetch takes the record back"` | passed | 0 | 1070 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: after the push the record is said to be only here"` | passed | 0 | 1333 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a record changed before the take-back is named, not denied"` | passed | 0 | 1838 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: the documentation covers a sole code owner"` | passed | 0 | 1079 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 1033 ms | 2 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | 0 | 1116 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"` | passed | 0 | 1203 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk\|a new-format capability: outcomes, constraints\|own repository validates"` | passed | 0 | 1407 ms | 3 |
| `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"` | passed | 0 | 9417 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval\|without an approval is refused before anything runs"` | passed | 0 | 781 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"` | passed | 0 | 810 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"` | passed | 0 | 807 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused\|a shell command that records an acceptance is refused\|a shell command that records a verdict is refused\|recording the intent approval of a flow 2 change is refused\|recording an acceptance on a flow 2 change is refused\|a verdict line is refused, and allowed"` | passed | 0 | 944 ms | 110 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts` | passed | 0 | 5332 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1\|a high change whose checks fail is not archived"` | passed | 0 | 824 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs\|is refused before anything runs"` | passed | 0 | 895 ms | 8 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line\|a second archive is a no-op\|a later verdict is appended and wins"` | passed | 0 | 816 ms | 3 |
| `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts\|isPerformer refuses\|a performer named as a person is refused"` | passed | 0 | 839 ms | 11 |
| `npx vitest run tests/own-intents.test.ts -t "failure: "` | passed | 0 | 2893 ms | 2 |
| `npx vitest run tests/atomic.test.ts -t "a write that fails half way\|a process killed while writing leaves\|every record writer in src writes through writeAtomic"` | passed | 0 | 776 ms | 3 |
| `npx vitest run tests/intent/intent-file.test.ts -t "low with only\|standard without Domain Context is missing-element\|high requires all six"` | passed | 0 | 648 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk\|accept: not asked at high risk when every row is checked\|accept: no acceptance, when a row is unchecked"` | passed | 0 | 721 ms | 3 |
| `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates\|ledger and canonical files pass ledger --check"` | passed | 0 | 1007 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"` | passed | 0 | 686 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"` | passed | 0 | 658 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: loop typo exits 2"` | passed | 0 | 1019 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: parser errors exit 2"` | passed | 0 | 1648 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: json help version"` | passed | 0 | 1216 ms | 1 |
| `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: usage exit documented"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml\|package: an ES module for Node 26 or later"` | passed | 0 | 696 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch\|publish: without a remote or with --no-pr"` | passed | 0 | 1851 ms | 2 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands\|publish.via command runs the publish command and nothing else publishes"` | passed | 0 | 1555 ms | 2 |
| `npx vitest run tests/own-intents.test.ts -t "read commands: "` | passed | 0 | 6089 ms | 2 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands"` | passed | 0 | 1421 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via command runs the publish command and nothing else publishes"` | passed | 0 | 1469 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via github opens the labelled pull request"` | passed | 0 | 1309 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the no-pr option prints the commands whatever the route is"` | passed | 0 | 1283 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the command route works outside a git repository"` | passed | 0 | 958 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "an unusable publish setting stops the step before it asks"` | passed | 0 | 1397 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"` | passed | 0 | 1619 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"` | passed | 0 | 1084 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"` | passed | 0 | 2203 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"` | passed | 0 | 1174 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a failing publish command is reported and the decision stands"` | passed | 0 | 1109 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a missing publish program is reported"` | passed | 0 | 1132 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a publish command past the time limit is stopped and reported"` | passed | 0 | 2963 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the report shows the last 20 lines of output"` | passed | 0 | 1430 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"` | passed | 0 | 995 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate reports an unknown publish key as an error"` | passed | 0 | 843 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes"` | passed | 0 | 912 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"` | passed | 0 | 1146 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed publish route or command"` | passed | 0 | 891 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed file the publish command names"` | passed | 0 | 807 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard names package.json when the publish command is an npm script"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "only the owner-step label waives a changed publish route"` | passed | 0 | 819 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a head whose publish route cannot be read"` | passed | 0 | 800 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the documentation describes the publish routes"` | passed | 0 | 749 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the GitLab recipe publishes an approval"` | passed | 0 | 1478 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the publish command runs only after a person answered"` | passed | 0 | 1989 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a publish command sees the records already written"` | passed | 0 | 2776 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"` | passed | 0 | 1061 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "an unknown publish key stops the step before it asks"` | passed | 0 | 1408 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "with an unknown publish key the no-pr option still records"` | passed | 0 | 1471 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: publish.via github checks before asking"` | passed | 0 | 1061 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: publish.via none and command check nothing"` | passed | 0 | 1314 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 999 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1346 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 903 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1243 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 783 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2116 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 708 ms | 1 |

## Dropped checks

None.

## Failures

None.
