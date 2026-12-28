# Fidelity: owner-prompts-json

Verified: run 5 at 2026-12-28T07:47:04.213Z, 131 of 131 checks passed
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
| decision-prompts | outcome | An owner prompt can be read as JSON | An owner prompt is printed on request | passed | yes |  |  |
| decision-prompts | outcome | The JSON and the terminal say the same | The terminal and the JSON come from one source | passed | yes |  |  |
| decision-prompts | outcome | The prompt shapes have schemas and a page | The prompt shapes have schemas and a page | passed | yes |  |  |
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
| decision-prompts | criterion | An owner prompt is printed on request | The approval prompt as JSON, The approval prompt of a change to an existing capability, The acceptance prompt as JSON, The acceptance prompt after the files changed, The verdict prompt as JSON, Without --json the prompt is text, A change the step would refuse, It needs no terminal and asks nothing, A step that is not one | passed | yes |  |  |
| decision-prompts | scenario | The approval prompt as JSON | `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt as JSON"` | passed | yes | new | run 3 |
| decision-prompts | scenario | The approval prompt of a change to an existing capability | `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt of a change to an existing capability"` | passed | yes | new | run 3 |
| decision-prompts | scenario | The acceptance prompt as JSON | `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt as JSON"` | passed | yes | new | run 3 |
| decision-prompts | scenario | The acceptance prompt after the files changed | `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt after the files changed"` | passed | yes | new | run 3 |
| decision-prompts | scenario | The verdict prompt as JSON | `npx vitest run tests/commands/show-prompt.test.ts -t "the verdict prompt as JSON"` | passed | yes | new | run 3 |
| decision-prompts | scenario | Without --json the prompt is text | `npx vitest run tests/commands/show-prompt.test.ts -t "without --json the prompt is text"` | passed | yes | new | run 3 |
| decision-prompts | scenario | A change the step would refuse | `npx vitest run tests/commands/show-prompt.test.ts -t "a change the step would refuse"` | passed | yes | new | run 3 |
| decision-prompts | scenario | It needs no terminal and asks nothing | `npx vitest run tests/commands/show-prompt.test.ts -t "it needs no terminal and asks nothing"` | passed | yes | new | run 3 |
| decision-prompts | scenario | A step that is not one | `npx vitest run tests/commands/show-prompt.test.ts -t "a step that is not one"` | passed | yes | new | run 3 |
| decision-prompts | criterion | The terminal and the JSON come from one source | The terminal shows and offers what the JSON holds, The JSON holds nothing the terminal does not show | passed | yes |  |  |
| decision-prompts | scenario | The terminal shows and offers what the JSON holds | `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | yes | new | run 3 |
| decision-prompts | scenario | The JSON holds nothing the terminal does not show | `npx vitest run tests/commands/show-prompt.test.ts -t "the JSON holds nothing the terminal does not show"` | passed | yes | new | run 3 |
| decision-prompts | criterion | The prompt shapes have schemas and a page | Each prompt matches its schema, The pages name the schemas | passed | yes |  |  |
| decision-prompts | scenario | Each prompt matches its schema | `npx vitest run tests/commands/show-prompt.test.ts -t "each prompt matches its schema"` | passed | yes | new | run 3 |
| decision-prompts | scenario | The pages name the schemas | `npx vitest run tests/commands/show-prompt.test.ts -t "the pages name the schemas"` | passed | yes | new | run 3 |
| decision-prompts | criterion | Reading a prompt records nothing | Reading a prompt writes nothing, The owner steps still need a terminal, The hook lets an agent read a prompt, The pages warn a tool that shows less | passed | yes |  |  |
| decision-prompts | scenario | Reading a prompt writes nothing | `npx vitest run tests/commands/show-prompt.test.ts -t "reading a prompt writes nothing"` | passed | yes | new | run 3 |
| decision-prompts | scenario | The owner steps still need a terminal | `npx vitest run tests/commands/show-prompt.test.ts -t "the owner steps still need a terminal"` | passed | yes | baseline | baseline |
| decision-prompts | scenario | The hook lets an agent read a prompt | `npx vitest run tests/commands/show-prompt.test.ts -t "the hook lets an agent read a prompt"` | passed | yes | baseline | baseline |
| decision-prompts | scenario | The pages warn a tool that shows less | `npx vitest run tests/commands/show-prompt.test.ts -t "the pages warn a tool that shows less"` | passed | yes | new | run 3 |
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
| decision-prompts | constraint | Reading a prompt records nothing | Reading a prompt records nothing | passed | yes |  |  |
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
| decision-prompts | assumption | Publishing is not part of the prompt |  |  | yes |  |  |
| decision-prompts | assumption | Nothing to approve exits 1 |  |  | yes |  |  |
| decision-prompts | assumption | One change, the verdict picked |  |  | yes |  |  |
| decision-prompts | assumption | Wrapped as for 80 columns |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| Owner prompts are built once | project | added | `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | red |
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- decision-prompts / scenario / The owner steps still need a terminal: the three steps refuse input that is not a terminal since decision-prompts; this change must leave that as it is
- decision-prompts / scenario / The hook lets an agent read a prompt: the hook refuses only the owner commands by name and lets `ivk show` through, as it does `ivk status`; this change keeps that and adds `--prompt`

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | 0 | 3299 ms | 4 |
| `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | 0 | 3100 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | 0 | 2449 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | 0 | 3248 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 3874 ms | 7 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | 0 | 3584 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | 0 | 2743 ms | 3 |
| `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | 0 | 2080 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | 0 | 4167 ms | 5 |
| `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | 0 | 2856 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | 0 | 2928 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | 0 | 3378 ms | 2 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | 0 | 2550 ms | 3 |
| `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | 0 | 3296 ms | 14 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | 0 | 3533 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | 0 | 3810 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | 0 | 29474 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | 0 | 5492 ms | 5 |
| `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | 0 | 24205 ms | 30 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed | 0 | 3108 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with the removal message"` | passed | 0 | 3360 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed | 0 | 3126 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed | 0 | 2936 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed | 0 | 3121 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed | 0 | 3286 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 3746 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed | 0 | 3524 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: accept and verdict each publish the files they wrote"` | passed | 0 | 4204 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed | 0 | 4431 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed | 0 | 3754 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed | 0 | 4225 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed | 0 | 4345 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed | 0 | 5823 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed | 0 | 4607 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed | 0 | 3534 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed | 0 | 3766 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | 0 | 2419 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | 0 | 2798 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | 0 | 2941 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | 0 | 2842 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | 0 | 3117 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | 0 | 3053 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | 0 | 42596 ms | 31 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | 0 | 5932 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | 0 | 3394 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | 0 | 2954 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | 0 | 3546 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 3085 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "marks stand on the numbered lines"` | passed | 0 | 2779 ms | 1 |
| `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 2855 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed | 0 | 2871 ms | 1 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed | 0 | 1954 ms | 2 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed | 0 | 2069 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed | 0 | 3296 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 3497 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed | 0 | 3141 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed | 0 | 3137 ms | 9 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed | 0 | 3422 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed | 0 | 3912 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed | 0 | 4459 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed | 0 | 3962 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed | 0 | 4449 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed | 0 | 3580 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed | 0 | 3544 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed | 0 | 3322 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed | 0 | 3237 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 3454 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "one sentence of an item changes"` | passed | 0 | 2981 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "a section changes"` | passed | 0 | 2754 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "no changed word is missing"` | passed | 0 | 16897 ms | 5 |
| `npx vitest run tests/approval-changes.test.ts -t "only the layout of an item differs"` | passed | 0 | 2811 ms | 2 |
| `npx vitest run tests/approval-changes.test.ts -t "the documentation shows the prompt of a changed capability"` | passed | 0 | 2565 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "a removed item is shown"` | passed | 0 | 2842 ms | 1 |
| `npx vitest run tests/approval-changes.test.ts -t "unchanged text is counted"` | passed | 0 | 2917 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"` | passed | 0 | 2643 ms | 1 |
| `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"` | passed | 0 | 3108 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | 0 | 2864 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"` | passed | 0 | 3738 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a remote or with --no-pr nothing is checked"` | passed | 0 | 3912 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a git identity no owner step asks or records"` | passed | 0 | 4101 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without a terminal the check does not run"` | passed | 0 | 4754 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a name without an email is not an identity"` | passed | 0 | 3488 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"` | passed | 0 | 3764 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: every missing thing is named at once"` | passed | 0 | 3133 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: approve --all asks nothing when it cannot publish"` | passed | 0 | 2942 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a refused push takes the record back"` | passed | 0 | 4201 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a failed fetch takes the record back"` | passed | 0 | 3702 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: after the push the record is said to be only here"` | passed | 0 | 3727 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: a record changed before the take-back is named, not denied"` | passed | 0 | 3564 ms | 1 |
| `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: the documentation covers a sole code owner"` | passed | 0 | 2890 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: each named change is asked about in full and bound on its own"` | passed | 0 | 3815 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: nothing approved exits 1 and --all beside names is a usage error"` | passed | 0 | 4970 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: one pull request holds the change.yaml of each approval"` | passed | 0 | 6160 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: --no-pr prints the commands for one commit"` | passed | 0 | 4476 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: a change that cannot be asked stops the run before it asks"` | passed | 0 | 4541 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: a name of no change is a usage error"` | passed | 0 | 2952 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: an edit to one change records nothing for any"` | passed | 0 | 3322 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: invalid answers, ended input, a moved loop or a differing tip record nothing for any"` | passed | 0 | 4700 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve several: a git failure before the push takes back every approval"` | passed | 0 | 4171 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "approve several: approvals of several changes are judged as the single approvals"` | passed | 0 | 3836 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "approve with several changes is documented"` | passed | 0 | 3242 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt as JSON"` | passed | 0 | 3151 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the approval prompt of a change to an existing capability"` | passed | 0 | 2892 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt as JSON"` | passed | 0 | 3255 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the acceptance prompt after the files changed"` | passed | 0 | 2973 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the verdict prompt as JSON"` | passed | 0 | 3022 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "without --json the prompt is text"` | passed | 0 | 3165 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "a change the step would refuse"` | passed | 0 | 5620 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "it needs no terminal and asks nothing"` | passed | 0 | 4573 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "a step that is not one"` | passed | 0 | 3154 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 4395 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the JSON holds nothing the terminal does not show"` | passed | 0 | 3443 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "each prompt matches its schema"` | passed | 0 | 4261 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the pages name the schemas"` | passed | 0 | 2832 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "reading a prompt writes nothing"` | passed | 0 | 6447 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the owner steps still need a terminal"` | passed | 0 | 4637 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the hook lets an agent read a prompt"` | passed | 0 | 3001 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the pages warn a tool that shows less"` | passed | 0 | 3097 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 1952 ms | 2 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | 0 | 2944 ms | 3 |
| `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"` | passed | 0 | 3471 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 4075 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4311 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 3268 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3605 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6439 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3337 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4299 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3507 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4631 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2966 ms | 1 |

## Dropped checks

None.

## Failures

None.
