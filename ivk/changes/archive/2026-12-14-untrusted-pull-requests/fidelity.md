# Fidelity: untrusted-pull-requests

Verified: run 9 at 2026-12-14T13:25:17.369Z, 34 of 34 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| untrusted-pull-requests | outcome | Today's rules count | The rules of the base branch's tip apply, The documentation says what binds and what to set | passed | yes |  |  |
| untrusted-pull-requests | outcome | Nothing protected is out of sight | What the guard cannot read is a finding, The documentation says what binds and what to set | passed | yes |  |  |
| untrusted-pull-requests | outcome | Another target means another judgement | A new target branch is judged again, The documentation says what binds and what to set | passed | yes |  |  |
| untrusted-pull-requests | outcome | The prompt hides nothing | Prompts show what text hides | passed | yes |  |  |
| untrusted-pull-requests | outcome | The guard's output is its own | Every line of the guard is the guard's, The documentation says what binds and what to set | passed | yes |  |  |
| untrusted-pull-requests | outcome | A notice says what the label covered | A notice names what the label covered | passed | yes |  |  |
| untrusted-pull-requests | outcome | Weaker defaults are visible | Weaker defaults are findings the label covers, The documentation says what binds and what to set | passed | yes |  |  |
| untrusted-pull-requests | outcome | The hook sees through common disguises | The hook reads the common disguises | passed | yes |  |  |
| untrusted-pull-requests | criterion | The rules of the base branch's tip apply | A branch from before the rules, A change the tip approved, A branch that is only behind, The tip is the less strict one | passed | yes |  |  |
| untrusted-pull-requests | scenario | A branch from before the rules | `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch from before the rules is judged by them"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | A change the tip approved | `npx vitest run tests/untrusted/today-rules.test.ts -t "a change the tip approved cannot be changed from an old start"` | passed | yes | new | run 7 |
| untrusted-pull-requests | scenario | A branch that is only behind | `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch that is only behind passes"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | scenario | The tip is the less strict one | `npx vitest run tests/untrusted/today-rules.test.ts -t "the stricter of the start and the tip counts"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | criterion | What the guard cannot read is a finding | Links out, at every level, Two steps to another intent, The guard workflow as a link, Submodules, A package folder in a zone, Two paths that land on one, Two project folders, and no favourite, Links that stay | passed | yes |  |  |
| untrusted-pull-requests | scenario | Links out, at every level | `npx vitest run tests/untrusted/unseen.test.ts -t "a link out of the project is reported at every level"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Two steps to another intent | `npx vitest run tests/untrusted/unseen.test.ts -t "a link that reads one text in CI and another in a clone is reported"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | The guard workflow as a link | `npx vitest run tests/untrusted/unseen.test.ts -t "the guard workflow may not be a link"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Submodules | `npx vitest run tests/untrusted/unseen.test.ts -t "a submodule in the project folder fails and one in a zone is a changed file"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | A package folder in a zone | `npx vitest run tests/untrusted/unseen.test.ts -t "a committed package file in a zone counts and an installed one does not"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Two paths that land on one | `npx vitest run tests/untrusted/unseen.test.ts -t "two head paths that land on one path in the copy are a finding"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Two project folders, and no favourite | `npx vitest run tests/untrusted/unseen.test.ts -t "two project folders are named without a favourite"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Links that stay | `npx vitest run tests/untrusted/unseen.test.ts -t "links inside the project are judged as before"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | criterion | A new target branch is judged again | The trigger, Judged against the new target, The update in two steps | passed | yes |  |  |
| untrusted-pull-requests | scenario | The trigger | `npx vitest run tests/untrusted/retarget.test.ts -t "the guard workflow runs again on a new target"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Judged against the new target | `npx vitest run tests/untrusted/retarget.test.ts -t "the same commit fails against the default branch"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | scenario | The update in two steps | `npx vitest run tests/untrusted/retarget.test.ts -t "the workflow from before is updated in place and passes the guard"` | passed | yes | new | run 2 |
| untrusted-pull-requests | criterion | Prompts show what text hides | Codes in an intent, Codes in what an acceptance and a verdict show, A comment in a new capability, Text in other scripts and plain text | passed | yes |  |  |
| untrusted-pull-requests | scenario | Codes in an intent | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an intent are shown as marks"` | passed | yes | new | run 7 |
| untrusted-pull-requests | scenario | Codes in what an acceptance and a verdict show | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an acceptance and a verdict are shown as marks"` | passed | yes | new | run 7 |
| untrusted-pull-requests | scenario | A comment in a new capability | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "a comment in a new capability is named"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Text in other scripts and plain text | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "ordinary text is shown as before"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | criterion | Every line of the guard is the guard's | A command with line breaks, and a file name | passed | yes |  |  |
| untrusted-pull-requests | scenario | A command with line breaks, and a file name | `npx vitest run tests/untrusted/guard-output.test.ts -t "text from a pull request stays inside its finding"` | passed | yes | new | run 2 |
| untrusted-pull-requests | criterion | A notice names what the label covered | A labelled pull request, then a push | passed | yes |  |  |
| untrusted-pull-requests | scenario | A labelled pull request, then a push | `npx vitest run tests/untrusted/label-notice.test.ts -t "a notice names the added record and the files changed beside it"` | passed | yes | new | run 2 |
| untrusted-pull-requests | criterion | Weaker defaults are findings the label covers | Lowered and switched off, Raised, or the same | passed | yes |  |  |
| untrusted-pull-requests | scenario | Lowered and switched off | `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a weaker default is a finding the label covers"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Raised, or the same | `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a stronger or equal default is no finding"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | criterion | The hook reads the common disguises | Other capitals, Common programs and quoted text, The label and git's hooks folder, A second guard workflow, A path that only looks like the project's, What still passes, The page | passed | yes |  |  |
| untrusted-pull-requests | scenario | Other capitals | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a protected file in other capitals is refused"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | Common programs and quoted text | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "an owner-only command behind a common program is refused"` | passed | yes | new | run 7 |
| untrusted-pull-requests | scenario | The label and git's hooks folder | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "other ways to add the label or move the hooks are refused"` | passed | yes | new | run 7 |
| untrusted-pull-requests | scenario | A second guard workflow | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a second guard workflow is refused"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | A path that only looks like the project's | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a path that only looks like the project's is allowed"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | What still passes | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "ordinary commands still pass"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | scenario | The page | `npx vitest run tests/untrusted/docs.test.ts -t "the hook's page promises what it reads and no more"` | passed | yes | new | run 2 |
| untrusted-pull-requests | criterion | Honest history passes | Every merged pull request | passed | yes |  |  |
| untrusted-pull-requests | scenario | Every merged pull request | `npx vitest run tests/untrusted/history.test.ts -t "no pull request merged before gets a new finding"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | criterion | The guard opens to forks only with these rules | Any workflow text the tool writes | passed | yes |  |  |
| untrusted-pull-requests | scenario | Any workflow text the tool writes | `npx vitest run tests/untrusted/forks.test.ts -t "a workflow that fetches a fork's files also judges a new target"` | passed | yes | new | run 2 |
| untrusted-pull-requests | criterion | The documentation says what binds and what to set | The pages | passed | yes |  |  |
| untrusted-pull-requests | scenario | The pages | `npx vitest run tests/untrusted/docs.test.ts -t "the pages name the new findings and the settings"` | passed | yes | new | run 2 |
| untrusted-pull-requests | constraint | Honest work passes as before | Honest history passes | passed | yes |  |  |
| untrusted-pull-requests | constraint | Nothing gets weaker | `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts tests/guard/judge.test.ts` | passed | yes | baseline | baseline |
| untrusted-pull-requests | constraint | Forks wait for this | The guard opens to forks only with these rules | passed | yes |  |  |
| untrusted-pull-requests | constraint | The words stay the author's | Prompts show what text hides | passed | yes |  |  |
| untrusted-pull-requests | assumption | One project, one guard workflow |  |  | yes |  |  |
| untrusted-pull-requests | assumption | Stricter of the start and the tip |  |  | yes |  |  |
| untrusted-pull-requests | assumption | Only links new on the pull request fail |  |  | yes |  |  |
| untrusted-pull-requests | assumption | Committed, not installed |  |  | yes |  |  |
| untrusted-pull-requests | assumption | Every edit of a pull request's details runs the guard |  |  | yes |  |  |
| untrusted-pull-requests | assumption | Marks, not refusals |  |  | yes |  |  |
| untrusted-pull-requests | assumption | Pushing with --dry-run skips nothing |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- untrusted-pull-requests / scenario / A branch that is only behind: a branch that is behind and touches nothing protected passed before
- untrusted-pull-requests / scenario / The tip is the less strict one: the guard has always read the zones of the commit the branch started from
- untrusted-pull-requests / scenario / Links that stay: links inside the project were judged by their content before
- untrusted-pull-requests / scenario / Judged against the new target: the guard always judged against the branch it was given
- untrusted-pull-requests / scenario / Text in other scripts and plain text: no mark is added to text without such characters
- untrusted-pull-requests / scenario / Raised, or the same: the guard never reported these settings
- untrusted-pull-requests / scenario / What still passes: the hook let these through before
- untrusted-pull-requests / scenario / Every merged pull request: these pull requests were merged with no finding
- untrusted-pull-requests / constraint / Nothing gets weaker: every finding and refusal these tests ask for was there before; they are not changed

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch from before the rules is judged by them"` | passed | 0 | 1533 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a change the tip approved cannot be changed from an old start"` | passed | 0 | 1518 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch that is only behind passes"` | passed | 0 | 1293 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "the stricter of the start and the tip counts"` | passed | 0 | 946 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a link out of the project is reported at every level"` | passed | 0 | 5466 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a link that reads one text in CI and another in a clone is reported"` | passed | 0 | 1114 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "the guard workflow may not be a link"` | passed | 0 | 1182 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a submodule in the project folder fails and one in a zone is a changed file"` | passed | 0 | 2599 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a committed package file in a zone counts and an installed one does not"` | passed | 0 | 1386 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "two head paths that land on one path in the copy are a finding"` | passed | 0 | 1857 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "two project folders are named without a favourite"` | passed | 0 | 2175 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "links inside the project are judged as before"` | passed | 0 | 2874 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the guard workflow runs again on a new target"` | passed | 0 | 930 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the same commit fails against the default branch"` | passed | 0 | 1220 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the workflow from before is updated in place and passes the guard"` | passed | 0 | 1209 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an intent are shown as marks"` | passed | 0 | 756 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an acceptance and a verdict are shown as marks"` | passed | 0 | 793 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "a comment in a new capability is named"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "ordinary text is shown as before"` | passed | 0 | 774 ms | 1 |
| `npx vitest run tests/untrusted/guard-output.test.ts -t "text from a pull request stays inside its finding"` | passed | 0 | 1466 ms | 1 |
| `npx vitest run tests/untrusted/label-notice.test.ts -t "a notice names the added record and the files changed beside it"` | passed | 0 | 951 ms | 1 |
| `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a weaker default is a finding the label covers"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a stronger or equal default is no finding"` | passed | 0 | 718 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a protected file in other capitals is refused"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "an owner-only command behind a common program is refused"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "other ways to add the label or move the hooks are refused"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a second guard workflow is refused"` | passed | 0 | 696 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a path that only looks like the project's is allowed"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "ordinary commands still pass"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/untrusted/docs.test.ts -t "the hook's page promises what it reads and no more"` | passed | 0 | 682 ms | 1 |
| `npx vitest run tests/untrusted/history.test.ts -t "no pull request merged before gets a new finding"` | passed | 0 | 23975 ms | 1 |
| `npx vitest run tests/untrusted/forks.test.ts -t "a workflow that fetches a fork's files also judges a new target"` | passed | 0 | 890 ms | 1 |
| `npx vitest run tests/untrusted/docs.test.ts -t "the pages name the new findings and the settings"` | passed | 0 | 617 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts tests/guard/judge.test.ts` | passed | 0 | 4228 ms | 314 |

## Dropped checks

None.

## Failures

None.
