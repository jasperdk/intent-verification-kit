# Fidelity: review-check

Verified: run 5 at 2026-12-16T21:43:25.424Z, 22 of 22 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| review-check | outcome | The check passes only on an approval at the head | Only an approval at the head passes | passed | yes |  |  |
| review-check | outcome | The check follows the pull request | Every event decides the current head | passed | yes |  |  |
| review-check | outcome | Doubt fails | Doubt fails | passed | yes |  |  |
| review-check | outcome | Only someone with write access gives a verdict | Only write access counts | passed | yes |  |  |
| review-check | outcome | An owner step's pull request passes | An owner step's pull request passes | passed | yes |  |  |
| review-check | outcome | The owner's step is named | The owner's step is written down | passed | yes |  |  |
| review-check | criterion | Only an approval at the head passes | An approval at the head, An approval at an older commit, No verdict, Changes requested after an approval, A comment names its commit | passed | yes |  |  |
| review-check | scenario | An approval at the head | `npx vitest run tests/review-check/decide.test.ts -t "an approval at the head passes"` | passed | yes | new | run 3 |
| review-check | scenario | An approval at an older commit | `npx vitest run tests/review-check/decide.test.ts -t "an approval at another commit fails and names both"` | passed | yes | new | run 3 |
| review-check | scenario | No verdict | `npx vitest run tests/review-check/decide.test.ts -t "no verdict fails"` | passed | yes | new | run 3 |
| review-check | scenario | Changes requested after an approval | `npx vitest run tests/review-check/decide.test.ts -t "a later changes requested wins over an earlier approval"` | passed | yes | new | run 3 |
| review-check | scenario | A comment names its commit | `npx vitest run tests/review-check/decide.test.ts -t "a comment names its commit by a full hash"` | passed | yes | new | run 3 |
| review-check | criterion | Every event decides the current head | The events that start the check, The result lands on the head read now, A review on a fork's pull request, A comment on an issue | passed | yes |  |  |
| review-check | scenario | The events that start the check | `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"` | passed | yes | new | run 3 |
| review-check | scenario | The result lands on the head read now | `npx vitest run tests/review-check/run.test.ts -t "the status is set on the head the API gives now"` | passed | yes | new | run 3 |
| review-check | scenario | A review on a fork's pull request | `npx vitest run tests/review-check/run.test.ts -t "a review event of a fork finds its pull request by head"` | passed | yes | new | run 3 |
| review-check | scenario | A comment on an issue | `npx vitest run tests/review-check/run.test.ts -t "a comment on an issue decides nothing"` | passed | yes | new | run 3 |
| review-check | criterion | Doubt fails | Text and review disagree, Changes requested in another form | passed | yes |  |  |
| review-check | scenario | Text and review disagree | `npx vitest run tests/review-check/decide.test.ts -t "a verdict that names another commit than its review names none"` | passed | yes | new | run 3 |
| review-check | scenario | Changes requested in another form | `npx vitest run tests/review-check/decide.test.ts -t "a changes requested in another form after the approval fails"` | passed | yes | new | run 3 |
| review-check | criterion | Only write access counts | A verdict from someone without write access, Changes requested without write access | passed | yes |  |  |
| review-check | scenario | A verdict from someone without write access | `npx vitest run tests/review-check/decide.test.ts -t "a verdict without write access is ignored"` | passed | yes | new | run 3 |
| review-check | scenario | Changes requested without write access | `npx vitest run tests/review-check/decide.test.ts -t "a changes requested without write access blocks nothing"` | passed | yes | new | run 3 |
| review-check | criterion | An owner step's pull request passes | The owner step's pull request, Only one of the two | passed | yes |  |  |
| review-check | scenario | The owner step's pull request | `npx vitest run tests/review-check/decide.test.ts -t "an owner step pull request passes without a verdict"` | passed | yes | new | run 3 |
| review-check | scenario | Only one of the two | `npx vitest run tests/review-check/decide.test.ts -t "the label or the branch alone does not pass"` | passed | yes | new | run 3 |
| review-check | criterion | The owner's step is written down | The documentation | passed | yes |  |  |
| review-check | scenario | The documentation | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names the owner's one step"` | passed | yes | new | run 3 |
| review-check | criterion | No pull request code runs | The status workflow, The review event workflow | passed | yes |  |  |
| review-check | scenario | The status workflow | `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"` | passed | yes | new | run 3 |
| review-check | scenario | The review event workflow | `npx vitest run tests/review-check/workflow.test.ts -t "the review event workflow holds no right"` | passed | yes | new | run 3 |
| review-check | criterion | The check is quick | Nothing to install | passed | yes |  |  |
| review-check | scenario | Nothing to install | `npx vitest run tests/review-check/workflow.test.ts -t "the review check installs nothing and stops within two minutes"` | passed | yes | new | run 3 |
| review-check | criterion | The check's script is a zone | The zone | passed | yes |  |  |
| review-check | scenario | The zone | `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"` | passed | yes | new | run 3 |
| review-check | criterion | The CLI stays as it is | The package | passed | yes |  |  |
| review-check | scenario | The package | `npx vitest run tests/review-check/workflow.test.ts -t "the CLI and its dependencies are untouched by the review check"` | passed | yes | baseline | baseline |
| review-check | constraint | No pull request code runs | No pull request code runs | passed | yes |  |  |
| review-check | constraint | Fast enough not to race the merge | The check is quick | passed | yes |  |  |
| review-check | constraint | Its code is a zone | The check's script is a zone | passed | yes |  |  |
| review-check | constraint | The CLI is unchanged | The CLI stays as it is | passed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- review-check / scenario / The package: the CLI never named a review check, and this change adds none; the check guards that it stays so

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/review-check/decide.test.ts -t "an approval at the head passes"` | passed | 0 | 1874 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an approval at another commit fails and names both"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "no verdict fails"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a later changes requested wins over an earlier approval"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a comment names its commit by a full hash"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"` | passed | 0 | 785 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "the status is set on the head the API gives now"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "a review event of a fork finds its pull request by head"` | passed | 0 | 644 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "a comment on an issue decides nothing"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict that names another commit than its review names none"` | passed | 0 | 639 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a changes requested in another form after the approval fails"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict without write access is ignored"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a changes requested without write access blocks nothing"` | passed | 0 | 686 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an owner step pull request passes without a verdict"` | passed | 0 | 729 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "the label or the branch alone does not pass"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names the owner's one step"` | passed | 0 | 722 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review event workflow holds no right"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check installs nothing and stops within two minutes"` | passed | 0 | 689 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"` | passed | 0 | 719 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the CLI and its dependencies are untouched by the review check"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 918 ms | 1 |

## Dropped checks

None.

## Failures

None.
