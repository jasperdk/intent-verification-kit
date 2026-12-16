# Fidelity: archive-after-merge

Verified: run 5 at 2026-12-16T20:52:08.617Z, 49 of 49 checks passed
Removed: 3 item(s), in the rows marked removed

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| close-in-one-pr | outcome | The closing pull request queues the archive | The instructions say the closing pull request queues the archive | passed | yes |  |  |
| close-in-one-pr | outcome | An approval survives an unrelated archive | An approval of a delta binds only its named items | passed |  |  |  |
| close-in-one-pr | outcome | A named item is still bound | A moved named item closes the gate and is named | passed |  |  |  |
| close-in-one-pr | outcome | An unmerged archive can be taken back | An unmerged archive is taken back by one command | passed |  |  |  |
| close-in-one-pr | outcome | A merged archive is never taken back | A merged archive is refused | passed |  |  |  |
| close-in-one-pr | outcome | A branch that archived can follow main | A branch that archived follows main with the CLI alone | passed |  |  |  |
| close-in-one-pr | outcome | An intent holds only what can be checked before the merge | The intent instructions keep outcomes checkable before the merge | passed |  |  |  |
| close-in-one-pr | outcome | The guard judges a queued archive from the pull request alone | The guard archives a queued change on the bench | passed | yes |  |  |
| close-in-one-pr | outcome | Two closing pull requests do not conflict | Two queued pull requests merge cleanly | passed | yes |  |  |
| close-in-one-pr | outcome | Main archives what was queued, in merge order | The job archives queued changes in merge order | passed | yes |  |  |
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
| close-in-one-pr | criterion | The instructions say the closing pull request queues the archive | Queued, A check the job could not answer, Only the acceptance is missing, Not waiting: revise-intent, or fix without a newer run, Refused as archive refuses, The instructions | passed | yes |  |  |
| close-in-one-pr | scenario | Queued | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | A check the job could not answer | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses a check that is no test selection"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Only the acceptance is missing | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue does not wait for the acceptance"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Not waiting: revise-intent, or fix without a newer run | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses an acceptance reason that is no waiting"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Refused as archive refuses | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses what archive refuses"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | The instructions | `npx vitest run tests/archive-after-merge/docs.test.ts -t "the closing pull request queues the archive"` | passed | yes | new | run 1 |
| close-in-one-pr | criterion | The guard archives a queued change on the bench | Queued without the owner's approval, Queued and covered | passed | yes |  |  |
| close-in-one-pr | scenario | Queued without the owner's approval | `npx vitest run tests/archive-after-merge/guard.test.ts -t "a queued archive the owner did not approve fails"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Queued and covered | `npx vitest run tests/archive-after-merge/guard.test.ts -t "a covered queued archive passes"` | passed | yes | new | run 1 |
| close-in-one-pr | criterion | Two queued pull requests merge cleanly | Merged one after the other | passed | yes |  |  |
| close-in-one-pr | scenario | Merged one after the other | `npx vitest run tests/archive-after-merge/merge.test.ts -t "two queued branches merge without a conflict"` | passed | yes | new | run 1 |
| close-in-one-pr | criterion | The job archives queued changes in merge order | Two queued changes, Two merges, one run: each change is judged by the tool from before its own merge, Waiting for the acceptance, then archived, After a fix answer, the fix queues and is archived once accepted, A plain-command check on main, Landed by a rebase: the pin would fall inside the pull request, No queuing commit, nothing archived, The guard fails on the job's commit | passed | yes |  |  |
| close-in-one-pr | scenario | Two queued changes | `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Two merges, one run: each change is judged by the tool from before its own merge | `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Waiting for the acceptance, then archived | `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change waits for its acceptance without failing"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | After a fix answer, the fix queues and is archived once accepted | `npx vitest run tests/archive-after-merge/job.test.ts -t "after a fix answer the fix queues and is archived once accepted"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | A plain-command check on main | `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Landed by a rebase: the pin would fall inside the pull request | `npx vitest run tests/archive-after-merge/job.test.ts -t "a queuing commit that is no merge commit fails closed"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | No queuing commit, nothing archived | `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change without a queuing commit fails closed"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | The guard fails on the job's commit | `npx vitest run tests/archive-after-merge/job.test.ts -t "an archive the guard fails is not pushed"` | passed | yes | new | run 1 |
| close-in-one-pr | criterion | A refused archive stays queued with its reason | Main moved a named item, Re-queued after a squash landing, One refused, one archived, The same refusal again | passed | yes |  |  |
| close-in-one-pr | scenario | Main moved a named item | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Re-queued after a squash landing | `npx vitest run tests/archive-after-merge/queue.test.ts -t "a re-queue after a refusal changes the queue record"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | One refused, one archived | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal is recorded and the other archives are pushed"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | The same refusal again | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal already recorded pushes nothing"` | passed | yes | new | run 1 |
| close-in-one-pr | constraint | No new step for a person | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| close-in-one-pr | constraint | Recorded approvals keep their state | `npx vitest run tests/close-in-one-pr/self.test.ts`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"`, `npx vitest run tests/self.test.ts` | passed |  | regression | regression |
| close-in-one-pr | constraint | Records on the default branch only grow | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The rules for the agent stay | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed |  | regression | regression |
| close-in-one-pr | constraint | A new capability is bound as today | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"`, `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The pull request holds no ledger line | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"` | passed | yes | new | run 1 |
| close-in-one-pr | constraint | The code of a pull request never runs with write access | `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"`, `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"`, `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"` | passed | yes | new | run 1 |
| close-in-one-pr | constraint | The chain is unchanged | `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"` | passed | yes | new | run 1 |
| close-in-one-pr | assumption | A replaced section binds nothing |  |  |  |  |  |
| close-in-one-pr | assumption | The default branch is the local origin/HEAD, not fetched |  |  |  |  |  |
| close-in-one-pr | assumption | Only the last ledger line is taken back |  |  |  |  |  |
| close-in-one-pr | assumption | The verify run archive made stays with the change |  |  |  |  |  |
| close-in-one-pr | assumption | An old approval's base is found in git history |  |  |  |  |  |
| close-in-one-pr | criterion | The instructions say the closing pull request archives | The loop contract, README and CLAUDE.md | removed | yes |  |  |
| close-in-one-pr | scenario | The loop contract | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions loop says the closing pull request ends with its archive"` | removed | yes |  |  |
| close-in-one-pr | scenario | README and CLAUDE.md | `npx vitest run tests/close-in-one-pr/docs.test.ts -t "README and CLAUDE.md say the closing pull request"` | removed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 931 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"` | passed | 0 | 774 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"` | passed | 0 | 782 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"` | passed | 0 | 678 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes\|an edit of a canonical file outside the archive"` | passed | 0 | 1431 ms | 2 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"` | passed | 0 | 736 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"` | passed | 0 | 1035 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"` | passed | 0 | 976 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"` | passed | 0 | 894 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"` | passed | 0 | 1067 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived\|--undo with --fresh is wrong usage"` | passed | 0 | 1016 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"` | passed | 0 | 1040 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back\|outside git nothing is taken back"` | passed | 0 | 953 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"` | passed | 0 | 1492 ms | 1 |
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"` | passed | 0 | 1160 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses a check that is no test selection"` | passed | 0 | 1000 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue does not wait for the acceptance"` | passed | 0 | 1157 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses an acceptance reason that is no waiting"` | passed | 0 | 1225 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses what archive refuses"` | passed | 0 | 1303 ms | 1 |
| `npx vitest run tests/archive-after-merge/docs.test.ts -t "the closing pull request queues the archive"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/archive-after-merge/guard.test.ts -t "a queued archive the owner did not approve fails"` | passed | 0 | 916 ms | 1 |
| `npx vitest run tests/archive-after-merge/guard.test.ts -t "a covered queued archive passes"` | passed | 0 | 1039 ms | 1 |
| `npx vitest run tests/archive-after-merge/merge.test.ts -t "two queued branches merge without a conflict"` | passed | 0 | 1555 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"` | passed | 0 | 3165 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"` | passed | 0 | 3253 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change waits for its acceptance without failing"` | passed | 0 | 2656 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "after a fix answer the fix queues and is archived once accepted"` | passed | 0 | 2920 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"` | passed | 0 | 2084 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queuing commit that is no merge commit fails closed"` | passed | 0 | 1289 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change without a queuing commit fails closed"` | passed | 0 | 2108 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "an archive the guard fails is not pushed"` | passed | 0 | 1800 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"` | passed | 0 | 2129 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "a re-queue after a refusal changes the queue record"` | passed | 0 | 1241 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal is recorded and the other archives are pushed"` | passed | 0 | 3218 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal already recorded pushes nothing"` | passed | 0 | 3545 ms | 1 |
| `npx vitest run tests/close-in-one-pr/self.test.ts` | passed | 0 | 832 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"` | passed | 0 | 1139 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 1542 ms | 3 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed | 0 | 2178 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed | 0 | 976 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 672 ms | 1 |

## Dropped checks

None.

## Failures

None.
