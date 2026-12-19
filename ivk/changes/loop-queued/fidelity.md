# Fidelity: loop-queued

Verified: run 4 at 2026-12-19T13:08:54.988Z, 91 of 91 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| close-in-one-pr | outcome | The closing pull request queues the archive | The instructions say the closing pull request queues the archive | passed |  |  |  |
| close-in-one-pr | outcome | An approval survives an unrelated archive | An approval of a delta binds only its named items | passed |  |  |  |
| close-in-one-pr | outcome | A named item is still bound | A moved named item closes the gate and is named | passed |  |  |  |
| close-in-one-pr | outcome | An unmerged archive can be taken back | An unmerged archive is taken back by one command | passed |  |  |  |
| close-in-one-pr | outcome | A merged archive is never taken back | A merged archive is refused | passed |  |  |  |
| close-in-one-pr | outcome | A branch that archived can follow main | A branch that archived follows main with the CLI alone | passed |  |  |  |
| close-in-one-pr | outcome | An intent holds only what can be checked before the merge | The intent instructions keep outcomes checkable before the merge | passed |  |  |  |
| close-in-one-pr | outcome | The guard judges a queued archive from the pull request alone | The guard archives a queued change on the bench | passed |  |  |  |
| close-in-one-pr | outcome | Two closing pull requests do not conflict | Two queued pull requests merge cleanly | passed |  |  |  |
| close-in-one-pr | outcome | Main archives what was queued, in merge order | The job archives queued changes in merge order | passed |  |  |  |
| close-in-one-pr | outcome | A refused archive is reported, not lost | A refused archive stays queued with its reason | passed | yes |  |  |
| close-in-one-pr | criterion | An approval of a delta binds only its named items | Another archive adds an unrelated constraint, Another archive made by the CLI, seen by the guard, A replaced section is no named item, An approval recorded before bindings existed, The approval records the binding | passed |  |  |  |
| close-in-one-pr | scenario | Another archive adds an unrelated constraint | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Another archive made by the CLI, seen by the guard | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A replaced section is no named item | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"` | passed |  | regression | regression |
| close-in-one-pr | scenario | An approval recorded before bindings existed | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The approval records the binding | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A moved named item closes the gate and is named | Altered, Removed, Added under the same name, matched case-insensitively, The guard reports it, An old approval closes on a named item too | passed |  |  |  |
| close-in-one-pr | scenario | Altered | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Removed | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Added under the same name, matched case-insensitively | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The guard reports it | `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes\|an edit of a canonical file outside the archive"` | passed |  | regression | regression |
| close-in-one-pr | scenario | An old approval closes on a named item too | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"` | passed |  | regression | regression |
| close-in-one-pr | criterion | An unmerged archive is taken back by one command | Committed on the branch, Not committed yet, The record archive keeps, Two archives, taken back in order, Nothing to take back, or wrong usage | passed |  |  |  |
| close-in-one-pr | scenario | Committed on the branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Not committed yet | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The record archive keeps | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Two archives, taken back in order | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Nothing to take back, or wrong usage | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived\|--undo with --fresh is wrong usage"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A merged archive is refused | The archive is on the default branch, No default branch | passed |  |  |  |
| close-in-one-pr | scenario | The archive is on the default branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"` | passed |  | regression | regression |
| close-in-one-pr | scenario | No default branch | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back\|outside git nothing is taken back"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A branch that archived follows main with the CLI alone | Main archived an unrelated change meanwhile | passed |  |  |  |
| close-in-one-pr | scenario | Main archived an unrelated change meanwhile | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"` | passed |  | regression | regression |
| close-in-one-pr | criterion | The intent instructions keep outcomes checkable before the merge | Both instructions | passed |  |  |  |
| close-in-one-pr | scenario | Both instructions | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"` | passed |  | regression | regression |
| close-in-one-pr | criterion | The instructions say the closing pull request queues the archive | Queued, A check the job could not answer, Only the acceptance is missing, Not waiting: revise-intent, or fix without a newer run, Refused as archive refuses, The instructions | passed |  |  |  |
| close-in-one-pr | scenario | Queued | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A check the job could not answer | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses a check that is no test selection"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Only the acceptance is missing | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue does not wait for the acceptance"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Not waiting: revise-intent, or fix without a newer run | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses an acceptance reason that is no waiting"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Refused as archive refuses | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses what archive refuses"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The instructions | `npx vitest run tests/archive-after-merge/docs.test.ts -t "the closing pull request queues the archive"` | passed |  | regression | regression |
| close-in-one-pr | criterion | The guard archives a queued change on the bench | Queued without the owner's approval, Queued and covered | passed |  |  |  |
| close-in-one-pr | scenario | Queued without the owner's approval | `npx vitest run tests/archive-after-merge/guard.test.ts -t "a queued archive the owner did not approve fails"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Queued and covered | `npx vitest run tests/archive-after-merge/guard.test.ts -t "a covered queued archive passes"` | passed |  | regression | regression |
| close-in-one-pr | criterion | Two queued pull requests merge cleanly | Merged one after the other | passed |  |  |  |
| close-in-one-pr | scenario | Merged one after the other | `npx vitest run tests/archive-after-merge/merge.test.ts -t "two queued branches merge without a conflict"` | passed |  | regression | regression |
| close-in-one-pr | criterion | The job archives queued changes in merge order | Two queued changes, Two merges, one run: each change is judged by the tool from before its own merge, Waiting for the acceptance, then archived, After a fix answer, the fix queues and is archived once accepted, A plain-command check on main, Landed by a rebase: the pin would fall inside the pull request, No queuing commit, nothing archived, The guard fails on the job's commit | passed |  |  |  |
| close-in-one-pr | scenario | Two queued changes | `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Two merges, one run: each change is judged by the tool from before its own merge | `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Waiting for the acceptance, then archived | `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change waits for its acceptance without failing"` | passed |  | regression | regression |
| close-in-one-pr | scenario | After a fix answer, the fix queues and is archived once accepted | `npx vitest run tests/archive-after-merge/job.test.ts -t "after a fix answer the fix queues and is archived once accepted"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A plain-command check on main | `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Landed by a rebase: the pin would fall inside the pull request | `npx vitest run tests/archive-after-merge/job.test.ts -t "a queuing commit that is no merge commit fails closed"` | passed |  | regression | regression |
| close-in-one-pr | scenario | No queuing commit, nothing archived | `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change without a queuing commit fails closed"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The guard fails on the job's commit | `npx vitest run tests/archive-after-merge/job.test.ts -t "an archive the guard fails is not pushed"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A refused archive stays queued with its reason | Main moved a named item, Re-queued after a squash landing, One refused, one archived, The same refusal again, A refused change whose loop is blocked | passed | yes |  |  |
| close-in-one-pr | scenario | Main moved a named item | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"` | passed | yes | new | run 2 |
| close-in-one-pr | scenario | Re-queued after a squash landing | `npx vitest run tests/archive-after-merge/queue.test.ts -t "a re-queue after a refusal changes the queue record"` | passed |  | regression | regression |
| close-in-one-pr | scenario | One refused, one archived | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal is recorded and the other archives are pushed"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The same refusal again | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal already recorded pushes nothing"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A refused change whose loop is blocked | `npx vitest run tests/commands/loop.test.ts -t "a refused change with a block standing stops as blocked"` | passed | yes | new | run 2 |
| close-in-one-pr | constraint | No new step for a person | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| close-in-one-pr | constraint | Recorded approvals keep their state | `npx vitest run tests/close-in-one-pr/self.test.ts`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"`, `npx vitest run tests/self.test.ts` | passed |  | regression | regression |
| close-in-one-pr | constraint | Records on the default branch only grow | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The rules for the agent stay | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed |  | regression | regression |
| close-in-one-pr | constraint | A new capability is bound as today | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"`, `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The pull request holds no ledger line | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The code of a pull request never runs with write access | `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"`, `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"`, `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The chain is unchanged | `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"` | passed |  | regression | regression |
| close-in-one-pr | assumption | A replaced section binds nothing |  |  |  |  |  |
| close-in-one-pr | assumption | The default branch is the local origin/HEAD, not fetched |  |  |  |  |  |
| close-in-one-pr | assumption | Only the last ledger line is taken back |  |  |  |  |  |
| close-in-one-pr | assumption | The verify run archive made stays with the change |  |  |  |  |  |
| close-in-one-pr | assumption | An old approval's base is found in git history |  |  |  |  |  |
| loops | outcome | One command says whether the agent may stop | The loop command answers with an exit code, The answer follows from the state of the change | passed |  |  |  |
| loops | outcome | A loop ends in one of four ways and each is recorded | The answer follows from the state of the change, Rounds and stops are recorded by the CLI, The loop file is written only by the CLI | passed | yes |  |  |
| loops | outcome | The owner sets how many rounds a loop gets | The budget is read from the change and written by new, The owner approves the budget and grants rounds by approving again | passed |  |  |  |
| loops | outcome | An agent that is stuck can hand back to the owner | A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | outcome | status and loop agree | status shows the loop and writes nothing, status and loop read one decision, A queued change stops the loop, a refused one continues with the fix | passed | yes |  |  |
| loops | outcome | The ledger shows what the loop cost | The archive line records what the loop cost | passed |  |  |  |
| loops | outcome | The agent is told the contract | instructions loop prints the contract | passed |  |  |  |
| loops | outcome | Recipes that were run | The README holds recipes that were run and the limits | passed |  |  |  |
| loops | outcome | A loop gets three rounds unless someone sets another number | The budget is read from the change and written by new, init writes the round budget | passed |  |  |  |
| loops | outcome | The budget is shown with where it is set | The budget is shown with where it is set | passed |  |  |  |
| loops | outcome | A queued change stops the loop, a refused one names the fix | A queued change stops the loop, a refused one continues with the fix | passed | yes |  |  |
| loops | criterion | The loop command answers with an exit code | Continue while the checks have not passed, Stop before the approval, After a reopen both steps are printed, The answer as JSON, Through the built binary | passed |  |  |  |
| loops | scenario | Continue while the checks have not passed | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | Stop before the approval | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | After a reopen both steps are printed | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | The answer as JSON | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | Through the built binary | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | The answer follows from the state of the change | Each state has its answer, An archived change | passed | yes |  |  |
| loops | scenario | Each state has its answer | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | An archived change | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | Rounds and stops are recorded by the CLI | Events are numbered and kept in order, A round names the latest verify run, Asking again while waiting for the owner | passed | yes |  |  |
| loops | scenario | Events are numbered and kept in order | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | A round names the latest verify run | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | Asking again while waiting for the owner | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | A broken loop file is never an answer | A file edited by hand or cut short, Wrong usage of the loop command, A refusal record that does not read | passed | yes |  |  |
| loops | scenario | A file edited by hand or cut short | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | Wrong usage of the loop command | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | A refusal record that does not read | `npx vitest run tests/commands/loop.test.ts -t "a refusal record that does not read is never an answer"` | passed | yes | new | run 2 |
| loops | criterion | The budget is read from the change and written by new | Reading the key, A new change gets a budget, A budget written before the new default | passed |  |  |  |
| loops | scenario | Reading the key | `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed |  | regression | regression |
| loops | scenario | A new change gets a budget | `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed |  | regression | regression |
| loops | scenario | A budget written before the new default | `npx vitest run tests/commands/loop.test.ts -t "a budget written before the new default is kept"` | passed |  | regression | regression |
| loops | criterion | The owner approves the budget and grants rounds by approving again | Rounds count since the owner's latest record, The budget is spent at the limit, A spent budget is the owner's step, The prompt states the budget, Approving again grants rounds, Nothing to approve while the loop runs, A stopped loop is approved only by a person who confirms | passed |  |  |  |
| loops | scenario | Rounds count since the owner's latest record | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | The budget is spent at the limit | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | A spent budget is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | scenario | The prompt states the budget | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | Approving again grants rounds | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | Nothing to approve while the loop runs | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | A stopped loop is approved only by a person who confirms | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | criterion | The budget is covered by the approval | A change without a budget hashes as before, The budget is part of the approval, An agent that raises the budget, This repository's recorded approvals | passed |  |  |  |
| loops | scenario | A change without a budget hashes as before | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed |  | regression | regression |
| loops | scenario | The budget is part of the approval | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed |  | regression | regression |
| loops | scenario | An agent that raises the budget | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | This repository's recorded approvals | `npx vitest run tests/self.test.ts` | passed |  | regression | regression |
| loops | criterion | A passing change is never stopped for the budget | The checks pass on the last round of the budget, A spent budget on a passing change, Not a reason to approve, A refused change is the exception | passed | yes |  |  |
| loops | scenario | The checks pass on the last round of the budget | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | A spent budget on a passing change | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | scenario | Not a reason to approve | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | A refused change is the exception | `npx vitest run tests/commands/approve.test.ts -t "a refused queued change with a spent budget can be approved again"` | passed | yes | new | run 2 |
| loops | criterion | A block hands the change to the owner until it is answered | A block is recorded and stops the loop, A lift ends it, An approval ends it, Answering a block by approving, A block answered and then a second block, Refused and wrong uses of block, A block is the owner's step | passed |  |  |  |
| loops | scenario | A block is recorded and stops the loop | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | A lift ends it | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | An approval ends it | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | Answering a block by approving | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | A block answered and then a second block | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | Refused and wrong uses of block | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | A block is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | criterion | status shows the loop and writes nothing | The loop line, A blocked change in the list, Status writes nothing | passed |  |  |  |
| loops | scenario | The loop line | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | scenario | A blocked change in the list | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | scenario | Status writes nothing | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | criterion | status and loop read one decision | Generated sequences with loop steps | passed |  |  |  |
| loops | scenario | Generated sequences with loop steps | `npx vitest run tests/invariants/loop-sequences.test.ts` | passed |  | regression | regression |
| loops | criterion | The archive line records what the loop cost | A change that looped, A change that never asked the loop, The rounds column | passed |  |  |  |
| loops | scenario | A change that looped | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed |  | regression | regression |
| loops | scenario | A change that never asked the loop | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed |  | regression | regression |
| loops | scenario | The rounds column | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed |  | regression | regression |
| loops | criterion | Lines without the loop keys read as unknown | An earlier archive line, Shown as unknown | passed |  |  |  |
| loops | scenario | An earlier archive line | `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed |  | regression | regression |
| loops | scenario | Shown as unknown | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed |  | regression | regression |
| loops | criterion | Blocks and the budget change no gate | A blocked change with a spent budget | passed |  |  |  |
| loops | scenario | A blocked change with a spent budget | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | criterion | instructions loop prints the contract | The loop instructions, The spec instructions | passed |  |  |  |
| loops | scenario | The loop instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed |  | regression | run 2 |
| loops | scenario | The spec instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed |  | regression | regression |
| loops | criterion | The loop file is written only by the CLI | The hook, The guard | passed |  |  |  |
| loops | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed |  | regression | regression |
| loops | scenario | The guard | `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed |  | regression | regression |
| loops | criterion | The README holds recipes that were run and the limits | The section and its limits, The walkthrough loops | passed |  |  |  |
| loops | scenario | The section and its limits | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | The walkthrough loops | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | regression |
| loops | criterion | The narrowed checks of this spec name tests that exist | A check that names a test | passed |  |  |  |
| loops | scenario | A check that names a test | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | criterion | init writes the round budget | A new project, An existing config | passed |  |  |  |
| loops | scenario | A new project | `npx vitest run tests/commands/init.test.ts -t "init writes the round budget"` | passed |  | regression | regression |
| loops | scenario | An existing config | `npx vitest run tests/commands/init.test.ts -t "init adds no round budget to an existing config"` | passed |  | regression | regression |
| loops | criterion | The budget is shown with where it is set | The prompt names the change's own budget, The help gives the default, The documentation gives the default and the places | passed |  |  |  |
| loops | scenario | The prompt names the change's own budget | `npx vitest run tests/commands/approve.test.ts -t "the prompt names the change's own budget"` | passed |  | regression | regression |
| loops | scenario | The help gives the default | `npx vitest run tests/commands/new.test.ts -t "the max-rounds help gives the default 3"` | passed |  | regression | regression |
| loops | scenario | The documentation gives the default and the places | `npx vitest run tests/docs.test.ts -t "the round budget default is 3 and where to set it"` | passed |  | regression | regression |
| loops | criterion | A queued change stops the loop, a refused one continues with the fix | Queued, nothing left, Refused by the archive job, A refused change with a block standing, A refused change with the budget spent, A queued change with a block standing, A queued change with the budget spent, A stale refusal, Work left after the queuing, Through the built binary in a git repository, The loop instructions | passed | yes |  |  |
| loops | scenario | Queued, nothing left | `npx vitest run tests/commands/loop.test.ts -t "a queued change stops and writes nothing"` | passed | yes | new | run 2 |
| loops | scenario | Refused by the archive job | `npx vitest run tests/commands/loop.test.ts -t "a refused queued change continues with the fix"` | passed | yes | new | run 2 |
| loops | scenario | A refused change with a block standing | `npx vitest run tests/commands/loop.test.ts -t "a refused change with a block standing stops as blocked"` | passed | yes | new | run 2 |
| loops | scenario | A refused change with the budget spent | `npx vitest run tests/commands/loop.test.ts -t "a refused change with the budget spent stops for the budget"` | passed | yes | new | run 2 |
| loops | scenario | A queued change with a block standing | `npx vitest run tests/commands/loop.test.ts -t "a queued change with a block standing stops as blocked"` | passed | yes | baseline | baseline |
| loops | scenario | A queued change with the budget spent | `npx vitest run tests/commands/loop.test.ts -t "a queued change with the budget spent stops as queued"` | passed | yes | new | run 2 |
| loops | scenario | A stale refusal | `npx vitest run tests/commands/loop.test.ts -t "a refusal for an earlier queuing does not hold the loop"` | passed | yes | new | run 2 |
| loops | scenario | Work left after the queuing | `npx vitest run tests/commands/loop.test.ts -t "a queued change with work left continues"` | passed | yes | baseline | baseline |
| loops | scenario | Through the built binary in a git repository | `npx vitest run tests/commands/loop.test.ts -t "the built binary stops after archive --queue and leaves the worktree clean"` | passed | yes | new | run 2 |
| loops | scenario | The loop instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop names the queued stop"` | passed | yes | new | run 2 |
| loops | constraint | No harness code in the product | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | constraint | Existing approvals hold | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A passing loop asks the owner nothing new | A passing change is never stopped for the budget | passed | yes |  |  |
| loops | constraint | An agent cannot give itself rounds | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A loop never ends only by passing | The owner approves the budget and grants rounds by approving again, A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | constraint | Blocks and budgets are not gates | Blocks and the budget change no gate | passed |  |  |  |
| loops | constraint | Earlier ledger lines stay readable | Lines without the loop keys read as unknown | passed |  |  |  |
| loops | constraint | The project's conventions | A broken loop file is never an answer, The narrowed checks of this spec name tests that exist | passed |  |  |  |
| loops | constraint | Budgets already set stay as they are | The budget is read from the change and written by new | passed |  |  |  |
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

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: close-in-one-pr#R12 "A refused archive stays queued with its reason"
- Revises criterion: loops#R2 "The answer follows from the state of the change"
- Revises criterion: loops#R3 "Rounds and stops are recorded by the CLI"
- Revises criterion: loops#R4 "A broken loop file is never an answer"
- Revises criterion: loops#R8 "A passing change is never stopped for the budget"

