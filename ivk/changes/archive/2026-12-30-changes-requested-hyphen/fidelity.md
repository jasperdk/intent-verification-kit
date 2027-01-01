# Fidelity: changes-requested-hyphen

Verified: run 4 at 2026-12-30T05:14:53.974Z, 105 of 105 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| review-check | outcome | The check passes only on an approval at the head | Only an approval at the head passes, A carried verdict counts at the head | passed |  |  |  |
| review-check | outcome | The check follows the pull request | Every event decides the current head, A carried verdict counts at the head | passed |  |  |  |
| review-check | outcome | Doubt fails | Doubt fails | passed |  |  |  |
| review-check | outcome | Only someone with write access gives a verdict | Only write access counts, A named reviewer's verdict counts | passed |  |  |  |
| review-check | outcome | An owner step's pull request passes | An owner step's pull request passes | passed |  |  |  |
| review-check | outcome | The owner's step is named | The owner's step is written down | passed |  |  |  |
| review-check | outcome | A verdict after the commit reference counts | A verdict phrase at the start or after the commit reference | passed |  |  |  |
| review-check | outcome | The verdict's commit is read as before | The commit is read as before | passed |  |  |  |
| review-check | outcome | Changes requested never passes | Changes requested never passes | passed | yes |  |  |
| review-check | outcome | The documented form follows the check | The documentation says where the verdict is read | passed | yes |  |  |
| review-check | outcome | A verdict carries over a clean merge of main | A carried verdict counts at the head | passed |  |  |  |
| review-check | outcome | A zone both sides touch carries nothing | A zone both sides touch carries nothing | passed |  |  |  |
| review-check | outcome | A request for changes carries too | A request for changes is carried | passed |  |  |  |
| review-check | outcome | Nothing written makes a change look like a merge | Only content decides the carry | passed |  |  |  |
| review-check | outcome | CI still judges the merged code | CI does not read the carry | passed |  |  |  |
| review-check | outcome | The check says what it carried | The description names what was carried | passed |  |  |  |
| review-check | outcome | The documentation says when a verdict carries | The documentation gives the rule | passed |  |  |  |
| review-check | outcome | A named reviewer's verdict counts | A named reviewer's verdict counts | passed |  |  |  |
| review-check | outcome | Only the owner names a reviewer | Only the owner names a reviewer | passed |  |  |  |
| review-check | outcome | A named reviewer may post on the head commit | A named reviewer's commit comment is a verdict, A label change reads a commit comment | passed |  |  |  |
| review-check | outcome | A reviewer never approves its own work | A reviewer never approves its own work | passed |  |  |  |
| review-check | outcome | The check says whose verdict it counted | The status names the reviewer | passed |  |  |  |
| review-check | outcome | The documentation says what the factory provides | The documentation names the factory's part and what the check proves, The documentation says when a commit comment counts | passed |  |  |  |
| review-check | outcome | The documentation says what the check proves | The documentation names the factory's part and what the check proves | passed |  |  |  |
| review-check | outcome | The review workflow is valid | The review workflow runs on events GitHub offers, Every workflow names only what GitHub offers | passed |  |  |  |
| review-check | outcome | A commit comment's verdict counts at the next event | A label change reads a commit comment | passed |  |  |  |
| review-check | outcome | The documentation says when a commit comment counts | The documentation says when a commit comment counts | passed |  |  |  |
| review-check | outcome | A trigger GitHub does not offer fails a test | Every workflow names only what GitHub offers | passed |  |  |  |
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
| review-check | criterion | Changes requested never passes | Changes requested after the commit, An approval phrase beside changes requested, Every form of changes requested the check names, Changes requested joined by hyphens or dashes, An approval beside changes requested joined by hyphens or dashes, Other marks and other words leave an approval, No first line reads as less than the check read it, No form of changes requested passes | passed | yes |  |  |
| review-check | scenario | Changes requested after the commit | `npx vitest run tests/review-check/decide.test.ts -t "a changes requested after the commit fails"` | passed |  | regression | regression |
| review-check | scenario | An approval phrase beside changes requested | `npx vitest run tests/review-check/decide.test.ts -t "an approval phrase beside changes requested is no approval"` | passed |  | regression | regression |
| review-check | scenario | Every form of changes requested the check names | `npx vitest run tests/review-check/decide.test.ts -t "every form of changes requested the check names fails"` | passed |  | regression | regression |
| review-check | scenario | Changes requested joined by hyphens or dashes | `npx vitest run tests/review-check/decide.test.ts -t "changes requested joined by hyphens or dashes fails"` | passed | yes | new | run 1 |
| review-check | scenario | An approval beside changes requested joined by hyphens or dashes | `npx vitest run tests/review-check/decide.test.ts -t "an approval beside changes requested joined by hyphens or dashes is no approval"` | passed | yes | new | run 1 |
| review-check | scenario | Other marks and other words leave an approval | `npx vitest run tests/review-check/decide.test.ts -t "words joined by other marks, or other words joined by a hyphen, leave an approval"` | passed | yes | baseline | baseline |
| review-check | scenario | No first line reads as less than the check read it | `npx vitest run tests/review-check/differential.test.ts -t "no first line that the check read as a request for changes, or as no approval, reads as one less now"` | passed | yes | baseline | baseline |
| review-check | scenario | No form of changes requested passes | `npx vitest run tests/review-check/decide.test.ts -t "no form of changes requested passes"` | passed |  | regression | regression |
| review-check | criterion | The documentation says where the verdict is read | The documentation, The documentation names the joined form | passed | yes |  |  |
| review-check | scenario | The documentation | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict at the start or after the commit reference"` | passed |  | regression | regression |
| review-check | scenario | The documentation names the joined form | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads changes requested joined by hyphens or dashes"` | passed | yes | new | run 1 |
| review-check | criterion | Nothing else changes | The other rules with the new form | passed |  |  |  |
| review-check | scenario | The other rules with the new form | `npx vitest run tests/review-check/decide.test.ts -t "the new form changes no other rule"` | passed |  | regression | regression |
| review-check | criterion | A carried verdict counts at the head | One clean merge of main, Two merges of main in a row, A file both sides changed, A commit besides the merge, A rebase, Another base branch, Every path counts, The parent order of a merge | passed |  |  |  |
| review-check | scenario | One clean merge of main | `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over a clean merge of main"` | passed |  | regression | regression |
| review-check | scenario | Two merges of main in a row | `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over two merges of main"` | passed |  | regression | regression |
| review-check | scenario | A file both sides changed | `npx vitest run tests/review-check/carry.test.ts -t "a file both sides changed carries nothing"` | passed |  | regression | regression |
| review-check | scenario | A commit besides the merge | `npx vitest run tests/review-check/carry.test.ts -t "any other commit since the verdict carries nothing"` | passed |  | regression | regression |
| review-check | scenario | A rebase | `npx vitest run tests/review-check/carry.test.ts -t "a rebase carries nothing"` | passed |  | regression | regression |
| review-check | scenario | Another base branch | `npx vitest run tests/review-check/carry.test.ts -t "a base other than the default branch carries nothing"` | passed |  | regression | regression |
| review-check | scenario | Every path counts | `npx vitest run tests/review-check/carry.test.ts -t "every path counts: added, deleted, renamed and mode-only files"` | passed |  | regression | regression |
| review-check | scenario | The parent order of a merge | `npx vitest run tests/review-check/carry.test.ts -t "the parent order of a merge does not matter"` | passed |  | regression | regression |
| review-check | criterion | A zone both sides touch carries nothing | Both sides in one zone, different files, Main alone touches a zone or the check, The check's own zone, The zones come from the default branch, Zones that cannot be read | passed |  |  |  |
| review-check | scenario | Both sides in one zone, different files | `npx vitest run tests/review-check/carry.test.ts -t "a zone both sides touch carries nothing"` | passed |  | regression | regression |
| review-check | scenario | Main alone touches a zone or the check | `npx vitest run tests/review-check/carry.test.ts -t "a zone only main touches still carries"` | passed |  | regression | regression |
| review-check | scenario | The check's own zone | `npx vitest run tests/review-check/carry.test.ts -t "a change of main to the check carries only when the pull request touches none of its zone"` | passed |  | regression | regression |
| review-check | scenario | The zones come from the default branch | `npx vitest run tests/review-check/carry.test.ts -t "the zones are read from the default branch"` | passed |  | regression | regression |
| review-check | scenario | Zones that cannot be read | `npx vitest run tests/review-check/carry.test.ts -t "zones that cannot be read carry nothing"` | passed |  | regression | regression |
| review-check | criterion | A request for changes is carried | Changes requested, then a merge of main, An objection after the approval | passed |  |  |  |
| review-check | scenario | Changes requested, then a merge of main | `npx vitest run tests/review-check/carry.test.ts -t "a request for changes carries over a merge of main"` | passed |  | regression | regression |
| review-check | scenario | An objection after the approval | `npx vitest run tests/review-check/carry.test.ts -t "an objection at a carried commit still blocks"` | passed |  | regression | regression |
| review-check | criterion | Only content decides the carry | A merge that keeps a change of its own, Merges that are not of main, Words change nothing | passed |  |  |  |
| review-check | scenario | A merge that keeps a change of its own | `npx vitest run tests/review-check/carry.test.ts -t "a merge with a change of its own carries nothing"` | passed |  | regression | regression |
| review-check | scenario | Merges that are not of main | `npx vitest run tests/review-check/carry.test.ts -t "a merge of another branch or of three parents carries nothing"` | passed |  | regression | regression |
| review-check | scenario | Words change nothing | `npx vitest run tests/review-check/carry.test.ts -t "messages, names and pull request text do not change the carry"` | passed |  | regression | regression |
| review-check | criterion | CI does not read the carry | The workflows | passed |  |  |  |
| review-check | scenario | The workflows | `npx vitest run tests/review-check/workflow.test.ts -t "no other workflow reads the review check"` | passed |  | regression | regression |
| review-check | criterion | The description names what was carried | A carried approval, A carry that fails | passed |  |  |  |
| review-check | scenario | A carried approval | `npx vitest run tests/review-check/carry.test.ts -t "a carried approval names its commit, the head and the merges"` | passed |  | regression | regression |
| review-check | scenario | A carry that fails | `npx vitest run tests/review-check/carry.test.ts -t "a failed carry names its first reason"` | passed |  | regression | regression |
| review-check | criterion | The documentation gives the rule | The pages | passed |  |  |  |
| review-check | scenario | The pages | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict carries"` | passed |  | regression | regression |
| review-check | criterion | A named reviewer's verdict counts | A named reviewer approves the head, A named reviewer asks for changes after an approval, A named reviewer's approval carries, The name in another case | passed |  |  |  |
| review-check | scenario | A named reviewer approves the head | `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's approval at the head passes"` | passed |  | regression | regression |
| review-check | scenario | A named reviewer asks for changes after an approval | `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's request for changes after an approval fails"` | passed |  | regression | regression |
| review-check | scenario | A named reviewer's approval carries | `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's approval carries over a clean merge of main"` | passed |  | regression | regression |
| review-check | scenario | The name in another case | `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer is found in any case"` | passed |  | regression | regression |
| review-check | criterion | Only the owner names a reviewer | The workflow hands over the variable, A value that does not read, Several names, Nobody named | passed |  |  |  |
| review-check | scenario | The workflow hands over the variable | `npx vitest run tests/review-check/workflow.test.ts -t "the review check takes the reviewers from a repository variable"` | passed |  | regression | regression |
| review-check | scenario | A value that does not read | `npx vitest run tests/review-check/reviewer.test.ts -t "a value that does not read names nobody"` | passed |  | regression | regression |
| review-check | scenario | Several names | `npx vitest run tests/review-check/reviewer.test.ts -t "the names are separated by commas or white space"` | passed |  | regression | regression |
| review-check | scenario | Nobody named | `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"` | passed |  | regression | regression |
| review-check | criterion | A named reviewer's commit comment is a verdict | An approval on the head commit, Anyone else's commit comment, A commit comment that names another commit, A commit comment on an older commit, A commit comment's approval carries, A request for changes on the head commit after an approval | passed |  |  |  |
| review-check | scenario | An approval on the head commit | `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's comment on the head commit approves it"` | passed |  | regression | regression |
| review-check | scenario | Anyone else's commit comment | `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment by anyone but a named reviewer counts for nothing"` | passed |  | regression | regression |
| review-check | scenario | A commit comment that names another commit | `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment whose text names another commit names none"` | passed |  | regression | regression |
| review-check | scenario | A commit comment on an older commit | `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment on an older commit is no approval at the head"` | passed |  | regression | regression |
| review-check | scenario | A commit comment's approval carries | `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment's approval carries over a clean merge of main"` | passed |  | regression | regression |
| review-check | scenario | A request for changes on the head commit after an approval | `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment asking for changes after the approval fails"` | passed |  | regression | regression |
| review-check | criterion | A reviewer never approves its own work | The reviewer opened the pull request, The reviewer wrote or committed a commit, The commits cannot all be read, A writer beside a named reviewer | passed |  |  |  |
| review-check | scenario | The reviewer opened the pull request | `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's verdict on a pull request it opened counts for nothing"` | passed |  | regression | regression |
| review-check | scenario | The reviewer wrote or committed a commit | `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's verdict on a pull request it has a commit in counts for nothing"` | passed |  | regression | regression |
| review-check | scenario | The commits cannot all be read | `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer counts for nothing when the commits cannot all be read"` | passed |  | regression | regression |
| review-check | scenario | A writer beside a named reviewer | `npx vitest run tests/review-check/reviewer.test.ts -t "an account with write access counts as before beside a named reviewer"` | passed |  | regression | regression |
| review-check | criterion | The status names the reviewer | The description, The log | passed |  |  |  |
| review-check | scenario | The description | `npx vitest run tests/review-check/reviewer.test.ts -t "the description names the reviewer whose verdict decided"` | passed |  | regression | regression |
| review-check | scenario | The log | `npx vitest run tests/review-check/reviewer.test.ts -t "the log says how each login counted"` | passed |  | regression | regression |
| review-check | criterion | The documentation names the factory's part and what the check proves | What the factory provides, What the check proves | passed |  |  |  |
| review-check | scenario | What the factory provides | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names what the factory provides for a reviewer"` | passed |  | regression | regression |
| review-check | scenario | What the check proves | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says what a passing review check proves"` | passed |  | regression | regression |
| review-check | criterion | The review workflow runs on events GitHub offers | The triggers of the review workflow | passed |  |  |  |
| review-check | scenario | The triggers of the review workflow | `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"` | passed |  | regression | regression |
| review-check | criterion | Every workflow names only what GitHub offers | The repository's workflows | passed |  |  |  |
| review-check | scenario | The repository's workflows | `npx vitest run tests/review-check/workflow-events.test.ts -t "every workflow names only events and activity types GitHub offers"` | passed |  | regression | regression |
| review-check | criterion | A label change reads a commit comment | A label after a commit comment | passed |  |  |  |
| review-check | scenario | A label after a commit comment | `npx vitest run tests/review-check/reviewer.test.ts -t "a label change picks up a named reviewer's commit comment"` | passed |  | regression | regression |
| review-check | criterion | The documentation says when a commit comment counts | When it counts | passed |  |  |  |
| review-check | scenario | When it counts | `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict on a commit counts"` | passed |  | regression | regression |
| review-check | constraint | No pull request code runs | No pull request code runs | passed |  |  |  |
| review-check | constraint | Fast enough not to race the merge | The check is quick | passed |  |  |  |
| review-check | constraint | Its code is a zone | The check's script is a zone | passed |  |  |  |
| review-check | constraint | The CLI is unchanged | The CLI stays as it is | passed |  |  |  |
| review-check | constraint | Nothing else changes | Nothing else changes, `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"`, `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"`, `npx vitest run tests/review-check/differential.test.ts -t "a first line without changes requested joined by hyphens or dashes reads as before"` | passed | yes | baseline | baseline |
| review-check | constraint | Doubt carries nothing | `npx vitest run tests/review-check/carry.test.ts -t "a carry that cannot be decided is no carry: a failed call, a truncated list, an unreadable file, more than 20 commits"` | passed |  | regression | regression |
| review-check | constraint | The carry is bounded and quick | `npx vitest run tests/review-check/carry.test.ts -t "the carry walks at most 20 commits and reads only the API"` | passed |  | regression | regression |
| review-check | constraint | The owner patches the check | `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`, `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"` | passed |  | regression | regression |
| review-check | constraint | Main stays green | The review workflow runs on events GitHub offers | passed |  |  |  |
| review-check | constraint | The owner applies the reading | `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"` | passed | yes | baseline | baseline |
| review-check | assumption | The variable's name and form |  |  |  |  |  |
| review-check | assumption | A named reviewer is judged as one |  |  |  |  |  |
| review-check | assumption | Has a commit in |  |  |  |  |  |
| review-check | assumption | An edited commit comment waits for the next event |  |  |  |  |  |
| review-check | assumption | The script keeps its commit-comment branch |  |  |  |  |  |
| review-check | assumption | Any label but owner-step |  |  |  |  |  |
| review-check | assumption | A joined mention cancels no request for changes |  |  | yes |  |  |
| review-check | assumption | Dashes are the Unicode dash punctuation characters |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Owner prompts are built once | project | current | `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: review-check#R13 "Changes requested never passes"
- Revises criterion: review-check#R14 "The documentation says where the verdict is read"

## Baselines

- review-check / scenario / Other marks and other words leave an approval: these approvals passed before; the check guards that the joined reading reaches no further than the intent's term
- review-check / scenario / No first line reads as less than the check read it: the earlier readings are frozen copies; the check guards that the joined reading never turns a request for changes into a pass, and now also decides a request for changes after the approval that names no commit
- review-check / constraint / Nothing else changes: the check already decides these pull requests, and the check before this change is a frozen copy; the checks keep the carry and the named reviewers from changing any decision, and every first line of the table without the joined form, alone and after an approval, read and decided as before, so the joined reading is the only one that changes
- review-check / constraint / The owner applies the reading: the script is already a zone; the check keeps it one, so a change to it stays at high risk and the owner applies it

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
| `npx vitest run tests/review-check/decide.test.ts -t "changes requested joined by hyphens or dashes fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "an approval beside changes requested joined by hyphens or dashes is no approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "words joined by other marks, or other words joined by a hyphen, leave an approval"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/differential.test.ts -t "no first line that the check read as a request for changes, or as no approval, reads as one less now"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "no form of changes requested passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict at the start or after the commit reference"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads changes requested joined by hyphens or dashes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/decide.test.ts -t "the new form changes no other rule"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over a clean merge of main"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over two merges of main"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a file both sides changed carries nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "any other commit since the verdict carries nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a rebase carries nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a base other than the default branch carries nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "every path counts: added, deleted, renamed and mode-only files"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "the parent order of a merge does not matter"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a zone both sides touch carries nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a zone only main touches still carries"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a change of main to the check carries only when the pull request touches none of its zone"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "the zones are read from the default branch"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "zones that cannot be read carry nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a request for changes carries over a merge of main"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "an objection at a carried commit still blocks"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a merge with a change of its own carries nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a merge of another branch or of three parents carries nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "messages, names and pull request text do not change the carry"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "no other workflow reads the review check"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a carried approval names its commit, the head and the merges"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a failed carry names its first reason"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict carries"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's approval at the head passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's request for changes after an approval fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's approval carries over a clean merge of main"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer is found in any case"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the review check takes the reviewers from a repository variable"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a value that does not read names nobody"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "the names are separated by commas or white space"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's comment on the head commit approves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment by anyone but a named reviewer counts for nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment whose text names another commit names none"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment on an older commit is no approval at the head"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment's approval carries over a clean merge of main"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment asking for changes after the approval fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's verdict on a pull request it opened counts for nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's verdict on a pull request it has a commit in counts for nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer counts for nothing when the commits cannot all be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "an account with write access counts as before beside a named reviewer"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "the description names the reviewer whose verdict decided"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "the log says how each login counted"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names what the factory provides for a reviewer"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says what a passing review check proves"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow-events.test.ts -t "every workflow names only events and activity types GitHub offers"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/reviewer.test.ts -t "a label change picks up a named reviewer's commit comment"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict on a commit counts"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "a carry that cannot be decided is no carry: a failed call, a truncated list, an unreadable file, more than 20 commits"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "the carry walks at most 20 commits and reads only the API"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/review-check/differential.test.ts -t "a first line without changes requested joined by hyphens or dashes reads as before"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 0 ms | 1 |

## Dropped checks

- `npx vitest run tests/review-check/run.test.ts -t "a comment on a commit decides the open pull requests that hold it"`: last run in run 3, passed

## Failures

None.
