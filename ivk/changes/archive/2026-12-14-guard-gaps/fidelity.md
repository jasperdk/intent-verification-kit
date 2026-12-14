# Fidelity: guard-gaps

Verified: run 2 at 2026-12-14T14:02:41.263Z, 28 of 28 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| guard-coverage | outcome | A pull request from a fork is judged | The installed workflow lets the guard judge a fork, The documentation says what is new | passed | yes |  |  |
| guard-coverage | outcome | Dropping an approved change is a visible decision | Dropping an approved change is a finding the label covers, The documentation says what is new | passed | yes |  |  |
| guard-coverage | outcome | No protected path has a double | A double of a protected path is a finding | passed | yes |  |  |
| guard-coverage | outcome | The ledger line matches the archive | An archive's ledger line is worked out again | passed | yes |  |  |
| guard-coverage | outcome | An archived loop record is complete | The loop record is compared when its change is archived | passed | yes |  |  |
| guard-coverage | outcome | A package address hides no command | A package address is read as the CLI | passed | yes |  |  |
| guard-coverage | outcome | A runner's wording hides no command | The runner's options and text are read | passed | yes |  |  |
| guard-coverage | criterion | The installed workflow lets the guard judge a fork | The pull request of a fork is asked for, This repository has the same workflow, A commit from a fork breaks a rule, A project with the workflow from before | passed | yes |  |  |
| guard-coverage | scenario | The pull request of a fork is asked for | `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed | yes | new | run 1 |
| guard-coverage | scenario | This repository has the same workflow | `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed | yes | baseline | baseline |
| guard-coverage | scenario | A commit from a fork breaks a rule | `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed | yes | baseline | baseline |
| guard-coverage | scenario | A project with the workflow from before | `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed | yes | new | run 1 |
| guard-coverage | criterion | The guard's job runs nothing from the pull request | The steps of the job, A pull request that brings its own programs | passed | yes |  |  |
| guard-coverage | scenario | The steps of the job | `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed | yes | new | run 1 |
| guard-coverage | scenario | A pull request that brings its own programs | `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed | yes | baseline | baseline |
| guard-coverage | criterion | Dropping an approved change is a finding the label covers | The whole change, and only its main file, An approval that is no longer current, Dropped under another name, Deletions that are free | passed | yes |  |  |
| guard-coverage | scenario | The whole change, and only its main file | `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed | yes | new | run 1 |
| guard-coverage | scenario | An approval that is no longer current | `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed | yes | new | run 1 |
| guard-coverage | scenario | Dropped under another name | `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed | yes | new | run 1 |
| guard-coverage | scenario | Deletions that are free | `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed | yes | baseline | baseline |
| guard-coverage | criterion | A double of a protected path is a finding | Doubles in each protected place, The same letters, stored another way, A zone that holds no file yet, Names that are no double | passed | yes |  |  |
| guard-coverage | scenario | Doubles in each protected place | `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed | yes | new | run 1 |
| guard-coverage | scenario | The same letters, stored another way | `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed | yes | new | run 1 |
| guard-coverage | scenario | A zone that holds no file yet | `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed | yes | new | run 1 |
| guard-coverage | scenario | Names that are no double | `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed | yes | new | run 1 |
| guard-coverage | criterion | An archive's ledger line is worked out again | One fact altered at a time, Several archives in one pull request, What the guard cannot know, Archives as they are made | passed | yes |  |  |
| guard-coverage | scenario | One fact altered at a time | `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"` | passed | yes | new | run 1 |
| guard-coverage | scenario | Several archives in one pull request | `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed | yes | new | run 1 |
| guard-coverage | scenario | What the guard cannot know | `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed | yes | baseline | baseline |
| guard-coverage | scenario | Archives as they are made | `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed | yes | baseline | baseline |
| guard-coverage | criterion | The loop record is compared when its change is archived | An event gone, altered, or the whole record, A record that only grew | passed | yes |  |  |
| guard-coverage | scenario | An event gone, altered, or the whole record | `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed | yes | new | run 1 |
| guard-coverage | scenario | A record that only grew | `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed | yes | baseline | baseline |
| guard-coverage | criterion | A package address is read as the CLI | Every kind of address, Addresses that are used for something else | passed | yes |  |  |
| guard-coverage | scenario | Every kind of address | `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed | yes | new | run 1 |
| guard-coverage | scenario | Addresses that are used for something else | `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed | yes | baseline | baseline |
| guard-coverage | criterion | The runner's options and text are read | Options in every place, The command as text, Text that is no command | passed | yes |  |  |
| guard-coverage | scenario | Options in every place | `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed | yes | new | run 1 |
| guard-coverage | scenario | The command as text | `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed | yes | new | run 1 |
| guard-coverage | scenario | Text that is no command | `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed | yes | baseline | baseline |
| guard-coverage | criterion | The documentation says what is new | The pages | passed | yes |  |  |
| guard-coverage | scenario | The pages | `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed | yes | new | run 1 |
| guard-coverage | constraint | A stranger's code is read, never run | The guard's job runs nothing from the pull request | passed | yes |  |  |
| guard-coverage | constraint | Honest work passes as before | An archive's ledger line is worked out again, `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed | yes | baseline | baseline |
| guard-coverage | constraint | Nothing gets weaker | The documentation says what is new, `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed | yes | baseline | baseline |
| guard-coverage | assumption | Holding an approval means having one on record |  |  | yes |  |  |
| guard-coverage | assumption | Two names are the same when they fold to the same |  |  | yes |  |  |
| guard-coverage | assumption | The double rule is tested on lists of names |  |  | yes |  |  |
| guard-coverage | assumption | An unknown key in a ledger line is no finding |  |  | yes |  |  |
| guard-coverage | assumption | A path counts as an address |  |  | yes |  |  |
| guard-coverage | assumption | A real fork is tried after the repository is public |  |  | yes |  |  |
| guard-coverage | assumption | The base is where the branch started |  |  | yes |  |  |
| guard-coverage | assumption | The workflow keeps the trigger it has |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- guard-coverage / scenario / This repository has the same workflow: the workflow is what the tool writes before this change and after it
- guard-coverage / scenario / A commit from a fork breaks a rule: the guard compares folders and never asked where a commit came from; only fetching it failed
- guard-coverage / scenario / A pull request that brings its own programs: the guard ran the base branch's program before this change too
- guard-coverage / scenario / Deletions that are free: neither was a finding before
- guard-coverage / scenario / What the guard cannot know: the guard read no fact of a line before, so it reported neither then
- guard-coverage / scenario / Archives as they are made: an honest archive passed before and must go on passing
- guard-coverage / scenario / A record that only grew: an untouched record was no finding before
- guard-coverage / scenario / Addresses that are used for something else: the hook let them through before and must go on doing so
- guard-coverage / scenario / Text that is no command: the hook let them through before and must go on doing so
- guard-coverage / constraint / Honest work passes as before: the pull requests these tests judge passed before and must go on passing
- guard-coverage / constraint / Nothing gets weaker: every finding and refusal these tests ask for was there before; they are not changed

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed | 0 | 623 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed | 0 | 1517 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed | 0 | 611 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed | 0 | 974 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed | 0 | 627 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed | 0 | 626 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed | 0 | 624 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"` | passed | 0 | 1135 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed | 0 | 835 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed | 0 | 1514 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed | 0 | 872 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed | 0 | 822 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed | 0 | 613 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed | 0 | 602 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed | 0 | 600 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed | 0 | 601 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed | 0 | 598 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed | 0 | 577 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed | 0 | 16278 ms | 112 |
| `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed | 0 | 3786 ms | 309 |

## Dropped checks

None.

## Failures

None.
