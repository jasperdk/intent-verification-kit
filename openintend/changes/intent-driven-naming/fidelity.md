# Fidelity: intent-driven-naming

Verified: run 5 at 2026-12-10T14:51:21.397Z, 229 of 229 checks passed
Removed: 1 item(s), in the rows marked removed

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| decision-prompts | outcome | A person is asked only when there is a real choice | The documentation states the rule and the prompts, An acceptance is asked only when a row is unchecked, Status and approve say whether an acceptance will be asked | passed | yes |  |  |
| decision-prompts | outcome | The record shows whether a person decided | An archive nobody accepted is recorded as not accepted | passed |  |  |  |
| decision-prompts | outcome | The summary is in the prompt | Each prompt shows a summary of what is decided, The documentation states the rule and the prompts | passed |  |  |  |
| decision-prompts | outcome | A decision is picked from a few options | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | outcome | A reason is picked, not composed | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | outcome | The record still reads in words | The record holds words in the unchanged formats | passed |  |  |  |
| decision-prompts | outcome | No ratings | A decision is a numbered choice, The earlier-workflow review asks no scores | passed |  |  |  |
| decision-prompts | outcome | A plain accept asks for nothing more | The earlier-workflow review asks no scores | passed |  |  |  |
| decision-prompts | outcome | Known findings do not block an accept | Recorded findings let the person accept | passed |  |  |  |
| decision-prompts | outcome | Every pending approval in one sitting | Approve all asks about each change | passed | yes |  |  |
| decision-prompts | outcome | An earlier-workflow change closes with one owner command | The earlier-workflow close is one owner command | passed |  |  |  |
| decision-prompts | outcome | An owner step opens its own pull request | An owner step opens its own pull request | passed |  |  |  |
| decision-prompts | outcome | The tests use the words of the decision | The tests of accept say accept | passed |  |  |  |
| decision-prompts | outcome | The approval summary reads as sections | The approval summary is set out in numbered sections | passed |  |  |  |
| decision-prompts | outcome | Long text is wrapped to the terminal | Prompt text is wrapped to a bounded width | passed |  |  |  |
| decision-prompts | outcome | Approving a change that is new to the default branch publishes it | A change new to the default branch is published with its approval | passed |  |  |  |
| decision-prompts | outcome | Printed commands commit only the files they name | Printed commands commit only the named files | passed |  |  |  |
| decision-prompts | outcome | The README describes the new case | The README describes publishing a new change | passed |  |  |  |
| decision-prompts | criterion | Each prompt shows a summary of what is decided | The approval summary, The acceptance summary, The verdict summary, What was shown changed | passed |  |  |  |
| decision-prompts | scenario | The approval summary | `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed |  | regression | - |
| decision-prompts | scenario | The acceptance summary | `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed |  | regression | - |
| decision-prompts | scenario | The verdict summary | `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed |  | regression | - |
| decision-prompts | scenario | What was shown changed | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed |  | regression | - |
| decision-prompts | criterion | A decision is a numbered choice | The choices of approve, The choices of accept, The choices of verdict, The helpers take only a number of the list | passed | yes |  |  |
| decision-prompts | scenario | The choices of approve | `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed |  | regression | - |
| decision-prompts | scenario | The choices of accept | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed |  | regression | - |
| decision-prompts | scenario | The choices of verdict | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed |  | regression | - |
| decision-prompts | scenario | The helpers take only a number of the list | `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed |  | regression | - |
| decision-prompts | criterion | Reasons are offered from the files | Reasons of an acceptance, Reasons of a verdict, The wording is the tool's | passed |  |  |  |
| decision-prompts | scenario | Reasons of an acceptance | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed |  | regression | - |
| decision-prompts | scenario | Reasons of a verdict | `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed |  | regression | - |
| decision-prompts | scenario | The wording is the tool's | `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed |  | regression | - |
| decision-prompts | criterion | The record holds words in the unchanged formats | The acceptance entry, The verdict line, Earlier records | passed |  |  |  |
| decision-prompts | scenario | The acceptance entry | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed |  | regression | - |
| decision-prompts | scenario | The verdict line | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed |  | regression | - |
| decision-prompts | scenario | Earlier records | `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed |  | regression | - |
| decision-prompts | criterion | Failed checks stop the archive whatever was answered | Checks fail when archive runs them, Accept after a failed run | passed |  |  |  |
| decision-prompts | scenario | Checks fail when archive runs them | `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed |  | regression | - |
| decision-prompts | scenario | Accept after a failed run | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed |  | regression | - |
| decision-prompts | criterion | The intent approval and the terminal check stay | No approval, no open gate, Without a terminal | passed | yes |  |  |
| decision-prompts | scenario | No approval, no open gate | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | yes | new | - |
| decision-prompts | scenario | Without a terminal | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed |  | regression | - |
| decision-prompts | criterion | The earlier workflow keeps its prompts | Approvals of a governed change | passed |  |  |  |
| decision-prompts | scenario | Approvals of a governed change | `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|the step digests of a change without flow: 2 are byte-identical to before\|a change without flow: 2 archives as before"` | passed |  | regression | - |
| decision-prompts | criterion | The documentation states the rule and the prompts | The walkthrough and the invariant list follow the README | passed |  |  |  |
| decision-prompts | scenario | The walkthrough and the invariant list follow the README | `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed |  | regression | - |
| decision-prompts | criterion | The earlier-workflow review asks no scores | A plain accept, A reason only when it is not a plain accept | passed |  |  |  |
| decision-prompts | scenario | A plain accept | `npx vitest run tests/commands/fidelity.test.ts -t "review: a plain accept asks no score and no reason"` | passed |  | regression | - |
| decision-prompts | scenario | A reason only when it is not a plain accept | `npx vitest run tests/commands/fidelity.test.ts -t "review: accept-deviation offers the rows not met as reasons"` | passed |  | regression | - |
| decision-prompts | criterion | Recorded findings let the person accept | Every row not met is a finding, A row no finding covers | passed |  |  |  |
| decision-prompts | scenario | Every row not met is a finding | `npx vitest run tests/commands/fidelity.test.ts tests/fidelity/review.test.ts -t "findings: accept on recorded findings is recorded as accept-deviation naming the rows"` | passed |  | regression | - |
| decision-prompts | scenario | A row no finding covers | `npx vitest run tests/fidelity/review.test.ts -t "findings: a row not met without a finding still refuses accept"` | passed |  | regression | - |
| decision-prompts | criterion | Approve all asks about each change | Two changes, one approved, An earlier-workflow change is left to approve, No default answer, A change edited while asked | passed |  |  |  |
| decision-prompts | scenario | Two changes, one approved | `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed |  | regression | - |
| decision-prompts | scenario | An earlier-workflow change is left to approve | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | passed |  | regression | - |
| decision-prompts | scenario | No default answer | `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed |  | regression | - |
| decision-prompts | scenario | A change edited while asked | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed |  | regression | - |
| decision-prompts | criterion | The earlier-workflow close is one owner command | Accept then archive, Correct records no archive approval | passed |  |  |  |
| decision-prompts | scenario | Accept then archive | `npx vitest run tests/commands/fidelity.test.ts -t "close: an accept also approves the archive"` | passed |  | regression | - |
| decision-prompts | scenario | Correct records no archive approval | `npx vitest run tests/commands/fidelity.test.ts -t "close: correct approves no archive"` | passed |  | regression | - |
| decision-prompts | criterion | Only a person at a terminal decides | Piped input, The hook refuses it | passed |  |  |  |
| decision-prompts | scenario | Piped input | `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed |  | regression | - |
| decision-prompts | scenario | The hook refuses it | `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed |  | regression | - |
| decision-prompts | criterion | An owner step opens its own pull request | An approval is published, A file edited before the restore is kept, Every owner step publishes, Approve all is one pull request, Unrelated changes stay put | passed |  |  |  |
| decision-prompts | scenario | An approval is published | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed |  | regression | - |
| decision-prompts | scenario | A file edited before the restore is kept | `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed |  | regression | - |
| decision-prompts | scenario | Every owner step publishes | `npx vitest run tests/commands/publish.test.ts -t "publish: accept, verdict and fidelity --review each publish the files they wrote"` | passed |  | regression | - |
| decision-prompts | scenario | Approve all is one pull request | `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed |  | regression | - |
| decision-prompts | scenario | Unrelated changes stay put | `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed |  | regression | - |
| decision-prompts | criterion | The record is laid onto the default branch's files | A checkout that is behind, A second decision before the first is merged, The intent differs from the default branch | passed |  |  |  |
| decision-prompts | scenario | A checkout that is behind | `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed |  | regression | - |
| decision-prompts | scenario | A second decision before the first is merged | `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed |  | regression | - |
| decision-prompts | scenario | The intent differs from the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed |  | regression | - |
| decision-prompts | criterion | Without git, a remote or gh the commands are printed | Not a git repository, No remote, no gh, or --no-pr, The push is refused | passed |  |  |  |
| decision-prompts | scenario | Not a git repository | `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed |  | regression | - |
| decision-prompts | scenario | No remote, no gh, or --no-pr | `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed |  | regression | - |
| decision-prompts | scenario | The push is refused | `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed |  | regression | - |
| decision-prompts | criterion | Only the owner's run publishes and labels | Piped input publishes nothing, The hook refuses the label, A new change's pull request holds only what was approved | passed |  |  |  |
| decision-prompts | scenario | Piped input publishes nothing | `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed |  | regression | - |
| decision-prompts | scenario | The hook refuses the label | `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed |  | regression | - |
| decision-prompts | scenario | A new change's pull request holds only what was approved | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed |  | regression | - |
| decision-prompts | criterion | The tests of accept say accept | Where the tests are | passed | yes |  |  |
| decision-prompts | scenario | Where the tests are | `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed |  | regression | - |
| decision-prompts | criterion | An acceptance is asked only when a row is unchecked | Every row checked at high risk, A row left unchecked at high risk, Accept refuses when nothing is asked, After a fix a person is asked again, A revise-intent is answered by the new approval, Generated sequences agree with the rule | passed | yes |  |  |
| decision-prompts | scenario | Every row checked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed |  | regression | - |
| decision-prompts | scenario | A row left unchecked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed |  | regression | - |
| decision-prompts | scenario | Accept refuses when nothing is asked | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed |  | regression | - |
| decision-prompts | scenario | After a fix a person is asked again | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed |  | regression | - |
| decision-prompts | scenario | A revise-intent is answered by the new approval | `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed |  | regression | - |
| decision-prompts | scenario | Generated sequences agree with the rule | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed |  | regression | - |
| decision-prompts | criterion | Status and approve say whether an acceptance will be asked | Status at high risk, The approval prompt says what follows | passed | yes |  |  |
| decision-prompts | scenario | Status at high risk | `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed |  | regression | - |
| decision-prompts | scenario | The approval prompt says what follows | `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed |  | regression | - |
| decision-prompts | criterion | An archive nobody accepted is recorded as not accepted | Archived with nobody asked, Archived after an acceptance | passed |  |  |  |
| decision-prompts | scenario | Archived with nobody asked | `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed |  | regression | - |
| decision-prompts | scenario | Archived after an acceptance | `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed |  | regression | - |
| decision-prompts | criterion | The approval summary is set out in numbered sections | A new capability, A delta to a canonical intent, Nothing but layout is added, Approve all | passed |  |  |  |
| decision-prompts | scenario | A new capability | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed |  | regression | - |
| decision-prompts | scenario | A delta to a canonical intent | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: marks and removed items are kept"` | passed |  | regression | - |
| decision-prompts | scenario | Nothing but layout is added | `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed |  | regression | - |
| decision-prompts | scenario | Approve all | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed |  | regression | - |
| decision-prompts | criterion | Prompt text is wrapped to a bounded width | Widths, Long words and code spans, Every decision prompt wraps, The README shows the prompts as they are | passed |  |  |  |
| decision-prompts | scenario | Widths | `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed |  | regression | - |
| decision-prompts | scenario | Long words and code spans | `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed |  | regression | - |
| decision-prompts | scenario | Every decision prompt wraps | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed |  | regression | - |
| decision-prompts | scenario | The README shows the prompts as they are | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed |  | regression | - |
| decision-prompts | criterion | A resize is not an edit | The terminal is resized while the person answers, An edit is still refused | passed |  |  |  |
| decision-prompts | scenario | The terminal is resized while the person answers | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed |  | regression | - |
| decision-prompts | scenario | An edit is still refused | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed |  | regression | - |
| decision-prompts | criterion | A change new to the default branch is published with its approval | A new change is approved, Other files of the folder stay behind, Files under intents/ the approval does not hash stay behind, The merge can be pulled, Approve all with a new change and a known one, Nothing new is asked | passed |  |  |  |
| decision-prompts | scenario | A new change is approved | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed |  | regression | - |
| decision-prompts | scenario | Other files of the folder stay behind | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed |  | regression | - |
| decision-prompts | scenario | Files under intents/ the approval does not hash stay behind | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed |  | regression | - |
| decision-prompts | scenario | The merge can be pulled | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed |  | regression | - |
| decision-prompts | scenario | Approve all with a new change and a known one | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed |  | regression | - |
| decision-prompts | scenario | Nothing new is asked | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed |  | regression | - |
| decision-prompts | criterion | A change on the default branch is published as before | A change wholly on the default branch, A change partly on the default branch | passed |  |  |  |
| decision-prompts | scenario | A change wholly on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed |  | regression | - |
| decision-prompts | scenario | A change partly on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed |  | regression | - |
| decision-prompts | criterion | Printed commands commit only the named files | Another file is staged, A new change without a pull request | passed |  |  |  |
| decision-prompts | scenario | Another file is staged | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed |  | regression | - |
| decision-prompts | scenario | A new change without a pull request | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed |  | regression | - |
| decision-prompts | criterion | The README describes publishing a new change | The README holds the printed commands | passed |  |  |  |
| decision-prompts | scenario | The README holds the printed commands | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed |  | regression | - |
| decision-prompts | constraint | Failed checks are never a person's choice | Failed checks stop the archive whatever was answered | passed |  |  |  |
| decision-prompts | constraint | The intent is always approved by a person | The intent approval and the terminal check stay | passed | yes |  |  |
| decision-prompts | constraint | A person's act still needs a terminal | The intent approval and the terminal check stay | passed |  |  |  |
| decision-prompts | constraint | Nothing is chosen for the person | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | constraint | The decision is tied to what was shown | Each prompt shows a summary of what is decided | passed |  |  |  |
| decision-prompts | constraint | Offered reasons come from the files, not from an agent | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | constraint | The formats of the records are unchanged | The record holds words in the unchanged formats, The earlier-workflow review asks no scores | passed |  |  |  |
| decision-prompts | constraint | The earlier workflow is unchanged | The earlier workflow keeps its prompts, The earlier-workflow close is one owner command | passed |  |  |  |
| decision-prompts | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | - |
| decision-prompts | constraint | Agents still never record a decision | Only a person at a terminal decides, Only the owner's run publishes and labels | passed |  |  |  |
| decision-prompts | constraint | Only what the step wrote is committed | An owner step opens its own pull request, The record is laid onto the default branch's files | passed |  |  |  |
| decision-prompts | constraint | The checkout is left as it was once the pull request is open | An owner step opens its own pull request | passed |  |  |  |
| decision-prompts | constraint | Git and gh stay optional | Without git, a remote or gh the commands are printed | passed |  |  |  |
| decision-prompts | constraint | The owner-step label still means the owner did it | Only the owner's run publishes and labels | passed |  |  |  |
| decision-prompts | constraint | Each intent is still approved on its own | Approve all asks about each change | passed |  |  |  |
| decision-prompts | constraint | An accept that relied on findings says so | Recorded findings let the person accept | passed |  |  |  |
| decision-prompts | constraint | Every check still tests something | `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed |  | regression | - |
| decision-prompts | constraint | Only the layout changes | The approval summary is set out in numbered sections, Prompt text is wrapped to a bounded width | passed |  |  |  |
| decision-prompts | constraint | A resize does not void a decision, an edit still does | A resize is not an edit | passed |  |  |  |
| decision-prompts | constraint | A change that is on the default branch is published as before | A change on the default branch is published as before | passed |  |  |  |
| decision-prompts | constraint | Nothing new is asked | A change new to the default branch is published with its approval | passed |  |  |  |
| decision-prompts | assumption | Unchecked means the row's status |  |  |  |  |  |
| decision-prompts | assumption | A named verdict is confirmed |  |  |  |  |  |
| decision-prompts | assumption | Met needs no note |  |  |  |  |  |
| decision-prompts | assumption | Statements are shown in full |  |  |  |  |  |
| decision-prompts | assumption | Status adds a line |  |  |  |  |  |
| decision-prompts | assumption | The verdict shows the archived intent |  |  |  |  |  |
| decision-prompts | assumption | Fix keeps a person in the loop |  |  |  |  |  |
| decision-prompts | assumption | A revise-intent is answered by the approval |  |  |  |  |  |
| decision-prompts | assumption | Fix offers the outcomes too |  |  |  |  |  |
| decision-words | outcome | Each decision has one word | The second decision is recorded with accept, Status, gate and the instructions name accept, The documents use the three words | passed | yes |  |  |
| decision-words | outcome | The word says when and what | Each command's help says when and what | passed |  |  |  |
| decision-words | outcome | An answer says what happens next | The answers say what happens next | passed |  |  |  |
| decision-words | outcome | The old word leads to the new one | The old command names the new one | passed | yes |  |  |
| decision-words | criterion | The second decision is recorded with accept | Accepting with an unchecked row, The refusals use the new word | passed | yes |  |  |
| decision-words | scenario | Accepting with an unchecked row | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed |  | regression | - |
| decision-words | scenario | The refusals use the new word | `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed |  | regression | - |
| decision-words | criterion | Status, gate and the instructions name accept | A change waiting for the owner, The instructions, Status walks a change through every answer | passed |  |  |  |
| decision-words | scenario | A change waiting for the owner | `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed |  | regression | - |
| decision-words | scenario | The instructions | `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed |  | regression | - |
| decision-words | scenario | Status walks a change through every answer | `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed |  | regression | - |
| decision-words | criterion | The documents use the three words | The documents | passed | yes |  |  |
| decision-words | scenario | The documents | `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`, `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | - |
| decision-words | criterion | Each command's help says when and what | The list of commands | passed |  |  |  |
| decision-words | scenario | The list of commands | `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"`, `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"` | passed |  | regression | - |
| decision-words | criterion | The answers say what happens next | The prompt, Each answer leads where it says, The README table | passed |  |  |  |
| decision-words | scenario | The prompt | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed |  | regression | - |
| decision-words | scenario | Each answer leads where it says | `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"`, `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed |  | regression | - |
| decision-words | scenario | The README table | `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed |  | regression | - |
| decision-words | criterion | The old command names the new one | review on an intent-driven change | passed | yes |  |  |
| decision-words | scenario | review on an intent-driven change | `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-driven change\|the old word through the CLI"` | passed | yes | new | - |
| decision-words | criterion | Earlier acceptances are read as before | The three earlier words, Records stay as written | passed |  |  |  |
| decision-words | scenario | The three earlier words | `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed |  | regression | - |
| decision-words | scenario | Records stay as written | `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"`, `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed |  | regression | - |
| decision-words | criterion | The guards refuse accept | The hook, The CI guard, The guard table | passed |  |  |  |
| decision-words | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed |  | regression | - |
| decision-words | scenario | The CI guard | `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed |  | regression | - |
| decision-words | scenario | The guard table | `npx vitest run tests/evals/guards.test.ts`, `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed |  | regression | - |
| decision-words | constraint | Decisions already recorded still count | Earlier acceptances are read as before | passed |  |  |  |
| decision-words | constraint | Only the words change | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts`, `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed |  | regression | - |
| decision-words | constraint | A person's act still needs a terminal | `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed |  | regression | - |
| decision-words | constraint | The guards know the new word | The guards refuse accept | passed |  |  |  |
| decision-words | constraint | The earlier workflow is unchanged | `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"`, `npx vitest run tests/fidelity/review.test.ts tests/commands/accept.test.ts tests/commands/review.test.ts -t "fidelity\|accept-deviation without a reason\|reopen closes the intent gate\|old-flow change\|earlier-workflow change"` | passed |  | regression | - |
| decision-words | constraint | The project's conventions | `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"`, `npx vitest run tests/invariants/command-exits.test.ts` | passed |  | regression | - |
| decision-words | assumption | The record keeps its keys |  |  |  |  |  |
| decision-words | assumption | Old records are shown in the new words |  |  |  |  |  |
| decision-words | assumption | The old gate step and command exit 2 |  |  | yes |  |  |
| guided-intent | outcome | A person at a terminal is asked | The dialogue follows the template, Outcomes and constraints one by one, The capability is asked for when none is given | passed |  |  |  |
| guided-intent | outcome | Answers are written as given | Answers are written as given | passed |  |  |  |
| guided-intent | outcome | An empty answer leaves the element to fill | An empty answer is skipped | passed |  |  |  |
| guided-intent | outcome | Ctrl+C writes nothing | An interrupted dialogue writes nothing | passed |  |  |  |
| guided-intent | outcome | Without a terminal nothing changes | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | The dialogue can be skipped | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | An agent runs the same dialogue | The elicit guide | passed |  |  |  |
| guided-intent | outcome | The README says how | The README describes it | passed |  |  |  |
| guided-intent | criterion | The dialogue follows the template | Every element in order, Required elements are marked, Socratic follow-ups | passed |  |  |  |
| guided-intent | scenario | Every element in order | `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed |  | regression | - |
| guided-intent | scenario | Required elements are marked | `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed |  | regression | - |
| guided-intent | scenario | Socratic follow-ups | `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed |  | regression | - |
| guided-intent | criterion | Outcomes and constraints one by one | Two outcomes, then none | passed |  |  |  |
| guided-intent | scenario | Two outcomes, then none | `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed |  | regression | - |
| guided-intent | criterion | The capability is asked for when none is given | A name is asked, An invalid name, No capability | passed |  |  |  |
| guided-intent | scenario | A name is asked | `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | passed |  | regression | - |
| guided-intent | scenario | An invalid name | `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed |  | regression | - |
| guided-intent | scenario | No capability | `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | passed |  | regression | - |
| guided-intent | criterion | Answers are written as given | Answers under their elements, Several lines, The whole change from the answers, No suggested answer | passed |  |  |  |
| guided-intent | scenario | Answers under their elements | `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed |  | regression | - |
| guided-intent | scenario | Several lines | `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed |  | regression | - |
| guided-intent | scenario | The whole change from the answers | `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed |  | regression | - |
| guided-intent | scenario | No suggested answer | `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed |  | regression | - |
| guided-intent | criterion | An empty answer is skipped | Nothing answered, Required and empty | passed |  |  |  |
| guided-intent | scenario | Nothing answered | `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed |  | regression | - |
| guided-intent | scenario | Required and empty | `npx vitest run tests/guide.test.ts -t "names the required elements still empty"`, `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed |  | regression | - |
| guided-intent | criterion | An interrupted dialogue writes nothing | End of input, Ctrl+C, Refused before asking | passed |  |  |  |
| guided-intent | scenario | End of input | `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed |  | regression | - |
| guided-intent | scenario | Ctrl+C | `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"` | passed |  | regression | - |
| guided-intent | scenario | Refused before asking | `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed |  | regression | - |
| guided-intent | criterion | Without a terminal nothing changes | When to guide, A script runs new, --no-guide, A delta | passed |  |  |  |
| guided-intent | scenario | When to guide | `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed |  | regression | - |
| guided-intent | scenario | A script runs new | `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed |  | regression | - |
| guided-intent | scenario | --no-guide | `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed |  | regression | - |
| guided-intent | scenario | A delta | `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed | yes | new | - |
| guided-intent | criterion | The elicit guide | What the guide says, Same questions, JSON | passed |  |  |  |
| guided-intent | scenario | What the guide says | `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed |  | regression | - |
| guided-intent | scenario | Same questions | `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed |  | regression | - |
| guided-intent | scenario | JSON | `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed |  | regression | - |
| guided-intent | criterion | The README describes it | README | passed |  |  |  |
| guided-intent | scenario | README | `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed |  | regression | - |
| guided-intent | constraint | No model and no new dependency | `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed |  | regression | - |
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
| invariant-tests | scenario | Every listed invariant has a test | `npx vitest run tests/invariants/list.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | A test for an unlisted invariant | `npx vitest run tests/invariants/list.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | The intent gate follows what the approval covers | An edit to something the approval covers, An edit to something the approval does not cover, After a reopen | passed |  |  |  |
| invariant-tests | scenario | An edit to something the approval covers | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | An edit to something the approval does not cover | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | After a reopen | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | A later gate is never open while an earlier one is closed | Generated records, not generated steps, Along a generated sequence of steps | passed |  |  |  |
| invariant-tests | scenario | Generated records, not generated steps | `npx vitest run tests/invariants/gate-order.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | Along a generated sequence of steps | `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | Archive publishes only what was approved, verified and reviewed | Archive attempted at every point of a sequence, What is published is what was approved, Archive on an earlier run, and on its own | passed |  |  |  |
| invariant-tests | scenario | Archive attempted at every point of a sequence | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | What is published is what was approved | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | Archive on an earlier run, and on its own | `npx vitest run tests/invariants/archive-sequences.test.ts`, `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run\|archive: it runs the checks when the last run failed"` | passed |  | regression | - |
| invariant-tests | criterion | A refused archive publishes nothing | Refused before any check ran, Refused because a check failed | passed |  |  |  |
| invariant-tests | scenario | Refused before any check ran | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | Refused because a check failed | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | The ledger only grows and stored risk never falls | Two changes on one capability at generated risks, Steps that are not an archive | passed |  |  |  |
| invariant-tests | scenario | Two changes on one capability at generated risks | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | Steps that are not an archive | `npx vitest run tests/invariants/ledger-risk.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | Parsers never throw | Arbitrary text, Ledger text, Nearly valid files | passed |  |  |  |
| invariant-tests | scenario | Arbitrary text | `npx vitest run tests/invariants/parsers.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | Ledger text | `npx vitest run tests/invariants/parsers.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | Nearly valid files | `npx vitest run tests/invariants/parsers.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | Commands that read generated files exit 0, 1 or 2 | Read-only commands on a damaged project | passed |  |  |  |
| invariant-tests | scenario | Read-only commands on a damaged project | `npx vitest run tests/invariants/command-exits.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | A failure reports its seed and its smallest case | A deliberately broken rule, Replaying the seed | passed |  |  |  |
| invariant-tests | scenario | A deliberately broken rule | `npx vitest run tests/invariants/harness.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | Replaying the seed | `npx vitest run tests/invariants/harness.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | Failing cases are kept as pinned cases | An approval that ties with a reopen | passed |  |  |  |
| invariant-tests | scenario | An approval that ties with a reopen | `npx vitest run tests/invariants/pinned.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | A run reports how much it exercised and fails when that is too little | A property whose cases are nearly all skipped, A sequence test that never archives, The real tests print their line | passed |  |  |  |
| invariant-tests | scenario | A property whose cases are nearly all skipped | `npx vitest run tests/invariants/harness.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | A sequence test that never archives | `npx vitest run tests/invariants/harness.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | The real tests print their line | `npx vitest run tests/invariants/report.test.ts` | passed |  | regression | - |
| invariant-tests | criterion | The same seed gives the same cases | Generating twice, A sequence replayed under another clock | passed |  |  |  |
| invariant-tests | scenario | Generating twice | `npx vitest run tests/invariants/determinism.test.ts` | passed |  | regression | - |
| invariant-tests | scenario | A sequence replayed under another clock | `npx vitest run tests/invariants/determinism.test.ts` | passed |  | regression | - |
| invariant-tests | constraint | Tests only | none (it is a property of this change's pull requests, not of the code: each pull request's file list shows that nothing under src/, bin/ or scripts/ changed, and a command comparing against a branch would mean nothing once the spec is canonical) | unchecked |  | regression | - |
| invariant-tests | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | - |
| invariant-tests | constraint | The model is not a copy of the code | `npx vitest run tests/invariants/model-independence.test.ts` | passed |  | regression | - |
| invariant-tests | constraint | Approvals in tests stay labelled | `npx vitest run tests/invariants/labelled.test.ts` | passed |  | regression | - |
| invariant-tests | constraint | Deterministic and within the time CI has | The same seed gives the same cases, `node tests/invariants/support/budget.mjs` | passed |  | regression | - |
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
| loops | outcome | One command says whether the agent may stop | The loop command answers with an exit code, The answer follows from the state of the change | passed |  |  |  |
| loops | outcome | A loop ends in one of four ways and each is recorded | The answer follows from the state of the change, Rounds and stops are recorded by the CLI, The loop file is written only by the CLI | passed |  |  |  |
| loops | outcome | The owner sets how many rounds a loop gets | The budget is read from the change and written by new, The owner approves the budget and grants rounds by approving again | passed |  |  |  |
| loops | outcome | An agent that is stuck can hand back to the owner | A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | outcome | status and loop agree | status shows the loop and writes nothing, status and loop read one decision | passed |  |  |  |
| loops | outcome | The ledger shows what the loop cost | The archive line records what the loop cost | passed |  |  |  |
| loops | outcome | The agent is told the contract | instructions loop prints the contract | passed |  |  |  |
| loops | outcome | Recipes that were run | The README holds recipes that were run and the limits | passed |  |  |  |
| loops | criterion | The loop command answers with an exit code | Continue while the checks have not passed, Stop before the approval, After a reopen both steps are printed, The answer as JSON, Through the built binary | passed |  |  |  |
| loops | scenario | Continue while the checks have not passed | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | scenario | Stop before the approval | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | scenario | After a reopen both steps are printed | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | scenario | The answer as JSON | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | scenario | Through the built binary | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | criterion | The answer follows from the state of the change | Each state has its answer, An archived change | passed |  |  |  |
| loops | scenario | Each state has its answer | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | scenario | An archived change | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | criterion | Rounds and stops are recorded by the CLI | Events are numbered and kept in order, A round names the latest verify run, Asking again while waiting for the owner | passed |  |  |  |
| loops | scenario | Events are numbered and kept in order | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | scenario | A round names the latest verify run | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | scenario | Asking again while waiting for the owner | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | criterion | A broken loop file is never an answer | A file edited by hand or cut short, Wrong usage of the loop command | passed |  |  |  |
| loops | scenario | A file edited by hand or cut short | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | scenario | Wrong usage of the loop command | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | criterion | The budget is read from the change and written by new | Reading the key, A new change gets a budget | passed |  |  |  |
| loops | scenario | Reading the key | `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed |  | regression | - |
| loops | scenario | A new change gets a budget | `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed |  | regression | - |
| loops | criterion | The owner approves the budget and grants rounds by approving again | Rounds count since the owner's latest record, The budget is spent at the limit, A spent budget is the owner's step, The prompt states the budget, Approving again grants rounds, Nothing to approve while the loop runs, A stopped loop is approved only by a person who confirms | passed |  |  |  |
| loops | scenario | Rounds count since the owner's latest record | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | scenario | The budget is spent at the limit | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | scenario | A spent budget is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | - |
| loops | scenario | The prompt states the budget | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | - |
| loops | scenario | Approving again grants rounds | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | - |
| loops | scenario | Nothing to approve while the loop runs | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | - |
| loops | scenario | A stopped loop is approved only by a person who confirms | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | - |
| loops | criterion | The budget is covered by the approval | A change without a budget hashes as before, The budget is part of the approval, An agent that raises the budget, This repository's recorded approvals | passed |  |  |  |
| loops | scenario | A change without a budget hashes as before | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed |  | regression | - |
| loops | scenario | The budget is part of the approval | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed |  | regression | - |
| loops | scenario | An agent that raises the budget | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | scenario | This repository's recorded approvals | `npx vitest run tests/self.test.ts` | passed |  | regression | - |
| loops | criterion | A passing change is never stopped for the budget | The checks pass on the last round of the budget, A spent budget on a passing change, Not a reason to approve | passed |  |  |  |
| loops | scenario | The checks pass on the last round of the budget | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | - |
| loops | scenario | A spent budget on a passing change | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | - |
| loops | scenario | Not a reason to approve | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | - |
| loops | criterion | A block hands the change to the owner until it is answered | A block is recorded and stops the loop, A lift ends it, An approval ends it, Answering a block by approving, A block answered and then a second block, Refused and wrong uses of block, A block is the owner's step | passed |  |  |  |
| loops | scenario | A block is recorded and stops the loop | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | - |
| loops | scenario | A lift ends it | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | - |
| loops | scenario | An approval ends it | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | - |
| loops | scenario | Answering a block by approving | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | - |
| loops | scenario | A block answered and then a second block | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | scenario | Refused and wrong uses of block | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | - |
| loops | scenario | A block is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | - |
| loops | criterion | status shows the loop and writes nothing | The loop line, A blocked change in the list, Status writes nothing | passed |  |  |  |
| loops | scenario | The loop line | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | - |
| loops | scenario | A blocked change in the list | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | - |
| loops | scenario | Status writes nothing | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | - |
| loops | criterion | status and loop read one decision | Generated sequences with loop steps | passed |  |  |  |
| loops | scenario | Generated sequences with loop steps | `npx vitest run tests/invariants/loop-sequences.test.ts` | passed |  | regression | - |
| loops | criterion | The archive line records what the loop cost | A change that looped, A change that never asked the loop, The rounds column | passed |  |  |  |
| loops | scenario | A change that looped | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed |  | regression | - |
| loops | scenario | A change that never asked the loop | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed |  | regression | - |
| loops | scenario | The rounds column | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed |  | regression | - |
| loops | criterion | Lines without the loop keys read as unknown | An earlier archive line, Shown as unknown | passed |  |  |  |
| loops | scenario | An earlier archive line | `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed |  | regression | - |
| loops | scenario | Shown as unknown | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed |  | regression | - |
| loops | criterion | Blocks and the budget change no gate | A blocked change with a spent budget | passed |  |  |  |
| loops | scenario | A blocked change with a spent budget | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | criterion | instructions loop prints the contract | The loop instructions, The spec instructions | passed |  |  |  |
| loops | scenario | The loop instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed |  | regression | - |
| loops | scenario | The spec instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed |  | regression | - |
| loops | criterion | The loop file is written only by the CLI | The hook, The guard | passed |  |  |  |
| loops | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed |  | regression | - |
| loops | scenario | The guard | `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed |  | regression | - |
| loops | criterion | The README holds recipes that were run and the limits | The section and its limits, The walkthrough loops | passed |  |  |  |
| loops | scenario | The section and its limits | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | scenario | The walkthrough loops | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | - |
| loops | criterion | The narrowed checks of this spec name tests that exist | A check that names a test | passed |  |  |  |
| loops | scenario | A check that names a test | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | constraint | No harness code in the product | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | constraint | Existing approvals hold | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A passing loop asks the owner nothing new | A passing change is never stopped for the budget | passed | yes |  |  |
| loops | constraint | An agent cannot give itself rounds | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A loop never ends only by passing | The owner approves the budget and grants rounds by approving again, A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | constraint | Blocks and budgets are not gates | Blocks and the budget change no gate | passed |  |  |  |
| loops | constraint | Earlier ledger lines stay readable | Lines without the loop keys read as unknown | passed |  |  |  |
| loops | constraint | The project's conventions | A broken loop file is never an answer, The narrowed checks of this spec name tests that exist | passed |  |  |  |
| loops | assumption | Which checks run a whole file and which name tests |  |  |  |  |  |
| loops | assumption | Recipes are checked by what the README says, not by running a harness |  |  |  |  |  |
| loops | assumption | What counts as harness code |  |  |  |  |  |
| loops | assumption | A round at the same instant as an approval |  |  |  |  |  |
| loops | assumption | A block does not outrank a closed intent gate |  |  |  |  |  |
| loops | assumption | A review decision also answers a block |  |  |  |  |  |
| loops | assumption | Who may lift a block |  |  |  |  |  |
| loops | assumption | The loop of a change that is refused elsewhere |  |  |  |  |  |
| loops | assumption | spec_versions counts the archive's own run |  |  |  |  |  |
| loops | assumption | The reference model gets its own sequence test |  |  |  |  |  |
| naming | outcome | The practice has one name, written one way | Current text writes the practice one way, IDD is kept to the README, docs and one label | passed | yes |  |  |
| naming | outcome | The workflow is named after the method | The CLI says intent-driven, The old workflow name is gone from current text | passed | yes |  |  |
| naming | outcome | The README says what the earlier name was | The README gives the earlier name once | passed | yes |  |  |
| naming | outcome | The README maps the framework's terms to OpenIntend's | The README maps the framework's terms | passed | yes |  |  |
| naming | outcome | The README says which IDD it means | The README says which IDD it means | passed | yes |  |  |
| naming | outcome | Canonical text uses the new name where a delta can reach it | Canonical text is reworded through deltas | passed | yes |  |  |
| naming | outcome | A check keeps the old name from coming back | IDD is kept to the README, docs and one label, The old workflow name is gone from current text | passed | yes |  |  |
| naming | criterion | Current text writes the practice one way | Every spelling in current text | passed | yes |  |  |
| naming | scenario | Every spelling in current text | `npx vitest run tests/naming.test.ts -t "the practice is written one way"` | passed | yes | new | - |
| naming | criterion | IDD is kept to the README, docs and one label | Current text passes, Where IDD is and is not allowed | passed | yes |  |  |
| naming | scenario | Current text passes | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed | yes | new | - |
| naming | scenario | Where IDD is and is not allowed | `npx vitest run tests/naming.test.ts -t "naming check: IDD only in the README, docs and the label"` | passed | yes | new | - |
| naming | criterion | The CLI says intent-driven | The refusals of commands for flow 2, The help | passed | yes |  |  |
| naming | scenario | The refusals of commands for flow 2 | `npx vitest run tests/commands/accept.test.ts tests/commands/verify.test.ts -t "an old-flow change: refused, pointing at fidelity --review\|an old-flow change is refused"`, `npx vitest run tests/commands/review.test.ts -t "the old word on an earlier-workflow change still points at fidelity --review"`, `npx vitest run tests/commands/loop.test.ts tests/commands/block.test.ts -t "exit 2: an unknown change, a change without flow 2 and a broken loop.yaml\|wrong usage is exit 2 and records nothing"`, `npx vitest run tests/verify/list.test.ts -t "verify --list: a change without checks, a change without flow 2, and wrong usage"`, `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | passed | yes | new | - |
| naming | scenario | The help | `npx vitest run tests/help.test.ts` | passed | yes | new | - |
| naming | criterion | The old workflow name is gone from current text | Current text passes, The shipped schemas use the new name, Any capitalisation outside the README fails, A second README line fails, Identifiers are not findings, History and canonical text are outside it | passed | yes |  |  |
| naming | scenario | Current text passes | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed | yes | new | - |
| naming | scenario | The shipped schemas use the new name | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD\|naming check: canonical text and history are not read"`, `npx vitest run tests/public-interfaces.test.ts` | passed | yes | new | - |
| naming | scenario | Any capitalisation outside the README fails | `npx vitest run tests/naming.test.ts -t "naming check: the old name outside the README fails in any capitalisation"` | passed | yes | new | - |
| naming | scenario | A second README line fails | `npx vitest run tests/naming.test.ts -t "naming check: a second README line with the old name fails"` | passed | yes | new | - |
| naming | scenario | Identifiers are not findings | `npx vitest run tests/naming.test.ts -t "naming check: identifiers keep the old name"` | passed | yes | new | - |
| naming | scenario | History and canonical text are outside it | `npx vitest run tests/naming.test.ts -t "naming check: canonical text and history are not read"` | passed | yes | new | - |
| naming | criterion | The README gives the earlier name once | The README's one line, Headings and links | passed | yes |  |  |
| naming | scenario | The README's one line | `npx vitest run tests/naming.test.ts -t "the README gives the earlier name once"` | passed | yes | new | - |
| naming | scenario | Headings and links | `npx vitest run tests/naming.test.ts -t "the documentation names the intent-driven workflow"`, `npx vitest run tests/docs.test.ts` | passed | yes | new | - |
| naming | criterion | The README maps the framework's terms | Every row | passed | yes |  |  |
| naming | scenario | Every row | `npx vitest run tests/naming.test.ts -t "the README maps the framework's terms"` | passed | yes | new | - |
| naming | criterion | The README says which IDD it means | The unrelated IDDs | passed | yes |  |  |
| naming | scenario | The unrelated IDDs | `npx vitest run tests/naming.test.ts -t "the README says which IDD it means"` | passed | yes | new | - |
| naming | criterion | Terms for what is not built stay in the table | Current text outside the table | passed | yes |  |  |
| naming | scenario | Current text outside the table | `npx vitest run tests/naming.test.ts -t "framework terms for what OpenIntend does not build appear only in the terminology section"` | passed | yes | new | - |
| naming | criterion | Canonical text is reworded through deltas | The merged specs are valid and their selections match | passed | yes |  |  |
| naming | scenario | The merged specs are valid and their selections match | `node bin/openintend.js validate`, `npx vitest run tests/decision-words-specs.test.ts` | passed | yes | new | - |
| naming | constraint | History stays as it was written | `node bin/openintend.js ledger --check`, `npx vitest run tests/docs.test.ts -t "history is unchanged"` | passed | yes | new | - |
| naming | constraint | Identifiers keep their exact text | `npx vitest run tests/naming.test.ts -t "the identifiers keep their exact text"` | passed | yes | new | - |
| naming | constraint | Every approval still holds | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts tests/change/approvals.test.ts` | passed | yes | new | - |
| naming | constraint | Every renamed check still selects a test | Canonical text is reworded through deltas | passed | yes |  |  |
| naming | constraint | No term claims what the tool does not do | The README maps the framework's terms, Terms for what is not built stay in the table | passed | yes |  |  |
| naming | constraint | Behaviour does not change | The CLI says intent-driven | passed | yes |  |  |
| naming | assumption | The README and the docs pages share the README's place |  |  | yes |  |  |
| naming | assumption | The verdict rates page keeps the framework but not its dials |  |  | yes |  |  |
| naming | assumption | Intent Shaping has no row |  |  | yes |  |  |
| naming | assumption | The shipped schemas are current text |  |  | yes |  |  |
| spec-serves | outcome | A criterion can serve a comma name | A Serves line is read against the intent's names, Validate accepts a served comma name | passed |  |  |  |
| spec-serves | outcome | A comma name can be served together with other names | A Serves line is read against the intent's names | passed |  |  |  |
| spec-serves | outcome | Every command reads a Serves line the same way | Coverage, the report and show agree with validate | passed |  |  |  |
| spec-serves | outcome | A name the intent lacks is still reported | An unknown part is still reported | passed |  |  |  |
| spec-serves | criterion | A Serves line is read against the intent's names | A comma name alone, A comma name between other names, Case and whitespace, The longest name wins, No comma names, A quoted name | passed |  |  |  |
| spec-serves | scenario | A comma name alone | `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"` | passed |  | regression | - |
| spec-serves | scenario | A comma name between other names | `npx vitest run tests/intent/serves.test.ts -t "between other names"` | passed |  | regression | - |
| spec-serves | scenario | Case and whitespace | `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"` | passed |  | regression | - |
| spec-serves | scenario | The longest name wins | `npx vitest run tests/intent/serves.test.ts -t "longest name wins"` | passed |  | regression | - |
| spec-serves | scenario | No comma names | `npx vitest run tests/intent/serves.test.ts -t "no comma names"` | passed |  | regression | - |
| spec-serves | scenario | A quoted name | `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"` | passed |  | regression | - |
| spec-serves | criterion | Validate accepts a served comma name | The loop-contract outcome as first approved, A comma constraint served by a criterion, A comma name in the intent itself | passed |  |  |  |
| spec-serves | scenario | The loop-contract outcome as first approved | `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"` | passed |  | regression | - |
| spec-serves | scenario | A comma constraint served by a criterion | `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"` | passed |  | regression | - |
| spec-serves | scenario | A comma name in the intent itself | `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed | yes | new | - |
| spec-serves | criterion | An unknown part is still reported | A misspelt comma name | passed |  |  |  |
| spec-serves | scenario | A misspelt comma name | `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed |  | regression | - |
| spec-serves | criterion | Coverage, the report and show agree with validate | Coverage, The fidelity report, show | passed |  |  |  |
| spec-serves | scenario | Coverage | `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed |  | regression | - |
| spec-serves | scenario | The fidelity report | `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed |  | regression | - |
| spec-serves | scenario | show | `npx vitest run tests/outline.test.ts -t "comma name"` | passed |  | regression | - |
| spec-serves | constraint | Comma names stay valid | Validate accepts a served comma name | passed |  |  |  |
| spec-serves | constraint | Specs that are valid today read the same | `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts`, `npx vitest run tests/self.test.ts -t "own repository validates"` | passed |  | regression | - |
| spec-serves | constraint | The project's conventions | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`, none (that the parser and validator stay pure and that the documentation (README.md or the page under docs/ that covers it) describes the rule is read in review) | passed |  | regression | - |
| spec-serves | assumption | The longest name wins |  |  |  |  |  |
| spec-serves | assumption | The matching lives outside the parser |  |  |  |  |  |
| task-planning | outcome | A change needs no task list | Every step works without a task list | passed | yes |  |  |
| task-planning | outcome | A new change starts without one | New writes no task list | passed |  |  |  |
| task-planning | outcome | Status reports tasks only where there are tasks | Status counts tasks only when there is a progress file | passed |  |  |  |
| task-planning | outcome | Splitting the work still works | A task list still gives task issues, and its absence is named | passed |  |  |  |
| task-planning | outcome | The documentation presents tasks as a choice | The documentation says a task list is optional | passed | yes |  |  |
| task-planning | outcome | A change needs no design | Every step works without a design | passed | yes |  |  |
| task-planning | outcome | A new change starts without a design | New writes no task list, The design template is given on request | passed |  |  |  |
| task-planning | outcome | The guidance says when a design is worth writing | The guidance says when a design is worth writing | passed | yes |  |  |
| task-planning | criterion | Every step works without a task list | From new to archive at standard risk, Accepted at high risk | passed | yes |  |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed |  | regression | - |
| task-planning | scenario | Accepted at high risk | `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"` | passed |  | regression | - |
| task-planning | criterion | New writes no task list | The files of a new change, The template on request | passed |  |  |  |
| task-planning | scenario | The files of a new change | `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed |  | regression | - |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed |  | regression | - |
| task-planning | criterion | Status counts tasks only when there is a progress file | No progress file, A progress file with two tasks done, A progress file with no task done yet | passed | yes |  |  |
| task-planning | scenario | No progress file | `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed | yes | new | - |
| task-planning | scenario | A progress file with two tasks done | `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed | yes | new | - |
| task-planning | scenario | A progress file with no task done yet | `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed | yes | new | - |
| task-planning | criterion | A task list still gives task issues, and its absence is named | A change with a task list, A change without a task list, A change with a task list is verified and archived | passed |  |  |  |
| task-planning | scenario | A change with a task list | `npx vitest run tests/task-issues.test.ts` | passed |  | regression | - |
| task-planning | scenario | A change without a task list | `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed |  | regression | - |
| task-planning | scenario | A change with a task list is verified and archived | `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed | yes | new | - |
| task-planning | criterion | A governed change reads as before | Status of a governed change without a progress file, Digests and the tasks gate, Editing a governed design closes its gate | passed |  |  |  |
| task-planning | scenario | Status of a governed change without a progress file | `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"` | passed |  | regression | - |
| task-planning | scenario | Digests and the tasks gate | `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before\|progress.md does not affect any gate\|human output shows gates, review, scores and tasks done\|--json has gates, review, report, progress and next"` | passed |  | regression | - |
| task-planning | scenario | Editing a governed design closes its gate | `npx vitest run tests/change/approvals.test.ts -t "editing an artefact makes its approval and later ones stale"` | passed |  | regression | - |
| task-planning | criterion | The documentation says a task list is optional | The README and the agent instructions, The tool's own explanation, The walkthrough still replays | passed | yes |  |  |
| task-planning | scenario | The README and the agent instructions | `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed |  | regression | - |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed |  | regression | - |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | - |
| task-planning | criterion | Every step works without a design | From new to archive at standard risk, At low and at high risk | passed | yes |  |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed |  | regression | - |
| task-planning | scenario | At low and at high risk | `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"` | passed |  | regression | - |
| task-planning | criterion | The design template is given on request | The template on request | passed |  |  |  |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed |  | regression | - |
| task-planning | criterion | The guidance says when a design is worth writing | The tool's own explanation, The README, the agent instructions and the walkthrough, The walkthrough still replays | passed | yes |  |  |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed |  | regression | - |
| task-planning | scenario | The README, the agent instructions and the walkthrough | `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed |  | regression | - |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | - |
| task-planning | criterion | A design, where there is one, keeps working | Edited, verified and archived, The design is not part of the approval | passed | yes |  |  |
| task-planning | scenario | Edited, verified and archived | `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed | yes | new | - |
| task-planning | scenario | The design is not part of the approval | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed | yes | new | - |
| task-planning | constraint | Governed changes are unaffected | A governed change reads as before | passed |  |  |  |
| task-planning | constraint | Nothing about approval changes | A design, where there is one, keeps working, `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts` | passed | yes | regression | - |
| task-planning | constraint | Changes that have a task list keep working | Status counts tasks only when there is a progress file, A task list still gives task issues, and its absence is named | passed | yes |  |  |
| task-planning | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | - |
| task-planning | constraint | Changes that have a design keep working | A design, where there is one, keeps working | passed | yes |  |  |
| task-planning | assumption | The JSON key stays and holds null |  |  |  |  |  |
| task-planning | assumption | An empty progress file still counts |  |  |  |  |  |
| task-planning | assumption | Governed status always shows the count |  |  |  |  |  |
| task-planning | assumption | New has no option for a task list |  |  |  |  |  |
| task-planning | assumption | The progress file has no template |  |  |  |  |  |
| task-planning | assumption | The missing task list is a usage error |  |  |  |  |  |
| task-planning | assumption | Open changes of this repository are left as they are |  |  |  |  |  |
| task-planning | assumption | The design template stays and says when to write it |  |  |  |  |  |
| task-planning | assumption | Archived and open designs are left alone |  |  |  |  |  |
| task-planning | assumption | Rule 5 of the agent instructions covers flow 2 designs |  |  | yes |  |  |
| decision-words | scenario | review on an intent-first change | `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-first change\|the old word through the CLI"` | removed | yes |  |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | 0 | 919 ms | 4 |
| `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | 0 | 760 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | 0 | 726 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | 0 | 806 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 800 ms | 7 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | 0 | 867 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | 0 | 789 ms | 3 |
| `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | 0 | 666 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | 0 | 998 ms | 5 |
| `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | 0 | 726 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | 0 | 730 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | 0 | 787 ms | 2 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | 0 | 738 ms | 3 |
| `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | 0 | 757 ms | 14 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | 0 | 740 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | 0 | 732 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | 0 | 971 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | 0 | 943 ms | 5 |
| `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|the step digests of a change without flow: 2 are byte-identical to before\|a change without flow: 2 archives as before"` | passed | 0 | 1179 ms | 15 |
| `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | 0 | 8187 ms | 30 |
| `npx vitest run tests/commands/fidelity.test.ts -t "review: a plain accept asks no score and no reason"` | passed | 0 | 707 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "review: accept-deviation offers the rows not met as reasons"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts tests/fidelity/review.test.ts -t "findings: accept on recorded findings is recorded as accept-deviation naming the rows"` | passed | 0 | 730 ms | 2 |
| `npx vitest run tests/fidelity/review.test.ts -t "findings: a row not met without a finding still refuses accept"` | passed | 0 | 689 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed | 0 | 691 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "close: an accept also approves the archive"` | passed | 0 | 710 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "close: correct approves no archive"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed | 0 | 779 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed | 0 | 749 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 1226 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed | 0 | 1134 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: accept, verdict and fidelity --review each publish the files they wrote"` | passed | 0 | 2539 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed | 0 | 1467 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed | 0 | 1213 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed | 0 | 1459 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed | 0 | 1621 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed | 0 | 2227 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed | 0 | 1671 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed | 0 | 1179 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed | 0 | 1474 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed | 0 | 732 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed | 0 | 1106 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | 0 | 637 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | 0 | 660 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | 0 | 676 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | 0 | 684 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | 0 | 756 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | 0 | 698 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | 0 | 3927 ms | 30 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | 0 | 919 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | 0 | 737 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | 0 | 737 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: marks and removed items are kept"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 675 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed | 0 | 606 ms | 2 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed | 0 | 603 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed | 0 | 759 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed | 0 | 713 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed | 0 | 752 ms | 9 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed | 0 | 1132 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed | 0 | 1248 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed | 0 | 1556 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed | 0 | 1209 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed | 0 | 1530 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed | 0 | 1143 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed | 0 | 987 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed | 0 | 931 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed | 0 | 917 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 848 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 648 ms | 2 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | 0 | 659 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed | 0 | 818 ms | 4 |
| `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed | 0 | 847 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts` | passed | 0 | 8048 ms | 4 |
| `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"` | passed | 0 | 767 ms | 1 |
| `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"` | passed | 0 | 755 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"` | passed | 0 | 757 ms | 2 |
| `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed | 0 | 739 ms | 2 |
| `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed | 0 | 633 ms | 1 |
| `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-driven change\|the old word through the CLI"` | passed | 0 | 797 ms | 2 |
| `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed | 0 | 775 ms | 3 |
| `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"` | passed | 0 | 739 ms | 2 |
| `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed | 0 | 919 ms | 4 |
| `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed | 0 | 1249 ms | 43 |
| `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed | 0 | 720 ms | 1 |
| `npx vitest run tests/evals/guards.test.ts` | passed | 0 | 17428 ms | 24 |
| `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed | 0 | 814 ms | 1 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts` | passed | 0 | 5627 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed | 0 | 1919 ms | 116 |
| `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed | 0 | 794 ms | 2 |
| `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/fidelity/review.test.ts tests/commands/accept.test.ts tests/commands/review.test.ts -t "fidelity\|accept-deviation without a reason\|reopen closes the intent gate\|old-flow change\|earlier-workflow change"` | passed | 0 | 900 ms | 12 |
| `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/invariants/command-exits.test.ts` | passed | 0 | 4244 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed | 0 | 616 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed | 0 | 626 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed | 0 | 619 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed | 0 | 617 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed | 0 | 625 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed | 0 | 643 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "names the required elements still empty"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed | 0 | 767 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed | 0 | 644 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"` | passed | 0 | 623 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed | 0 | 781 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed | 0 | 624 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed | 0 | 625 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed | 0 | 642 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed | 0 | 606 ms | 1 |
| `npx vitest run tests/invariants/list.test.ts` | passed | 0 | 612 ms | 12 |
| `npx vitest run tests/invariants/gate-sequences.test.ts` | passed | 0 | 2867 ms | 1 |
| `npx vitest run tests/invariants/gate-order.test.ts` | passed | 0 | 903 ms | 1 |
| `npx vitest run tests/invariants/archive-sequences.test.ts` | passed | 0 | 3056 ms | 1 |
| `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run\|archive: it runs the checks when the last run failed"` | passed | 0 | 583 ms | 2 |
| `npx vitest run tests/invariants/ledger-risk.test.ts` | passed | 0 | 5454 ms | 1 |
| `npx vitest run tests/invariants/parsers.test.ts` | passed | 0 | 671 ms | 4 |
| `npx vitest run tests/invariants/harness.test.ts` | passed | 0 | 622 ms | 14 |
| `npx vitest run tests/invariants/pinned.test.ts` | passed | 0 | 635 ms | 3 |
| `npx vitest run tests/invariants/report.test.ts` | passed | 0 | 9616 ms | 6 |
| `npx vitest run tests/invariants/determinism.test.ts` | passed | 0 | 1784 ms | 34 |
| `npx vitest run tests/invariants/model-independence.test.ts` | passed | 0 | 632 ms | 5 |
| `npx vitest run tests/invariants/labelled.test.ts` | passed | 0 | 657 ms | 5 |
| `node tests/invariants/support/budget.mjs` | passed | 0 | 15971 ms | - |
| `npx vitest run tests/commands/loop.test.ts` | passed | 0 | 1420 ms | 14 |
| `npx vitest run tests/loop` | passed | 0 | 1078 ms | 69 |
| `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed | 0 | 665 ms | 9 |
| `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed | 0 | 766 ms | 3 |
| `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed | 0 | 609 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | 0 | 1034 ms | 7 |
| `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed | 0 | 635 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 769 ms | 4 |
| `npx vitest run tests/commands/block.test.ts` | passed | 0 | 1523 ms | 9 |
| `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed | 0 | 935 ms | 5 |
| `npx vitest run tests/invariants/loop-sequences.test.ts` | passed | 0 | 5151 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed | 0 | 751 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed | 0 | 625 ms | 2 |
| `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed | 0 | 605 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed | 0 | 776 ms | 2 |
| `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed | 0 | 1069 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed | 0 | 1112 ms | 3 |
| `npx vitest run tests/naming.test.ts -t "the practice is written one way"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed | 0 | 620 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: IDD only in the README, docs and the label"` | passed | 0 | 589 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/commands/verify.test.ts -t "an old-flow change: refused, pointing at fidelity --review\|an old-flow change is refused"` | passed | 0 | 689 ms | 2 |
| `npx vitest run tests/commands/review.test.ts -t "the old word on an earlier-workflow change still points at fidelity --review"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts tests/commands/block.test.ts -t "exit 2: an unknown change, a change without flow 2 and a broken loop.yaml\|wrong usage is exit 2 and records nothing"` | passed | 0 | 715 ms | 2 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list: a change without checks, a change without flow 2, and wrong usage"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/help.test.ts` | passed | 0 | 1095 ms | 4 |
| `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD\|naming check: canonical text and history are not read"` | passed | 0 | 630 ms | 2 |
| `npx vitest run tests/public-interfaces.test.ts` | passed | 0 | 18681 ms | 19 |
| `npx vitest run tests/naming.test.ts -t "naming check: the old name outside the README fails in any capitalisation"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: a second README line with the old name fails"` | passed | 0 | 585 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: identifiers keep the old name"` | passed | 0 | 583 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: canonical text and history are not read"` | passed | 0 | 588 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the README gives the earlier name once"` | passed | 0 | 587 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the documentation names the intent-driven workflow"` | passed | 0 | 585 ms | 1 |
| `npx vitest run tests/docs.test.ts` | passed | 0 | 6110 ms | 13 |
| `npx vitest run tests/naming.test.ts -t "the README maps the framework's terms"` | passed | 0 | 587 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the README says which IDD it means"` | passed | 0 | 584 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "framework terms for what OpenIntend does not build appear only in the terminology section"` | passed | 0 | 659 ms | 1 |
| `node bin/openintend.js validate` | passed | 0 | 330 ms | - |
| `npx vitest run tests/decision-words-specs.test.ts` | passed | 0 | 640 ms | 4 |
| `node bin/openintend.js ledger --check` | passed | 0 | 209 ms | - |
| `npx vitest run tests/docs.test.ts -t "history is unchanged"` | passed | 0 | 747 ms | 2 |
| `npx vitest run tests/naming.test.ts -t "the identifiers keep their exact text"` | passed | 0 | 597 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts tests/change/approvals.test.ts` | passed | 0 | 1357 ms | 78 |
| `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "between other names"` | passed | 0 | 586 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"` | passed | 0 | 587 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "longest name wins"` | passed | 0 | 587 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "no comma names"` | passed | 0 | 588 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"` | passed | 0 | 587 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"` | passed | 0 | 606 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed | 0 | 629 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed | 0 | 616 ms | 1 |
| `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/outline.test.ts -t "comma name"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts` | passed | 0 | 683 ms | 89 |
| `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 582 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed | 0 | 793 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed | 0 | 656 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed | 0 | 625 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed | 0 | 649 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed | 0 | 713 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/task-issues.test.ts` | passed | 0 | 12639 ms | 52 |
| `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed | 0 | 938 ms | 2 |
| `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"` | passed | 0 | 652 ms | 1 |
| `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before\|progress.md does not affect any gate\|human output shows gates, review, scores and tasks done\|--json has gates, review, report, progress and next"` | passed | 0 | 723 ms | 4 |
| `npx vitest run tests/change/approvals.test.ts -t "editing an artefact makes its approval and later ones stale"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed | 0 | 648 ms | 4 |
| `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed | 0 | 622 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed | 0 | 770 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"` | passed | 0 | 768 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed | 0 | 620 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed | 0 | 621 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed | 0 | 673 ms | 3 |
| `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed | 0 | 661 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts` | passed | 0 | 1372 ms | 124 |

