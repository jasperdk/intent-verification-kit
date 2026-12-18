# Fidelity: guard-line-facts

Verified: run 3 at 2026-12-18T08:33:00.989Z, 67 of 67 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| approved-archive | outcome | What is archived is what was approved | An archived change is covered by its approval | passed |  |  |  |
| approved-archive | outcome | An acceptance that was asked for is there | An asked acceptance is in the archive | passed |  |  |  |
| approved-archive | outcome | The canonical intent is what the approved intent gives | The canonical files are what the archives give | passed |  |  |  |
| approved-archive | outcome | A link is compared by its content | A protected link is compared by its content | passed |  |  |  |
| approved-archive | outcome | What the archive command refuses, the guard fails | An archive the archive command refuses is a finding | passed | yes |  |  |
| approved-archive | criterion | An archived change is covered by its approval | The approved content was changed and the approval put back, A change that was never approved, A change of the earlier workflow, Approved again in the same pull request | passed |  |  |  |
| approved-archive | scenario | The approved content was changed and the approval put back | `npx vitest run tests/guard/approved-archive.test.ts -t "approval put back"` | passed |  | regression | regression |
| approved-archive | scenario | A change that was never approved | `npx vitest run tests/guard/approved-archive.test.ts -t "never approved"` | passed |  | regression | regression |
| approved-archive | scenario | A change of the earlier workflow | `npx vitest run tests/guard/approved-archive.test.ts -t "earlier workflow whose"` | passed |  | regression | regression |
| approved-archive | scenario | Approved again in the same pull request | `npx vitest run tests/guard/approved-archive.test.ts -t "approved again"` | passed |  | regression | regression |
| approved-archive | criterion | An asked acceptance is in the archive | An acceptance that was never given, The question is avoided, Accepted in the same pull request | passed |  |  |  |
| approved-archive | scenario | An acceptance that was never given | `npx vitest run tests/guard/approved-archive.test.ts -t "never accepted"` | passed |  | regression | regression |
| approved-archive | scenario | The question is avoided | `npx vitest run tests/guard/approved-archive.test.ts -t "question is avoided"` | passed |  | regression | regression |
| approved-archive | scenario | Accepted in the same pull request | `npx vitest run tests/guard/approved-archive.test.ts -t "accepted in the same"` | passed |  | regression | regression |
| approved-archive | criterion | The canonical files are what the archives give | A canonical file edited after the archive, A capability the archive does not touch, A canonical file made a link, One of several archives | passed |  |  |  |
| approved-archive | scenario | A canonical file edited after the archive | `npx vitest run tests/guard/approved-archive.test.ts -t "edited after the archive"` | passed |  | regression | regression |
| approved-archive | scenario | A capability the archive does not touch | `npx vitest run tests/guard/approved-archive.test.ts -t "does not touch"` | passed |  | regression | regression |
| approved-archive | scenario | A canonical file made a link | `npx vitest run tests/guard/approved-archive.test.ts -t "made a link"` | passed |  | regression | regression |
| approved-archive | scenario | One of several archives | `npx vitest run tests/guard/approved-archive.test.ts -t "one of several"` | passed |  | regression | regression |
| approved-archive | criterion | A protected link is compared by its content | The target of a link is edited, What a link leads to is not in the project | passed |  |  |  |
| approved-archive | scenario | The target of a link is edited | `npx vitest run tests/guard/linked-files.test.ts -t "target edited"` | passed |  | regression | regression |
| approved-archive | scenario | What a link leads to is not in the project | `npx vitest run tests/guard/linked-files.test.ts -t "not in the project"` | passed |  | regression | regression |
| approved-archive | criterion | What cannot be judged is a finding | An archived change that cannot be read | passed |  |  |  |
| approved-archive | scenario | An archived change that cannot be read | `npx vitest run tests/guard/approved-archive.test.ts -t "cannot be judged"` | passed |  | regression | regression |
| approved-archive | criterion | An archive the archive command refuses is a finding | A refusal that is no gate, What only the agent's machine knows, A queued change that waits for the acceptance, The guard page | passed | yes |  |  |
| approved-archive | scenario | A refusal that is no gate | `npx vitest run tests/guard/archive-refusals.test.ts -t "a refusal of archive that is no gate is a finding"` | passed | yes | new | run 1 |
| approved-archive | scenario | What only the agent's machine knows | `npx vitest run tests/guard/archive-refusals.test.ts -t "refusals of the agent's machine are left alone"` | passed | yes | baseline | baseline |
| approved-archive | scenario | A queued change that waits for the acceptance | `npx vitest run tests/guard/archive-refusals.test.ts -t "a queued change that waits for the acceptance passes"` | passed | yes | baseline | baseline |
| approved-archive | scenario | The guard page | `npx vitest run tests/guard/docs.test.ts -t "guard-line-facts"` | passed | yes | new | run 1 |
| approved-archive | constraint | Approved work passes as before | An archive the archive command refuses is a finding, `npx vitest run tests/guard/approved-archive.test.ts -t "passes as before"` | passed |  | regression | regression |
| approved-archive | constraint | Doubt is a finding | What cannot be judged is a finding, An archive the archive command refuses is a finding | passed |  |  |  |
| approved-archive | assumption | The canonical spec and the stored risk are compared too |  |  |  |  |  |
| approved-archive | assumption | The base branch decides the policy |  |  |  |  |  |
| approved-archive | assumption | A link out of the project is compared by where it points |  |  |  |  |  |
| guard-coverage | outcome | A pull request from a fork is judged | The installed workflow lets the guard judge a fork, The documentation says what is new | passed |  |  |  |
| guard-coverage | outcome | Dropping an approved change is a visible decision | Dropping an approved change is a finding the label covers, The documentation says what is new | passed |  |  |  |
| guard-coverage | outcome | No protected path has a double | A double of a protected path is a finding | passed |  |  |  |
| guard-coverage | outcome | The ledger line matches the archive | An archive's ledger line is worked out again | passed | yes |  |  |
| guard-coverage | outcome | An archived loop record is complete | The loop record is compared when its change is archived | passed |  |  |  |
| guard-coverage | outcome | A package address hides no command | A package address is read as the CLI | passed |  |  |  |
| guard-coverage | outcome | A runner's wording hides no command | The runner's options and text are read | passed |  |  |  |
| guard-coverage | outcome | A renamed program is read by its place | The word after a renamed program is the command | passed |  |  |  |
| guard-coverage | outcome | A bare folder is an address | A bare dot is a path | passed |  |  |  |
| guard-coverage | outcome | The guard's git starts nothing else | No filter of the machine runs on the head | passed |  |  |  |
| guard-coverage | outcome | A runner's line is read to its end | The hook reads a runner's line to its end | passed |  |  |  |
| guard-coverage | outcome | A queued archive is judged with the base ledger | A queued archive is judged with the base ledger | passed | yes |  |  |
| guard-coverage | criterion | The installed workflow lets the guard judge a fork | The pull request of a fork is asked for, This repository has the same workflow, A commit from a fork breaks a rule, A project with the workflow from before | passed |  |  |  |
| guard-coverage | scenario | The pull request of a fork is asked for | `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed |  | regression | regression |
| guard-coverage | scenario | This repository has the same workflow | `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed |  | regression | regression |
| guard-coverage | scenario | A commit from a fork breaks a rule | `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed |  | regression | regression |
| guard-coverage | scenario | A project with the workflow from before | `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed |  | regression | regression |
| guard-coverage | criterion | The guard's job runs nothing from the pull request | The steps of the job, A pull request that brings its own programs | passed |  |  |  |
| guard-coverage | scenario | The steps of the job | `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed |  | regression | regression |
| guard-coverage | scenario | A pull request that brings its own programs | `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed |  | regression | regression |
| guard-coverage | criterion | Dropping an approved change is a finding the label covers | The whole change, and only its main file, An approval that is no longer current, Dropped under another name, Deletions that are free | passed |  |  |  |
| guard-coverage | scenario | The whole change, and only its main file | `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed |  | regression | regression |
| guard-coverage | scenario | An approval that is no longer current | `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed |  | regression | regression |
| guard-coverage | scenario | Dropped under another name | `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed |  | regression | regression |
| guard-coverage | scenario | Deletions that are free | `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed |  | regression | regression |
| guard-coverage | criterion | A double of a protected path is a finding | Doubles in each protected place, The same letters, stored another way, A zone that holds no file yet, Names that are no double | passed |  |  |  |
| guard-coverage | scenario | Doubles in each protected place | `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed |  | regression | regression |
| guard-coverage | scenario | The same letters, stored another way | `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed |  | regression | regression |
| guard-coverage | scenario | A zone that holds no file yet | `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed |  | regression | regression |
| guard-coverage | scenario | Names that are no double | `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed |  | regression | regression |
| guard-coverage | criterion | An archive's ledger line is worked out again | One fact altered at a time, Several archives in one pull request, What the guard cannot know, Archives as they are made, A correction with decisions, A correction of an archive in the same pull request, Facts that cannot be worked out, The base ledger | passed | yes |  |  |
| guard-coverage | scenario | One fact altered at a time | `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"`, `npx vitest run tests/guard/archive-line.test.ts -t "a fact taken out of a correction is named with both values"` | passed | yes | baseline | baseline |
| guard-coverage | scenario | Several archives in one pull request | `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed |  | regression | regression |
| guard-coverage | scenario | What the guard cannot know | `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed |  | regression | regression |
| guard-coverage | scenario | Archives as they are made | `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed |  | regression | regression |
| guard-coverage | scenario | A correction with decisions | `npx vitest run tests/guard/archive-line.test.ts -t "a correction with decisions is worked out with the base ledger"` | passed |  | regression | regression |
| guard-coverage | scenario | A correction of an archive in the same pull request | `npx vitest run tests/guard/archive-line.test.ts -t "a correction of an archive in the same pull request is worked out"` | passed | yes | new | run 1 |
| guard-coverage | scenario | Facts that cannot be worked out | `npx vitest run tests/guard/archive-line.test.ts -t "a line that cannot be worked out is a finding either way"` | passed | yes | new | run 1 |
| guard-coverage | scenario | The base ledger | `npx vitest run tests/guard/archive-line.test.ts -t "a missing base ledger is empty and an unreadable one is a finding"` | passed | yes | baseline | baseline |
| guard-coverage | criterion | The loop record is compared when its change is archived | An event gone, altered, or the whole record, A record that only grew | passed |  |  |  |
| guard-coverage | scenario | An event gone, altered, or the whole record | `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed |  | regression | regression |
| guard-coverage | scenario | A record that only grew | `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed |  | regression | regression |
| guard-coverage | criterion | A package address is read as the CLI | Every kind of address, Addresses that are used for something else | passed |  |  |  |
| guard-coverage | scenario | Every kind of address | `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed |  | regression | regression |
| guard-coverage | scenario | Addresses that are used for something else | `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed |  | regression | regression |
| guard-coverage | criterion | The runner's options and text are read | Options in every place, The command as text, Text that is no command | passed |  |  |  |
| guard-coverage | scenario | Options in every place | `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed |  | regression | regression |
| guard-coverage | scenario | The command as text | `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed |  | regression | regression |
| guard-coverage | scenario | Text that is no command | `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed |  | regression | regression |
| guard-coverage | criterion | The documentation says what is new | The pages | passed |  |  |  |
| guard-coverage | scenario | The pages | `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed |  | regression | regression |
| guard-coverage | criterion | The word after a renamed program is the command | A program under another name | passed |  |  |  |
| guard-coverage | scenario | A program under another name | `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"` | passed |  | regression | regression |
| guard-coverage | criterion | A bare dot is a path | The current and the parent folder | passed |  |  |  |
| guard-coverage | scenario | The current and the parent folder | `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"` | passed |  | regression | regression |
| guard-coverage | criterion | No filter of the machine runs on the head | A filter in the user's configuration | passed |  |  |  |
| guard-coverage | scenario | A filter in the user's configuration | `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"` | passed |  | regression | regression |
| guard-coverage | criterion | The hook reads a runner's line to its end | A separator before the command, A program named like a runner's word, What was refused stays refused | passed |  |  |  |
| guard-coverage | scenario | A separator before the command | `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"` | passed |  | regression | regression |
| guard-coverage | scenario | A program named like a runner's word | `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"` | passed |  | regression | regression |
| guard-coverage | scenario | What was refused stays refused | `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"` | passed |  | regression | regression |
| guard-coverage | criterion | A queued archive is judged with the base ledger | A queued correction | passed | yes |  |  |
| guard-coverage | scenario | A queued correction | `npx vitest run tests/guard/archive-line.test.ts -t "a queued correction is judged with the base ledger"` | passed | yes | baseline | baseline |
| guard-coverage | constraint | A stranger's code is read, never run | The guard's job runs nothing from the pull request | passed |  |  |  |
| guard-coverage | constraint | Honest work passes as before | An archive's ledger line is worked out again, A queued archive is judged with the base ledger, `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed |  | regression | regression |
| guard-coverage | constraint | Nothing gets weaker | The documentation says what is new, `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed |  | regression | regression |
| guard-coverage | assumption | Holding an approval means having one on record |  |  |  |  |  |
| guard-coverage | assumption | Two names are the same when they fold to the same |  |  |  |  |  |
| guard-coverage | assumption | The double rule is tested on lists of names |  |  |  |  |  |
| guard-coverage | assumption | An unknown key in a ledger line is no finding |  |  |  |  |  |
| guard-coverage | assumption | A path counts as an address |  |  |  |  |  |
| guard-coverage | assumption | A real fork is tried after the repository is public |  |  |  |  |  |
| guard-coverage | assumption | The base is where the branch started |  |  |  |  |  |
| guard-coverage | assumption | The workflow keeps the trigger it has |  |  |  |  |  |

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

- Revises criterion: guard-coverage#R5 "An archive's ledger line is worked out again"

## Baselines

- approved-archive / scenario / What only the agent's machine knows: these archives passed before and must go on passing
- approved-archive / scenario / A queued change that waits for the acceptance: such a queued change passed before and must go on passing
- guard-coverage / scenario / One fact altered at a time: a fact taken out of a correction's line is found since `guard-base-ledger`, when the corrected change is on the base branch; the second check keeps it so
- guard-coverage / scenario / The base ledger: the guard behaves so since `guard-base-ledger`; the check keeps it so
- guard-coverage / scenario / A queued correction: passes today, as the queued bench works out no line and asks no refusal beyond the gates; the check keeps it passing once it does

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/approved-archive.test.ts -t "approval put back"` | passed | 0 | 1625 ms | 3 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "never approved"` | passed | 0 | 1030 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "earlier workflow whose"` | passed | 0 | 857 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "approved again"` | passed | 0 | 1027 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "never accepted"` | passed | 0 | 1125 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "question is avoided"` | passed | 0 | 1465 ms | 3 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "accepted in the same"` | passed | 0 | 1049 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "edited after the archive"` | passed | 0 | 1713 ms | 4 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "does not touch"` | passed | 0 | 1072 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "made a link"` | passed | 0 | 978 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "one of several"` | passed | 0 | 1249 ms | 1 |
| `npx vitest run tests/guard/linked-files.test.ts -t "target edited"` | passed | 0 | 842 ms | 10 |
| `npx vitest run tests/guard/linked-files.test.ts -t "not in the project"` | passed | 0 | 851 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "cannot be judged"` | passed | 0 | 1368 ms | 3 |
| `npx vitest run tests/guard/archive-refusals.test.ts -t "a refusal of archive that is no gate is a finding"` | passed | 0 | 2621 ms | 1 |
| `npx vitest run tests/guard/archive-refusals.test.ts -t "refusals of the agent's machine are left alone"` | passed | 0 | 1253 ms | 1 |
| `npx vitest run tests/guard/archive-refusals.test.ts -t "a queued change that waits for the acceptance passes"` | passed | 0 | 1146 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "guard-line-facts"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts -t "passes as before"` | passed | 0 | 6348 ms | 8 |
| `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed | 0 | 762 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed | 0 | 1920 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed | 0 | 813 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed | 0 | 802 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed | 0 | 1209 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed | 0 | 800 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed | 0 | 790 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed | 0 | 842 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed | 0 | 1041 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed | 0 | 873 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed | 0 | 776 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed | 0 | 890 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed | 0 | 767 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"` | passed | 0 | 2642 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a fact taken out of a correction is named with both values"` | passed | 0 | 2066 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed | 0 | 1591 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed | 0 | 1056 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed | 0 | 7759 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a correction with decisions is worked out with the base ledger"` | passed | 0 | 1250 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a correction of an archive in the same pull request is worked out"` | passed | 0 | 1680 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a line that cannot be worked out is a finding either way"` | passed | 0 | 1616 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a missing base ledger is empty and an unreadable one is a finding"` | passed | 0 | 1388 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed | 0 | 1745 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed | 0 | 1589 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed | 0 | 686 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"` | passed | 0 | 1356 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"` | passed | 0 | 695 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a queued correction is judged with the base ledger"` | passed | 0 | 1282 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed | 0 | 41761 ms | 117 |
| `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed | 0 | 5015 ms | 309 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1048 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1468 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1132 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 957 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1301 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 859 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2138 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 781 ms | 1 |

## Dropped checks

None.

## Failures

None.