## Baselines

- loops / scenario / A queued change with a block standing: before this change status already put a standing block before the queue (queuedNext replaced only the archive step), and the loop never read the queue; the test keeps that order once the queue moves into the step
- loops / scenario / Work left after the queuing: a run made on other files was already the implementer's ivk verify step in status and loop alike, since queuedNext replaced only the archive step; the test keeps it once the queue moves into the step

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 1570 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"` | passed | 0 | 2032 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"` | passed | 0 | 1835 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"` | passed | 0 | 1911 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"` | passed | 0 | 1312 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"` | passed | 0 | 1625 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"` | passed | 0 | 1353 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"` | passed | 0 | 1381 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes\|an edit of a canonical file outside the archive"` | passed | 0 | 4104 ms | 2 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"` | passed | 0 | 2227 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"` | passed | 0 | 3817 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"` | passed | 0 | 3206 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"` | passed | 0 | 2567 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"` | passed | 0 | 3802 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived\|--undo with --fresh is wrong usage"` | passed | 0 | 2525 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"` | passed | 0 | 3212 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back\|outside git nothing is taken back"` | passed | 0 | 2648 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"` | passed | 0 | 4435 ms | 1 |
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"` | passed | 0 | 940 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"` | passed | 0 | 1861 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses a check that is no test selection"` | passed | 0 | 2103 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue does not wait for the acceptance"` | passed | 0 | 2456 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses an acceptance reason that is no waiting"` | passed | 0 | 2716 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses what archive refuses"` | passed | 0 | 2655 ms | 1 |
| `npx vitest run tests/archive-after-merge/docs.test.ts -t "the closing pull request queues the archive"` | passed | 0 | 1080 ms | 1 |
| `npx vitest run tests/archive-after-merge/guard.test.ts -t "a queued archive the owner did not approve fails"` | passed | 0 | 1532 ms | 1 |
| `npx vitest run tests/archive-after-merge/guard.test.ts -t "a covered queued archive passes"` | passed | 0 | 2238 ms | 1 |
| `npx vitest run tests/archive-after-merge/merge.test.ts -t "two queued branches merge without a conflict"` | passed | 0 | 3151 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"` | passed | 0 | 5218 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"` | passed | 0 | 4538 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change waits for its acceptance without failing"` | passed | 0 | 3709 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "after a fix answer the fix queues and is archived once accepted"` | passed | 0 | 4457 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"` | passed | 0 | 2972 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queuing commit that is no merge commit fails closed"` | passed | 0 | 2279 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change without a queuing commit fails closed"` | passed | 0 | 4126 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "an archive the guard fails is not pushed"` | passed | 0 | 2785 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"` | passed | 0 | 3585 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "a re-queue after a refusal changes the queue record"` | passed | 0 | 2326 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal is recorded and the other archives are pushed"` | passed | 0 | 5257 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal already recorded pushes nothing"` | passed | 0 | 4174 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a refused change with a block standing stops as blocked"` | passed | 0 | 1682 ms | 1 |
| `npx vitest run tests/close-in-one-pr/self.test.ts` | passed | 0 | 2059 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"` | passed | 0 | 1245 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 1176 ms | 3 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed | 0 | 3390 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed | 0 | 1534 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"` | passed | 0 | 973 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed | 0 | 859 ms | 1 |
| `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"` | passed | 0 | 966 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts` | passed | 0 | 10982 ms | 25 |
| `npx vitest run tests/loop` | passed | 0 | 4144 ms | 70 |
| `npx vitest run tests/commands/loop.test.ts -t "a refusal record that does not read is never an answer"` | passed | 0 | 3053 ms | 1 |
| `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed | 0 | 1103 ms | 9 |
| `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed | 0 | 2101 ms | 3 |
| `npx vitest run tests/commands/loop.test.ts -t "a budget written before the new default is kept"` | passed | 0 | 3431 ms | 1 |
| `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed | 0 | 2716 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | 0 | 10832 ms | 7 |
| `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed | 0 | 3061 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "a refused queued change with a spent budget can be approved again"` | passed | 0 | 5620 ms | 1 |
| `npx vitest run tests/commands/block.test.ts` | passed | 0 | 8410 ms | 9 |
| `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed | 0 | 9332 ms | 5 |
| `npx vitest run tests/invariants/loop-sequences.test.ts` | passed | 0 | 134557 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed | 0 | 1620 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed | 0 | 948 ms | 2 |
| `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed | 0 | 885 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed | 0 | 1180 ms | 2 |
| `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed | 0 | 1745 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed | 0 | 2814 ms | 3 |
| `npx vitest run tests/walkthrough.test.ts` | passed | 0 | 10765 ms | 4 |
| `npx vitest run tests/commands/init.test.ts -t "init writes the round budget"` | passed | 0 | 1708 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "init adds no round budget to an existing config"` | passed | 0 | 1659 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt names the change's own budget"` | passed | 0 | 1099 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "the max-rounds help gives the default 3"` | passed | 0 | 1220 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the round budget default is 3 and where to set it"` | passed | 0 | 1006 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a queued change stops and writes nothing"` | passed | 0 | 1843 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a refused queued change continues with the fix"` | passed | 0 | 1331 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a refused change with the budget spent stops for the budget"` | passed | 0 | 1678 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a queued change with a block standing stops as blocked"` | passed | 0 | 1328 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a queued change with the budget spent stops as queued"` | passed | 0 | 1328 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a refusal for an earlier queuing does not hold the loop"` | passed | 0 | 1265 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a queued change with work left continues"` | passed | 0 | 1489 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "the built binary stops after archive --queue and leaves the worktree clean"` | passed | 0 | 1512 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "instructions loop names the queued stop"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1190 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1702 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1391 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 1333 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1732 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 1376 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2542 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 1001 ms | 1 |

## Dropped checks

None.

## Failures

None.
