# Fidelity: review-verdict-line

Verified: run 15 at 2026-12-21T21:16:13.174Z, 48 of 48 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| review-check | outcome | The check passes only on an approval at the head | Only an approval at the head passes | passed |  |  |  |
| review-check | outcome | The check follows the pull request | Every event decides the current head | passed |  |  |  |
| review-check | outcome | Doubt fails | Doubt fails | passed |  |  |  |
| review-check | outcome | Only someone with write access gives a verdict | Only write access counts | passed |  |  |  |
| review-check | outcome | An owner step's pull request passes | An owner step's pull request passes | passed |  |  |  |
| review-check | outcome | The owner's step is named | The owner's step is written down | passed |  |  |  |
| review-check | outcome | A verdict after the commit reference counts | A verdict phrase at the start or after the commit reference | passed | yes |  |  |
| review-check | outcome | The verdict's commit is read as before | The commit is read as before | passed | yes |  |  |
| review-check | outcome | Changes requested never passes | Changes requested never passes | passed | yes |  |  |
| review-check | outcome | The documented form follows the check | The documentation says where the verdict is read | passed | yes |  |  |
| review-check | criterion | Only an approval at the head passes | An approval at the head, An approval at an older commit, No verdict, Changes requested after an approval, A comment names its commit | passed |  |  |  |
| review-check | scenario | An approval at the head | `npx vitest run tests/review-check/decide.test.ts -t "an approval at the head passes"` | passed |  | regression | regression |
| review-check | scenario | An approval at an older commit | `npx vitest run tests/review-check/decide.test.ts -t "an approval at another commit fails and names both"` | passed |  | regression | regression |
| review-check | scenario | No verdict | `npx vitest run tests/review-check/decide.test.ts -t "no verdict fails"` | passed |  | regression | regression |
| review-check | scenario | Changes requested after an approval | `npx vitest run tests/review-check/decide.test.ts -t "a later changes requested wins over an earlier approval"` | passed |  | regression | regression |
| review-check | scenario | A comment names its commit | `npx vitest run tests/review-check/decide.test.ts -t "a comment names its commit by a full hash"` | passed |  | regression | regression |
| review-check | criterion | Every event decides the current head | The events that start the check, The result lands on the head read now, A review on a fork's pull request, A comment on an issue | passed |  |  |  |
| review-check | scenario | The events that start the check | `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"` | passed |  | regression | regression |
| review-check | scenario | The result lands on the head read now | `npx vitest run tests/review-check/run.test.ts -t "the status is set on the head the API gives now"` | passed |  | regression | regression |
| review-check | scenario | A review on a fork's pull request | `npx vitest run tests/review-check/run.test.ts -t "a review event of a fork finds its pull request by head"` | passed |  | regression | regression |
| review-check | scenario | A comment on an issue | `npx vitest run tests/review-check/run.test.ts -t "a comment on an issue decides nothing"` | passed |  | regression | regression |
| review-check | criterion | Doubt fails | Text and review disagree, Changes requested in another form | passed |  |  |  |
| review-check | scenario | Text and review disagree | `npx vitest run tests/review-check/decide.test.ts -t "a verdict that names another commit than its review names none"` | passed |  | regression | regression |
| review-check | scenario | Changes requested in another form | `npx vitest run tests/review-check/decide.test.ts -t "a changes requested in another form after the approval fails"` | passed |  | regression | regression |
| review-check | criterion | Only write access counts | A verdict from someone without write access, Changes requested without write access | passed |  |  |  |
| review-check | scenario | A verdict from someone without write access | `npx vitest run tests/review-check/decide.test.ts -t "a verdict without write access is ignored"` | passed |  | regression | regression |
| review-check | scenario | Changes requested without write access | `npx vitest run tests/review-check/decide.test.ts -t "a changes requested without write access blocks nothing"` | passed |  | regression | regression |
| review-check | criterion | An owner step's pull request passes | The owner step's pull request, Only one of the two | passed |  |  |  |
| review-check | scenario | The owner step's pull request | `npx vitest run tests/review-check/decide.test.ts -t "an owner step pull request passes without a verdict"` | passed |  | regression | regression |
| review-check | scenario | Only one of the two | `npx vitest run tests/review-check/decide.test.ts -t "the label or the branch alone does not pass"` | passed |  | regression | regression |
| review-check | criterion | The owner's step is written down | The documentation | passed |  |  |  |
| review-check | scenario | The documentation | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names the owner's one step"` | passed |  | regression | run 4 |
| review-check | criterion | No pull request code runs | The status workflow, The review event workflow | passed |  |  |  |
| review-check | scenario | The status workflow | `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"` | passed |  | regression | regression |
| review-check | scenario | The review event workflow | `npx vitest run tests/review-check/workflow.test.ts -t "the review event workflow holds no right"` | passed |  | regression | regression |
| review-check | criterion | The check is quick | Nothing to install | passed |  |  |  |
| review-check | scenario | Nothing to install | `npx vitest run tests/review-check/workflow.test.ts -t "the review check installs nothing and stops within two minutes"` | passed |  | regression | regression |
| review-check | criterion | The check's script is a zone | The zone | passed |  |  |  |
| review-check | scenario | The zone | `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"` | passed |  | regression | regression |
| review-check | criterion | The CLI stays as it is | The package | passed |  |  |  |
| review-check | scenario | The package | `npx vitest run tests/review-check/workflow.test.ts -t "the CLI and its dependencies are untouched by the review check"` | passed |  | regression | regression |
| review-check | criterion | A verdict phrase at the start or after the commit reference | A review that names the commit first, A re-review that names the commit first, Two verdict phrases in one first line, A verdict phrase after other words, A verdict in code at the start of the line, A note that a verdict is still awaited, The verdict on a later line | passed | yes |  |  |
| review-check | scenario | A review that names the commit first | `npx vitest run tests/review-check/decide.test.ts -t "a review with the verdict after the commit passes"` | passed | yes | new | run 4 |
| review-check | scenario | A re-review that names the commit first | `npx vitest run tests/review-check/decide.test.ts -t "a re-review with the verdict after the commit passes, bold or not"` | passed | yes | new | run 4 |
| review-check | scenario | Two verdict phrases in one first line | `npx vitest run tests/review-check/decide.test.ts -t "a first line with two verdict phrases is no verdict"` | passed | yes | new | run 4 |
| review-check | scenario | A verdict phrase after other words | `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase after words that are no commit reference is none"` | passed | yes | new | run 3 |
| review-check | scenario | A verdict in code at the start of the line | `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase in code is none, also at the start of the line"` | passed | yes | new | run 13 |
| review-check | scenario | A note that a verdict is still awaited | `npx vitest run tests/review-check/decide.test.ts -t "a note that a verdict is awaited never passes"` | passed | yes | new | run 3 |
| review-check | scenario | The verdict on a later line | `npx vitest run tests/review-check/decide.test.ts -t "a verdict only on a later line is none"` | passed | yes | baseline | baseline |
| review-check | criterion | The commit is read as before | A comment with the head in full in the first line, A comment with the head short first and in full later, The base in full before the head, A short hash of another commit | passed | yes |  |  |
| review-check | scenario | A comment with the head in full in the first line | `npx vitest run tests/review-check/decide.test.ts -t "a comment that names the head in full before the verdict passes"` | passed | yes | new | run 4 |
| review-check | scenario | A comment with the head short first and in full later | `npx vitest run tests/review-check/decide.test.ts -t "a short hash before the verdict names no commit"` | passed | yes | new | run 4 |
| review-check | scenario | The base in full before the head | `npx vitest run tests/review-check/decide.test.ts -t "a full hash of the base before the head names the base"` | passed | yes | new | run 4 |
| review-check | scenario | A short hash of another commit | `npx vitest run tests/review-check/decide.test.ts -t "a short hash of another commit contradicts nothing"` | passed | yes | new | run 4 |
| review-check | criterion | Changes requested never passes | Changes requested after the commit, An approval phrase beside changes requested, Every form of changes requested the check names, No first line reads as less than the check read it, No form of changes requested passes | passed | yes |  |  |
| review-check | scenario | Changes requested after the commit | `npx vitest run tests/review-check/decide.test.ts -t "a changes requested after the commit fails"` | passed | yes | new | run 4 |
| review-check | scenario | An approval phrase beside changes requested | `npx vitest run tests/review-check/decide.test.ts -t "an approval phrase beside changes requested is no approval"` | passed | yes | new | run 4 |
| review-check | scenario | Every form of changes requested the check names | `npx vitest run tests/review-check/decide.test.ts -t "every form of changes requested the check names fails"` | passed | yes | new | run 13 |
| review-check | scenario | No first line reads as less than the check read it | `npx vitest run tests/review-check/differential.test.ts -t "no first line that the check read as a request for changes, or as no approval, reads as one less now"` | passed | yes | new | run 13 |
| review-check | scenario | No form of changes requested passes | `npx vitest run tests/review-check/decide.test.ts -t "no form of changes requested passes"` | passed | yes | baseline | baseline |
| review-check | criterion | The documentation says where the verdict is read | The documentation | passed | yes |  |  |
| review-check | scenario | The documentation | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict at the start or after the commit reference"` | passed | yes | new | run 4 |
| review-check | criterion | Nothing else changes | The other rules with the new form | passed | yes |  |  |
| review-check | scenario | The other rules with the new form | `npx vitest run tests/review-check/decide.test.ts -t "the new form changes no other rule"` | passed | yes | baseline | baseline |
| review-check | constraint | No pull request code runs | No pull request code runs | passed |  |  |  |
| review-check | constraint | Fast enough not to race the merge | The check is quick | passed |  |  |  |
| review-check | constraint | Its code is a zone | The check's script is a zone | passed |  |  |  |
| review-check | constraint | The CLI is unchanged | The CLI stays as it is | passed |  |  |  |
| review-check | constraint | Nothing else changes | Nothing else changes | passed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- review-check / scenario / The verdict on a later line: the check read a verdict only at the start of the first line, so a verdict on a later line was none before; the check guards that loosening the first line does not reach the lines after it
- review-check / scenario / No form of changes requested passes: each form already failed, the verdict at the start as the latest verdict and the others as a request for changes after the approval; the check guards that reading more first lines turns none of them into a pass
- review-check / scenario / The other rules with the new form: these rules held before for a verdict at the start of the line; the check guards that they hold for the new form too

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/review-check/decide.test.ts -t "an approval at the head passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an approval at another commit fails and names both"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "no verdict fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a later changes requested wins over an earlier approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a comment names its commit by a full hash"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "the status is set on the head the API gives now"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "a review event of a fork finds its pull request by head"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "a comment on an issue decides nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict that names another commit than its review names none"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a changes requested in another form after the approval fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict without write access is ignored"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a changes requested without write access blocks nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an owner step pull request passes without a verdict"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "the label or the branch alone does not pass"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names the owner's one step"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review event workflow holds no right"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check installs nothing and stops within two minutes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the CLI and its dependencies are untouched by the review check"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a review with the verdict after the commit passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a re-review with the verdict after the commit passes, bold or not"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a first line with two verdict phrases is no verdict"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase after words that are no commit reference is none"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase in code is none, also at the start of the line"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a note that a verdict is awaited never passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict only on a later line is none"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a comment that names the head in full before the verdict passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a short hash before the verdict names no commit"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a full hash of the base before the head names the base"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a short hash of another commit contradicts nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a changes requested after the commit fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an approval phrase beside changes requested is no approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "every form of changes requested the check names fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/differential.test.ts -t "no first line that the check read as a request for changes, or as no approval, reads as one less now"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "no form of changes requested passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict at the start or after the commit reference"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "the new form changes no other rule"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 0 ms | 1 |

## Dropped checks

- `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict anywhere in the first line"`: last run in run 2, passed

## Failures

None.
