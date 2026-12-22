# Fidelity: verdict-carries-merge

Verified: run 3 at 2026-12-22T00:02:30.978Z, 73 of 73 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| review-check | outcome | The check passes only on an approval at the head | Only an approval at the head passes, A carried verdict counts at the head | passed | yes |  |  |
| review-check | outcome | The check follows the pull request | Every event decides the current head, A carried verdict counts at the head | passed | yes |  |  |
| review-check | outcome | Doubt fails | Doubt fails | passed |  |  |  |
| review-check | outcome | Only someone with write access gives a verdict | Only write access counts | passed |  |  |  |
| review-check | outcome | An owner step's pull request passes | An owner step's pull request passes | passed |  |  |  |
| review-check | outcome | The owner's step is named | The owner's step is written down | passed |  |  |  |
| review-check | outcome | A verdict after the commit reference counts | A verdict phrase at the start or after the commit reference | passed |  |  |  |
| review-check | outcome | The verdict's commit is read as before | The commit is read as before | passed |  |  |  |
| review-check | outcome | Changes requested never passes | Changes requested never passes | passed |  |  |  |
| review-check | outcome | The documented form follows the check | The documentation says where the verdict is read | passed |  |  |  |
| review-check | outcome | A verdict carries over a clean merge of main | A carried verdict counts at the head | passed | yes |  |  |
| review-check | outcome | A zone both sides touch carries nothing | A zone both sides touch carries nothing | passed | yes |  |  |
| review-check | outcome | A request for changes carries too | A request for changes is carried | passed | yes |  |  |
| review-check | outcome | Nothing written makes a change look like a merge | Only content decides the carry | passed | yes |  |  |
| review-check | outcome | CI still judges the merged code | CI does not read the carry | passed | yes |  |  |
| review-check | outcome | The check says what it carried | The description names what was carried | passed | yes |  |  |
| review-check | outcome | The documentation says when a verdict carries | The documentation gives the rule | passed | yes |  |  |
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
| review-check | scenario | The documentation | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names the owner's one step"` | passed |  | regression | regression |
| review-check | criterion | No pull request code runs | The status workflow, The review event workflow | passed |  |  |  |
| review-check | scenario | The status workflow | `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"` | passed |  | regression | regression |
| review-check | scenario | The review event workflow | `npx vitest run tests/review-check/workflow.test.ts -t "the review event workflow holds no right"` | passed |  | regression | regression |
| review-check | criterion | The check is quick | Nothing to install | passed |  |  |  |
| review-check | scenario | Nothing to install | `npx vitest run tests/review-check/workflow.test.ts -t "the review check installs nothing and stops within two minutes"` | passed |  | regression | regression |
| review-check | criterion | The check's script is a zone | The zone | passed |  |  |  |
| review-check | scenario | The zone | `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"` | passed |  | regression | regression |
| review-check | criterion | The CLI stays as it is | The package | passed |  |  |  |
| review-check | scenario | The package | `npx vitest run tests/review-check/workflow.test.ts -t "the CLI and its dependencies are untouched by the review check"` | passed |  | regression | regression |
| review-check | criterion | A verdict phrase at the start or after the commit reference | A review that names the commit first, A re-review that names the commit first, Two verdict phrases in one first line, A verdict phrase after other words, A verdict in code at the start of the line, A note that a verdict is still awaited, The verdict on a later line | passed |  |  |  |
| review-check | scenario | A review that names the commit first | `npx vitest run tests/review-check/decide.test.ts -t "a review with the verdict after the commit passes"` | passed |  | regression | regression |
| review-check | scenario | A re-review that names the commit first | `npx vitest run tests/review-check/decide.test.ts -t "a re-review with the verdict after the commit passes, bold or not"` | passed |  | regression | regression |
| review-check | scenario | Two verdict phrases in one first line | `npx vitest run tests/review-check/decide.test.ts -t "a first line with two verdict phrases is no verdict"` | passed |  | regression | regression |
| review-check | scenario | A verdict phrase after other words | `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase after words that are no commit reference is none"` | passed |  | regression | regression |
| review-check | scenario | A verdict in code at the start of the line | `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase in code is none, also at the start of the line"` | passed |  | regression | regression |
| review-check | scenario | A note that a verdict is still awaited | `npx vitest run tests/review-check/decide.test.ts -t "a note that a verdict is awaited never passes"` | passed |  | regression | regression |
| review-check | scenario | The verdict on a later line | `npx vitest run tests/review-check/decide.test.ts -t "a verdict only on a later line is none"` | passed |  | regression | regression |
| review-check | criterion | The commit is read as before | A comment with the head in full in the first line, A comment with the head short first and in full later, The base in full before the head, A short hash of another commit | passed |  |  |  |
| review-check | scenario | A comment with the head in full in the first line | `npx vitest run tests/review-check/decide.test.ts -t "a comment that names the head in full before the verdict passes"` | passed |  | regression | regression |
| review-check | scenario | A comment with the head short first and in full later | `npx vitest run tests/review-check/decide.test.ts -t "a short hash before the verdict names no commit"` | passed |  | regression | regression |
| review-check | scenario | The base in full before the head | `npx vitest run tests/review-check/decide.test.ts -t "a full hash of the base before the head names the base"` | passed |  | regression | regression |
| review-check | scenario | A short hash of another commit | `npx vitest run tests/review-check/decide.test.ts -t "a short hash of another commit contradicts nothing"` | passed |  | regression | regression |
| review-check | criterion | Changes requested never passes | Changes requested after the commit, An approval phrase beside changes requested, Every form of changes requested the check names, No first line reads as less than the check read it, No form of changes requested passes | passed |  |  |  |
| review-check | scenario | Changes requested after the commit | `npx vitest run tests/review-check/decide.test.ts -t "a changes requested after the commit fails"` | passed |  | regression | regression |
| review-check | scenario | An approval phrase beside changes requested | `npx vitest run tests/review-check/decide.test.ts -t "an approval phrase beside changes requested is no approval"` | passed |  | regression | regression |
| review-check | scenario | Every form of changes requested the check names | `npx vitest run tests/review-check/decide.test.ts -t "every form of changes requested the check names fails"` | passed |  | regression | regression |
| review-check | scenario | No first line reads as less than the check read it | `npx vitest run tests/review-check/differential.test.ts -t "no first line that the check read as a request for changes, or as no approval, reads as one less now"` | passed |  | regression | regression |
| review-check | scenario | No form of changes requested passes | `npx vitest run tests/review-check/decide.test.ts -t "no form of changes requested passes"` | passed |  | regression | regression |
| review-check | criterion | The documentation says where the verdict is read | The documentation | passed |  |  |  |
| review-check | scenario | The documentation | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict at the start or after the commit reference"` | passed |  | regression | regression |
| review-check | criterion | Nothing else changes | The other rules with the new form | passed |  |  |  |
| review-check | scenario | The other rules with the new form | `npx vitest run tests/review-check/decide.test.ts -t "the new form changes no other rule"` | passed |  | regression | regression |
| review-check | criterion | A carried verdict counts at the head | One clean merge of main, Two merges of main in a row, A file both sides changed, A commit besides the merge, A rebase, Another base branch, Every path counts, The parent order of a merge | passed | yes |  |  |
| review-check | scenario | One clean merge of main | `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over a clean merge of main"` | passed | yes | new | run 2 |
| review-check | scenario | Two merges of main in a row | `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over two merges of main"` | passed | yes | new | run 2 |
| review-check | scenario | A file both sides changed | `npx vitest run tests/review-check/carry.test.ts -t "a file both sides changed carries nothing"` | passed | yes | new | run 2 |
| review-check | scenario | A commit besides the merge | `npx vitest run tests/review-check/carry.test.ts -t "any other commit since the verdict carries nothing"` | passed | yes | new | run 2 |
| review-check | scenario | A rebase | `npx vitest run tests/review-check/carry.test.ts -t "a rebase carries nothing"` | passed | yes | new | run 2 |
| review-check | scenario | Another base branch | `npx vitest run tests/review-check/carry.test.ts -t "a base other than the default branch carries nothing"` | passed | yes | new | run 2 |
| review-check | scenario | Every path counts | `npx vitest run tests/review-check/carry.test.ts -t "every path counts: added, deleted, renamed and mode-only files"` | passed | yes | new | run 2 |
| review-check | scenario | The parent order of a merge | `npx vitest run tests/review-check/carry.test.ts -t "the parent order of a merge does not matter"` | passed | yes | new | run 2 |
| review-check | criterion | A zone both sides touch carries nothing | Both sides in one zone, different files, Main alone touches a zone or the check, The check's own zone, The zones come from the default branch, Zones that cannot be read | passed | yes |  |  |
| review-check | scenario | Both sides in one zone, different files | `npx vitest run tests/review-check/carry.test.ts -t "a zone both sides touch carries nothing"` | passed | yes | new | run 2 |
| review-check | scenario | Main alone touches a zone or the check | `npx vitest run tests/review-check/carry.test.ts -t "a zone only main touches still carries"` | passed | yes | new | run 2 |
| review-check | scenario | The check's own zone | `npx vitest run tests/review-check/carry.test.ts -t "a change of main to the check carries only when the pull request touches none of its zone"` | passed | yes | new | run 2 |
| review-check | scenario | The zones come from the default branch | `npx vitest run tests/review-check/carry.test.ts -t "the zones are read from the default branch"` | passed | yes | new | run 2 |
| review-check | scenario | Zones that cannot be read | `npx vitest run tests/review-check/carry.test.ts -t "zones that cannot be read carry nothing"` | passed | yes | new | run 2 |
| review-check | criterion | A request for changes is carried | Changes requested, then a merge of main, An objection after the approval | passed | yes |  |  |
| review-check | scenario | Changes requested, then a merge of main | `npx vitest run tests/review-check/carry.test.ts -t "a request for changes carries over a merge of main"` | passed | yes | new | run 2 |
| review-check | scenario | An objection after the approval | `npx vitest run tests/review-check/carry.test.ts -t "an objection at a carried commit still blocks"` | passed | yes | new | run 2 |
| review-check | criterion | Only content decides the carry | A merge that keeps a change of its own, Merges that are not of main, Words change nothing | passed | yes |  |  |
| review-check | scenario | A merge that keeps a change of its own | `npx vitest run tests/review-check/carry.test.ts -t "a merge with a change of its own carries nothing"` | passed | yes | new | run 2 |
| review-check | scenario | Merges that are not of main | `npx vitest run tests/review-check/carry.test.ts -t "a merge of another branch or of three parents carries nothing"` | passed | yes | new | run 2 |
| review-check | scenario | Words change nothing | `npx vitest run tests/review-check/carry.test.ts -t "messages, names and pull request text do not change the carry"` | passed | yes | new | run 2 |
| review-check | criterion | CI does not read the carry | The workflows | passed | yes |  |  |
| review-check | scenario | The workflows | `npx vitest run tests/review-check/workflow.test.ts -t "no other workflow reads the review check"` | passed | yes | baseline | baseline |
| review-check | criterion | The description names what was carried | A carried approval, A carry that fails | passed | yes |  |  |
| review-check | scenario | A carried approval | `npx vitest run tests/review-check/carry.test.ts -t "a carried approval names its commit, the head and the merges"` | passed | yes | new | run 2 |
| review-check | scenario | A carry that fails | `npx vitest run tests/review-check/carry.test.ts -t "a failed carry names its first reason"` | passed | yes | new | run 2 |
| review-check | criterion | The documentation gives the rule | The pages | passed | yes |  |  |
| review-check | scenario | The pages | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict carries"` | passed | yes | new | run 2 |
| review-check | constraint | No pull request code runs | No pull request code runs | passed |  |  |  |
| review-check | constraint | Fast enough not to race the merge | The check is quick | passed |  |  |  |
| review-check | constraint | Its code is a zone | The check's script is a zone | passed |  |  |  |
| review-check | constraint | The CLI is unchanged | The CLI stays as it is | passed |  |  |  |
| review-check | constraint | Nothing else changes | Nothing else changes, `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"` | passed | yes | baseline | baseline |
| review-check | constraint | Doubt carries nothing | `npx vitest run tests/review-check/carry.test.ts -t "a carry that cannot be decided is no carry: a failed call, a truncated list, an unreadable file, more than 20 commits"` | passed | yes | new | run 2 |
| review-check | constraint | The carry is bounded and quick | `npx vitest run tests/review-check/carry.test.ts -t "the carry walks at most 20 commits and reads only the API"` | passed | yes | new | run 2 |
| review-check | constraint | The owner patches the check | `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"` | passed | yes | baseline | baseline |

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