## Dropped checks

None.

## Failures

None.

## Changed after acceptance

Acceptance 1: 222 file(s) changed after it (54 added, 162 changed, 6 removed)

- changed: .github/workflows/ci.yml
- changed: CLAUDE.md
- changed: README.md
- changed: dist/archive/undo.d.ts
- changed: dist/archive/undo.js
- changed: dist/archive/verified.js
- changed: dist/change/capabilities.d.ts
- changed: dist/change/capabilities.js
- changed: dist/change/classes.d.ts
- changed: dist/change/classes.js
- changed: dist/change/gates.js
- changed: dist/change/load.d.ts
- changed: dist/change/load.js
- changed: dist/cli.js
- changed: dist/commands/accept.js
- changed: dist/commands/approve.js
- changed: dist/commands/fidelity.js
- changed: dist/commands/override.js
- changed: dist/commands/status.js
- changed: dist/commands/verdict.js
- changed: dist/commands/verify.d.ts
- changed: dist/commands/verify.js
- changed: dist/events.js
- changed: dist/guard/guard.js
- added: dist/guard/publish.d.ts
- added: dist/guard/publish.js
- changed: dist/guard/zones.d.ts
- changed: dist/guard/zones.js
- changed: dist/hints.js
- changed: dist/index.d.ts
- changed: dist/intent/spec-file.d.ts
- changed: dist/intent/spec-file.js
- changed: dist/owner-step.d.ts
- changed: dist/owner-step.js
- changed: dist/project.d.ts
- changed: dist/project.js
- changed: dist/status.d.ts
- changed: dist/status.js
- changed: dist/templates.js
- changed: dist/verify/child.js
- added: dist/verify/cleanup.d.ts
- added: dist/verify/cleanup.js
- changed: dist/verify/record.d.ts
- changed: dist/verify/record.js
- changed: dist/verify/red.d.ts
- changed: dist/verify/red.js
- added: dist/verify/replay-config.d.ts
- added: dist/verify/replay-config.js
- added: dist/verify/replay-owed.d.ts
- added: dist/verify/replay-owed.js
- added: dist/verify/replay.d.ts
- added: dist/verify/replay.js
- changed: dist/verify/report.d.ts
- changed: dist/verify/report.js
- changed: dist/verify/run.d.ts
- changed: dist/verify/run.js
- added: dist/verify/tree.d.ts
- added: dist/verify/tree.js
- changed: dist/verify/verify.d.ts
- changed: dist/verify/verify.js
- changed: docs/ci.md
- changed: docs/commands.md
- changed: docs/commands/accept.md
- changed: docs/commands/approve.md
- changed: docs/commands/guard.md
- changed: docs/commands/override.md
- changed: docs/commands/validate.md
- changed: docs/commands/verdict.md
- changed: docs/commands/verify.md
- changed: docs/earlier-workflow.md
- changed: docs/file-formats.md
- changed: docs/intents-and-specs.md
- changed: docs/library.md
- changed: evals/.build/evals/src/guards.d.ts
- changed: evals/.build/evals/src/guards.js
- changed: evals/.build/src/archive/undo.d.ts
- changed: evals/.build/src/archive/undo.js
- changed: evals/.build/src/archive/verified.js
- changed: evals/.build/src/change/capabilities.d.ts
- changed: evals/.build/src/change/capabilities.js
- changed: evals/.build/src/change/classes.d.ts
- changed: evals/.build/src/change/classes.js
- changed: evals/.build/src/change/gates.js
- changed: evals/.build/src/change/load.d.ts
- changed: evals/.build/src/change/load.js
- changed: evals/.build/src/cli.js
- changed: evals/.build/src/commands/accept.js
- changed: evals/.build/src/commands/approve.js
- changed: evals/.build/src/commands/fidelity.js
- changed: evals/.build/src/commands/override.js
- changed: evals/.build/src/commands/status.js
- changed: evals/.build/src/commands/verdict.js
- changed: evals/.build/src/commands/verify.d.ts
- changed: evals/.build/src/commands/verify.js
- changed: evals/.build/src/events.js
- changed: evals/.build/src/guard/guard.js
- added: evals/.build/src/guard/publish.d.ts
- added: evals/.build/src/guard/publish.js
- changed: evals/.build/src/guard/zones.d.ts
- changed: evals/.build/src/guard/zones.js
- changed: evals/.build/src/hints.js
- changed: evals/.build/src/index.d.ts
- changed: evals/.build/src/intent/spec-file.d.ts
- changed: evals/.build/src/intent/spec-file.js
- changed: evals/.build/src/owner-step.d.ts
- changed: evals/.build/src/owner-step.js
- changed: evals/.build/src/project.d.ts
- changed: evals/.build/src/project.js
- changed: evals/.build/src/status.d.ts
- changed: evals/.build/src/status.js
- changed: evals/.build/src/templates.js
- changed: evals/.build/src/verify/child.js
- added: evals/.build/src/verify/cleanup.d.ts
- added: evals/.build/src/verify/cleanup.js
- changed: evals/.build/src/verify/record.d.ts
- changed: evals/.build/src/verify/record.js
- changed: evals/.build/src/verify/red.d.ts
- changed: evals/.build/src/verify/red.js
- added: evals/.build/src/verify/replay-config.d.ts
- added: evals/.build/src/verify/replay-config.js
- added: evals/.build/src/verify/replay-owed.d.ts
- added: evals/.build/src/verify/replay-owed.js
- added: evals/.build/src/verify/replay.d.ts
- added: evals/.build/src/verify/replay.js
- changed: evals/.build/src/verify/report.d.ts
- changed: evals/.build/src/verify/report.js
- changed: evals/.build/src/verify/run.d.ts
- changed: evals/.build/src/verify/run.js
- added: evals/.build/src/verify/tree.d.ts
- added: evals/.build/src/verify/tree.js
- changed: evals/.build/src/verify/verify.d.ts
- changed: evals/.build/src/verify/verify.js
- changed: evals/GUARDS.md
- changed: evals/src/guards.ts
- added: openintend/changes/archive/2026-12-10-publish-providers/before.yaml
- added: openintend/changes/archive/2026-12-10-publish-providers/change.yaml
- added: openintend/changes/archive/2026-12-10-publish-providers/design.md
- added: openintend/changes/archive/2026-12-10-publish-providers/fidelity.md
- added: openintend/changes/archive/2026-12-10-publish-providers/intents/owner-step-publishing/intent.md
- added: openintend/changes/archive/2026-12-10-publish-providers/specs/owner-step-publishing/spec.md
- added: openintend/changes/archive/2026-12-10-publish-providers/verify.yaml
- added: openintend/changes/archive/2026-12-10-replay-red/before.yaml
- added: openintend/changes/archive/2026-12-10-replay-red/change.yaml
- added: openintend/changes/archive/2026-12-10-replay-red/design.md
- added: openintend/changes/archive/2026-12-10-replay-red/fidelity.md
- added: openintend/changes/archive/2026-12-10-replay-red/intents/replay/intent.md
- added: openintend/changes/archive/2026-12-10-replay-red/specs/replay/spec.md
- added: openintend/changes/archive/2026-12-10-replay-red/verify.yaml
- changed: openintend/changes/convert-own-intents/change.yaml
- changed: openintend/changes/convert-own-intents/intents/change-authoring/intent.md
- changed: openintend/changes/convert-own-intents/intents/governed-workflow/intent.md
- changed: openintend/changes/convert-own-intents/intents/intent-first-workflow/intent.md
- changed: openintend/changes/convert-own-intents/intents/intent-format/intent.md
- changed: openintend/changes/convert-own-intents/intents/openintend/intent.md
- changed: openintend/changes/convert-own-intents/specs/intent-first-workflow/spec.md
- changed: openintend/changes/lasting-decisions/change.yaml
- changed: openintend/changes/product-name/change.yaml
- changed: openintend/changes/product-name/intents/decision-prompts/delta.md
- changed: openintend/changes/product-name/intents/decision-words/delta.md
- changed: openintend/changes/product-name/intents/spec-serves/delta.md
- removed: openintend/changes/publish-providers/change.yaml
- removed: openintend/changes/publish-providers/design.md
- removed: openintend/changes/publish-providers/intents/owner-step-publishing/intent.md
- changed: openintend/changes/remove-earlier-workflow/change.yaml
- removed: openintend/changes/replay-red/change.yaml
- removed: openintend/changes/replay-red/design.md
- removed: openintend/changes/replay-red/intents/replay/intent.md
- changed: openintend/changes/reproduce-first/change.yaml
- changed: openintend/config.yaml
- added: openintend/intents/owner-step-publishing/capability.yaml
- added: openintend/intents/owner-step-publishing/intent.md
- added: openintend/intents/owner-step-publishing/spec.md
- added: openintend/intents/replay/capability.yaml
- added: openintend/intents/replay/intent.md
- added: openintend/intents/replay/spec.md
- changed: openintend/ledger.jsonl
- changed: schemas/config.schema.json
- changed: schemas/json/verify.schema.json
- changed: schemas/verify.schema.json
- changed: src/archive/undo.ts
- changed: src/archive/verified.ts
- changed: src/change/capabilities.ts
- changed: src/change/classes.ts
- changed: src/change/gates.ts
- changed: src/change/load.ts
- changed: src/cli.ts
- changed: src/commands/accept.ts
- changed: src/commands/approve.ts
- changed: src/commands/fidelity.ts
- changed: src/commands/override.ts
- changed: src/commands/status.ts
- changed: src/commands/verdict.ts
- changed: src/commands/verify.ts
- changed: src/events.ts
- changed: src/guard/guard.ts
- added: src/guard/publish.ts
- changed: src/guard/zones.ts
- changed: src/hints.ts
- changed: src/index.ts
- changed: src/intent/spec-file.ts
- changed: src/owner-step.ts
- changed: src/project.ts
- changed: src/status.ts
- changed: src/templates.ts
- changed: src/verify/child.ts
- added: src/verify/cleanup.ts
- changed: src/verify/record.ts
- changed: src/verify/red.ts
- added: src/verify/replay-config.ts
- added: src/verify/replay-owed.ts
- added: src/verify/replay.ts
- changed: src/verify/report.ts
- changed: src/verify/run.ts
- added: src/verify/tree.ts
- changed: src/verify/verify.ts
- changed: tests/commands/init.test.ts
- changed: tests/commands/publish.test.ts
- changed: tests/evals/guards.test.ts
- added: tests/helpers/remote.ts
- added: tests/publish-providers.test.ts
- added: tests/verify/replay-repository.test.ts
- added: tests/verify/replay.test.ts
