# Fidelity: guard-base-ledger

Verified: run 2 at 2026-12-16T21:41:10.413Z, 36 of 36 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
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
| guard-coverage | criterion | An archive's ledger line is worked out again | One fact altered at a time, Several archives in one pull request, What the guard cannot know, Archives as they are made, A correction with decisions | passed | yes |  |  |
| guard-coverage | scenario | One fact altered at a time | `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"` | passed |  | regression | regression |
| guard-coverage | scenario | Several archives in one pull request | `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed |  | regression | regression |
| guard-coverage | scenario | What the guard cannot know | `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed |  | regression | regression |
| guard-coverage | scenario | Archives as they are made | `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed |  | regression | regression |
| guard-coverage | scenario | A correction with decisions | `npx vitest run tests/guard/archive-line.test.ts -t "a correction with decisions is worked out with the base ledger"` | passed | yes | new | run 1 |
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
| guard-coverage | constraint | A stranger's code is read, never run | The guard's job runs nothing from the pull request | passed |  |  |  |
| guard-coverage | constraint | Honest work passes as before | An archive's ledger line is worked out again, `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed |  | regression | regression |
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
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: guard-coverage#R5 "An archive's ledger line is worked out again"

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed | 0 | 828 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed | 0 | 1654 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed | 0 | 622 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed | 0 | 1084 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed | 0 | 780 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed | 0 | 754 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed | 0 | 744 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed | 0 | 717 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"` | passed | 0 | 1371 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed | 0 | 950 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed | 0 | 982 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed | 0 | 1840 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a correction with decisions is worked out with the base ledger"` | passed | 0 | 847 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed | 0 | 1071 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed | 0 | 891 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed | 0 | 630 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed | 0 | 619 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"` | passed | 0 | 620 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"` | passed | 0 | 1110 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"` | passed | 0 | 753 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed | 0 | 19546 ms | 117 |
| `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed | 0 | 4350 ms | 309 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 739 ms | 1 |

## Dropped checks

None.

## Failures

None.
