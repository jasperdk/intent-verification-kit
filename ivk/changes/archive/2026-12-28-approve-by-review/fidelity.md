# Fidelity: approve-by-review

Verified: run 17 at 2026-12-28T23:27:08.450Z, 284 of 284 checks passed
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
| decision-prompts | outcome | A step that cannot publish asks nothing | A step that cannot publish stops before it asks | passed |  |  |  |
| decision-prompts | outcome | A failed publish records nothing | A publish that fails before the push takes the record back, A take-back that cannot put a file back says the decision is still there | passed |  |  |  |
| decision-prompts | outcome | A sole code owner merges their own step | The documentation covers a sole code owner | passed |  |  |  |
| decision-prompts | outcome | One approve run asks about several named changes | Several named changes are asked about in full, each on its own | passed |  |  |  |
| decision-prompts | outcome | The run publishes one pull request | The run publishes one pull request of change.yaml files, The documentation shows the form with several changes | passed |  |  |  |
| decision-prompts | outcome | A named change that cannot be asked stops the run before it asks | A change that cannot be asked stops the whole run first | passed |  |  |  |
| decision-prompts | outcome | The documentation shows the run | The documentation shows the form with several changes | passed |  |  |  |
| decision-prompts | outcome | An owner prompt can be read as JSON | An owner prompt is printed on request | passed |  |  |  |
| decision-prompts | outcome | The JSON and the terminal say the same | The terminal and the JSON come from one source | passed |  |  |  |
| decision-prompts | outcome | The prompt shapes have schemas and a page | The prompt shapes have schemas and a page | passed |  |  |  |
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
| decision-prompts | criterion | A summary shows a stored risk that moves | A change without statements and without a rise, A change with a statement | passed |  |  |  |
| decision-prompts | scenario | A change without statements and without a rise | `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"` | passed |  | regression | regression |
| decision-prompts | scenario | A change with a statement | `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"` | passed |  | regression | regression |
| decision-prompts | criterion | Without git or a remote the commands are printed | Not a git repository, No remote, or --no-pr, The local route needs no identity | passed |  |  |  |
| decision-prompts | scenario | Not a git repository | `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed |  | regression | regression |
| decision-prompts | scenario | No remote, or --no-pr | `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"` | passed |  | regression | regression |
| decision-prompts | scenario | The local route needs no identity | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a remote or with --no-pr nothing is checked"` | passed |  | regression | regression |
| decision-prompts | criterion | A step that cannot publish stops before it asks | No git identity, Without a terminal nothing is checked, Half an identity, No gh, or gh not logged in, Everything missing at once, Approve all | passed |  |  |  |
| decision-prompts | scenario | No git identity | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a git identity no owner step asks or records"` | passed |  | regression | regression |
| decision-prompts | scenario | Without a terminal nothing is checked | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a terminal the check does not run"` | passed |  | regression | regression |
| decision-prompts | scenario | Half an identity | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a name without an email is not an identity"` | passed |  | regression | regression |
| decision-prompts | scenario | No gh, or gh not logged in | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"` | passed |  | regression | regression |
| decision-prompts | scenario | Everything missing at once | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: every missing thing is named at once"` | passed |  | regression | regression |
| decision-prompts | scenario | Approve all | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: approve --all asks nothing when it cannot publish"` | passed |  | regression | regression |
| decision-prompts | criterion | A publish that fails before the push takes the record back | The push is refused, The fetch fails, After the push | passed |  |  |  |
| decision-prompts | scenario | The push is refused | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a refused push takes the record back"` | passed |  | regression | regression |
| decision-prompts | scenario | The fetch fails | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a failed fetch takes the record back"` | passed |  | regression | regression |
| decision-prompts | scenario | After the push | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: after the push the record is said to be only here"` | passed |  | regression | regression |
| decision-prompts | criterion | A take-back that cannot put a file back says the decision is still there | The record changed before the take-back | passed |  |  |  |
| decision-prompts | scenario | The record changed before the take-back | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a record changed before the take-back is named, not denied"` | passed |  | regression | regression |
| decision-prompts | criterion | The documentation covers a sole code owner | The page says it | passed |  |  |  |
| decision-prompts | scenario | The page says it | `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: the documentation covers a sole code owner"` | passed |  | regression | regression |
| decision-prompts | criterion | Several named changes are asked about in full, each on its own | Two named changes, one approved, Nothing approved, and --all beside names | passed |  |  |  |
| decision-prompts | scenario | Two named changes, one approved | `npx vitest run tests/commands/approve.test.ts -t "approve several: each named change is asked about in full and bound on its own"` | passed |  | regression | regression |
| decision-prompts | scenario | Nothing approved, and --all beside names | `npx vitest run tests/commands/approve.test.ts -t "approve several: nothing approved exits 1 and --all beside names is a usage error"` | passed |  | regression | regression |
| decision-prompts | criterion | The run publishes one pull request of change.yaml files | Two approvals, one pull request, Printed commands with --no-pr | passed |  |  |  |
| decision-prompts | scenario | Two approvals, one pull request | `npx vitest run tests/commands/approve.test.ts -t "approve several: one pull request holds the change.yaml of each approval"` | passed |  | regression | regression |
| decision-prompts | scenario | Printed commands with --no-pr | `npx vitest run tests/commands/approve.test.ts -t "approve several: --no-pr prints the commands for one commit"` | passed |  | regression | regression |
| decision-prompts | criterion | A change that cannot be asked stops the whole run first | One of three named changes is refused, A name of no change | passed |  |  |  |
| decision-prompts | scenario | One of three named changes is refused | `npx vitest run tests/commands/approve.test.ts -t "approve several: a change that cannot be asked stops the run before it asks"` | passed |  | regression | regression |
| decision-prompts | scenario | A name of no change | `npx vitest run tests/commands/approve.test.ts -t "approve several: a name of no change is a usage error"` | passed |  | regression | regression |
| decision-prompts | criterion | A failure after the answers records nothing for any change | One change is edited while the owner answers, Invalid answers, ended input, a moved loop or a differing tip, Git fails before the push | passed |  |  |  |
| decision-prompts | scenario | One change is edited while the owner answers | `npx vitest run tests/commands/approve.test.ts -t "approve several: an edit to one change records nothing for any"` | passed |  | regression | regression |
| decision-prompts | scenario | Invalid answers, ended input, a moved loop or a differing tip | `npx vitest run tests/commands/approve.test.ts -t "approve several: invalid answers, ended input, a moved loop or a differing tip record nothing for any"` | passed |  | regression | regression |
| decision-prompts | scenario | Git fails before the push | `npx vitest run tests/commands/approve.test.ts -t "approve several: a git failure before the push takes back every approval"` | passed |  | regression | regression |
| decision-prompts | criterion | The guard judges the run's pull request as the single approvals | Several approvals with and without the label | passed |  |  |  |
| decision-prompts | scenario | Several approvals with and without the label | `npx vitest run tests/ci-guard.test.ts -t "approve several: approvals of several changes are judged as the single approvals"` | passed |  | regression | regression |
| decision-prompts | criterion | The documentation shows the form with several changes | The pages give the form | passed |  |  |  |
| decision-prompts | scenario | The pages give the form | `npx vitest run tests/docs.test.ts -t "approve with several changes is documented"` | passed |  | regression | regression |
| decision-prompts | criterion | An owner prompt is printed on request | The approval prompt as JSON, The approval prompt of a change to an existing capability, The acceptance prompt as JSON, The acceptance prompt after the files changed, The verdict prompt as JSON, Without --json the prompt is text, A change the step would refuse, It needs no terminal and asks nothing, A step that is not one | passed |  |  |  |
| decision-prompts | scenario | The approval prompt as JSON | `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt as JSON"` | passed |  | regression | regression |
| decision-prompts | scenario | The approval prompt of a change to an existing capability | `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt of a change to an existing capability"` | passed |  | regression | regression |
| decision-prompts | scenario | The acceptance prompt as JSON | `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt as JSON"` | passed |  | regression | regression |
| decision-prompts | scenario | The acceptance prompt after the files changed | `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt after the files changed"` | passed |  | regression | regression |
| decision-prompts | scenario | The verdict prompt as JSON | `npx vitest run tests/commands/show-prompt.test.ts -t "the verdict prompt as JSON"` | passed |  | regression | regression |
| decision-prompts | scenario | Without --json the prompt is text | `npx vitest run tests/commands/show-prompt.test.ts -t "without --json the prompt is text"` | passed |  | regression | regression |
| decision-prompts | scenario | A change the step would refuse | `npx vitest run tests/commands/show-prompt.test.ts -t "a change the step would refuse"` | passed |  | regression | regression |
| decision-prompts | scenario | It needs no terminal and asks nothing | `npx vitest run tests/commands/show-prompt.test.ts -t "it needs no terminal and asks nothing"` | passed |  | regression | regression |
| decision-prompts | scenario | A step that is not one | `npx vitest run tests/commands/show-prompt.test.ts -t "a step that is not one"` | passed |  | regression | regression |
| decision-prompts | criterion | The terminal and the JSON come from one source | The terminal shows and offers what the JSON holds, The JSON holds nothing the terminal does not show | passed |  |  |  |
| decision-prompts | scenario | The terminal shows and offers what the JSON holds | `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed |  | regression | regression |
| decision-prompts | scenario | The JSON holds nothing the terminal does not show | `npx vitest run tests/commands/show-prompt.test.ts -t "the JSON holds nothing the terminal does not show"` | passed |  | regression | regression |
| decision-prompts | criterion | The prompt shapes have schemas and a page | Each prompt matches its schema, The pages name the schemas | passed |  |  |  |
| decision-prompts | scenario | Each prompt matches its schema | `npx vitest run tests/commands/show-prompt.test.ts -t "each prompt matches its schema"` | passed |  | regression | regression |
| decision-prompts | scenario | The pages name the schemas | `npx vitest run tests/commands/show-prompt.test.ts -t "the pages name the schemas"` | passed |  | regression | regression |
| decision-prompts | criterion | Reading a prompt records nothing | Reading a prompt writes nothing, The owner steps still need a terminal, The hook lets an agent read a prompt, The pages warn a tool that shows less | passed |  |  |  |
| decision-prompts | scenario | Reading a prompt writes nothing | `npx vitest run tests/commands/show-prompt.test.ts -t "reading a prompt writes nothing"` | passed |  | regression | regression |
| decision-prompts | scenario | The owner steps still need a terminal | `npx vitest run tests/commands/show-prompt.test.ts -t "the owner steps still need a terminal"` | passed |  | regression | regression |
| decision-prompts | scenario | The hook lets an agent read a prompt | `npx vitest run tests/commands/show-prompt.test.ts -t "the hook lets an agent read a prompt"` | passed |  | regression | regression |
| decision-prompts | scenario | The pages warn a tool that shows less | `npx vitest run tests/commands/show-prompt.test.ts -t "the pages warn a tool that shows less"` | passed |  | regression | regression |
| decision-prompts | constraint | Failed checks are never a person's choice | Failed checks stop the archive whatever was answered | passed |  |  |  |
| decision-prompts | constraint | The intent is always approved by a person | The intent approval and the terminal check stay | passed |  |  |  |
| decision-prompts | constraint | A person's act still needs a terminal | The intent approval and the terminal check stay, `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: owner steps still refuse without a terminal with the route on"` | passed | yes | baseline | baseline |
| decision-prompts | constraint | Nothing is chosen for the person | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | constraint | The decision is tied to what was shown | Each prompt shows a summary of what is decided | passed |  |  |  |
| decision-prompts | constraint | Offered reasons come from the files, not from an agent | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | constraint | The formats of the records are unchanged | The record holds words in the unchanged formats | passed |  |  |  |
| decision-prompts | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| decision-prompts | constraint | Agents still never record a decision | Only a person at a terminal decides, Only the owner's run publishes and labels, `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: no command records an approval by review"` | passed | yes | baseline | baseline |
| decision-prompts | constraint | Only what the step wrote is committed | An owner step opens its own pull request, The record is laid onto the default branch's files | passed |  |  |  |
| decision-prompts | constraint | The checkout is left as it was once the pull request is open | An owner step opens its own pull request, A publish that fails before the push takes the record back, A take-back that cannot put a file back says the decision is still there | passed |  |  |  |
| decision-prompts | constraint | Git and gh stay optional | Without git or a remote the commands are printed, A step that cannot publish stops before it asks | passed |  |  |  |
| decision-prompts | constraint | The owner-step label still means the owner did it | Only the owner's run publishes and labels | passed |  |  |  |
| decision-prompts | constraint | Each intent is still approved on its own | Approve all asks about each change | passed |  |  |  |
| decision-prompts | constraint | Every check still tests something | `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed |  | regression | regression |
| decision-prompts | constraint | Only the layout changes | The approval summary is set out in numbered sections, Prompt text is wrapped to a bounded width, A summary shows a stored risk that moves | passed |  |  |  |
| decision-prompts | constraint | A resize does not void a decision, an edit still does | A resize is not an edit | passed |  |  |  |
| decision-prompts | constraint | A change that is on the default branch is published as before | A change on the default branch is published as before | passed |  |  |  |
| decision-prompts | constraint | Nothing new is asked | A change new to the default branch is published with its approval | passed |  |  |  |
| decision-prompts | constraint | Nothing that changes is left out | The prompt shows the differences of an existing capability, A removed item is shown with its text and reason | passed |  |  |  |
| decision-prompts | constraint | The approval covers the same files as before | `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"` | passed |  | regression | regression |
| decision-prompts | constraint | Each approval is bound to its own change | Several named changes are asked about in full, each on its own | passed |  |  |  |
| decision-prompts | constraint | A run records every chosen approval or none | A failure after the answers records nothing for any change | passed |  |  |  |
| decision-prompts | constraint | The guard lets nothing new through | The guard judges the run's pull request as the single approvals | passed |  |  |  |
| decision-prompts | constraint | It fits the open changes | The guard judges the run's pull request as the single approvals | passed |  |  |  |
| decision-prompts | constraint | Reading a prompt records nothing | Reading a prompt records nothing | passed |  |  |  |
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
| decision-prompts | assumption | Nothing was recorded only when every file was put back |  |  |  |  |  |
| decision-prompts | assumption | An identity is what git would commit with |  |  |  |  |  |
| decision-prompts | assumption | A refusal for an unready computer exits 1 |  |  |  |  |  |
| decision-prompts | assumption | A host other than GitHub sets its route |  |  |  |  |  |
| decision-prompts | assumption | A step taken back exits 1 |  |  |  |  |  |
| decision-prompts | assumption | Publishing is not part of the prompt |  |  |  |  |  |
| decision-prompts | assumption | Nothing to approve exits 1 |  |  |  |  |  |
| decision-prompts | assumption | One change, the verdict picked |  |  |  |  |  |
| decision-prompts | assumption | Wrapped as for 80 columns |  |  |  |  |  |
| owner-identities | outcome | A project names its owners | A project names its owners in its settings, The owners are documented | passed |  |  |  |
| owner-identities | outcome | Only an owner's step is accepted | The label counts only from a named owner | passed |  |  |  |
| owner-identities | outcome | The names come from the base branch | The names are the base branch's | passed |  |  |  |
| owner-identities | outcome | Changing the names is an owner's step | Changing the names is an owner step's finding | passed |  |  |  |
| owner-identities | outcome | Another's push ends the acceptance | Another's push ends the acceptance | passed |  |  |  |
| owner-identities | outcome | GitHub says who marked a request | The guard asks GitHub about a request with read access only | passed |  |  |  |
| owner-identities | outcome | This repository names its owners | This repository's owners are named | passed |  |  |  |
| owner-identities | outcome | An owner approves an intent by a review | A review that names the change records its intent approval after the merge | passed | yes |  |  |
| owner-identities | outcome | Only what the review saw is approved | The approval holds what the review saw | passed | yes |  |  |
| owner-identities | outcome | Only a named owner's review counts | The counted reviews are each owner's latest decision | passed | yes |  |  |
| owner-identities | outcome | The record says it came from a review | The record names the review | passed | yes |  |  |
| owner-identities | outcome | The route is an owner's setting, off by default | The setting is the owner's and read from before the merge | passed | yes |  |  |
| owner-identities | outcome | What a review proves is written down | The documentation says what a review proves | passed | yes |  |  |
| owner-identities | criterion | A project names its owners in its settings | Reading the names, Broken values | passed |  |  |  |
| owner-identities | scenario | Reading the names | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: reading the names"` | passed |  | regression | regression |
| owner-identities | scenario | Broken values | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: broken values"` | passed |  | regression | regression |
| owner-identities | criterion | The label counts only from a named owner | The owner's own step, Another opened it or added the label, Logins without regard to case, Through the built binary | passed |  |  |  |
| owner-identities | scenario | The owner's own step | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the owner's own step"` | passed |  | regression | regression |
| owner-identities | scenario | Another opened it or added the label | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another opened it or added the label"` | passed |  | regression | regression |
| owner-identities | scenario | Logins without regard to case | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: logins match without regard to case"` | passed |  | regression | regression |
| owner-identities | scenario | Through the built binary | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  | regression | regression |
| owner-identities | criterion | The names are the base branch's | A pull request names its own owner, The tip took a name out | passed |  |  |  |
| owner-identities | scenario | A pull request names its own owner | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the names come from the base branch"` | passed |  | regression | regression |
| owner-identities | scenario | The tip took a name out | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: a name the tip took out does not count"` | passed |  | regression | regression |
| owner-identities | criterion | Changing the names is an owner step's finding | Adding, changing and removing, Another order or case, The first names | passed |  |  |  |
| owner-identities | scenario | Adding, changing and removing | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: changing the names is a finding"` | passed |  | regression | regression |
| owner-identities | scenario | Another order or case | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the same names in another order or case"` | passed |  | regression | regression |
| owner-identities | scenario | The first names | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the first names pass with the label as today"` | passed |  | regression | regression |
| owner-identities | criterion | Another's push ends the acceptance | Pushes before and after the label | passed |  |  |  |
| owner-identities | scenario | Pushes before and after the label | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another's push after the label"` | passed |  | regression | regression |
| owner-identities | criterion | Not knowing fails | What cannot be found out, A base whose settings do not read | passed |  |  |  |
| owner-identities | scenario | What cannot be found out | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: not knowing fails"` | passed |  | regression | regression |
| owner-identities | scenario | A base whose settings do not read | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: names that do not read fail"` | passed |  | regression | regression |
| owner-identities | criterion | Without names nothing changes | The label as today, The workflow as today | passed |  |  |  |
| owner-identities | scenario | The label as today | `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the label counts as today"` | passed |  | regression | regression |
| owner-identities | scenario | The workflow as today | `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the workflow is today's"` | passed |  | regression | regression |
| owner-identities | criterion | The guard workflow gains read access only | The workflow with owners, Either text is current | passed |  |  |  |
| owner-identities | scenario | The workflow with owners | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the workflow with owners reads and nothing more"` | passed |  | regression | regression |
| owner-identities | scenario | Either text is current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: either workflow text is current"` | passed |  | regression | regression |
| owner-identities | criterion | The owners are documented | The pages | passed |  |  |  |
| owner-identities | scenario | The pages | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: documented"` | passed |  | regression | regression |
| owner-identities | criterion | The guard asks GitHub about a request with read access only | The workflow for a request key | passed |  |  |  |
| owner-identities | scenario | The workflow for a request key | `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: the workflow for a request key reads issues and nothing more"` | passed |  | regression | regression |
| owner-identities | criterion | This repository's owners are named | The names and the workflow | passed |  |  |  |
| owner-identities | scenario | The names and the workflow | `npx vitest run tests/self.test.ts -t "this repository names its owners"` | passed |  | regression | regression |
| owner-identities | criterion | A review that names the change records its intent approval after the merge | The owner approves the named change and the pull request is merged, An approving review without the line, Two changes, one named, The named change's intents are not in the pull request | passed | yes |  |  |
| owner-identities | scenario | The owner approves the named change and the pull request is merged | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an owner's review that names the change opens the gate after the merge"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | An approving review without the line | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an approving review that names no change records nothing"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | Two changes, one named | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the change the review names is approved"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | The named change's intents are not in the pull request | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a pull request that does not show the change's intents records nothing"` | passed | yes | new | run 2, replayed |
| owner-identities | criterion | The approval holds what the review saw | The values a terminal approval records, A push after the review changes the intent, Two owners approve at different commits, The default branch moves an amended capability, Pull requests that are not judged | passed | yes |  |  |
| owner-identities | scenario | The values a terminal approval records | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the record holds what a terminal approval records"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | A push after the review changes the intent | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a push that changes the intent after the review records nothing"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | Two owners approve at different commits | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: every counted review must have seen the merged text"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | The default branch moves an amended capability | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a canonical change between the review and the merge records nothing"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | Pull requests that are not judged | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the pull request merged into the default branch is judged"` | passed | yes | new | run 2, replayed |
| owner-identities | criterion | The counted reviews are each owner's latest decision | Reviews that do not count, A later review that was dismissed, A comment review after the approval, Text edited by another | passed | yes |  |  |
| owner-identities | scenario | Reviews that do not count | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: reviews that do not count record nothing"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | A later review that was dismissed | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a dismissed later review records nothing"` | passed | yes | new | run 6, replayed |
| owner-identities | scenario | A comment review after the approval | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a later comment review does not undo an approval"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | Text edited by another | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an edited review text records nothing"` | passed | yes | new | run 8, replayed |
| owner-identities | criterion | The record names the review | Reading a review approval | passed | yes |  |  |
| owner-identities | scenario | Reading a review approval | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the record names the review it came from"` | passed | yes | new | run 2, replayed |
| owner-identities | criterion | The setting is the owner's and read from before the merge | Off by default, A pull request names its own reviewer or turns the route on, A rebase merge, A broken value, Turning the route on | passed | yes |  |  |
| owner-identities | scenario | Off by default | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: without the setting nothing is recorded"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | A pull request names its own reviewer or turns the route on | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a pull request cannot name its own reviewer or turn the route on"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | A rebase merge | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a rebase merge records nothing"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | A broken value | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a broken setting is an error with its line"` | passed | yes | new | run 2, replayed |
| owner-identities | scenario | Turning the route on | `npx vitest run tests/ci-guard.test.ts -t "turning the review route on is an owner step"` | passed | yes | new | run 2, replayed |
| owner-identities | criterion | The documentation says what a review proves | The limits are stated | passed | yes |  |  |
| owner-identities | scenario | The limits are stated | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the documentation says what a review proves"` | passed | yes | new | run 2, replayed |
| owner-identities | constraint | Not knowing fails | Not knowing fails | passed |  |  |  |
| owner-identities | constraint | Without the setting, nothing changes | Without names nothing changes | passed |  |  |  |
| owner-identities | constraint | New access is read-only | The guard workflow gains read access only | passed |  |  |  |
| owner-identities | constraint | Not knowing a request fails | `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: a request the guard cannot read fails"`, `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: no file or environment variable makes a request count"` | passed |  | regression | regression |
| owner-identities | constraint | The pull request cannot change its judge | `npx vitest run tests/ci-guard.test.ts -t "a pull request that changes the review-approval workflow or its script fails"`, `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the tool comes from the default branch before the merge"`, `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the push holds a write credential"`, `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the workflow runs one at a time with the archive job"`, `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a failed push records nothing"` | passed | yes | new | run 2, replayed |
| owner-identities | constraint | Doubt records nothing | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: doubt records nothing"` | passed | yes | new | run 2, replayed |
| owner-identities | constraint | Agents still record nothing | `npx vitest run tests/ci-guard.test.ts -t "an added approval is still a finding with the review route on"` | passed | yes | baseline | baseline |
| owner-identities | constraint | The other owner steps are unchanged | `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a terminal approval works with the route on"` | passed | yes | baseline | baseline |
| owner-identities | assumption | The first names pass as the label does today |  |  |  |  |  |
| owner-identities | assumption | An empty list names no one |  |  |  |  |  |
| owner-identities | assumption | A label is judged whenever it is on |  |  |  |  |  |
| owner-identities | assumption | The stricter names count |  |  |  |  |  |
| owner-identities | assumption | A push at the label's second is after it |  |  |  |  |  |
| owner-identities | assumption | A pull request from another repository cannot be judged |  |  |  |  |  |
| owner-identities | assumption | Read access only where owners are named |  |  |  |  |  |
| owner-identities | assumption | The canonical sentences on the label stay |  |  |  |  |  |
| process-hooks | outcome | The package checks the process itself | The tool-call hook refuses what the script refused, The guard reports what the script reported, The scripts are thin wrappers, The Stop hook answers with the loop, The Claude Code adapter ships outside src/ | passed |  |  |  |
| process-hooks | outcome | One command installs the hooks | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | outcome | Missing or stale hooks are reported | Status names each hook's state, Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | outcome | An agent cannot weaken the hooks unnoticed | Weakening a hook is refused by the hook, Weakening a hook is a guard finding | passed |  |  |  |
| process-hooks | outcome | The owner has a way through | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | outcome | Harnesses are named honestly | The rules are harness-neutral, The Claude Code adapter ships outside src/, The README documents the hooks | passed |  |  |  |
| process-hooks | outcome | The README documents it | The README documents the hooks | passed |  |  |  |
| process-hooks | outcome | The override's pull request holds the edit | The override's pull request carries the owner's edit | passed |  |  |  |
| process-hooks | outcome | A file edit is judged at the file the harness writes | An edit path is read as Claude Code reads it | passed |  |  |  |
| process-hooks | outcome | A protected file is the same file in any letter case | Letter case does not hide a protected file | passed |  |  |  |
| process-hooks | outcome | Every Claude Code tool that runs a shell command is checked | Every shell tool is matched and checked | passed |  |  |  |
| process-hooks | outcome | Claude Code settings it would skip read as turned off | Settings Claude Code would not load read as off | passed |  |  |  |
| process-hooks | outcome | A second tool-call hook cannot change a call after ours | A second tool-call hook is refused | passed |  |  |  |
| process-hooks | outcome | Before a build, the same paths are protected | The unbuilt wrapper reads paths as the hook does | passed |  |  |  |
| process-hooks | outcome | The limits say what is left | The documentation names what is left | passed |  |  |  |
| process-hooks | outcome | The override names the spec it leaves behind | The override names where intent and spec disagree | passed |  |  |  |
| process-hooks | outcome | The hook keeps the refusal record the job's | The hook refuses edits to the refusal record, The written rules name the record | passed |  |  |  |
| process-hooks | outcome | A weakened hook file stops the agent's next call | A weakened hook file refuses the next call | passed |  |  |  |
| process-hooks | outcome | No command the default branch refuses is allowed | The shell rules refuse at least what the base refused | passed |  |  |  |
| process-hooks | outcome | Everyday commands keep passing | Everyday commands pass | passed |  |  |  |
| process-hooks | outcome | Every hook call answers within one budget | One budget per call, and running out refuses | passed |  |  |  |
| process-hooks | outcome | The documentation says what is not promised | The limits name what is not promised | passed |  |  |  |
| process-hooks | outcome | A project can take a harness's hooks from the machine | machine_hooks moves a harness's hooks out of the project | passed |  |  |  |
| process-hooks | outcome | Only the owner switches it on | Switching it on is the owner's | passed |  |  |  |
| process-hooks | outcome | Hooks status reports the machine's hook | Status reads the machine's settings | passed |  |  |  |
| process-hooks | outcome | The repository's ivk judges every call | The project's ivk version judges | passed |  |  |  |
| process-hooks | outcome | Project settings cannot undo the machine's hook | Project settings stay checked beside the machine's hook | passed |  |  |  |
| process-hooks | outcome | The machine's entry is protected like a project's | The machine's entry is protected | passed |  |  |  |
| process-hooks | outcome | The documentation says what is given up | The documentation names the setting and what it gives up | passed |  |  |  |
| process-hooks | outcome | A shell write to a hook file inside the temporary folder passes | Only a shell write to a hook file inside the temporary folder passes | passed |  |  |  |
| process-hooks | outcome | The project's hook files are named | The project's hook files include its git data and outside settings | passed |  |  |  |
| process-hooks | outcome | A refusal says what to do | A refusal names the way that passes | passed |  |  |  |
| process-hooks | outcome | The documentation says where scratch work may write | The documentation says where scratch work may write | passed |  |  |  |
| process-hooks | outcome | An agent's approving review is refused | The hook refuses an approving review and the recording script | passed | yes |  |  |
| process-hooks | criterion | The tool-call hook refuses what the script refused | Owner commands and protected files, Through the built binary | passed |  |  |  |
| process-hooks | scenario | Owner commands and protected files | `npx vitest run tests/claude-hook.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | Through the built binary | `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed |  | regression | regression |
| process-hooks | criterion | The guard reports what the script reported | Findings A to D, Through the built binary in a git repository | passed |  |  |  |
| process-hooks | scenario | Findings A to D | `npx vitest run tests/ci-guard.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | Through the built binary in a git repository | `npx vitest run tests/commands/guard.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The scripts are thin wrappers | The wrappers run the CLI, Not built yet | passed |  |  |  |
| process-hooks | scenario | The wrappers run the CLI | `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed |  | regression | regression |
| process-hooks | scenario | Not built yet | `npx vitest run tests/scripts.test.ts -t "not built"` | passed |  | regression | regression |
| process-hooks | criterion | The Stop hook answers with the loop | Continue and stop | passed |  |  |  |
| process-hooks | scenario | Continue and stop | `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed |  | regression | regression |
| process-hooks | criterion | Install writes the hooks and keeps what was there | Into existing settings, Run twice, Settings that do not parse, Dry run | passed |  |  |  |
| process-hooks | scenario | Into existing settings | `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed |  | regression | regression |
| process-hooks | scenario | Run twice | `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed |  | regression | regression |
| process-hooks | scenario | Settings that do not parse | `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed |  | regression | regression |
| process-hooks | scenario | Dry run | `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed |  | regression | regression |
| process-hooks | criterion | The pre-push hook is opt-in | Asked for and not | passed |  |  |  |
| process-hooks | scenario | Asked for and not | `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed |  | regression | regression |
| process-hooks | criterion | Status names each hook's state | All current, Missing, stale and disabled | passed |  |  |  |
| process-hooks | scenario | All current | `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed |  | regression | regression |
| process-hooks | scenario | Missing, stale and disabled | `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed |  | regression | regression |
| process-hooks | criterion | Validate warns about hooks once they are installed | A stale entry | passed |  |  |  |
| process-hooks | scenario | A stale entry | `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed |  | regression | regression |
| process-hooks | criterion | Weakening a hook is refused by the hook | Edits of the settings, Shell commands | passed |  |  |  |
| process-hooks | scenario | Edits of the settings | `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed |  | regression | regression |
| process-hooks | scenario | Shell commands | `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed |  | regression | regression |
| process-hooks | criterion | Weakening a hook is a guard finding | Removed, altered and added | passed |  |  |  |
| process-hooks | scenario | Removed, altered and added | `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed |  | regression | regression |
| process-hooks | criterion | The owner applies an edit at a terminal | No terminal, Confirmed and declined, Not an approved file, or an approval smuggled in, An agent cannot run it | passed |  |  |  |
| process-hooks | scenario | No terminal | `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed |  | regression | regression |
| process-hooks | scenario | Confirmed and declined | `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed |  | regression | regression |
| process-hooks | scenario | Not an approved file, or an approval smuggled in | `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed |  | regression | regression |
| process-hooks | scenario | An agent cannot run it | `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed |  | regression | regression |
| process-hooks | criterion | The rules are harness-neutral | Called without a harness, No harness code under src/ | passed |  |  |  |
| process-hooks | scenario | Called without a harness | `npx vitest run tests/hooks/rules.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | No harness code under src/ | `npx vitest run tests/loop/no-harness.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The Claude Code adapter ships outside src/ | Packed and found | passed |  |  |  |
| process-hooks | scenario | Packed and found | `npx vitest run tests/hooks/harness.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The README documents the hooks | The sections exist | passed |  |  |  |
| process-hooks | scenario | The sections exist | `npx vitest run tests/readme.test.ts -t "hooks"` | passed |  | regression | regression |
| process-hooks | criterion | The override's pull request carries the owner's edit | A fact of change.yaml, A change.yaml edit that changes no fact, An intent file, The default branch moved on | passed |  |  |  |
| process-hooks | scenario | A fact of change.yaml | `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed |  | regression | regression |
| process-hooks | scenario | A change.yaml edit that changes no fact | `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed |  | regression | regression |
| process-hooks | scenario | An intent file | `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed |  | regression | regression |
| process-hooks | scenario | The default branch moved on | `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed |  | regression | regression |
| process-hooks | criterion | An owner step never opens an empty pull request | The record is already on the default branch | passed |  |  |  |
| process-hooks | scenario | The record is already on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed |  | regression | regression |
| process-hooks | criterion | An edit path is read as Claude Code reads it | Claude Code's spellings of a protected file | passed |  |  |  |
| process-hooks | scenario | Claude Code's spellings of a protected file | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: edit spellings"` | passed |  | regression | regression |
| process-hooks | criterion | Letter case does not hide a protected file | Another case on a case-blind file system, A case-aware file system is unchanged | passed |  |  |  |
| process-hooks | scenario | Another case on a case-blind file system | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-blind"` | passed |  | regression | regression |
| process-hooks | scenario | A case-aware file system is unchanged | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-aware"` | passed |  | regression | regression |
| process-hooks | criterion | Every shell tool is matched and checked | Every shell tool, An older matcher is out of date | passed |  |  |  |
| process-hooks | scenario | Every shell tool | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell tools"` | passed |  | regression | regression |
| process-hooks | scenario | An older matcher is out of date | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: stale matcher"` | passed |  | regression | regression |
| process-hooks | criterion | Settings Claude Code would not load read as off | Settings that keep our entries but would be skipped, A setting nobody knows yet | passed |  |  |  |
| process-hooks | scenario | Settings that keep our entries but would be skipped | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"` | passed |  | regression | regression |
| process-hooks | scenario | A setting nobody knows yet | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unknown setting"` | passed |  | regression | regression |
| process-hooks | criterion | A second tool-call hook is refused | Adding a sibling hook or a plugin, Other edits of the settings pass | passed |  |  |  |
| process-hooks | scenario | Adding a sibling hook or a plugin | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"` | passed |  | regression | regression |
| process-hooks | scenario | Other edits of the settings pass | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: other settings edits"` | passed |  | regression | regression |
| process-hooks | criterion | The unbuilt wrapper reads paths as the hook does | Spellings before a build, Shell tools and hook files before a build | passed |  |  |  |
| process-hooks | scenario | Spellings before a build | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"` | passed |  | regression | regression |
| process-hooks | scenario | Shell tools and hook files before a build | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt shell"` | passed |  | regression | regression |
| process-hooks | criterion | The documentation names what is left | The limits are listed | passed |  |  |  |
| process-hooks | scenario | The limits are listed | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"` | passed |  | regression | regression |
| process-hooks | criterion | The override names where intent and spec disagree | An outcome a criterion serves is removed, An added outcome no criterion serves, Intent and spec still agree | passed |  |  |  |
| process-hooks | scenario | An outcome a criterion serves is removed | `npx vitest run tests/commands/override.test.ts -t "names the spec criteria an edit leaves without their outcome"` | passed |  | regression | regression |
| process-hooks | scenario | An added outcome no criterion serves | `npx vitest run tests/commands/override.test.ts -t "names an added outcome no criterion serves"` | passed |  | regression | regression |
| process-hooks | scenario | Intent and spec still agree | `npx vitest run tests/commands/override.test.ts -t "says nothing of the spec when intent and spec still agree"` | passed |  | regression | regression |
| process-hooks | criterion | The hook refuses edits to the refusal record | An agent edits the record | passed |  |  |  |
| process-hooks | scenario | An agent edits the record | `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"` | passed |  | regression | regression |
| process-hooks | criterion | The written rules name the record | The rule the hook cites names the record | passed |  |  |  |
| process-hooks | scenario | The rule the hook cites names the record | `npx vitest run tests/docs.test.ts -t "the hook rules name refused.yaml beside loop.yaml"` | passed |  | regression | regression |
| process-hooks | criterion | A weakened hook file refuses the next call | Weakened by any means, Restoring passes, Honest changes of hook files, Stopping while weakened, Nothing to compare with | passed |  |  |  |
| process-hooks | scenario | Weakened by any means | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: weakened by any means"` | passed |  | regression | regression |
| process-hooks | scenario | Restoring passes | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: restoring passes"` | passed |  | regression | regression |
| process-hooks | scenario | Honest changes of hook files | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: honest changes of hook files"` | passed |  | regression | regression |
| process-hooks | scenario | Stopping while weakened | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: stopping while weakened"` | passed |  | regression | regression |
| process-hooks | scenario | Nothing to compare with | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to compare with"` | passed |  | regression | regression |
| process-hooks | criterion | The shell rules refuse at least what the base refused | The base's refusals hold, The recording is the base's | passed |  |  |  |
| process-hooks | scenario | The base's refusals hold | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the base's refusals hold"` | passed |  | regression | regression |
| process-hooks | scenario | The recording is the base's | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the recording is the base's"` | passed |  | regression | regression |
| process-hooks | criterion | Everyday commands pass | The everyday set passes | passed |  |  |  |
| process-hooks | scenario | The everyday set passes | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the everyday set passes"` | passed |  | regression | regression |
| process-hooks | criterion | One budget per call, and running out refuses | Out of time is a refusal, Every call within the budget | passed |  |  |  |
| process-hooks | scenario | Out of time is a refusal | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: out of time is a refusal"` | passed |  | regression | regression |
| process-hooks | scenario | Every call within the budget | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"` | passed |  | regression | regression |
| process-hooks | criterion | The limits name what is not promised | The limits are listed | passed |  |  |  |
| process-hooks | scenario | The limits are listed | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the limits are listed"` | passed |  | regression | regression |
| process-hooks | criterion | Install writes what it wrote before | Nothing to reinstall | passed |  |  |  |
| process-hooks | scenario | Nothing to reinstall | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to reinstall"` | passed |  | regression | regression |
| process-hooks | criterion | machine_hooks moves a harness's hooks out of the project | Install leaves the harness's files out, Removing the files is no finding, The workflow stays the project's, A value validate refuses | passed |  |  |  |
| process-hooks | scenario | Install leaves the harness's files out | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: install writes no file of a machine harness"` | passed |  | regression | regression |
| process-hooks | scenario | Removing the files is no finding | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard does not report a machine harness's files removed"` | passed |  | regression | regression |
| process-hooks | scenario | The workflow stays the project's | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard workflow stays protected"` | passed |  | regression | regression |
| process-hooks | scenario | A value validate refuses | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate refuses a value that is not a list of chosen harnesses"` | passed |  | regression | regression |
| process-hooks | criterion | Switching it on is the owner's | An agent's edit that adds a harness, Taking it off first does not open the machine's entry, A pull request that switches it on | passed |  |  |  |
| process-hooks | scenario | An agent's edit that adds a harness | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the hook refuses an agent switching it on"` | passed |  | regression | regression |
| process-hooks | scenario | Taking it off first does not open the machine's entry | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: taking it off first does not open the machine's entry"` | passed |  | regression | regression |
| process-hooks | scenario | A pull request that switches it on | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard reports switching it on"` | passed |  | regression | regression |
| process-hooks | criterion | Status reads the machine's settings | A machine with the hook, A machine without it, or with it stale or off, Validate is the same on every machine | passed |  |  |  |
| process-hooks | scenario | A machine with the hook | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports the machine's hook as current"` | passed |  | regression | regression |
| process-hooks | scenario | A machine without it, or with it stale or off | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports a machine without the hook"` | passed |  | regression | regression |
| process-hooks | scenario | Validate is the same on every machine | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate does not depend on the machine"` | passed |  | regression | regression |
| process-hooks | criterion | The project's ivk version judges | Another version on the machine, The same version with another build suffix, A project ivk that fails, An agent's edit of the project's ivk, The project's ivk not installed, A project that does not bring ivk | passed |  |  |  |
| process-hooks | scenario | Another version on the machine | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: another version hands the call to the project's ivk"` | passed |  | regression | regression |
| process-hooks | scenario | The same version with another build suffix | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a build suffix is not another version"` | passed |  | regression | regression |
| process-hooks | scenario | A project ivk that fails | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk that fails refuses"` | passed |  | regression | regression |
| process-hooks | scenario | An agent's edit of the project's ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the project's ivk is not an agent's to edit"` | passed |  | regression | regression |
| process-hooks | scenario | The project's ivk not installed | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk not installed refuses all but npm ci"` | passed |  | regression | regression |
| process-hooks | scenario | A project that does not bring ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project that does not bring ivk is reported"` | passed |  | regression | regression |
| process-hooks | criterion | Project settings stay checked beside the machine's hook | Turning hooks off or adding a hook in the project | passed |  |  |  |
| process-hooks | scenario | Turning hooks off or adding a hook in the project | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: project settings cannot undo the machine's hook"` | passed |  | regression | regression |
| process-hooks | criterion | The machine's entry is protected | Edits of the machine's settings, The installed entry protects itself, An unrelated project may still remove its packages, A pnpm-linked install of the project's ivk, A file-linked install of the project's ivk, The modules a flat install imports, The modules a pnpm install imports, The lookup of the imported modules cannot be steered, A nearer copy in a flat install, A nearer copy in a pnpm install, Changing package.json first does not open the project's ivk, Without the setting nothing changes | passed |  |  |  |
| process-hooks | scenario | Edits of the machine's settings | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the machine's entry is protected"` | passed |  | regression | regression |
| process-hooks | scenario | The installed entry protects itself | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the installed entry protects itself"` | passed |  | regression | regression |
| process-hooks | scenario | An unrelated project may still remove its packages | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: an unrelated project may still remove its packages"` | passed |  | regression | regression |
| process-hooks | scenario | A pnpm-linked install of the project's ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a pnpm-linked install of the project's ivk is protected"` | passed |  | regression | regression |
| process-hooks | scenario | A file-linked install of the project's ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a file-linked install of the project's ivk is protected"` | passed |  | regression | regression |
| process-hooks | scenario | The modules a flat install imports | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a flat install of the project's ivk imports are protected"` | passed |  | regression | regression |
| process-hooks | scenario | The modules a pnpm install imports | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a pnpm install of the project's ivk imports are protected"` | passed |  | regression | regression |
| process-hooks | scenario | The lookup of the imported modules cannot be steered | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the lookup of the modules the project's ivk imports cannot be steered"` | passed |  | regression | regression |
| process-hooks | scenario | A nearer copy in a flat install | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a flat install is refused"` | passed |  | regression | regression |
| process-hooks | scenario | A nearer copy in a pnpm install | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a pnpm install is refused"` | passed |  | regression | regression |
| process-hooks | scenario | Changing package.json first does not open the project's ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: changing package.json first does not open the project's ivk"` | passed |  | regression | regression |
| process-hooks | scenario | Without the setting nothing changes | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: user settings are unchecked without the setting"` | passed |  | regression | regression |
| process-hooks | criterion | The documentation names the setting and what it gives up | The pages | passed |  |  |  |
| process-hooks | scenario | The pages | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the documentation describes the setting"` | passed |  | regression | regression |
| process-hooks | criterion | Only a shell write to a hook file inside the temporary folder passes | Writes inside the temporary folder, Writes outside it keep today's refusal, The project's hook files reached from inside the temporary folder, The project's hook folders reached from inside the temporary folder, git in a clone | passed |  |  |  |
| process-hooks | scenario | Writes inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write inside the temporary folder passes in every harness"` | passed |  | regression | regression |
| process-hooks | scenario | Writes outside it keep today's refusal | `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write outside the temporary folder keeps today's refusal"` | passed |  | regression | regression |
| process-hooks | scenario | The project's hook files reached from inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files reached from inside the temporary folder stay refused"` | passed |  | regression | regression |
| process-hooks | scenario | The project's hook folders reached from inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook folders reached from inside the temporary folder stay refused"` | passed |  | regression | regression |
| process-hooks | scenario | git in a clone | `npx vitest run tests/scratch-copies/rules.test.ts -t "git in a clone passes only without a work-tree or git-data option"` | passed |  | regression | regression |
| process-hooks | criterion | The project's hook files include its git data and outside settings | Settings and git data named by the environment | passed |  |  |  |
| process-hooks | scenario | Settings and git data named by the environment | `npx vitest run tests/scratch-copies/places.test.ts -t "the project's hook files include its git data and outside settings"` | passed |  | regression | regression |
| process-hooks | criterion | A refusal names the way that passes | Refusals near the temporary folder | passed |  |  |  |
| process-hooks | scenario | Refusals near the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"` | passed |  | regression | regression |
| process-hooks | criterion | The documentation says where scratch work may write | The pages say it | passed |  |  |  |
| process-hooks | scenario | The pages say it | `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name the temporary-folder case for hook files"` | passed |  | regression | regression |
| process-hooks | criterion | Every other rule answers as before | Other refusals inside the temporary folder | passed |  |  |  |
| process-hooks | scenario | Other refusals inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside the temporary folder"` | passed |  | regression | regression |
| process-hooks | criterion | The hook refuses an approving review and the recording script | An approving review, the recording script and a comment review | passed | yes |  |  |
| process-hooks | scenario | An approving review, the recording script and a comment review | `npx vitest run tests/hooks/rules.test.ts -t "an approving review and the recording script are refused and a comment review passes"` | passed | yes | new | run 11, replayed |
| process-hooks | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| process-hooks | constraint | Same rules, one source | The tool-call hook refuses what the script refused, The guard reports what the script reported | passed |  |  |  |
| process-hooks | constraint | Never an agent-settable bypass | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | constraint | Existing settings are kept | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | constraint | The CLI behaves as before | Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | constraint | No owner step opens an empty pull request | An owner step never opens an empty pull request | passed |  |  |  |
| process-hooks | constraint | The installed hooks stay as they are | Install writes what it wrote before | passed |  |  |  |
| process-hooks | constraint | Nothing else that main refuses passes | Only a shell write to a hook file inside the temporary folder passes | passed |  |  |  |
| process-hooks | constraint | No other rule is loosened | Every other rule answers as before | passed |  |  |  |
| process-hooks | assumption | Deviation: the Claude Code hook logic is not under src/ |  |  |  |  |  |
| process-hooks | assumption | validate warns only once hooks are installed |  |  |  |  |  |
| process-hooks | assumption | The override performs the edit |  |  |  |  |  |
| process-hooks | assumption | The guard's owner-step switch stays an environment variable |  |  |  |  |  |
| process-hooks | assumption | The approvals of an overridden change.yaml are those of the default branch |  |  |  |  |  |
| process-hooks | assumption | The machine's settings are the adapter's to name |  |  |  |  |  |
| process-hooks | assumption | Machine hooks stay protected when present in the project |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Owner prompts are built once | project | current | `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- decision-prompts / constraint / A person's act still needs a terminal: approve, accept and verdict already refuse without a terminal; the route changes none of them, and the test holds that with the route on
- decision-prompts / constraint / Agents still never record a decision: no command records an approval by review before or after this change; the test keeps it so once the recording module exists
- owner-identities / constraint / Agents still record nothing: the guard already fails an added approval; the test holds that it still does with the route on
- owner-identities / constraint / The other owner steps are unchanged: ivk approve is unchanged; the test holds that it still works with the route on

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | 0 | 0 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 0 ms | 7 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | 0 | 0 ms | 14 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | 0 | 0 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | 0 | 0 ms | 30 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | 0 | 0 ms | 31 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "marks stand on the numbered lines"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed | 0 | 0 ms | 9 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "one sentence of an item changes"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "a section changes"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "no changed word is missing"` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/approval-changes.test.ts -t "only the layout of an item differs"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "the documentation shows the prompt of a changed capability"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "a removed item is shown"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "unchanged text is counted"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a remote or with --no-pr nothing is checked"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a git identity no owner step asks or records"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a terminal the check does not run"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a name without an email is not an identity"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: every missing thing is named at once"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: approve --all asks nothing when it cannot publish"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a refused push takes the record back"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a failed fetch takes the record back"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: after the push the record is said to be only here"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a record changed before the take-back is named, not denied"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: the documentation covers a sole code owner"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: each named change is asked about in full and bound on its own"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: nothing approved exits 1 and --all beside names is a usage error"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: one pull request holds the change.yaml of each approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: --no-pr prints the commands for one commit"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: a change that cannot be asked stops the run before it asks"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: a name of no change is a usage error"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: an edit to one change records nothing for any"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: invalid answers, ended input, a moved loop or a differing tip record nothing for any"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: a git failure before the push takes back every approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "approve several: approvals of several changes are judged as the single approvals"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "approve with several changes is documented"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt as JSON"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt of a change to an existing capability"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt as JSON"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt after the files changed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the verdict prompt as JSON"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "without --json the prompt is text"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "a change the step would refuse"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "it needs no terminal and asks nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "a step that is not one"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the JSON holds nothing the terminal does not show"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "each prompt matches its schema"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the pages name the schemas"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "reading a prompt writes nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the owner steps still need a terminal"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the hook lets an agent read a prompt"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the pages warn a tool that shows less"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: owner steps still refuse without a terminal with the route on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: no command records an approval by review"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: reading the names"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: broken values"` | passed | 0 | 0 ms | 6 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the owner's own step"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another opened it or added the label"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: logins match without regard to case"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the names come from the base branch"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: a name the tip took out does not count"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: changing the names is a finding"` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the same names in another order or case"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the first names pass with the label as today"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: another's push after the label"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: not knowing fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: names that do not read fail"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the label counts as today"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/owner-identities-unset.test.ts -t "owner-identities: without owners the workflow is today's"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the workflow with owners reads and nothing more"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: either workflow text is current"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: documented"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: the workflow for a request key reads issues and nothing more"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/self.test.ts -t "this repository names its owners"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an owner's review that names the change opens the gate after the merge"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an approving review that names no change records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the change the review names is approved"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a pull request that does not show the change's intents records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the record holds what a terminal approval records"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a push that changes the intent after the review records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: every counted review must have seen the merged text"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a canonical change between the review and the merge records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the pull request merged into the default branch is judged"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: reviews that do not count record nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a dismissed later review records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a later comment review does not undo an approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: an edited review text records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the record names the review it came from"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: without the setting nothing is recorded"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a pull request cannot name its own reviewer or turn the route on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a rebase merge records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a broken setting is an error with its line"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "turning the review route on is an owner step"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the documentation says what a review proves"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: a request the guard cannot read fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "risk-policy-origin: no file or environment variable makes a request count"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "a pull request that changes the review-approval workflow or its script fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the tool comes from the default branch before the merge"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: only the push holds a write credential"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: the workflow runs one at a time with the archive job"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a failed push records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: doubt records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "an added approval is still a finding with the review route on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/approve-by-review.test.ts -t "approve-by-review: a terminal approval works with the route on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts` | passed | 0 | 0 ms | 203 |
| `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts` | passed | 0 | 0 ms | 46 |
| `npx vitest run tests/commands/guard.test.ts` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "not built"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | 0 | 0 ms | 9 |
| `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed | 0 | 0 ms | 19 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed | 0 | 0 ms | 23 |
| `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts` | passed | 0 | 0 ms | 24 |
| `npx vitest run tests/loop/no-harness.test.ts` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/hooks/harness.test.ts` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/readme.test.ts -t "hooks"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: edit spellings"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-blind"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-aware"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell tools"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: stale matcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unknown setting"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: other settings edits"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt shell"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "names the spec criteria an edit leaves without their outcome"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "names an added outcome no criterion serves"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "says nothing of the spec when intent and spec still agree"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the hook rules name refused.yaml beside loop.yaml"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: weakened by any means"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: restoring passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: honest changes of hook files"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: stopping while weakened"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to compare with"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the base's refusals hold"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the recording is the base's"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the everyday set passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: out of time is a refusal"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the limits are listed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to reinstall"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: install writes no file of a machine harness"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard does not report a machine harness's files removed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard workflow stays protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate refuses a value that is not a list of chosen harnesses"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the hook refuses an agent switching it on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: taking it off first does not open the machine's entry"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard reports switching it on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports the machine's hook as current"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports a machine without the hook"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate does not depend on the machine"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: another version hands the call to the project's ivk"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a build suffix is not another version"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk that fails refuses"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the project's ivk is not an agent's to edit"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk not installed refuses all but npm ci"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project that does not bring ivk is reported"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: project settings cannot undo the machine's hook"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the machine's entry is protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the installed entry protects itself"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: an unrelated project may still remove its packages"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a pnpm-linked install of the project's ivk is protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a file-linked install of the project's ivk is protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a flat install of the project's ivk imports are protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a pnpm install of the project's ivk imports are protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the lookup of the modules the project's ivk imports cannot be steered"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a flat install is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a pnpm install is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: changing package.json first does not open the project's ivk"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: user settings are unchecked without the setting"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the documentation describes the setting"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write inside the temporary folder passes in every harness"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write outside the temporary folder keeps today's refusal"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files reached from inside the temporary folder stay refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook folders reached from inside the temporary folder stay refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "git in a clone passes only without a work-tree or git-data option"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/places.test.ts -t "the project's hook files include its git data and outside settings"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name the temporary-folder case for hook files"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside the temporary folder"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts -t "an approving review and the recording script are refused and a comment review passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 0 ms | 1 |

## Dropped checks

None.

## Failures

None.
