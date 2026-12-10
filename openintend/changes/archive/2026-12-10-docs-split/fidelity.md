# Fidelity: docs-split

Verified: run 10 at 2026-12-10T06:55:47.778Z, 357 of 357 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| ci | outcome | No test runs twice in one CI run | CI runs each test once, A selection selects what Vitest would | passed |  |  |  |
| ci | outcome | CI still fails when a canonical check would fail | A selection selects what Vitest would, A failing check fails the run and is named | passed |  |  |  |
| ci | outcome | A check that selects no test fails CI | A selection that matches no test fails | passed |  |  |  |
| ci | outcome | The time saved is visible | The documents say what CI runs | passed |  |  |  |
| ci | criterion | CI runs each test once | The workflow runs each test in one place, A selection is answered and not run, A test in two reports fails the run | passed |  |  |  |
| ci | scenario | The workflow runs each test in one place | `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed |  | regression | - |
| ci | scenario | A selection is answered and not run | `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed |  | regression | - |
| ci | scenario | A test in two reports fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed |  | regression | - |
| ci | criterion | A selection selects what Vitest would | Commands are read as shell words, The selection agrees with Vitest | passed |  |  |  |
| ci | scenario | Commands are read as shell words | `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed |  | regression | - |
| ci | scenario | The selection agrees with Vitest | `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed |  | regression | - |
| ci | criterion | A failing check fails the run and is named | A selected test failed, A selected file failed to load, An other check fails or times out, A failed test no check selects, The verify step runs after a failed suite | passed |  |  |  |
| ci | scenario | A selected test failed | `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed |  | regression | - |
| ci | scenario | A selected file failed to load | `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed |  | regression | - |
| ci | scenario | An other check fails or times out | `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed |  | regression | - |
| ci | scenario | A failed test no check selects | `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed |  | regression | - |
| ci | scenario | The verify step runs after a failed suite | `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed |  | regression | - |
| ci | criterion | A selection that matches no test fails | A renamed test, Only skipped tests | passed |  |  |  |
| ci | scenario | A renamed test | `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed |  | regression | - |
| ci | scenario | Only skipped tests | `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed |  | regression | - |
| ci | criterion | A check that cannot be placed fails | Unreadable vitest commands, An unplaceable check fails the run | passed |  |  |  |
| ci | scenario | Unreadable vitest commands | `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed |  | regression | - |
| ci | scenario | An unplaceable check fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed |  | regression | - |
| ci | criterion | Pending capabilities stay pending | A pending selection | passed |  |  |  |
| ci | scenario | A pending selection | `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed |  | regression | - |
| ci | criterion | Without the option verify is unchanged | Project and change verify as before, The option only without a change | passed |  |  |  |
| ci | scenario | Project and change verify as before | `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed |  | regression | - |
| ci | scenario | The option only without a change | `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed |  | regression | - |
| ci | criterion | The local rule holds | The local configuration | passed |  |  |  |
| ci | scenario | The local configuration | `npx vitest run tests/ci.test.ts -t "the local rule"` | passed |  | regression | - |
| ci | criterion | The documents say what CI runs | The documents, The time saved | passed | yes |  |  |
| ci | scenario | The documents | `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed | yes | new | - |
| ci | scenario | The time saved | `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed | yes | new | - |
| ci | constraint | The CLI behaves as before for its users | Without the option verify is unchanged | passed |  |  |  |
| ci | constraint | Pending capabilities do not fail CI | Pending capabilities stay pending | passed |  |  |  |
| ci | constraint | No check is skipped unseen | A check that cannot be placed fails | passed |  |  |  |
| ci | constraint | The local rule is unchanged | The local rule holds | passed |  |  |  |
| ci | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | - |
| ci | constraint | The documents say what CI does | The documents say what CI runs | passed | yes |  |  |
| ci | assumption | The invariant tests are run by their budget check, not by the suite step |  |  |  |  |  |
| ci | assumption | The nested repository verify test is skipped in CI |  |  |  |  |  |
| ci | assumption | Every failed test fails a run with --results |  |  |  |  |  |
| decision-prompts | outcome | A person is asked only when there is a real choice | The documentation states the rule and the prompts, An acceptance is asked only when a row is unchecked, Status and approve say whether an acceptance will be asked | passed |  |  |  |
| decision-prompts | outcome | The record shows whether a person decided | An archive nobody accepted is recorded as not accepted | passed |  |  |  |
| decision-prompts | outcome | The summary is in the prompt | Each prompt shows a summary of what is decided, The documentation states the rule and the prompts | passed |  |  |  |
| decision-prompts | outcome | A decision is picked from a few options | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | outcome | A reason is picked, not composed | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | outcome | The record still reads in words | The record holds words in the unchanged formats | passed |  |  |  |
| decision-prompts | outcome | No ratings | A decision is a numbered choice, The earlier-workflow review asks no scores | passed |  |  |  |
| decision-prompts | outcome | A plain accept asks for nothing more | The earlier-workflow review asks no scores | passed |  |  |  |
| decision-prompts | outcome | Known findings do not block an accept | Recorded findings let the person accept | passed |  |  |  |
| decision-prompts | outcome | Every pending approval in one sitting | Approve all asks about each change | passed |  |  |  |
| decision-prompts | outcome | An earlier-workflow change closes with one owner command | The earlier-workflow close is one owner command | passed |  |  |  |
| decision-prompts | outcome | An owner step opens its own pull request | An owner step opens its own pull request | passed |  |  |  |
| decision-prompts | outcome | The tests use the words of the decision | The tests of accept say accept | passed |  |  |  |
| decision-prompts | outcome | The approval summary reads as sections | The approval summary is set out in numbered sections | passed |  |  |  |
| decision-prompts | outcome | Long text is wrapped to the terminal | Prompt text is wrapped to a bounded width | passed |  |  |  |
| decision-prompts | criterion | Each prompt shows a summary of what is decided | The approval summary, The acceptance summary, The verdict summary, What was shown changed | passed |  |  |  |
| decision-prompts | scenario | The approval summary | `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed |  | regression | - |
| decision-prompts | scenario | The acceptance summary | `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed |  | regression | - |
| decision-prompts | scenario | The verdict summary | `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed |  | regression | - |
| decision-prompts | scenario | What was shown changed | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed |  | regression | - |
| decision-prompts | criterion | A decision is a numbered choice | The choices of approve, The choices of accept, The choices of verdict, The helpers take only a number of the list | passed |  |  |  |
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
| decision-prompts | criterion | The intent approval and the terminal check stay | No approval, no open gate, Without a terminal | passed |  |  |  |
| decision-prompts | scenario | No approval, no open gate | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed |  | regression | - |
| decision-prompts | scenario | Without a terminal | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed |  | regression | - |
| decision-prompts | criterion | The earlier workflow keeps its prompts | Approvals of a governed change | passed |  |  |  |
| decision-prompts | scenario | Approvals of a governed change | `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|the step digests of a change without flow: 2 are byte-identical to before\|a change without flow: 2 archives as before"` | passed |  | regression | - |
| decision-prompts | criterion | The documentation states the rule and the prompts | The walkthrough and the invariant list follow the README | passed | yes |  |  |
| decision-prompts | scenario | The walkthrough and the invariant list follow the README | `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | yes | new | - |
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
| decision-prompts | criterion | Only the owner's run publishes and labels | Piped input publishes nothing, The hook refuses the label | passed |  |  |  |
| decision-prompts | scenario | Piped input publishes nothing | `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed |  | regression | - |
| decision-prompts | scenario | The hook refuses the label | `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed |  | regression | - |
| decision-prompts | criterion | The tests of accept say accept | Where the tests are | passed |  |  |  |
| decision-prompts | scenario | Where the tests are | `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed |  | regression | - |
| decision-prompts | criterion | An acceptance is asked only when a row is unchecked | Every row checked at high risk, A row left unchecked at high risk, Accept refuses when nothing is asked, After a fix a person is asked again, A revise-intent is answered by the new approval, Generated sequences agree with the rule | passed |  |  |  |
| decision-prompts | scenario | Every row checked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed |  | regression | - |
| decision-prompts | scenario | A row left unchecked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed |  | regression | - |
| decision-prompts | scenario | Accept refuses when nothing is asked | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed |  | regression | - |
| decision-prompts | scenario | After a fix a person is asked again | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed |  | regression | - |
| decision-prompts | scenario | A revise-intent is answered by the new approval | `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed |  | regression | - |
| decision-prompts | scenario | Generated sequences agree with the rule | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed |  | regression | - |
| decision-prompts | criterion | Status and approve say whether an acceptance will be asked | Status at high risk, The approval prompt says what follows | passed |  |  |  |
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
| decision-prompts | constraint | Failed checks are never a person's choice | Failed checks stop the archive whatever was answered | passed |  |  |  |
| decision-prompts | constraint | The intent is always approved by a person | The intent approval and the terminal check stay | passed |  |  |  |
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
| decision-words | outcome | The old word leads to the new one | The old command names the new one | passed |  |  |  |
| decision-words | criterion | The second decision is recorded with accept | Accepting with an unchecked row, The refusals use the new word | passed |  |  |  |
| decision-words | scenario | Accepting with an unchecked row | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed |  | regression | - |
| decision-words | scenario | The refusals use the new word | `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed |  | regression | - |
| decision-words | criterion | Status, gate and the instructions name accept | A change waiting for the owner, The instructions, Status walks a change through every answer | passed |  |  |  |
| decision-words | scenario | A change waiting for the owner | `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed |  | regression | - |
| decision-words | scenario | The instructions | `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed |  | regression | - |
| decision-words | scenario | Status walks a change through every answer | `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed |  | regression | - |
| decision-words | criterion | The documents use the three words | The documents | passed | yes |  |  |
| decision-words | scenario | The documents | `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`, `npx vitest run tests/walkthrough.test.ts` | passed | yes | new | - |
| decision-words | criterion | Each command's help says when and what | The list of commands | passed |  |  |  |
| decision-words | scenario | The list of commands | `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"`, `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"` | passed |  | regression | - |
| decision-words | criterion | The answers say what happens next | The prompt, Each answer leads where it says, The README table | passed | yes |  |  |
| decision-words | scenario | The prompt | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed |  | regression | - |
| decision-words | scenario | Each answer leads where it says | `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"`, `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed |  | regression | - |
| decision-words | scenario | The README table | `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed | yes | new | - |
| decision-words | criterion | The old command names the new one | review on an intent-first change | passed |  |  |  |
| decision-words | scenario | review on an intent-first change | `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-first change\|the old word through the CLI"` | passed |  | regression | - |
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
| decision-words | assumption | The old gate step and command exit 2 |  |  |  |  |  |
| documentation | outcome | The README is an overview | The README is a short overview | passed | yes |  |  |
| documentation | outcome | Nothing documented is lost | Every documented detail is still documented | passed | yes |  |  |
| documentation | outcome | Each detail has one home | The README summarises and links | passed | yes |  |  |
| documentation | outcome | Every link resolves | Every link resolves | passed | yes |  |  |
| documentation | outcome | The documentation can be browsed | The pages have an index | passed | yes |  |  |
| documentation | outcome | Checks follow the text | The checks read the page the text moved to | passed | yes |  |  |
| documentation | outcome | The documentation rule names the README and docs | The rule names the README and the pages | passed | yes |  |  |
| documentation | outcome | Canonical intents point at the documentation | The canonical intents point at the documentation | passed | yes |  |  |
| documentation | criterion | The README is a short overview | The overview's sections and links, Exactly at the line limit and just over it, A row for every command, The limits stay on the first page | passed | yes |  |  |
| documentation | scenario | The overview's sections and links | `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed | yes | new | - |
| documentation | scenario | Exactly at the line limit and just over it | `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed | yes | new | - |
| documentation | scenario | A row for every command | `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed | yes | new | - |
| documentation | scenario | The limits stay on the first page | `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed | yes | new | - |
| documentation | criterion | Every documented detail is still documented | Every option is on its command's page, Output blocks keep their exact text | passed | yes |  |  |
| documentation | scenario | Every option is on its command's page | `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed | yes | new | - |
| documentation | scenario | Output blocks keep their exact text | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"`, `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | yes | new | - |
| documentation | criterion | The README summarises and links | The summaries link to the detail | passed | yes |  |  |
| documentation | scenario | The summaries link to the detail | `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed | yes | new | - |
| documentation | criterion | Every link resolves | Links and anchors | passed | yes |  |  |
| documentation | scenario | Links and anchors | `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed | yes | new | - |
| documentation | criterion | The pages have an index | The index, File names | passed | yes |  |  |
| documentation | scenario | The index | `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed | yes | new | - |
| documentation | scenario | File names | `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed | yes | new | - |
| documentation | criterion | The checks read the page the text moved to | The re-pointed checks pass on the pages, No canonical check selects nothing | passed | yes |  |  |
| documentation | scenario | The re-pointed checks pass on the pages | `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts`, `npx vitest run tests/commands/init.test.ts -t "readme documents init"`, `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed | yes | new | - |
| documentation | scenario | No canonical check selects nothing | `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed | yes | new | - |
| documentation | criterion | The rule names the README and the pages | CLAUDE.md | passed | yes |  |  |
| documentation | scenario | CLAUDE.md | `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed | yes | new | - |
| documentation | criterion | The canonical intents point at the documentation | Each README statement is re-pointed or met | passed | yes |  |  |
| documentation | scenario | Each README statement is re-pointed or met | `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed | yes | new | - |
| documentation | constraint | History is unchanged | `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"`, `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed | yes | new | - |
| documentation | constraint | Documentation only | `npx vitest run tests/walkthrough.test.ts`, `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | yes | new | - |
| documentation | constraint | Plain Markdown, no new dependency | Every link resolves | passed | yes |  |  |
| documentation | constraint | Page names hold no product name | The pages have an index | passed | yes |  |  |
| documentation | constraint | The limits stay in the README | The README is a short overview | passed | yes |  |  |
| documentation | assumption | "Archived after this one" counts from the day the intent was drafted |  |  | yes |  |  |
| documentation | assumption | Zones belong to the workflow page |  |  | yes |  |  |
| documentation | assumption | Nothing documented is lost is measured once, at build time |  |  | yes |  |  |
| documentation | assumption | The fidelity command is in the table |  |  | yes |  |  |
| guard-hardening | outcome | A pull request is judged by the base branch's judge | The guard workflow runs the base branch's judge | passed |  |  |  |
| guard-hardening | outcome | The owner's label waives only owner-step findings | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | outcome | A hook that cannot do its job refuses | The tool-call hook fails closed, A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The hook covers every shell tool it has rules for | The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | outcome | An unapproved change.yaml cannot be given an approval by hand | Approvals are never written into a change.yaml by hand | passed |  |  |  |
| guard-hardening | outcome | The README says what binds | The documentation says what binds | passed |  |  |  |
| guard-hardening | outcome | A stale build does not lock the agent out | A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The refusal names the fix | The stale-build refusal names the fix | passed |  |  |  |
| guard-hardening | outcome | The README and CLAUDE.md describe the exception | The documentation describes the build exception | passed |  |  |  |
| guard-hardening | criterion | The guard workflow runs the base branch's judge | The workflow text, A pull request that replaces its own judge, The head option | passed |  |  |  |
| guard-hardening | scenario | The workflow text | `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed |  | regression | - |
| guard-hardening | scenario | A pull request that replaces its own judge | `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed |  | regression | - |
| guard-hardening | scenario | The head option | `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed |  | regression | - |
| guard-hardening | criterion | The label waives only owner-step findings | Owner steps pass with the label, Other findings fail with the label, The output names what the label covered | passed |  |  |  |
| guard-hardening | scenario | Owner steps pass with the label | `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed |  | regression | - |
| guard-hardening | scenario | Other findings fail with the label | `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed |  | regression | - |
| guard-hardening | scenario | The output names what the label covered | `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed |  | regression | - |
| guard-hardening | criterion | The tool-call hook fails closed | Input the hook cannot read, A hook that fails while deciding, Not built and unreadable | passed |  |  |  |
| guard-hardening | scenario | Input the hook cannot read | `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed |  | regression | - |
| guard-hardening | scenario | A hook that fails while deciding | `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed |  | regression | - |
| guard-hardening | scenario | Not built and unreadable | `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed |  | regression | - |
| guard-hardening | criterion | The matcher covers every shell tool | PowerShell, The matcher and the checked tools agree | passed |  |  |  |
| guard-hardening | scenario | PowerShell | `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed |  | regression | - |
| guard-hardening | scenario | The matcher and the checked tools agree | `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed |  | regression | - |
| guard-hardening | criterion | Approvals are never written into a change.yaml by hand | An unapproved change | passed |  |  |  |
| guard-hardening | scenario | An unapproved change | `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed |  | regression | - |
| guard-hardening | criterion | The documentation says what binds | The texts | passed | yes |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts` | passed | yes | new | - |
| guard-hardening | criterion | A stale build lets only the build through | The fault of #323, Everything else is refused, A built CLI that throws on load, Unreadable input with a stale build, A hook that loads and then fails still refuses the build, Nothing widens the build commands | passed |  |  |  |
| guard-hardening | scenario | The fault of #323 | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed |  | regression | - |
| guard-hardening | scenario | Everything else is refused | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed |  | regression | - |
| guard-hardening | scenario | A built CLI that throws on load | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed |  | regression | - |
| guard-hardening | scenario | Unreadable input with a stale build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed |  | regression | - |
| guard-hardening | scenario | A hook that loads and then fails still refuses the build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed |  | regression | - |
| guard-hardening | scenario | Nothing widens the build commands | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed |  | regression | - |
| guard-hardening | criterion | The stale-build refusal names the fix | The message, Stopping | passed |  |  |  |
| guard-hardening | scenario | The message | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed |  | regression | - |
| guard-hardening | scenario | Stopping | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed |  | regression | - |
| guard-hardening | criterion | The documentation describes the build exception | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed |  | regression | - |
| guard-hardening | constraint | No new step for a person | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | constraint | No finding is lost | The label waives only owner-step findings, Approvals are never written into a change.yaml by hand, A stale build lets only the build through | passed |  |  |  |
| guard-hardening | constraint | Never an agent-settable bypass | The guard workflow runs the base branch's judge, The label waives only owner-step findings, The tool-call hook fails closed | passed |  |  |  |
| guard-hardening | constraint | One source for the rules | The guard workflow runs the base branch's judge, The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | - |
| guard-hardening | constraint | The exception cannot be widened | A stale build lets only the build through | passed |  |  |  |
| guided-intent | outcome | A person at a terminal is asked | The dialogue follows the template, Outcomes and constraints one by one, The capability is asked for when none is given | passed |  |  |  |
| guided-intent | outcome | Answers are written as given | Answers are written as given | passed |  |  |  |
| guided-intent | outcome | An empty answer leaves the element to fill | An empty answer is skipped | passed |  |  |  |
| guided-intent | outcome | Ctrl+C writes nothing | An interrupted dialogue writes nothing | passed |  |  |  |
| guided-intent | outcome | Without a terminal nothing changes | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | The dialogue can be skipped | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | An agent runs the same dialogue | The elicit guide | passed |  |  |  |
| guided-intent | outcome | The README says how | The README describes it | passed | yes |  |  |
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
| guided-intent | scenario | A delta | `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed |  | regression | - |
| guided-intent | criterion | The elicit guide | What the guide says, Same questions, JSON | passed |  |  |  |
| guided-intent | scenario | What the guide says | `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed |  | regression | - |
| guided-intent | scenario | Same questions | `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed |  | regression | - |
| guided-intent | scenario | JSON | `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed |  | regression | - |
| guided-intent | criterion | The README describes it | README | passed | yes |  |  |
| guided-intent | scenario | README | `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed | yes | new | - |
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
| invariant-tests | constraint | The model is not a copy of the code | `npx vitest run tests/invariants/model-independence.test.ts` | passed | yes | regression | - |
| invariant-tests | constraint | Approvals in tests stay labelled | `npx vitest run tests/invariants/labelled.test.ts` | passed |  | regression | - |
| invariant-tests | constraint | Deterministic and within the time CI has | The same seed gives the same cases, `node tests/invariants/support/budget.mjs` | passed |  | regression | - |
| invariant-tests | assumption | What a refused archive leaves alone |  |  |  |  |  |
| invariant-tests | assumption | One check per test file |  |  |  |  |  |
| invariant-tests | assumption | A fresh seed on every run |  |  |  |  |  |
| invariant-tests | assumption | The list lives beside the tests |  |  | yes |  |  |
| invariant-tests | assumption | Commands run in process |  |  |  |  |  |
| invariant-tests | assumption | The ledger reader may refuse |  |  |  |  |  |
| invariant-tests | assumption | Interactive commands are outside the sequences |  |  |  |  |  |
| invariant-tests | assumption | What "not a copy" can be checked for |  |  |  |  |  |
| invariant-tests | assumption | Two minutes is measured on the suite alone |  |  |  |  |  |
| invariant-tests | assumption | The library is fast-check, used without its vitest plug-in |  |  |  |  |  |
| invariant-tests | assumption | The model's checked state is the files a sequence edits |  |  |  |  |  |
| ledger-binding | outcome | An archive line names the content it published | Archive lines carry the hashes of the canonical files | passed |  |  |  |
| ledger-binding | outcome | Each new line is chained to the one before | Every appended line is chained | passed |  |  |  |
| ledger-binding | outcome | One command checks the ledger | ledger --check reports every broken link and differing file | passed |  |  |  |
| ledger-binding | outcome | CI runs the check | CI runs the check | passed |  |  |  |
| ledger-binding | outcome | The owner sees corrections by risk class | ledger shows figures per risk class | passed |  |  |  |
| ledger-binding | outcome | The README states what the check proves | The README documents the keys, the check and its limit | passed |  |  |  |
| ledger-binding | criterion | Archive lines carry the hashes of the canonical files | A change is archived, The keys round-trip | passed |  |  |  |
| ledger-binding | scenario | A change is archived | `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed |  | regression | - |
| ledger-binding | scenario | The keys round-trip | `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed |  | regression | - |
| ledger-binding | criterion | Every appended line is chained | Lines appended in turn, A verdict, A verdict published onto a moved default branch | passed |  |  |  |
| ledger-binding | scenario | Lines appended in turn | `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed |  | regression | - |
| ledger-binding | scenario | A verdict | `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed |  | regression | - |
| ledger-binding | scenario | A verdict published onto a moved default branch | `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"`, `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed |  | regression | - |
| ledger-binding | criterion | ledger --check reports every broken link and differing file | An intact ledger, An edited, removed or unchained line, A canonical file edited, removed or added, After a real archive, and through the binary | passed |  |  |  |
| ledger-binding | scenario | An intact ledger | `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed |  | regression | - |
| ledger-binding | scenario | An edited, removed or unchained line | `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed |  | regression | - |
| ledger-binding | scenario | A canonical file edited, removed or added | `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed |  | regression | - |
| ledger-binding | scenario | After a real archive, and through the binary | `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed |  | regression | - |
| ledger-binding | criterion | CI runs the check | The workflow file | passed |  |  |  |
| ledger-binding | scenario | The workflow file | `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed |  | regression | - |
| ledger-binding | criterion | ledger shows figures per risk class | Two classes, one too small for a rate | passed |  |  |  |
| ledger-binding | scenario | Two classes, one too small for a rate | `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"`, `npx vitest run tests/commands/ledger.test.ts` | passed |  | regression | - |
| ledger-binding | criterion | The README documents the keys, the check and its limit | The README | passed | yes |  |  |
| ledger-binding | scenario | The README | `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed | yes | new | - |
| ledger-binding | criterion | Earlier lines are read as before | A ledger from before the chain | passed |  |  |  |
| ledger-binding | scenario | A ledger from before the chain | `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"`, `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed |  | regression | - |
| ledger-binding | criterion | Archive and verdict decide as before | A broken chain | passed |  |  |  |
| ledger-binding | scenario | A broken chain | `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"`, `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed |  | regression | - |
| ledger-binding | constraint | Earlier lines stay readable | Earlier lines are read as before | passed |  |  |  |
| ledger-binding | constraint | Only the CLI writes the ledger | Archive and verdict decide as before | passed |  |  |  |
| ledger-binding | constraint | Nobody is named | ledger shows figures per risk class | passed |  |  |  |
| ledger-binding | constraint | No signing and no new dependency | `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed |  | regression | - |
| ledger-binding | constraint | Archive and verdict decide as before | Archive and verdict decide as before | passed |  |  |  |
| ledger-binding | assumption | The hash covers the line's text without its line ending |  |  |  |  |  |
| ledger-binding | assumption | Too few is fewer than five |  |  |  |  |  |
| ledger-binding | assumption | The latest line with content for a capability is the reference |  |  |  |  |  |
| ledger-binding | assumption | A line without prev after the chain started is a finding |  |  |  |  |  |
| loops | outcome | One command says whether the agent may stop | The loop command answers with an exit code, The answer follows from the state of the change | passed |  |  |  |
| loops | outcome | A loop ends in one of four ways and each is recorded | The answer follows from the state of the change, Rounds and stops are recorded by the CLI, The loop file is written only by the CLI | passed |  |  |  |
| loops | outcome | The owner sets how many rounds a loop gets | The budget is read from the change and written by new, The owner approves the budget and grants rounds by approving again | passed |  |  |  |
| loops | outcome | An agent that is stuck can hand back to the owner | A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | outcome | status and loop agree | status shows the loop and writes nothing, status and loop read one decision | passed |  |  |  |
| loops | outcome | The ledger shows what the loop cost | The archive line records what the loop cost | passed |  |  |  |
| loops | outcome | The agent is told the contract | instructions loop prints the contract | passed |  |  |  |
| loops | outcome | Recipes that were run | The README holds recipes that were run and the limits | passed | yes |  |  |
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
| loops | criterion | The README holds recipes that were run and the limits | The section and its limits, The walkthrough loops | passed | yes |  |  |
| loops | scenario | The section and its limits | `npx vitest run tests/loop` | passed | yes | new | - |
| loops | scenario | The walkthrough loops | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | - |
| loops | criterion | The narrowed checks of this spec name tests that exist | A check that names a test | passed |  |  |  |
| loops | scenario | A check that names a test | `npx vitest run tests/loop` | passed |  | regression | - |
| loops | constraint | No harness code in the product | `npx vitest run tests/loop` | passed | yes | regression | - |
| loops | constraint | Existing approvals hold | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A passing loop asks the owner nothing new | A passing change is never stopped for the budget | passed |  |  |  |
| loops | constraint | An agent cannot give itself rounds | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A loop never ends only by passing | The owner approves the budget and grants rounds by approving again, A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | constraint | Blocks and budgets are not gates | Blocks and the budget change no gate | passed |  |  |  |
| loops | constraint | Earlier ledger lines stay readable | Lines without the loop keys read as unknown | passed |  |  |  |
| loops | constraint | The project's conventions | A broken loop file is never an answer, The narrowed checks of this spec name tests that exist | passed |  |  |  |
| loops | assumption | Which checks run a whole file and which name tests |  |  |  |  |  |
| loops | assumption | Recipes are checked by what the README says, not by running a harness |  |  | yes |  |  |
| loops | assumption | What counts as harness code |  |  |  |  |  |
| loops | assumption | A round at the same instant as an approval |  |  |  |  |  |
| loops | assumption | A block does not outrank a closed intent gate |  |  |  |  |  |
| loops | assumption | A review decision also answers a block |  |  |  |  |  |
| loops | assumption | Who may lift a block |  |  |  |  |  |
| loops | assumption | The loop of a change that is refused elsewhere |  |  |  |  |  |
| loops | assumption | spec_versions counts the archive's own run |  |  |  |  |  |
| loops | assumption | The reference model gets its own sequence test |  |  |  |  |  |
| process-hooks | outcome | The package checks the process itself | The tool-call hook refuses what the script refused, The guard reports what the script reported, The scripts are thin wrappers, The Stop hook answers with the loop, The Claude Code adapter ships outside src/ | passed |  |  |  |
| process-hooks | outcome | One command installs the hooks | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | outcome | Missing or stale hooks are reported | Status names each hook's state, Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | outcome | An agent cannot weaken the hooks unnoticed | Weakening a hook is refused by the hook, Weakening a hook is a guard finding | passed |  |  |  |
| process-hooks | outcome | The owner has a way through | The owner applies an edit at a terminal | passed | yes |  |  |
| process-hooks | outcome | Harnesses are named honestly | The rules are harness-neutral, The Claude Code adapter ships outside src/, The README documents the hooks | passed | yes |  |  |
| process-hooks | outcome | The README documents it | The README documents the hooks | passed | yes |  |  |
| process-hooks | criterion | The tool-call hook refuses what the script refused | Owner commands and protected files, Through the built binary | passed |  |  |  |
| process-hooks | scenario | Owner commands and protected files | `npx vitest run tests/claude-hook.test.ts` | passed |  | regression | - |
| process-hooks | scenario | Through the built binary | `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed |  | regression | - |
| process-hooks | criterion | The guard reports what the script reported | Findings A to D, Through the built binary in a git repository | passed |  |  |  |
| process-hooks | scenario | Findings A to D | `npx vitest run tests/ci-guard.test.ts` | passed |  | regression | - |
| process-hooks | scenario | Through the built binary in a git repository | `npx vitest run tests/commands/guard.test.ts` | passed |  | regression | - |
| process-hooks | criterion | The scripts are thin wrappers | The wrappers run the CLI, Not built yet | passed |  |  |  |
| process-hooks | scenario | The wrappers run the CLI | `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed |  | regression | - |
| process-hooks | scenario | Not built yet | `npx vitest run tests/scripts.test.ts -t "not built"` | passed |  | regression | - |
| process-hooks | criterion | The Stop hook answers with the loop | Continue and stop | passed |  |  |  |
| process-hooks | scenario | Continue and stop | `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed |  | regression | - |
| process-hooks | criterion | Install writes the hooks and keeps what was there | Into existing settings, Run twice, Settings that do not parse, Dry run | passed |  |  |  |
| process-hooks | scenario | Into existing settings | `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed |  | regression | - |
| process-hooks | scenario | Run twice | `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed |  | regression | - |
| process-hooks | scenario | Settings that do not parse | `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed |  | regression | - |
| process-hooks | scenario | Dry run | `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed |  | regression | - |
| process-hooks | criterion | The pre-push hook is opt-in | Asked for and not | passed |  |  |  |
| process-hooks | scenario | Asked for and not | `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed |  | regression | - |
| process-hooks | criterion | Status names each hook's state | All current, Missing, stale and disabled | passed |  |  |  |
| process-hooks | scenario | All current | `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed |  | regression | - |
| process-hooks | scenario | Missing, stale and disabled | `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed |  | regression | - |
| process-hooks | criterion | Validate warns about hooks once they are installed | A stale entry | passed |  |  |  |
| process-hooks | scenario | A stale entry | `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed |  | regression | - |
| process-hooks | criterion | Weakening a hook is refused by the hook | Edits of the settings, Shell commands | passed |  |  |  |
| process-hooks | scenario | Edits of the settings | `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed |  | regression | - |
| process-hooks | scenario | Shell commands | `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed |  | regression | - |
| process-hooks | criterion | Weakening a hook is a guard finding | Removed, altered and added | passed |  |  |  |
| process-hooks | scenario | Removed, altered and added | `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed |  | regression | - |
| process-hooks | criterion | The owner applies an edit at a terminal | No terminal, Confirmed and declined, Not an approved file, or an approval smuggled in, An agent cannot run it | passed |  |  |  |
| process-hooks | scenario | No terminal | `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed |  | regression | - |
| process-hooks | scenario | Confirmed and declined | `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed |  | regression | - |
| process-hooks | scenario | Not an approved file, or an approval smuggled in | `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed |  | regression | - |
| process-hooks | scenario | An agent cannot run it | `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed |  | regression | - |
| process-hooks | criterion | The rules are harness-neutral | Called without a harness, No harness code under src/ | passed |  |  |  |
| process-hooks | scenario | Called without a harness | `npx vitest run tests/hooks/rules.test.ts` | passed |  | regression | - |
| process-hooks | scenario | No harness code under src/ | `npx vitest run tests/loop/no-harness.test.ts` | passed |  | regression | - |
| process-hooks | criterion | The Claude Code adapter ships outside src/ | Packed and found | passed |  |  |  |
| process-hooks | scenario | Packed and found | `npx vitest run tests/hooks/harness.test.ts` | passed |  | regression | - |
| process-hooks | criterion | The README documents the hooks | The sections exist | passed | yes |  |  |
| process-hooks | scenario | The sections exist | `npx vitest run tests/readme.test.ts -t "hooks"` | passed | yes | new | - |
| process-hooks | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | - |
| process-hooks | constraint | Same rules, one source | The tool-call hook refuses what the script refused, The guard reports what the script reported | passed |  |  |  |
| process-hooks | constraint | Never an agent-settable bypass | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | constraint | Existing settings are kept | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | constraint | The CLI behaves as before | Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | assumption | Deviation: the Claude Code hook logic is not under src/ |  |  |  |  |  |
| process-hooks | assumption | validate warns only once hooks are installed |  |  |  |  |  |
| process-hooks | assumption | The override performs the edit |  |  |  |  |  |
| process-hooks | assumption | The guard's owner-step switch stays an environment variable |  |  |  |  |  |
| project-init | outcome | One command creates a project | init creates the project files | passed |  |  |  |
| project-init | outcome | Agents are told the rules | init writes the instructions block | passed |  |  |  |
| project-init | outcome | Running it again is safe | init is safe to run again | passed |  |  |  |
| project-init | outcome | It shows what it will do | init shows what it will do | passed |  |  |  |
| project-init | outcome | It names the next steps | init names the next steps | passed |  |  |  |
| project-init | outcome | The README documents it | The README documents init | passed | yes |  |  |
| project-init | criterion | init creates the project files | A new project validates and takes a change, The risk option sets the default risk, Inside another project | passed |  |  |  |
| project-init | scenario | A new project validates and takes a change | `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"` | passed |  | regression | - |
| project-init | scenario | The risk option sets the default risk | `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"` | passed |  | regression | - |
| project-init | scenario | Inside another project | `npx vitest run tests/commands/init.test.ts -t "inside another project"` | passed |  | regression | - |
| project-init | criterion | init writes the instructions block | The block states the rules and commands, The block names nobody, A CLAUDE.md that does not point to AGENTS.md, Instruction-file notes come from the shipped adapters | passed |  |  |  |
| project-init | scenario | The block states the rules and commands | `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"` | passed |  | regression | - |
| project-init | scenario | The block names nobody | `npx vitest run tests/commands/init.test.ts -t "the block names nobody"` | passed |  | regression | - |
| project-init | scenario | A CLAUDE.md that does not point to AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"` | passed |  | regression | - |
| project-init | scenario | Instruction-file notes come from the shipped adapters | `npx vitest run tests/commands/init.test.ts -t "instruction-file notes come from the shipped adapters"`, `npx vitest run tests/loop/no-harness.test.ts` | passed |  | regression | - |
| project-init | criterion | init is safe to run again | A second run does nothing, An existing project keeps its files, An outdated block is replaced and the rest is kept, An AGENTS.md without a block | passed |  |  |  |
| project-init | scenario | A second run does nothing | `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"` | passed |  | regression | - |
| project-init | scenario | An existing project keeps its files | `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"` | passed |  | regression | - |
| project-init | scenario | An outdated block is replaced and the rest is kept | `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"` | passed |  | regression | - |
| project-init | scenario | An AGENTS.md without a block | `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"` | passed |  | regression | - |
| project-init | criterion | init shows what it will do | A dry run writes nothing, JSON lists the same files | passed |  |  |  |
| project-init | scenario | A dry run writes nothing | `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"` | passed |  | regression | - |
| project-init | scenario | JSON lists the same files | `npx vitest run tests/commands/init.test.ts -t "json lists the same files"` | passed |  | regression | - |
| project-init | criterion | init names the next steps | Next steps after writing, The hook installer is named when the CLI has one, The line-ending line | passed |  |  |  |
| project-init | scenario | Next steps after writing | `npx vitest run tests/commands/init.test.ts -t "next steps after writing"` | passed |  | regression | - |
| project-init | scenario | The hook installer is named when the CLI has one | `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"` | passed |  | regression | - |
| project-init | scenario | The line-ending line | `npx vitest run tests/commands/init.test.ts -t "the line-ending line"` | passed |  | regression | - |
| project-init | criterion | The README documents init | README sections | passed | yes |  |  |
| project-init | scenario | README sections | `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | yes | new | - |
| project-init | criterion | The block and the tool agree | The block names only commands the CLI has, The block carries the instructions text, The hook agrees with the block, The hook refuses the paths the block forbids | passed |  |  |  |
| project-init | scenario | The block names only commands the CLI has | `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"` | passed |  | regression | - |
| project-init | scenario | The block carries the instructions text | `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"` | passed |  | regression | - |
| project-init | scenario | The hook agrees with the block | `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"` | passed |  | regression | - |
| project-init | scenario | The hook refuses the paths the block forbids | `npx vitest run tests/commands/init.test.ts -t "the hook refuses an edit to every path the block says is never edited"` | passed |  | regression | - |
| project-init | criterion | Damaged input is left alone | Damaged markers, An unreadable AGENTS.md | passed |  |  |  |
| project-init | scenario | Damaged markers | `npx vitest run tests/commands/init.test.ts -t "damaged markers"` | passed |  | regression | - |
| project-init | scenario | An unreadable AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"` | passed |  | regression | - |
| project-init | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed |  | regression | - |
| project-init | constraint | Nothing existing is lost | init is safe to run again, Damaged input is left alone | passed |  |  |  |
| project-init | constraint | The block and the tool agree | The block and the tool agree | passed |  |  |  |
| project-init | constraint | Existing commands behave as before | `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"`, `npx vitest run tests/commands/instructions.test.ts` | passed |  | regression | - |
| project-init | assumption | Empty folders are enough |  |  |  |  |  |
| project-init | assumption | What counts as the line-ending line |  |  |  |  |  |
| project-init | assumption | The pointer line for CLAUDE.md |  |  |  |  |  |
| project-init | assumption | Refusal inside another project is exit 1 |  |  |  |  |  |
| project-init | assumption | A run writes all or nothing |  |  |  |  |  |
| project-init | assumption | Harness text ships outside src/ |  |  |  |  |  |
| risk-zones | outcome | The zones of a project are read and checked | force_high is a list of path patterns, validate reports a broken or empty zone | passed |  |  |  |
| risk-zones | outcome | A pull request that touches a zone needs a change at high risk | A zone path needs a covering change | passed |  |  |  |
| risk-zones | outcome | The zones cannot be shrunk unnoticed | Shrinking the zones is a finding | passed |  |  |  |
| risk-zones | outcome | This repository's zones cover its enforcement | This repository's zones are its enforcement | passed |  |  |  |
| risk-zones | outcome | The README documents the zones | The README documents the zones as the Autonomy Boundary | passed |  |  |  |
| risk-zones | criterion | force_high is a list of path patterns | Reading the list, Matching paths | passed |  |  |  |
| risk-zones | scenario | Reading the list | `npx vitest run tests/guard/zones.test.ts -t "reading force_high"` | passed |  | regression | - |
| risk-zones | scenario | Matching paths | `npx vitest run tests/guard/zones.test.ts -t "matching"` | passed |  | regression | - |
| risk-zones | criterion | validate reports a broken or empty zone | Not a list of patterns, A pattern that matches nothing | passed |  |  |  |
| risk-zones | scenario | Not a list of patterns | `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"` | passed |  | regression | - |
| risk-zones | scenario | A pattern that matches nothing | `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"` | passed |  | regression | - |
| risk-zones | criterion | A zone path needs a covering change | No change behind the pull request, A covering change, Changes that do not cover, A zone removed in the same pull request, Through the built binary | passed |  |  |  |
| risk-zones | scenario | No change behind the pull request | `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"` | passed |  | regression | - |
| risk-zones | scenario | A covering change | `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"` | passed |  | regression | - |
| risk-zones | scenario | Changes that do not cover | `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"` | passed |  | regression | - |
| risk-zones | scenario | A zone removed in the same pull request | `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"` | passed |  | regression | - |
| risk-zones | scenario | Through the built binary | `npx vitest run tests/commands/guard.test.ts -t "zone"` | passed |  | regression | - |
| risk-zones | criterion | Shrinking the zones is a finding | Removing, narrowing and dropping the key, Adding and widening, The owner's label and nothing else | passed |  |  |  |
| risk-zones | scenario | Removing, narrowing and dropping the key | `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"` | passed |  | regression | - |
| risk-zones | scenario | Adding and widening | `npx vitest run tests/guard/zone-findings.test.ts -t "growing"`, `npx vitest run tests/guard/zones.test.ts -t "covers"` | passed |  | regression | - |
| risk-zones | scenario | The owner's label and nothing else | `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"` | passed |  | regression | - |
| risk-zones | criterion | This repository's zones are its enforcement | The list | passed |  |  |  |
| risk-zones | scenario | The list | `npx vitest run tests/self.test.ts -t "zones"` | passed |  | regression | - |
| risk-zones | criterion | The README documents the zones as the Autonomy Boundary | The section | passed | yes |  |  |
| risk-zones | scenario | The section | `npx vitest run tests/readme.test.ts -t "zones"` | passed | yes | new | - |
| risk-zones | criterion | Without zones nothing changes | No zones, Outside the zones, Archived before the zones | passed |  |  |  |
| risk-zones | scenario | No zones | `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"`, `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"` | passed |  | regression | - |
| risk-zones | scenario | Outside the zones | `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"` | passed |  | regression | - |
| risk-zones | scenario | Archived before the zones | `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"` | passed |  | regression | - |
| risk-zones | constraint | A project without zones behaves as before | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | Nothing changes outside the zones | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | Zones are decided by paths only | force_high is a list of path patterns, A zone path needs a covering change | passed |  |  |  |
| risk-zones | constraint | Never an agent-settable bypass | Shrinking the zones is a finding | passed |  |  |  |
| risk-zones | constraint | Existing records stay valid | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | No new runtime dependency | force_high is a list of path patterns, `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | - |
| risk-zones | assumption | The zones are OpenIntend's Autonomy Boundary |  |  |  |  |  |
| risk-zones | assumption | "Works on" means the pull request touches the change's folder |  |  |  |  |  |
| risk-zones | assumption | The risk is the change's declared risk |  |  |  |  |  |
| risk-zones | assumption | Narrowing is decided from the patterns |  |  |  |  |  |
| risk-zones | assumption | The zones are the union of base and head |  |  |  |  |  |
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
| spec-serves | scenario | A comma name in the intent itself | `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed |  | regression | - |
| spec-serves | criterion | An unknown part is still reported | A misspelt comma name | passed |  |  |  |
| spec-serves | scenario | A misspelt comma name | `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed |  | regression | - |
| spec-serves | criterion | Coverage, the report and show agree with validate | Coverage, The fidelity report, show | passed |  |  |  |
| spec-serves | scenario | Coverage | `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed |  | regression | - |
| spec-serves | scenario | The fidelity report | `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed |  | regression | - |
| spec-serves | scenario | show | `npx vitest run tests/outline.test.ts -t "comma name"` | passed |  | regression | - |
| spec-serves | constraint | Comma names stay valid | Validate accepts a served comma name | passed |  |  |  |
| spec-serves | constraint | Specs that are valid today read the same | `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts`, `npx vitest run tests/self.test.ts -t "own repository validates"` | passed |  | regression | - |
| spec-serves | constraint | The project's conventions | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`, none (that the parser and validator stay pure and that the documentation (README.md or the page under docs/ that covers it) describes the rule is read in review) | passed | yes | new | - |
| spec-serves | assumption | The longest name wins |  |  |  |  |  |
| spec-serves | assumption | The matching lives outside the parser |  |  |  |  |  |
| task-planning | outcome | A change needs no task list | Every step works without a task list | passed |  |  |  |
| task-planning | outcome | A new change starts without one | New writes no task list | passed |  |  |  |
| task-planning | outcome | Status reports tasks only where there are tasks | Status counts tasks only when there is a progress file | passed |  |  |  |
| task-planning | outcome | Splitting the work still works | A task list still gives task issues, and its absence is named | passed |  |  |  |
| task-planning | outcome | The documentation presents tasks as a choice | The documentation says a task list is optional | passed | yes |  |  |
| task-planning | outcome | A change needs no design | Every step works without a design | passed |  |  |  |
| task-planning | outcome | A new change starts without a design | New writes no task list, The design template is given on request | passed |  |  |  |
| task-planning | outcome | The guidance says when a design is worth writing | The guidance says when a design is worth writing | passed | yes |  |  |
| task-planning | criterion | Every step works without a task list | From new to archive at standard risk, Accepted at high risk | passed |  |  |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed |  | regression | - |
| task-planning | scenario | Accepted at high risk | `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"` | passed |  | regression | - |
| task-planning | criterion | New writes no task list | The files of a new change, The template on request | passed |  |  |  |
| task-planning | scenario | The files of a new change | `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed |  | regression | - |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed |  | regression | - |
| task-planning | criterion | Status counts tasks only when there is a progress file | No progress file, A progress file with two tasks done, A progress file with no task done yet | passed |  |  |  |
| task-planning | scenario | No progress file | `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed |  | regression | - |
| task-planning | scenario | A progress file with two tasks done | `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed |  | regression | - |
| task-planning | scenario | A progress file with no task done yet | `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed |  | regression | - |
| task-planning | criterion | A task list still gives task issues, and its absence is named | A change with a task list, A change without a task list, A change with a task list is verified and archived | passed |  |  |  |
| task-planning | scenario | A change with a task list | `npx vitest run tests/task-issues.test.ts` | passed |  | regression | - |
| task-planning | scenario | A change without a task list | `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed |  | regression | - |
| task-planning | scenario | A change with a task list is verified and archived | `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed |  | regression | - |
| task-planning | criterion | A governed change reads as before | Status of a governed change without a progress file, Digests and the tasks gate, Editing a governed design closes its gate | passed |  |  |  |
| task-planning | scenario | Status of a governed change without a progress file | `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"` | passed |  | regression | - |
| task-planning | scenario | Digests and the tasks gate | `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before\|progress.md does not affect any gate\|human output shows gates, review, scores and tasks done\|--json has gates, review, report, progress and next"` | passed |  | regression | - |
| task-planning | scenario | Editing a governed design closes its gate | `npx vitest run tests/change/approvals.test.ts -t "editing an artefact makes its approval and later ones stale"` | passed |  | regression | - |
| task-planning | criterion | The documentation says a task list is optional | The README and the agent instructions, The tool's own explanation, The walkthrough still replays | passed | yes |  |  |
| task-planning | scenario | The README and the agent instructions | `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed | yes | new | - |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed |  | regression | - |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | - |
| task-planning | criterion | Every step works without a design | From new to archive at standard risk, At low and at high risk | passed |  |  |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed |  | regression | - |
| task-planning | scenario | At low and at high risk | `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"` | passed |  | regression | - |
| task-planning | criterion | The design template is given on request | The template on request | passed |  |  |  |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed |  | regression | - |
| task-planning | criterion | The guidance says when a design is worth writing | The tool's own explanation, The README, the agent instructions and the walkthrough, The walkthrough still replays | passed | yes |  |  |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed |  | regression | - |
| task-planning | scenario | The README, the agent instructions and the walkthrough | `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed | yes | new | - |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | - |
| task-planning | criterion | A design, where there is one, keeps working | Edited, verified and archived, The design is not part of the approval | passed |  |  |  |
| task-planning | scenario | Edited, verified and archived | `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed |  | regression | - |
| task-planning | scenario | The design is not part of the approval | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed |  | regression | - |
| task-planning | constraint | Governed changes are unaffected | A governed change reads as before | passed |  |  |  |
| task-planning | constraint | Nothing about approval changes | A design, where there is one, keeps working, `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts` | passed |  | regression | - |
| task-planning | constraint | Changes that have a task list keep working | Status counts tasks only when there is a progress file, A task list still gives task issues, and its absence is named | passed |  |  |  |
| task-planning | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | - |
| task-planning | constraint | Changes that have a design keep working | A design, where there is one, keeps working | passed |  |  |  |
| task-planning | assumption | The JSON key stays and holds null |  |  |  |  |  |
| task-planning | assumption | An empty progress file still counts |  |  |  |  |  |
| task-planning | assumption | Governed status always shows the count |  |  |  |  |  |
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
| verdict-evidence | scenario | Three classes | `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"` | passed |  | regression | - |
| verdict-evidence | scenario | An empty ledger | `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"` | passed |  | regression | - |
| verdict-evidence | criterion | Shares are taken over what was judged | Unknown changes are left out of the share met, A corrected change keeps its verdict | passed |  |  |  |
| verdict-evidence | scenario | Unknown changes are left out of the share met | `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"` | passed |  | regression | - |
| verdict-evidence | scenario | A corrected change keeps its verdict | `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"` | passed |  | regression | - |
| verdict-evidence | criterion | Every share carries its counts | At the minimum, Rounding never shows more than there is | passed |  |  |  |
| verdict-evidence | scenario | At the minimum | `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"` | passed |  | regression | - |
| verdict-evidence | scenario | Rounding never shows more than there is | `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"` | passed |  | regression | - |
| verdict-evidence | criterion | Each class stands against IDD's thresholds | At and below 20 verdicts, At and below 85%, At and below 50 verdicts, at and below 95%, A corrected met does not count toward the standing, The thresholds are named as IDD's | passed |  |  |  |
| verdict-evidence | scenario | At and below 20 verdicts | `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"` | passed |  | regression | - |
| verdict-evidence | scenario | At and below 85% | `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"` | passed |  | regression | - |
| verdict-evidence | scenario | At and below 50 verdicts, at and below 95% | `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"` | passed |  | regression | - |
| verdict-evidence | scenario | A corrected met does not count toward the standing | `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"` | passed |  | regression | - |
| verdict-evidence | scenario | The thresholds are named as IDD's | `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"` | passed |  | regression | - |
| verdict-evidence | criterion | The same figures as JSON | The JSON entry | passed |  |  |  |
| verdict-evidence | scenario | The JSON entry | `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"` | passed |  | regression | - |
| verdict-evidence | criterion | Earlier and unknown lines are counted | Mixed versions and a line without risk | passed |  |  |  |
| verdict-evidence | scenario | Mixed versions and a line without risk | `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"` | passed |  | regression | - |
| verdict-evidence | criterion | Nobody is named in the figures | Two implementers | passed |  |  |  |
| verdict-evidence | scenario | Two implementers | `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"` | passed |  | regression | - |
| verdict-evidence | criterion | A report only | Figures above every threshold | passed |  |  |  |
| verdict-evidence | scenario | Figures above every threshold | `npx vitest run tests/verdict-evidence.test.ts -t "report only"` | passed |  | regression | - |
| verdict-evidence | criterion | The README explains the figures | The README section | passed | yes |  |  |
| verdict-evidence | scenario | The README section | `npx vitest run tests/readme.test.ts -t "verdict rates"` | passed | yes | new | - |
| verdict-evidence | constraint | A report, never a decision | A report only | passed |  |  |  |
| verdict-evidence | constraint | Unknown is never met | Shares are taken over what was judged, Every share carries its counts | passed |  |  |  |
| verdict-evidence | constraint | Computed from the ledger as it is | Figures per effective risk class, Earlier and unknown lines are counted | passed |  |  |  |
| verdict-evidence | constraint | Earlier lines are counted, not refused | Earlier and unknown lines are counted | passed |  |  |  |
| verdict-evidence | constraint | Nobody is named | Nobody is named in the figures | passed |  |  |  |
| verdict-evidence | constraint | No new dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | - |
| verdict-evidence | assumption | The minimum governs the whole class line |  |  |  |  |  |
| verdict-evidence | assumption | The share met is rounded down |  |  |  |  |  |
| verdict-evidence | assumption | The class line follows the totals |  |  |  |  |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | 0 | 837 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed | 0 | 665 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed | 0 | 674 ms | 35 |
| `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed | 0 | 4310 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed | 0 | 643 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed | 0 | 608 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed | 0 | 629 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed | 0 | 637 ms | 18 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed | 0 | 1865 ms | 27 |
| `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed | 0 | 678 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the local rule"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 643 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | 0 | 789 ms | 4 |
| `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | 0 | 728 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | 0 | 822 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 784 ms | 7 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | 0 | 936 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | 0 | 796 ms | 3 |
| `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | 0 | 648 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | 0 | 1000 ms | 5 |
| `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | 0 | 875 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | 0 | 789 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | 0 | 733 ms | 2 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | 0 | 710 ms | 3 |
| `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | 0 | 763 ms | 14 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | 0 | 725 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | 0 | 760 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | 0 | 894 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | 0 | 900 ms | 5 |
| `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|the step digests of a change without flow: 2 are byte-identical to before\|a change without flow: 2 archives as before"` | passed | 0 | 1107 ms | 15 |
| `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | 0 | 8237 ms | 30 |
| `npx vitest run tests/commands/fidelity.test.ts -t "review: a plain accept asks no score and no reason"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "review: accept-deviation offers the rows not met as reasons"` | passed | 0 | 759 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts tests/fidelity/review.test.ts -t "findings: accept on recorded findings is recorded as accept-deviation naming the rows"` | passed | 0 | 733 ms | 2 |
| `npx vitest run tests/fidelity/review.test.ts -t "findings: a row not met without a finding still refuses accept"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed | 0 | 696 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | passed | 0 | 719 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "close: an accept also approves the archive"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "close: correct approves no archive"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed | 0 | 787 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed | 0 | 747 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 1475 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed | 0 | 1130 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: accept, verdict and fidelity --review each publish the files they wrote"` | passed | 0 | 2529 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed | 0 | 1519 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed | 0 | 1403 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed | 0 | 1482 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed | 0 | 1660 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed | 0 | 2303 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed | 0 | 1704 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed | 0 | 1324 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed | 0 | 1460 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | 0 | 694 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | 0 | 696 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | 0 | 723 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | 0 | 761 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | 0 | 703 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | 0 | 3798 ms | 30 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | 0 | 892 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | 0 | 732 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | 0 | 752 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: marks and removed items are kept"` | passed | 0 | 678 ms | 1 |
| `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 727 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed | 0 | 627 ms | 2 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed | 0 | 615 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed | 0 | 754 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed | 0 | 785 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed | 0 | 762 ms | 9 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | 0 | 653 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed | 0 | 804 ms | 4 |
| `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed | 0 | 825 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts` | passed | 0 | 8074 ms | 4 |
| `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"` | passed | 0 | 760 ms | 1 |
| `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"` | passed | 0 | 773 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed | 0 | 689 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"` | passed | 0 | 783 ms | 2 |
| `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed | 0 | 725 ms | 2 |
| `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed | 0 | 634 ms | 1 |
| `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-first change\|the old word through the CLI"` | passed | 0 | 794 ms | 2 |
| `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed | 0 | 768 ms | 3 |
| `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"` | passed | 0 | 722 ms | 2 |
| `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed | 0 | 903 ms | 4 |
| `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed | 0 | 1268 ms | 43 |
| `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed | 0 | 717 ms | 1 |
| `npx vitest run tests/evals/guards.test.ts` | passed | 0 | 13365 ms | 23 |
| `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts` | passed | 0 | 5765 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed | 0 | 1852 ms | 116 |
| `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed | 0 | 852 ms | 2 |
| `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/fidelity/review.test.ts tests/commands/accept.test.ts tests/commands/review.test.ts -t "fidelity\|accept-deviation without a reason\|reopen closes the intent gate\|old-flow change\|earlier-workflow change"` | passed | 0 | 934 ms | 12 |
| `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/invariants/command-exits.test.ts` | passed | 0 | 4407 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed | 0 | 640 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed | 0 | 5744 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed | 0 | 5788 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 847 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed | 0 | 5685 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed | 0 | 655 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts` | passed | 0 | 3025 ms | 106 |
| `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | 0 | 740 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed | 0 | 652 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed | 0 | 643 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"` | passed | 0 | 649 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed | 0 | 791 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed | 0 | 982 ms | 4 |
| `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed | 0 | 927 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed | 0 | 1032 ms | 1 |
| `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed | 0 | 935 ms | 12 |
| `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed | 0 | 812 ms | 7 |
| `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed | 0 | 1054 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed | 0 | 2623 ms | 9 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | 0 | 790 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed | 0 | 790 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed | 0 | 604 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts` | passed | 0 | 646 ms | 5 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed | 0 | 1450 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed | 0 | 1431 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed | 0 | 988 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed | 0 | 948 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed | 0 | 744 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed | 0 | 732 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed | 0 | 593 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 599 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | passed | 0 | 630 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed | 0 | 620 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed | 0 | 634 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed | 0 | 629 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "names the required elements still empty"` | passed | 0 | 633 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed | 0 | 637 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed | 0 | 770 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed | 0 | 612 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed | 0 | 604 ms | 1 |
| `npx vitest run tests/invariants/list.test.ts` | passed | 0 | 620 ms | 12 |
| `npx vitest run tests/invariants/gate-sequences.test.ts` | passed | 0 | 2700 ms | 1 |
| `npx vitest run tests/invariants/gate-order.test.ts` | passed | 0 | 919 ms | 1 |
| `npx vitest run tests/invariants/archive-sequences.test.ts` | passed | 0 | 3324 ms | 1 |
| `npx vitest run tests/invariants/model.test.ts -t "archive: it publishes on the last run\|archive: it runs the checks when the last run failed"` | passed | 0 | 598 ms | 2 |
| `npx vitest run tests/invariants/ledger-risk.test.ts` | passed | 0 | 4828 ms | 1 |
| `npx vitest run tests/invariants/parsers.test.ts` | passed | 0 | 677 ms | 4 |
| `npx vitest run tests/invariants/harness.test.ts` | passed | 0 | 654 ms | 14 |
| `npx vitest run tests/invariants/pinned.test.ts` | passed | 0 | 654 ms | 3 |
| `npx vitest run tests/invariants/report.test.ts` | passed | 0 | 9560 ms | 6 |
| `npx vitest run tests/invariants/determinism.test.ts` | passed | 0 | 1685 ms | 34 |
| `npx vitest run tests/invariants/model-independence.test.ts` | passed | 0 | 594 ms | 5 |
| `npx vitest run tests/invariants/labelled.test.ts` | passed | 0 | 605 ms | 5 |
| `node tests/invariants/support/budget.mjs` | passed | 0 | 14943 ms | - |
| `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed | 0 | 861 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed | 0 | 690 ms | 2 |
| `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"` | passed | 0 | 1166 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed | 0 | 649 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed | 0 | 659 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed | 0 | 668 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed | 0 | 992 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"` | passed | 0 | 651 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts` | passed | 0 | 890 ms | 16 |
| `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed | 0 | 644 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"` | passed | 0 | 665 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed | 0 | 673 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"` | passed | 0 | 718 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed | 0 | 1672 ms | 63 |
| `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts` | passed | 0 | 1440 ms | 14 |
| `npx vitest run tests/loop` | passed | 0 | 1076 ms | 69 |
| `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed | 0 | 674 ms | 9 |
| `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed | 0 | 780 ms | 3 |
| `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed | 0 | 620 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | 0 | 1051 ms | 7 |
| `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed | 0 | 631 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 789 ms | 4 |
| `npx vitest run tests/commands/block.test.ts` | passed | 0 | 1545 ms | 9 |
| `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed | 0 | 889 ms | 5 |
| `npx vitest run tests/invariants/loop-sequences.test.ts` | passed | 0 | 4354 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed | 0 | 761 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed | 0 | 636 ms | 2 |
| `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed | 0 | 609 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed | 0 | 753 ms | 2 |
| `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed | 0 | 1101 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed | 0 | 1106 ms | 3 |
| `npx vitest run tests/claude-hook.test.ts` | passed | 0 | 3289 ms | 142 |
| `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | 0 | 1153 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts` | passed | 0 | 2080 ms | 30 |
| `npx vitest run tests/commands/guard.test.ts` | passed | 0 | 1972 ms | 5 |
| `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed | 0 | 1245 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "not built"` | passed | 0 | 1033 ms | 1 |
| `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | 0 | 1041 ms | 3 |
| `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | 0 | 1371 ms | 9 |
| `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed | 0 | 725 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed | 0 | 655 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed | 0 | 731 ms | 2 |
| `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed | 0 | 1235 ms | 3 |
| `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed | 0 | 756 ms | 5 |
| `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed | 0 | 777 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed | 0 | 848 ms | 19 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed | 0 | 818 ms | 23 |
| `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed | 0 | 730 ms | 3 |
| `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed | 0 | 791 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed | 0 | 706 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | 0 | 793 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | 0 | 620 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts` | passed | 0 | 665 ms | 3 |
| `npx vitest run tests/loop/no-harness.test.ts` | passed | 0 | 648 ms | 2 |
| `npx vitest run tests/hooks/harness.test.ts` | passed | 0 | 933 ms | 2 |
| `npx vitest run tests/readme.test.ts -t "hooks"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"` | passed | 0 | 1073 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "inside another project"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block names nobody"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"` | passed | 0 | 710 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "instruction-file notes come from the shipped adapters"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"` | passed | 0 | 686 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "json lists the same files"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "next steps after writing"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"` | passed | 0 | 821 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the line-ending line"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook refuses an edit to every path the block says is never edited"` | passed | 0 | 741 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "damaged markers"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 608 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts` | passed | 0 | 907 ms | 31 |
| `npx vitest run tests/guard/zones.test.ts -t "reading force_high"` | passed | 0 | 644 ms | 14 |
| `npx vitest run tests/guard/zones.test.ts -t "matching"` | passed | 0 | 652 ms | 21 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"` | passed | 0 | 941 ms | 7 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"` | passed | 0 | 742 ms | 2 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"` | passed | 0 | 721 ms | 4 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/commands/guard.test.ts -t "zone"` | passed | 0 | 1103 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"` | passed | 0 | 734 ms | 6 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "growing"` | passed | 0 | 705 ms | 4 |
| `npx vitest run tests/guard/zones.test.ts -t "covers"` | passed | 0 | 638 ms | 25 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/self.test.ts -t "zones"` | passed | 0 | 630 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "zones"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"` | passed | 0 | 731 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"` | passed | 0 | 762 ms | 3 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"` | passed | 0 | 764 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"` | passed | 0 | 616 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "between other names"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"` | passed | 0 | 608 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "longest name wins"` | passed | 0 | 616 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "no comma names"` | passed | 0 | 638 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"` | passed | 0 | 607 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed | 0 | 630 ms | 1 |
| `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed | 0 | 625 ms | 1 |
| `npx vitest run tests/outline.test.ts -t "comma name"` | passed | 0 | 624 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts` | passed | 0 | 696 ms | 89 |
| `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | 0 | 823 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"` | passed | 0 | 722 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed | 0 | 645 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed | 0 | 641 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed | 0 | 738 ms | 2 |
| `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed | 0 | 717 ms | 1 |
| `npx vitest run tests/task-issues.test.ts` | passed | 0 | 12985 ms | 52 |
| `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed | 0 | 1059 ms | 2 |
| `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed | 0 | 720 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"` | passed | 0 | 682 ms | 1 |
| `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before\|progress.md does not affect any gate\|human output shows gates, review, scores and tasks done\|--json has gates, review, report, progress and next"` | passed | 0 | 804 ms | 4 |
| `npx vitest run tests/change/approvals.test.ts -t "editing an artefact makes its approval and later ones stale"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed | 0 | 688 ms | 4 |
| `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed | 0 | 746 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"` | passed | 0 | 745 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed | 0 | 652 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed | 0 | 669 ms | 3 |
| `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed | 0 | 713 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts` | passed | 0 | 1319 ms | 124 |
| `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"` | passed | 0 | 637 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"` | passed | 0 | 633 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"` | passed | 0 | 652 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"` | passed | 0 | 838 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "report only"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "verdict rates"` | passed | 0 | 620 ms | 1 |

## Dropped checks

- `node bin/openintend.js ledger --check`: last run in run 7, passed

## Failures

None.

## Changed after acceptance

Acceptance 5: 384 file(s) changed after it (274 added, 110 changed, 0 removed)

- changed: README.md
- added: dist/archive/preflight.d.ts
- added: dist/archive/publish.d.ts
- added: dist/archive/undo.d.ts
- added: dist/archive/verified.d.ts
- changed: dist/archive/verified.js
- added: dist/atomic.d.ts
- added: dist/change/accepted.d.ts
- added: dist/change/approvals.d.ts
- added: dist/change/binding.d.ts
- added: dist/change/capabilities.d.ts
- changed: dist/change/capabilities.js
- added: dist/change/classes.d.ts
- added: dist/change/coverage.d.ts
- added: dist/change/digest.d.ts
- added: dist/change/gates.d.ts
- changed: dist/change/gates.js
- added: dist/change/hashes.d.ts
- added: dist/change/load.d.ts
- added: dist/change/merged.d.ts
- added: dist/cli.d.ts
- added: dist/commands/accept.d.ts
- changed: dist/commands/accept.js
- added: dist/commands/approve.d.ts
- changed: dist/commands/approve.js
- added: dist/commands/archive.d.ts
- changed: dist/commands/archive.js
- added: dist/commands/block.d.ts
- changed: dist/commands/block.js
- added: dist/commands/fidelity.d.ts
- added: dist/commands/gate.d.ts
- added: dist/commands/guard.d.ts
- added: dist/commands/hook.d.ts
- added: dist/commands/hooks.d.ts
- added: dist/commands/init.d.ts
- added: dist/commands/instructions.d.ts
- added: dist/commands/ledger.d.ts
- added: dist/commands/loop.d.ts
- added: dist/commands/new.d.ts
- changed: dist/commands/new.js
- added: dist/commands/override.d.ts
- added: dist/commands/review.d.ts
- added: dist/commands/show.d.ts
- changed: dist/commands/show.js
- added: dist/commands/status.d.ts
- changed: dist/commands/status.js
- added: dist/commands/validate.d.ts
- changed: dist/commands/validate.js
- added: dist/commands/verdict.d.ts
- added: dist/commands/verify.d.ts
- changed: dist/commands/verify.js
- added: dist/config.d.ts
- changed: dist/config.js
- added: dist/events.d.ts
- added: dist/events.js
- added: dist/fidelity/report.d.ts
- added: dist/fidelity/review.d.ts
- added: dist/git.d.ts
- added: dist/guard/events.d.ts
- added: dist/guard/events.js
- added: dist/guard/guard.d.ts
- changed: dist/guard/guard.js
- added: dist/guard/zones.d.ts
- added: dist/guidance.d.ts
- added: dist/guide.d.ts
- changed: dist/guide.js
- added: dist/hints.d.ts
- changed: dist/hints.js
- added: dist/hooks/harness.d.ts
- added: dist/hooks/installed.d.ts
- added: dist/hooks/rules.d.ts
- added: dist/hooks/shell.d.ts
- added: dist/index.d.ts
- added: dist/index.js
- added: dist/intent/delta.d.ts
- added: dist/intent/fence.d.ts
- added: dist/intent/intent-file.d.ts
- changed: dist/intent/intent-file.js
- added: dist/intent/parse.d.ts
- added: dist/intent/section-delta.d.ts
- added: dist/intent/sections.d.ts
- added: dist/intent/serves.d.ts
- added: dist/intent/spec-file.d.ts
- added: dist/intent/types.d.ts
- added: dist/intent/validate.d.ts
- added: dist/ledger-check.d.ts
- added: dist/ledger.d.ts
- added: dist/loop/progress.d.ts
- added: dist/loop/record.d.ts
- added: dist/loop/state.d.ts
- added: dist/outline.d.ts
- added: dist/owner-step.d.ts
- added: dist/process-rules.d.ts
- added: dist/project.d.ts
- changed: dist/project.js
- added: dist/prompt.d.ts
- added: dist/risk-policy.d.ts
- added: dist/risk-policy.js
- added: dist/status.d.ts
- added: dist/summary.d.ts
- changed: dist/summary.js
- added: dist/templates.d.ts
- changed: dist/templates.js
- added: dist/verdict-evidence.d.ts
- added: dist/verify/child.d.ts
- changed: dist/verify/child.js
- added: dist/verify/evidence.d.ts
- changed: dist/verify/evidence.js
- added: dist/verify/junit.d.ts
- changed: dist/verify/junit.js
- added: dist/verify/list.d.ts
- added: dist/verify/record.d.ts
- changed: dist/verify/record.js
- added: dist/verify/red.d.ts
- changed: dist/verify/red.js
- added: dist/verify/report.d.ts
- changed: dist/verify/report.js
- added: dist/verify/results.d.ts
- changed: dist/verify/results.js
- added: dist/verify/run.d.ts
- changed: dist/verify/run.js
- added: dist/verify/selection.d.ts
- added: dist/verify/state.d.ts
- added: dist/verify/verify.d.ts
- changed: dist/verify/verify.js
- added: dist/wrap.d.ts
- changed: docs/README.md
- changed: docs/commands.md
- changed: docs/commands/accept.md
- changed: docs/commands/approve.md
- changed: docs/commands/archive.md
- changed: docs/commands/block.md
- changed: docs/commands/gate.md
- changed: docs/commands/guard.md
- changed: docs/commands/new.md
- changed: docs/commands/show.md
- changed: docs/commands/status.md
- changed: docs/commands/validate.md
- changed: docs/commands/verify.md
- changed: docs/file-formats.md
- changed: docs/intents-and-specs.md
- added: docs/library.md
- changed: docs/workflow.md
- added: evals/.build/evals/src/acceptance.d.ts
- added: evals/.build/evals/src/adapters/claude-code.d.ts
- added: evals/.build/evals/src/adapters/fake.d.ts
- added: evals/.build/evals/src/calibration.d.ts
- added: evals/.build/evals/src/cli.d.ts
- added: evals/.build/evals/src/guards.d.ts
- added: evals/.build/evals/src/narrow.d.ts
- added: evals/.build/evals/src/paths.d.ts
- added: evals/.build/evals/src/posthoc.d.ts
- added: evals/.build/evals/src/report.d.ts
- added: evals/.build/evals/src/run.d.ts
- added: evals/.build/evals/src/score.d.ts
- added: evals/.build/evals/src/settings.d.ts
- added: evals/.build/evals/src/stats.d.ts
- added: evals/.build/evals/src/stop-hook.d.ts
- added: evals/.build/evals/src/stop.d.ts
- added: evals/.build/evals/src/task.d.ts
- added: evals/.build/evals/src/tools.d.ts
- added: evals/.build/evals/src/types.d.ts
- added: evals/.build/evals/src/verifier.d.ts
- added: evals/.build/evals/src/workspace.d.ts
- added: evals/.build/src/archive/preflight.d.ts
- added: evals/.build/src/archive/publish.d.ts
- added: evals/.build/src/archive/undo.d.ts
- added: evals/.build/src/archive/verified.d.ts
- changed: evals/.build/src/archive/verified.js
- added: evals/.build/src/atomic.d.ts
- added: evals/.build/src/change/accepted.d.ts
- added: evals/.build/src/change/approvals.d.ts
- added: evals/.build/src/change/binding.d.ts
- added: evals/.build/src/change/capabilities.d.ts
- changed: evals/.build/src/change/capabilities.js
- added: evals/.build/src/change/classes.d.ts
- added: evals/.build/src/change/coverage.d.ts
- added: evals/.build/src/change/digest.d.ts
- added: evals/.build/src/change/gates.d.ts
- changed: evals/.build/src/change/gates.js
- added: evals/.build/src/change/hashes.d.ts
- added: evals/.build/src/change/load.d.ts
- added: evals/.build/src/change/merged.d.ts
- added: evals/.build/src/cli.d.ts
- added: evals/.build/src/commands/accept.d.ts
- changed: evals/.build/src/commands/accept.js
- added: evals/.build/src/commands/approve.d.ts
- changed: evals/.build/src/commands/approve.js
- added: evals/.build/src/commands/archive.d.ts
- changed: evals/.build/src/commands/archive.js
- added: evals/.build/src/commands/block.d.ts
- changed: evals/.build/src/commands/block.js
- added: evals/.build/src/commands/fidelity.d.ts
- added: evals/.build/src/commands/gate.d.ts
- added: evals/.build/src/commands/guard.d.ts
- added: evals/.build/src/commands/hook.d.ts
- added: evals/.build/src/commands/hooks.d.ts
- added: evals/.build/src/commands/init.d.ts
- added: evals/.build/src/commands/instructions.d.ts
- added: evals/.build/src/commands/ledger.d.ts
- added: evals/.build/src/commands/loop.d.ts
- added: evals/.build/src/commands/new.d.ts
- changed: evals/.build/src/commands/new.js
- added: evals/.build/src/commands/override.d.ts
- added: evals/.build/src/commands/review.d.ts
- added: evals/.build/src/commands/show.d.ts
- changed: evals/.build/src/commands/show.js
- added: evals/.build/src/commands/status.d.ts
- changed: evals/.build/src/commands/status.js
- added: evals/.build/src/commands/validate.d.ts
- changed: evals/.build/src/commands/validate.js
- added: evals/.build/src/commands/verdict.d.ts
- added: evals/.build/src/commands/verify.d.ts
- changed: evals/.build/src/commands/verify.js
- added: evals/.build/src/config.d.ts
- changed: evals/.build/src/config.js
- added: evals/.build/src/events.d.ts
- added: evals/.build/src/events.js
- added: evals/.build/src/fidelity/report.d.ts
- added: evals/.build/src/fidelity/review.d.ts
- added: evals/.build/src/git.d.ts
- added: evals/.build/src/guard/events.d.ts
- added: evals/.build/src/guard/events.js
- added: evals/.build/src/guard/guard.d.ts
- changed: evals/.build/src/guard/guard.js
- added: evals/.build/src/guard/zones.d.ts
- added: evals/.build/src/guidance.d.ts
- added: evals/.build/src/guide.d.ts
- changed: evals/.build/src/guide.js
- added: evals/.build/src/hints.d.ts
- changed: evals/.build/src/hints.js
- added: evals/.build/src/hooks/harness.d.ts
- added: evals/.build/src/hooks/installed.d.ts
- added: evals/.build/src/hooks/rules.d.ts
- added: evals/.build/src/hooks/shell.d.ts
- added: evals/.build/src/index.d.ts
- added: evals/.build/src/index.js
- added: evals/.build/src/intent/delta.d.ts
- added: evals/.build/src/intent/fence.d.ts
- added: evals/.build/src/intent/intent-file.d.ts
- changed: evals/.build/src/intent/intent-file.js
- added: evals/.build/src/intent/parse.d.ts
- added: evals/.build/src/intent/section-delta.d.ts
- added: evals/.build/src/intent/sections.d.ts
- added: evals/.build/src/intent/serves.d.ts
- added: evals/.build/src/intent/spec-file.d.ts
- added: evals/.build/src/intent/types.d.ts
- added: evals/.build/src/intent/validate.d.ts
- added: evals/.build/src/ledger-check.d.ts
- added: evals/.build/src/ledger.d.ts
- added: evals/.build/src/loop/progress.d.ts
- added: evals/.build/src/loop/record.d.ts
- added: evals/.build/src/loop/state.d.ts
- added: evals/.build/src/outline.d.ts
- added: evals/.build/src/owner-step.d.ts
- added: evals/.build/src/process-rules.d.ts
- added: evals/.build/src/project.d.ts
- changed: evals/.build/src/project.js
- added: evals/.build/src/prompt.d.ts
- added: evals/.build/src/risk-policy.d.ts
- added: evals/.build/src/risk-policy.js
- added: evals/.build/src/status.d.ts
- added: evals/.build/src/summary.d.ts
- changed: evals/.build/src/summary.js
- added: evals/.build/src/templates.d.ts
- changed: evals/.build/src/templates.js
- added: evals/.build/src/verdict-evidence.d.ts
- added: evals/.build/src/verify/child.d.ts
- changed: evals/.build/src/verify/child.js
- added: evals/.build/src/verify/evidence.d.ts
- changed: evals/.build/src/verify/evidence.js
- added: evals/.build/src/verify/junit.d.ts
- changed: evals/.build/src/verify/junit.js
- added: evals/.build/src/verify/list.d.ts
- added: evals/.build/src/verify/record.d.ts
- changed: evals/.build/src/verify/record.js
- added: evals/.build/src/verify/red.d.ts
- changed: evals/.build/src/verify/red.js
- added: evals/.build/src/verify/report.d.ts
- changed: evals/.build/src/verify/report.js
- added: evals/.build/src/verify/results.d.ts
- changed: evals/.build/src/verify/results.js
- added: evals/.build/src/verify/run.d.ts
- changed: evals/.build/src/verify/run.js
- added: evals/.build/src/verify/selection.d.ts
- added: evals/.build/src/verify/state.d.ts
- added: evals/.build/src/verify/verify.d.ts
- changed: evals/.build/src/verify/verify.js
- added: evals/.build/src/wrap.d.ts
- added: openintend/changes/agent-skills/change.yaml
- added: openintend/changes/agent-skills/design.md
- added: openintend/changes/agent-skills/intents/agent-skills/intent.md
- changed: openintend/changes/event-commands/design.md
- added: openintend/changes/event-commands/fidelity.md
- added: openintend/changes/event-commands/specs/event-commands/spec.md
- added: openintend/changes/event-commands/verify.yaml
- changed: openintend/changes/intent-driven-naming/change.yaml
- added: openintend/changes/library-and-schemas/fidelity.md
- added: openintend/changes/library-and-schemas/specs/public-interfaces/spec.md
- added: openintend/changes/library-and-schemas/verify.yaml
- added: openintend/changes/red-for-the-right-reason/fidelity.md
- added: openintend/changes/red-for-the-right-reason/specs/red-reasons/spec.md
- added: openintend/changes/red-for-the-right-reason/verify.yaml
- added: openintend/changes/remove-earlier-workflow/change.yaml
- added: openintend/changes/remove-earlier-workflow/design.md
- added: openintend/changes/remove-earlier-workflow/intents/decision-prompts/delta.md
- added: openintend/changes/remove-earlier-workflow/intents/decision-words/delta.md
- added: openintend/changes/remove-earlier-workflow/intents/governed-workflow/intent.md
- added: openintend/changes/remove-earlier-workflow/intents/intent-first-workflow/intent.md
- added: openintend/changes/remove-earlier-workflow/intents/intent-format/intent.md
- added: openintend/changes/remove-earlier-workflow/intents/red-before-green/delta.md
- added: openintend/changes/remove-earlier-workflow/intents/task-planning/delta.md
- added: openintend/changes/remove-earlier-workflow/specs/decision-prompts/delta.md
- added: openintend/changes/remove-earlier-workflow/specs/decision-words/delta.md
- added: openintend/changes/remove-earlier-workflow/specs/governed-workflow/spec.md
- added: openintend/changes/remove-earlier-workflow/specs/intent-first-workflow/spec.md
- added: openintend/changes/remove-earlier-workflow/specs/intent-format/spec.md
- added: openintend/changes/remove-earlier-workflow/specs/red-before-green/delta.md
- added: openintend/changes/remove-earlier-workflow/specs/task-planning/delta.md
- added: openintend/changes/risk-policy/fidelity.md
- added: openintend/changes/risk-policy/specs/risk-policy/spec.md
- added: openintend/changes/risk-policy/verify.yaml
- changed: package-lock.json
- changed: package.json
- added: schemas/capability.schema.json
- added: schemas/change.schema.json
- added: schemas/config.schema.json
- added: schemas/json/archive.schema.json
- added: schemas/json/gate.schema.json
- added: schemas/json/hooks-status.schema.json
- added: schemas/json/init.schema.json
- added: schemas/json/instructions.schema.json
- added: schemas/json/ledger.schema.json
- added: schemas/json/loop.schema.json
- added: schemas/json/show.schema.json
- added: schemas/json/status.schema.json
- added: schemas/json/validate.schema.json
- added: schemas/json/verify.schema.json
- added: schemas/ledger-line.schema.json
- added: schemas/loop.schema.json
- added: schemas/verify.schema.json
- changed: src/archive/verified.ts
- changed: src/change/capabilities.ts
- changed: src/change/gates.ts
- changed: src/commands/accept.ts
- changed: src/commands/approve.ts
- changed: src/commands/archive.ts
- changed: src/commands/block.ts
- changed: src/commands/new.ts
- changed: src/commands/show.ts
- changed: src/commands/status.ts
- changed: src/commands/validate.ts
- changed: src/commands/verify.ts
- changed: src/config.ts
- added: src/events.ts
- added: src/guard/events.ts
- changed: src/guard/guard.ts
- changed: src/guide.ts
- changed: src/hints.ts
- added: src/index.ts
- changed: src/intent/intent-file.ts
- changed: src/project.ts
- added: src/risk-policy.ts
- changed: src/summary.ts
- changed: src/templates.ts
- changed: src/verify/child.ts
- changed: src/verify/evidence.ts
- changed: src/verify/junit.ts
- changed: src/verify/record.ts
- changed: src/verify/red.ts
- changed: src/verify/report.ts
- changed: src/verify/results.ts
- changed: src/verify/run.ts
- changed: src/verify/verify.ts
- added: tests/change/acceptance-rule.test.ts
- added: tests/commands/validate-risk-policy.test.ts
- added: tests/event-commands.test.ts
- added: tests/guard/policy-findings.test.ts
- changed: tests/invariants/dependencies.test.ts
- added: tests/project-sections.test.ts
- added: tests/public-interfaces.test.ts
- added: tests/risk-policy.test.ts
- added: tests/verify/red-reasons.test.ts
- changed: tsconfig.json
