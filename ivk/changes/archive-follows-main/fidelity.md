# Fidelity: archive-follows-main

Verified: run 3 at 2026-12-22T07:33:02.920Z, 94 of 94 checks passed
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
| close-in-one-pr | outcome | A refused archive is reported, not lost | A refused archive stays queued with its reason | passed |  |  |  |
| close-in-one-pr | outcome | The job checks the whole project after each archive | The job checks each archive commit as a whole | passed |  |  |  |
| close-in-one-pr | outcome | No archive turns the default branch red | Only sound archive commits are pushed | passed |  |  |  |
| close-in-one-pr | outcome | The refusal says who acts | A refused check names the test and the implementer's step | passed |  |  |  |
| close-in-one-pr | outcome | An archive waits only for a correction that can come first | An archive goes ahead past a moved named item, An archive waits for any other error it causes | passed |  |  |  |
| close-in-one-pr | outcome | The guard warns in the queuing pull request | The guard reports a draft the queued archive would break | passed |  |  |  |
| close-in-one-pr | outcome | A tool that does not build leaves the change queued | The job's own failure at push time is no refusal | passed |  |  |  |
| close-in-one-pr | outcome | An interrupted job leaves nothing half-done | A signal leaves nothing half-done | passed |  |  |  |
| close-in-one-pr | outcome | A run follows a moving default branch | A run that finds the branch moved archives on the new tip | passed | yes |  |  |
| close-in-one-pr | outcome | Following is bounded and the run says when it gives up | A run gives up after three follows and says so | passed | yes |  |  |
| close-in-one-pr | outcome | A stopped run names what failed | A failed run lists at least one cause | passed | yes |  |  |
| close-in-one-pr | outcome | Changes queued longest are archived first | The order of the queue survives follows and runs | passed | yes |  |  |
| close-in-one-pr | outcome | The documentation says how a run follows the default branch | The CI page describes following | passed | yes |  |  |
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
| close-in-one-pr | criterion | A refused archive stays queued with its reason | Main moved a named item, Re-queued after a squash landing, One refused, one archived, The same refusal again, A refused change whose loop is blocked | passed |  |  |  |
| close-in-one-pr | scenario | Main moved a named item | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Re-queued after a squash landing | `npx vitest run tests/archive-after-merge/queue.test.ts -t "a re-queue after a refusal changes the queue record"` | passed |  | regression | regression |
| close-in-one-pr | scenario | One refused, one archived | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal is recorded and the other archives are pushed"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The same refusal again | `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal already recorded pushes nothing"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A refused change whose loop is blocked | `npx vitest run tests/commands/loop.test.ts -t "a refused change with a block standing stops as blocked"` | passed |  | regression | regression |
| close-in-one-pr | criterion | The job checks each archive commit as a whole | A test reads what the archive made canonical, The reports come from a job without the credential | passed |  |  |  |
| close-in-one-pr | scenario | A test reads what the archive made canonical | `npx vitest run tests/archive/job.test.ts -t "a canonical check that fails after the archive is found"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The reports come from a job without the credential | `npx vitest run tests/archive/workflow.test.ts -t "the archive commits are tested without the credential"` | passed |  | regression | regression |
| close-in-one-pr | criterion | Only sound archive commits are pushed | The breaking archive is left out, the others go, The default branch is already red | passed |  |  |  |
| close-in-one-pr | scenario | The breaking archive is left out, the others go | `npx vitest run tests/archive/job.test.ts -t "a breaking archive is left out and the later ones are archived again"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The default branch is already red | `npx vitest run tests/archive/job.test.ts -t "a red default branch refuses no change"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A refused check names the test and the implementer's step | Status after a failing check | passed |  |  |  |
| close-in-one-pr | scenario | Status after a failing check | `npx vitest run tests/archive/job.test.ts -t "a failing check is refused with the implementer's step"` | passed |  | regression | regression |
| close-in-one-pr | criterion | An archive goes ahead past a moved named item | The archive removes an outcome a draft modifies, Both add the same name, A name that was gone before the draft | passed |  |  |  |
| close-in-one-pr | scenario | The archive removes an outcome a draft modifies | `npx vitest run tests/archive/job.test.ts -t "an archive that moves a draft's named item goes ahead"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Both add the same name | `npx vitest run tests/commands/validate.test.ts -t "an item an archive added after the draft is a warning"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A name that was gone before the draft | `npx vitest run tests/commands/validate.test.ts -t "an item moved before the draft was created stays an error"` | passed |  | regression | regression |
| close-in-one-pr | criterion | An archive waits for any other error it causes | Waiting, then archived after the draft is corrected, Both statuses say it | passed |  |  |  |
| close-in-one-pr | scenario | Waiting, then archived after the draft is corrected | `npx vitest run tests/archive/job.test.ts -t "an archive waits for the draft it breaks"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Both statuses say it | `npx vitest run tests/commands/status.test.ts -t "both changes say who corrects the draft"` | passed |  | regression | regression |
| close-in-one-pr | criterion | The guard reports a draft the queued archive would break | Queued, breaking a draft, Queued, breaking nothing | passed |  |  |  |
| close-in-one-pr | scenario | Queued, breaking a draft | `npx vitest run tests/guard/queued-validate.test.ts -t "a queued archive that breaks a draft is a notice"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Queued, breaking nothing | `npx vitest run tests/guard/queued-validate.test.ts -t "a queued archive that breaks nothing gives no notice"` | passed |  | regression | regression |
| close-in-one-pr | criterion | The job's own failure at push time is no refusal | The tool does not build at push time, A check that does not run to a result, A check the archive commit stops, The next run archives it | passed |  |  |  |
| close-in-one-pr | scenario | The tool does not build at push time | `npx vitest run tests/archive/job.test.ts -t "a tool that does not build at push time leaves the change queued"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A check that does not run to a result | `npx vitest run tests/archive/job.test.ts -t "a push-time check that does not run leaves the change queued"` | passed |  | regression | regression |
| close-in-one-pr | scenario | A check the archive commit stops | `npx vitest run tests/archive/job.test.ts -t "a push-time check the archive commit stops is a refusal"` | passed |  | regression | regression |
| close-in-one-pr | scenario | The next run archives it | `npx vitest run tests/archive/job.test.ts -t "a change kept queued for a failed build is archived by the next run"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A signal leaves nothing half-done | Interrupted while it checks an archive commit, Interrupted while it writes its records | passed |  |  |  |
| close-in-one-pr | scenario | Interrupted while it checks an archive commit | `npx vitest run tests/archive/job.test.ts -t "an interrupted job removes its worktree and pushes nothing"` | passed |  | regression | regression |
| close-in-one-pr | scenario | Interrupted while it writes its records | `npx vitest run tests/archive/job.test.ts -t "an interrupted job leaves no partial record"` | passed |  | regression | regression |
| close-in-one-pr | criterion | A run that finds the branch moved archives on the new tip | Main moves once while the job runs, Main moves in the last moment, A run starts on the current tip, A tree equal to a tested one is tested again | passed | yes |  |  |
| close-in-one-pr | scenario | Main moves once while the job runs | `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run follows a default branch that moved before the push"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Main moves in the last moment | `npx vitest run tests/archive-after-merge/follow.test.ts -t "a push rejected as not a fast-forward is followed as a move"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | A run starts on the current tip | `npx vitest run tests/archive/workflow.test.ts -t "each attempt starts on the default branch's tip at that moment"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | A tree equal to a tested one is tested again | `npx vitest run tests/archive-after-merge/follow.test.ts -t "a follow reuses no verdict of another commit"` | passed | yes | new | run 1 |
| close-in-one-pr | criterion | A run gives up after three follows and says so | Main moves four times | passed | yes |  |  |
| close-in-one-pr | scenario | Main moves four times | `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run gives up after three follows and names the tips and the queue"` | passed | yes | new | run 1 |
| close-in-one-pr | criterion | A failed run lists at least one cause | An unsound default branch with no named failure, Every exit path names a cause | passed | yes |  |  |
| close-in-one-pr | scenario | An unsound default branch with no named failure | `npx vitest run tests/archive-after-merge/follow.test.ts -t "a failed run never lists an empty cause"` | passed | yes | new | run 1 |
| close-in-one-pr | scenario | Every exit path names a cause | `npx vitest run tests/archive/workflow.test.ts -t "every failed run of the archive job names a cause"` | passed | yes | new | run 1 |
| close-in-one-pr | criterion | The order of the queue survives follows and runs | A change queued while the job follows | passed | yes |  |  |
| close-in-one-pr | scenario | A change queued while the job follows | `npx vitest run tests/archive-after-merge/follow.test.ts -t "changes queued longest are archived first across follows and runs"` | passed | yes | new | run 1 |
| close-in-one-pr | criterion | The CI page describes following | The pages say it | passed | yes |  |  |
| close-in-one-pr | scenario | The pages say it | `npx vitest run tests/archive-after-merge/docs.test.ts -t "the CI page and the README say how the archive job follows a moving default branch"` | passed | yes | new | run 1 |
| close-in-one-pr | constraint | No new step for a person | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed |  | regression | regression |
| close-in-one-pr | constraint | Recorded approvals keep their state | `npx vitest run tests/close-in-one-pr/self.test.ts`, `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"`, `npx vitest run tests/self.test.ts` | passed |  | regression | regression |
| close-in-one-pr | constraint | Records on the default branch only grow | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The rules for the agent stay | `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed |  | regression | regression |
| close-in-one-pr | constraint | A new capability is bound as today | `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"`, `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The pull request holds no ledger line | `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The code of a pull request never runs with write access | `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"`, `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"`, `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The chain is unchanged | `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"` | passed |  | regression | regression |
| close-in-one-pr | constraint | Only the owner changes the job | `npx vitest run tests/guard/archive-job.test.ts -t "a pull request that changes the job fails the guard"` | passed |  | regression | regression |
| close-in-one-pr | constraint | The job tests as CI does | `npx vitest run tests/archive/workflow.test.ts -t "every test-running job of the archive workflow tests as CI does"`, `npx vitest run tests/archive/workflow.test.ts -t "a test condition on only one side of the comparison fails it"`, `npx vitest run tests/archive/workflow.test.ts -t "a job the rule does not place as test-running or named fails the comparison"` | passed |  | regression | regression |
| close-in-one-pr | constraint | A followed push keeps the default branch green | `npx vitest run tests/archive-after-merge/follow.test.ts -t "a followed push pushes only commits with a sound verdict of their own"` | passed | yes | new | run 1 |
| close-in-one-pr | constraint | A newer run loses no work | `npx vitest run tests/archive/workflow.test.ts -t "a newer run cancels no run under way and a replaced run loses no change"`, `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run after one that followed and pushed archives no change twice"` | passed | yes | new | run 1 |
| close-in-one-pr | constraint | A follow keeps write access away from merged code | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | yes | new | run 1 |
| close-in-one-pr | constraint | The job's edits come as a patch for the owner | `npx vitest run tests/archive/workflow.test.ts -t "the guard still fails a pull request that changes the archive job"` | passed | yes | new | run 1 |
| close-in-one-pr | assumption | A replaced section binds nothing |  |  |  |  |  |
| close-in-one-pr | assumption | The default branch is the local origin/HEAD, not fetched |  |  |  |  |  |
| close-in-one-pr | assumption | Only the last ledger line is taken back |  |  |  |  |  |
| close-in-one-pr | assumption | The verify run archive made stays with the change |  |  |  |  |  |
| close-in-one-pr | assumption | An old approval's base is found in git history |  |  |  |  |  |
| close-in-one-pr | assumption | The archive commits are tested after they are made |  |  |  |  |  |
| close-in-one-pr | assumption | Every other error can be corrected on both sides |  |  |  |  |  |
| close-in-one-pr | assumption | What happened on 17 December 2026 |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| Follows are fixed stages of one run | project | added | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | red |
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"` | passed | 0 | 975 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"` | passed | 0 | 985 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"` | passed | 0 | 696 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"` | passed | 0 | 959 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"` | passed | 0 | 835 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"` | passed | 0 | 852 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"` | passed | 0 | 787 ms | 1 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes\|an edit of a canonical file outside the archive"` | passed | 0 | 2766 ms | 2 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"` | passed | 0 | 804 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"` | passed | 0 | 1830 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"` | passed | 0 | 1805 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"` | passed | 0 | 1617 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"` | passed | 0 | 2464 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived\|--undo with --fresh is wrong usage"` | passed | 0 | 1495 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"` | passed | 0 | 1890 ms | 1 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back\|outside git nothing is taken back"` | passed | 0 | 1710 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"` | passed | 0 | 3537 ms | 1 |
| `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"` | passed | 0 | 629 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue writes only the queue record"` | passed | 0 | 1404 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses a check that is no test selection"` | passed | 0 | 1233 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue does not wait for the acceptance"` | passed | 0 | 1941 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses an acceptance reason that is no waiting"` | passed | 0 | 1686 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "queue refuses what archive refuses"` | passed | 0 | 1823 ms | 1 |
| `npx vitest run tests/archive-after-merge/docs.test.ts -t "the closing pull request queues the archive"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/archive-after-merge/guard.test.ts -t "a queued archive the owner did not approve fails"` | passed | 0 | 956 ms | 1 |
| `npx vitest run tests/archive-after-merge/guard.test.ts -t "a covered queued archive passes"` | passed | 0 | 1370 ms | 1 |
| `npx vitest run tests/archive-after-merge/merge.test.ts -t "two queued branches merge without a conflict"` | passed | 0 | 2857 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "queued changes are archived in merge order"` | passed | 0 | 7096 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a coalesced run pins the tool per queued change"` | passed | 0 | 7918 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change waits for its acceptance without failing"` | passed | 0 | 6762 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "after a fix answer the fix queues and is archived once accepted"` | passed | 0 | 6231 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a check the reports do not answer is refused, never run"` | passed | 0 | 2666 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queuing commit that is no merge commit fails closed"` | passed | 0 | 1947 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a queued change without a queuing commit fails closed"` | passed | 0 | 4055 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "an archive the guard fails is not pushed"` | passed | 0 | 2821 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refused queued archive stays queued and status names why"` | passed | 0 | 3450 ms | 1 |
| `npx vitest run tests/archive-after-merge/queue.test.ts -t "a re-queue after a refusal changes the queue record"` | passed | 0 | 2144 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal is recorded and the other archives are pushed"` | passed | 0 | 8329 ms | 1 |
| `npx vitest run tests/archive-after-merge/job.test.ts -t "a refusal already recorded pushes nothing"` | passed | 0 | 5571 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts -t "a refused change with a block standing stops as blocked"` | passed | 0 | 1377 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "a canonical check that fails after the archive is found"` | passed | 0 | 5260 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "the archive commits are tested without the credential"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "a breaking archive is left out and the later ones are archived again"` | passed | 0 | 18514 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "a red default branch refuses no change"` | passed | 0 | 2655 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "a failing check is refused with the implementer's step"` | passed | 0 | 5423 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "an archive that moves a draft's named item goes ahead"` | passed | 0 | 5585 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "an item an archive added after the draft is a warning"` | passed | 0 | 969 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "an item moved before the draft was created stays an error"` | passed | 0 | 965 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "an archive waits for the draft it breaks"` | passed | 0 | 7560 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "both changes say who corrects the draft"` | passed | 0 | 921 ms | 1 |
| `npx vitest run tests/guard/queued-validate.test.ts -t "a queued archive that breaks a draft is a notice"` | passed | 0 | 1433 ms | 1 |
| `npx vitest run tests/guard/queued-validate.test.ts -t "a queued archive that breaks nothing gives no notice"` | passed | 0 | 1229 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "a tool that does not build at push time leaves the change queued"` | passed | 0 | 4331 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "a push-time check that does not run leaves the change queued"` | passed | 0 | 8883 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "a push-time check the archive commit stops is a refusal"` | passed | 0 | 8334 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "a change kept queued for a failed build is archived by the next run"` | passed | 0 | 9623 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "an interrupted job removes its worktree and pushes nothing"` | passed | 0 | 8774 ms | 1 |
| `npx vitest run tests/archive/job.test.ts -t "an interrupted job leaves no partial record"` | passed | 0 | 11073 ms | 1 |
| `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run follows a default branch that moved before the push"` | passed | 0 | 14320 ms | 1 |
| `npx vitest run tests/archive-after-merge/follow.test.ts -t "a push rejected as not a fast-forward is followed as a move"` | passed | 0 | 9667 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "each attempt starts on the default branch's tip at that moment"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/archive-after-merge/follow.test.ts -t "a follow reuses no verdict of another commit"` | passed | 0 | 14461 ms | 1 |
| `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run gives up after three follows and names the tips and the queue"` | passed | 0 | 16312 ms | 1 |
| `npx vitest run tests/archive-after-merge/follow.test.ts -t "a failed run never lists an empty cause"` | passed | 0 | 2150 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every failed run of the archive job names a cause"` | passed | 0 | 2666 ms | 1 |
| `npx vitest run tests/archive-after-merge/follow.test.ts -t "changes queued longest are archived first across follows and runs"` | passed | 0 | 40168 ms | 1 |
| `npx vitest run tests/archive-after-merge/docs.test.ts -t "the CI page and the README say how the archive job follows a moving default branch"` | passed | 0 | 781 ms | 1 |
| `npx vitest run tests/close-in-one-pr/self.test.ts` | passed | 0 | 2914 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current\|stays closed when its base is in no history"` | passed | 0 | 760 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 1725 ms | 4 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back\|a canonical file that is as it is on the default branch"` | passed | 0 | 2381 ms | 2 |
| `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"` | passed | 0 | 868 ms | 1 |
| `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/archive-after-merge/workflow.test.ts -t "the job that pushes runs only the tool from before the merge"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/guard/archive-job.test.ts -t "a pull request that changes the job fails the guard"` | passed | 0 | 626 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every test-running job of the archive workflow tests as CI does"` | passed | 0 | 4242 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "a test condition on only one side of the comparison fails it"` | passed | 0 | 11933 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "a job the rule does not place as test-running or named fails the comparison"` | passed | 0 | 4224 ms | 1 |
| `npx vitest run tests/archive-after-merge/follow.test.ts -t "a followed push pushes only commits with a sound verdict of their own"` | passed | 0 | 13525 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "a newer run cancels no run under way and a replaced run loses no change"` | passed | 0 | 7563 ms | 1 |
| `npx vitest run tests/archive-after-merge/follow.test.ts -t "a run after one that followed and pushed archives no change twice"` | passed | 0 | 9266 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "the guard still fails a pull request that changes the archive job"` | passed | 0 | 649 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 852 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1203 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 920 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 2936 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1051 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 1846 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 598 ms | 1 |

## Dropped checks

None.

## Failures

None.