- review-check / scenario / The workflows: no workflow read the check before this change, and this change adds none; the check guards that it stays so
- review-check / constraint / Nothing else changes: the check already decides these pull requests; the check keeps the carry from changing any of them
- review-check / constraint / The owner patches the check: the script is already a zone; the check keeps it one, so a change to it stays at high risk

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/review-check/decide.test.ts -t "an approval at the head passes"` | passed | 0 | 5455 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an approval at another commit fails and names both"` | passed | 0 | 4879 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "no verdict fails"` | passed | 0 | 5159 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a later changes requested wins over an earlier approval"` | passed | 0 | 5494 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a comment names its commit by a full hash"` | passed | 0 | 5547 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"` | passed | 0 | 6728 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "the status is set on the head the API gives now"` | passed | 0 | 5552 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "a review event of a fork finds its pull request by head"` | passed | 0 | 5122 ms | 1 |
| `npx vitest run tests/review-check/run.test.ts -t "a comment on an issue decides nothing"` | passed | 0 | 6889 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict that names another commit than its review names none"` | passed | 0 | 6904 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a changes requested in another form after the approval fails"` | passed | 0 | 6049 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict without write access is ignored"` | passed | 0 | 5751 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a changes requested without write access blocks nothing"` | passed | 0 | 6308 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an owner step pull request passes without a verdict"` | passed | 0 | 5429 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "the label or the branch alone does not pass"` | passed | 0 | 5545 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names the owner's one step"` | passed | 0 | 5181 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"` | passed | 0 | 6404 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review event workflow holds no right"` | passed | 0 | 6502 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check installs nothing and stops within two minutes"` | passed | 0 | 6326 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"` | passed | 0 | 5900 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the CLI and its dependencies are untouched by the review check"` | passed | 0 | 6005 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a review with the verdict after the commit passes"` | passed | 0 | 5350 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a re-review with the verdict after the commit passes, bold or not"` | passed | 0 | 5770 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a first line with two verdict phrases is no verdict"` | passed | 0 | 5857 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase after words that are no commit reference is none"` | passed | 0 | 5388 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase in code is none, also at the start of the line"` | passed | 0 | 6487 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a note that a verdict is awaited never passes"` | passed | 0 | 5684 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a verdict only on a later line is none"` | passed | 0 | 5244 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a comment that names the head in full before the verdict passes"` | passed | 0 | 5222 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a short hash before the verdict names no commit"` | passed | 0 | 6246 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a full hash of the base before the head names the base"` | passed | 0 | 5737 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a short hash of another commit contradicts nothing"` | passed | 0 | 5306 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "a changes requested after the commit fails"` | passed | 0 | 5404 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an approval phrase beside changes requested is no approval"` | passed | 0 | 5330 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "every form of changes requested the check names fails"` | passed | 0 | 5907 ms | 1 |
| `npx vitest run tests/review-check/differential.test.ts -t "no first line that the check read as a request for changes, or as no approval, reads as one less now"` | passed | 0 | 6815 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "no form of changes requested passes"` | passed | 0 | 4951 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict at the start or after the commit reference"` | passed | 0 | 5253 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "the new form changes no other rule"` | passed | 0 | 5611 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over a clean merge of main"` | passed | 0 | 6143 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over two merges of main"` | passed | 0 | 6156 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a file both sides changed carries nothing"` | passed | 0 | 6005 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "any other commit since the verdict carries nothing"` | passed | 0 | 6733 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a rebase carries nothing"` | passed | 0 | 8430 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a base other than the default branch carries nothing"` | passed | 0 | 7587 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "every path counts: added, deleted, renamed and mode-only files"` | passed | 0 | 7338 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "the parent order of a merge does not matter"` | passed | 0 | 6051 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a zone both sides touch carries nothing"` | passed | 0 | 6494 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a zone only main touches still carries"` | passed | 0 | 5883 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a change of main to the check carries only when the pull request touches none of its zone"` | passed | 0 | 5202 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "the zones are read from the default branch"` | passed | 0 | 4808 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "zones that cannot be read carry nothing"` | passed | 0 | 5575 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a request for changes carries over a merge of main"` | passed | 0 | 4617 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "an objection at a carried commit still blocks"` | passed | 0 | 5754 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a merge with a change of its own carries nothing"` | passed | 0 | 5786 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a merge of another branch or of three parents carries nothing"` | passed | 0 | 4749 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "messages, names and pull request text do not change the carry"` | passed | 0 | 4860 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "no other workflow reads the review check"` | passed | 0 | 4867 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a carried approval names its commit, the head and the merges"` | passed | 0 | 6097 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a failed carry names its first reason"` | passed | 0 | 5390 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict carries"` | passed | 0 | 5767 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a carry that cannot be decided is no carry: a failed call, a truncated list, an unreadable file, more than 20 commits"` | passed | 0 | 6493 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "the carry walks at most 20 commits and reads only the API"` | passed | 0 | 5940 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"` | passed | 0 | 6200 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 9201 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 11234 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 8051 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 15801 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 6952 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 10334 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 6725 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 13951 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 6384 ms | 1 |

## Dropped checks

None.

## Failures

None.
