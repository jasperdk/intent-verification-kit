# Fidelity: linked-change-folders

Verified: run 5 at 2026-12-22T18:11:24.501Z, 53 of 53 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| untrusted-pull-requests | outcome | Today's rules count | The rules of the base branch's tip apply, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | Nothing protected is out of sight | What the guard cannot read is a finding, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | Another target means another judgement | A new target branch is judged again, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | The prompt hides nothing | Prompts show what text hides | passed |  |  |  |
| untrusted-pull-requests | outcome | The guard's output is its own | Every line of the guard is the guard's, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | A notice says what the label covered | A notice names what the label covered | passed |  |  |  |
| untrusted-pull-requests | outcome | Weaker defaults are visible | Weaker defaults are findings the label covers, The documentation says what binds and what to set | passed |  |  |  |
| untrusted-pull-requests | outcome | The hook sees through common disguises | The hook reads the common disguises | passed |  |  |  |
| untrusted-pull-requests | outcome | A change folder is a plain folder | A linked change folder is no change | passed | yes |  |  |
| untrusted-pull-requests | outcome | Nothing in the project folder is a link | A link the pull request adds in the project folder is a finding | passed | yes |  |  |
| untrusted-pull-requests | criterion | The rules of the base branch's tip apply | A branch from before the rules, A change the tip approved, A branch that is only behind, The tip is the less strict one | passed |  |  |  |
| untrusted-pull-requests | scenario | A branch from before the rules | `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch from before the rules is judged by them"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A change the tip approved | `npx vitest run tests/untrusted/today-rules.test.ts -t "a change the tip approved cannot be changed from an old start"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A branch that is only behind | `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch that is only behind passes"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The tip is the less strict one | `npx vitest run tests/untrusted/today-rules.test.ts -t "the stricter of the start and the tip counts"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | What the guard cannot read is a finding | Links out, at every level, Two steps to another intent, The guard workflow as a link, Submodules, A package folder in a zone, Two paths that land on one, Two project folders, and no favourite, Links that stay | passed |  |  |  |
| untrusted-pull-requests | scenario | Links out, at every level | `npx vitest run tests/untrusted/unseen.test.ts -t "a link out of the project is reported at every level"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Two steps to another intent | `npx vitest run tests/untrusted/unseen.test.ts -t "a link that reads one text in CI and another in a clone is reported"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The guard workflow as a link | `npx vitest run tests/untrusted/unseen.test.ts -t "the guard workflow may not be a link"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Submodules | `npx vitest run tests/untrusted/unseen.test.ts -t "a submodule in the project folder fails and one in a zone is a changed file"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A package folder in a zone | `npx vitest run tests/untrusted/unseen.test.ts -t "a committed package file in a zone counts and an installed one does not"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Two paths that land on one | `npx vitest run tests/untrusted/unseen.test.ts -t "two head paths that land on one path in the copy are a finding"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Two project folders, and no favourite | `npx vitest run tests/untrusted/unseen.test.ts -t "two project folders are named without a favourite"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Links that stay | `npx vitest run tests/untrusted/unseen.test.ts -t "links inside the project are judged as before"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | A new target branch is judged again | The trigger, Judged against the new target, The update in two steps | passed |  |  |  |
| untrusted-pull-requests | scenario | The trigger | `npx vitest run tests/untrusted/retarget.test.ts -t "the guard workflow runs again on a new target"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Judged against the new target | `npx vitest run tests/untrusted/retarget.test.ts -t "the same commit fails against the default branch"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The update in two steps | `npx vitest run tests/untrusted/retarget.test.ts -t "the workflow from before is updated in place and passes the guard"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | Prompts show what text hides | Codes in an intent, Codes in what an acceptance and a verdict show, A comment in a new capability, Text in other scripts and plain text | passed |  |  |  |
| untrusted-pull-requests | scenario | Codes in an intent | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an intent are shown as marks"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Codes in what an acceptance and a verdict show | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an acceptance and a verdict are shown as marks"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A comment in a new capability | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "a comment in a new capability is named"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Text in other scripts and plain text | `npx vitest run tests/untrusted/prompt-marks.test.ts -t "ordinary text is shown as before"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | Every line of the guard is the guard's | A command with line breaks, and a file name | passed |  |  |  |
| untrusted-pull-requests | scenario | A command with line breaks, and a file name | `npx vitest run tests/untrusted/guard-output.test.ts -t "text from a pull request stays inside its finding"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | A notice names what the label covered | A labelled pull request, then a push | passed |  |  |  |
| untrusted-pull-requests | scenario | A labelled pull request, then a push | `npx vitest run tests/untrusted/label-notice.test.ts -t "a notice names the added record and the files changed beside it"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | Weaker defaults are findings the label covers | Lowered and switched off, Raised, or the same | passed |  |  |  |
| untrusted-pull-requests | scenario | Lowered and switched off | `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a weaker default is a finding the label covers"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Raised, or the same | `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a stronger or equal default is no finding"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | The hook reads the common disguises | Other capitals, Common programs and quoted text, The label and git's hooks folder, A second guard workflow, A path that only looks like the project's, What still passes, The page | passed |  |  |  |
| untrusted-pull-requests | scenario | Other capitals | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a protected file in other capitals is refused"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | Common programs and quoted text | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "an owner-only command behind a common program is refused"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The label and git's hooks folder | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "other ways to add the label or move the hooks are refused"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A second guard workflow | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a second guard workflow is refused"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | A path that only looks like the project's | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a path that only looks like the project's is allowed"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | What still passes | `npx vitest run tests/untrusted/hook-disguises.test.ts -t "ordinary commands still pass"` | passed |  | regression | regression |
| untrusted-pull-requests | scenario | The page | `npx vitest run tests/untrusted/docs.test.ts -t "the hook's page promises what it reads and no more"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | Honest history passes | Every merged pull request | passed | yes |  |  |
| untrusted-pull-requests | scenario | Every merged pull request | `npx vitest run tests/untrusted/history.test.ts -t "no pull request merged before gets a new finding"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | criterion | The guard opens to forks only with these rules | Any workflow text the tool writes | passed |  |  |  |
| untrusted-pull-requests | scenario | Any workflow text the tool writes | `npx vitest run tests/untrusted/forks.test.ts -t "a workflow that fetches a fork's files also judges a new target"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | The documentation says what binds and what to set | The pages | passed |  |  |  |
| untrusted-pull-requests | scenario | The pages | `npx vitest run tests/untrusted/docs.test.ts -t "the pages name the new findings and the settings"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | The guard's job gains read access to pull requests only | The rights of the guard's job | passed |  |  |  |
| untrusted-pull-requests | scenario | The rights of the guard's job | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the guard's job gains no other right"` | passed |  | regression | regression |
| untrusted-pull-requests | criterion | A linked change folder is no change | The lists agree, A command that names it | passed | yes |  |  |
| untrusted-pull-requests | scenario | The lists agree | `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "every list leaves out a linked change folder"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | A command that names it | `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a command that names a linked change folder exits 2"` | passed | yes | new | run 2 |
| untrusted-pull-requests | criterion | A link the pull request adds in the project folder is a finding | A change folder replaced by a link to the same contents, A link with an edit behind it, At every level of the project folder, A link the base holds, A request behind a link the base holds | passed | yes |  |  |
| untrusted-pull-requests | scenario | A change folder replaced by a link to the same contents | `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a change folder replaced by a link inside the project is a finding"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | A link with an edit behind it | `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link beside an edit behind it"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | At every level of the project folder | `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link inside the project is reported at every level of the project folder"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | A link the base holds | `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link the base already holds is left to validate"` | passed | yes | new | run 2 |
| untrusted-pull-requests | scenario | A request behind a link the base holds | `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a request behind a link the base holds is still judged"` | passed | yes | new | run 4 |
| untrusted-pull-requests | constraint | Honest work passes as before | Honest history passes | passed | yes |  |  |
| untrusted-pull-requests | constraint | Nothing gets weaker | The guard's job gains read access to pull requests only, `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts tests/guard/judge.test.ts` | passed |  | regression | regression |
| untrusted-pull-requests | constraint | Forks wait for this | The guard opens to forks only with these rules | passed |  |  |  |
| untrusted-pull-requests | constraint | The words stay the author's | Prompts show what text hides | passed |  |  |  |
| untrusted-pull-requests | constraint | Findings behind a link stay | `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "findings behind a linked change folder stay"` | passed | yes | baseline | baseline |
| untrusted-pull-requests | assumption | One project, one guard workflow |  |  |  |  |  |
| untrusted-pull-requests | assumption | Stricter of the start and the tip |  |  |  |  |  |
| untrusted-pull-requests | assumption | Only links new on the pull request fail |  |  |  |  |  |
| untrusted-pull-requests | assumption | Committed, not installed |  |  |  |  |  |
| untrusted-pull-requests | assumption | Every edit of a pull request's details runs the guard |  |  |  |  |  |
| untrusted-pull-requests | assumption | Marks, not refusals |  |  |  |  |  |
| untrusted-pull-requests | assumption | Pushing with --dry-run skips nothing |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: untrusted-pull-requests#R9 "Honest history passes"

