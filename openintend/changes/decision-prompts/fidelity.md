# Fidelity: decision-prompts

Verified: run 2 at 2026-12-07T08:41:06.710Z, 31 of 31 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| decision-prompts | outcome | A person is asked only when there is a real choice | A review is asked only when a row is unchecked, Status and approve say whether a review will be asked, The documentation states the rule and the prompts | passed | yes |
| decision-prompts | outcome | The record shows whether a person decided | An unreviewed archive is recorded as not reviewed | passed | yes |
| decision-prompts | outcome | The summary is in the prompt | Each prompt shows a summary of what is decided, The documentation states the rule and the prompts | passed | yes |
| decision-prompts | outcome | A decision is picked from a few options | A decision is a numbered choice | passed | yes |
| decision-prompts | outcome | A reason is picked, not composed | Reasons are offered from the files | passed | yes |
| decision-prompts | outcome | The record still reads in words | The record holds words in the unchanged formats | passed | yes |
| decision-prompts | outcome | No ratings | A decision is a numbered choice | passed | yes |
| decision-prompts | criterion | A review is asked only when a row is unchecked | Every row checked at high risk, A row left unchecked at high risk, Review refuses when nothing is asked, After a correct a person is asked again, A reopen is answered by the new approval, Generated sequences agree with the rule | passed | yes |
| decision-prompts | scenario | Every row checked at high risk | `npx vitest run tests/change/gates.test.ts -t "review: not asked at high risk when every row is checked\|archive: open at high risk without a review when every row is checked"` | passed | yes |
| decision-prompts | scenario | A row left unchecked at high risk | `npx vitest run tests/change/gates.test.ts -t "review: no review, when a row is unchecked\|review: asked at high risk before there is a spec\|review: a low change on a capability stored high asks for it when a row is unchecked"` | passed | yes |
| decision-prompts | scenario | Review refuses when nothing is asked | `npx vitest run tests/commands/review.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no review is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | yes |
| decision-prompts | scenario | After a correct a person is asked again | `npx vitest run tests/commands/review.test.ts tests/change/gates.test.ts -t "correct, then refused until a newer run; then a review is asked although every row is checked, and accept works\|recordDecision: after a correct, a review is asked again even when every row is checked\|review: decided correct, also when every row is checked"` | passed | yes |
| decision-prompts | scenario | A reopen is answered by the new approval | `npx vitest run tests/change/gates.test.ts -t "review: after a reopen and a new approval, asked only when a row is unchecked\|review: an accepting decision that went stale is not needed when every row is checked"` | passed | yes |
| decision-prompts | scenario | Generated sequences agree with the rule | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | yes |
| decision-prompts | criterion | Status and approve say whether a review will be asked | Status at high risk, The approval prompt says what follows | passed | yes |
| decision-prompts | scenario | Status at high risk | `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no review is asked and status says so\|flow 2, high: status says whether a review will be asked\|flow 2, high with an unchecked row: walked through the review, a correction and a reopen to archive"` | passed | yes |
| decision-prompts | scenario | The approval prompt says what follows | `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | yes |
| decision-prompts | criterion | An unreviewed archive is recorded as not reviewed | Archived with nobody asked, Archived after a review | passed | yes |
| decision-prompts | scenario | Archived with nobody asked | `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | yes |
| decision-prompts | scenario | Archived after a review | `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | yes |
| decision-prompts | criterion | Each prompt shows a summary of what is decided | The approval summary, The review summary, The verdict summary, What was shown changed | passed | yes |
| decision-prompts | scenario | The approval summary | `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | yes |
| decision-prompts | scenario | The review summary | `npx vitest run tests/commands/review.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | yes |
| decision-prompts | scenario | The verdict summary | `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | yes |
| decision-prompts | scenario | What was shown changed | `npx vitest run tests/commands/approve.test.ts tests/commands/review.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | yes |
| decision-prompts | criterion | A decision is a numbered choice | The choices of approve, The choices of review, The choices of verdict, The helpers take only a number of the list | passed | yes |
| decision-prompts | scenario | The choices of approve | `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | yes |
| decision-prompts | scenario | The choices of review | `npx vitest run tests/commands/review.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | yes |
| decision-prompts | scenario | The choices of verdict | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | yes |
| decision-prompts | scenario | The helpers take only a number of the list | `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | yes |
| decision-prompts | criterion | Reasons are offered from the files | Reasons of a review, Reasons of a verdict, The wording is the tool's | passed | yes |
| decision-prompts | scenario | Reasons of a review | `npx vitest run tests/commands/review.test.ts -t "accept-deviation opens the review gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|reopen offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | yes |
| decision-prompts | scenario | Reasons of a verdict | `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | yes |
| decision-prompts | scenario | The wording is the tool's | `npx vitest run tests/commands/review.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | yes |
| decision-prompts | criterion | The record holds words in the unchanged formats | The review entry, The verdict line, Earlier records | passed | yes |
| decision-prompts | scenario | The review entry | `npx vitest run tests/commands/review.test.ts tests/change/gates.test.ts -t "accept-deviation opens the review gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | yes |
| decision-prompts | scenario | The verdict line | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | yes |
| decision-prompts | scenario | Earlier records | `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/review.test.ts -t "the entries of reviews: are decisions\|review: open after accept and after accept-deviation\|a decision stays current after another verify run\|ledger\|Ledger\|v 3\|v 2"` | passed | yes |
| decision-prompts | criterion | Failed checks stop the archive whatever was answered | Checks fail when archive runs them, Review after a failed run | passed | yes |
| decision-prompts | scenario | Checks fail when archive runs them | `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | yes |
| decision-prompts | scenario | Review after a failed run | `npx vitest run tests/commands/review.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | yes |
| decision-prompts | criterion | The intent approval and the terminal check stay | No approval, no open gate, Without a terminal | passed | yes |
| decision-prompts | scenario | No approval, no open gate | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|review: intent closed\|without an approval is refused before anything runs\|gate"` | passed | yes |
| decision-prompts | scenario | Without a terminal | `npx vitest run tests/commands/approve.test.ts tests/commands/review.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | yes |
| decision-prompts | criterion | The earlier workflow keeps its prompts | Approvals and reviews of a governed change | passed | yes |
| decision-prompts | scenario | Approvals and reviews of a governed change | `npx vitest run tests/fidelity/review.test.ts tests/commands/approve.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|review\|Review\|score"` | passed | yes |
| decision-prompts | criterion | The documentation states the rule and the prompts | The walkthrough and the invariant list follow the README | passed | yes |
| decision-prompts | scenario | The walkthrough and the invariant list follow the README | `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | yes |
| decision-prompts | constraint | Failed checks are never a person's choice | Failed checks stop the archive whatever was answered | passed | yes |
| decision-prompts | constraint | The intent is always approved by a person | The intent approval and the terminal check stay | passed | yes |
| decision-prompts | constraint | A person's act still needs a terminal | The intent approval and the terminal check stay | passed | yes |
| decision-prompts | constraint | Nothing is chosen for the person | A decision is a numbered choice | passed | yes |
| decision-prompts | constraint | The decision is tied to what was shown | Each prompt shows a summary of what is decided | passed | yes |
| decision-prompts | constraint | Offered reasons come from the files, not from an agent | Reasons are offered from the files | passed | yes |
| decision-prompts | constraint | The formats of the records are unchanged | The record holds words in the unchanged formats | passed | yes |
| decision-prompts | constraint | The earlier workflow is unchanged | The earlier workflow keeps its prompts | passed | yes |
| decision-prompts | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed | yes |
| decision-prompts | assumption | Correct keeps a person in the loop |  |  | yes |
| decision-prompts | assumption | A reopen is answered by the approval |  |  | yes |
| decision-prompts | assumption | Unchecked means the row's status |  |  | yes |
| decision-prompts | assumption | A named verdict is confirmed |  |  | yes |
| decision-prompts | assumption | Met needs no note |  |  | yes |
| decision-prompts | assumption | Statements are shown in full |  |  | yes |
| decision-prompts | assumption | Correct offers the outcomes too |  |  | yes |
| decision-prompts | assumption | Status adds a line |  |  | yes |
| decision-prompts | assumption | The verdict shows the archived intent |  |  | yes |

## Failures

None.