## Baselines

- untrusted-pull-requests / scenario / Every merged pull request: these pull requests were merged with no finding
- untrusted-pull-requests / constraint / Findings behind a link stay: an edit of `refused.yaml`, `loop.yaml` or an approved file through a linked change folder is a finding today; the `refused.yaml` tests in `tests/ci-guard.test.ts` are not changed

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch from before the rules is judged by them"` | passed | 0 | 5267 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a change the tip approved cannot be changed from an old start"` | passed | 0 | 4618 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "a branch that is only behind passes"` | passed | 0 | 4638 ms | 1 |
| `npx vitest run tests/untrusted/today-rules.test.ts -t "the stricter of the start and the tip counts"` | passed | 0 | 4107 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a link out of the project is reported at every level"` | passed | 0 | 9595 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a link that reads one text in CI and another in a clone is reported"` | passed | 0 | 4289 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "the guard workflow may not be a link"` | passed | 0 | 5236 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a submodule in the project folder fails and one in a zone is a changed file"` | passed | 0 | 7279 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "a committed package file in a zone counts and an installed one does not"` | passed | 0 | 5324 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "two head paths that land on one path in the copy are a finding"` | passed | 0 | 4078 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "two project folders are named without a favourite"` | passed | 0 | 4218 ms | 1 |
| `npx vitest run tests/untrusted/unseen.test.ts -t "links inside the project are judged as before"` | passed | 0 | 5524 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the guard workflow runs again on a new target"` | passed | 0 | 3912 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the same commit fails against the default branch"` | passed | 0 | 4589 ms | 1 |
| `npx vitest run tests/untrusted/retarget.test.ts -t "the workflow from before is updated in place and passes the guard"` | passed | 0 | 4384 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an intent are shown as marks"` | passed | 0 | 3617 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "codes in an acceptance and a verdict are shown as marks"` | passed | 0 | 4496 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "a comment in a new capability is named"` | passed | 0 | 3953 ms | 1 |
| `npx vitest run tests/untrusted/prompt-marks.test.ts -t "ordinary text is shown as before"` | passed | 0 | 4313 ms | 1 |
| `npx vitest run tests/untrusted/guard-output.test.ts -t "text from a pull request stays inside its finding"` | passed | 0 | 4632 ms | 1 |
| `npx vitest run tests/untrusted/label-notice.test.ts -t "a notice names the added record and the files changed beside it"` | passed | 0 | 4496 ms | 1 |
| `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a weaker default is a finding the label covers"` | passed | 0 | 4795 ms | 1 |
| `npx vitest run tests/untrusted/weaker-defaults.test.ts -t "a stronger or equal default is no finding"` | passed | 0 | 4100 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a protected file in other capitals is refused"` | passed | 0 | 4090 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "an owner-only command behind a common program is refused"` | passed | 0 | 3855 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "other ways to add the label or move the hooks are refused"` | passed | 0 | 3501 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a second guard workflow is refused"` | passed | 0 | 3706 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "a path that only looks like the project's is allowed"` | passed | 0 | 3383 ms | 1 |
| `npx vitest run tests/untrusted/hook-disguises.test.ts -t "ordinary commands still pass"` | passed | 0 | 3390 ms | 1 |
| `npx vitest run tests/untrusted/docs.test.ts -t "the hook's page promises what it reads and no more"` | passed | 0 | 2207 ms | 1 |
| `npx vitest run tests/untrusted/history.test.ts -t "no pull request merged before gets a new finding"` | passed | 0 | 43534 ms | 1 |
| `npx vitest run tests/untrusted/forks.test.ts -t "a workflow that fetches a fork's files also judges a new target"` | passed | 0 | 3156 ms | 1 |
| `npx vitest run tests/untrusted/docs.test.ts -t "the pages name the new findings and the settings"` | passed | 0 | 2325 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: the guard's job gains no other right"` | passed | 0 | 3073 ms | 1 |
| `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "every list leaves out a linked change folder"` | passed | 0 | 3437 ms | 1 |
| `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a command that names a linked change folder exits 2"` | passed | 0 | 10684 ms | 1 |
| `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a change folder replaced by a link inside the project is a finding"` | passed | 0 | 4387 ms | 1 |
| `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link beside an edit behind it"` | passed | 0 | 4945 ms | 1 |
| `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link inside the project is reported at every level of the project folder"` | passed | 0 | 6884 ms | 1 |
| `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a link the base already holds is left to validate"` | passed | 0 | 4901 ms | 1 |
| `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "a request behind a link the base holds is still judged"` | passed | 0 | 3835 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts tests/guard/judge.test.ts` | passed | 0 | 25966 ms | 333 |
| `npx vitest run tests/untrusted/linked-change-folders.test.ts -t "findings behind a linked change folder stay"` | passed | 0 | 6503 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 4777 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4697 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 3476 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 4443 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 8421 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3554 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4835 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3447 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 5361 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2960 ms | 1 |

## Dropped checks

None.

## Failures

None.
