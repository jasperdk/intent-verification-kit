# Spec: review-check

The workflows run only on GitHub, so the scenarios read the workflow files and run the check's script against a fake GitHub that answers the API calls it makes.

## Criteria

### Criterion: Only an approval at the head passes
Serves: The check passes only on an approval at the head
The check SHALL pass when the latest counted review verdict says approved and names the head commit, and SHALL fail otherwise with a description that names the head and the latest verdict. A review SHALL name the commit GitHub records for it; a comment SHALL name the first full commit hash in its text.

#### Scenario: An approval at the head
- GIVEN a pull request whose latest review says "Verdict: approved" at its head commit
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "an approval at the head passes"`

#### Scenario: An approval at an older commit
- GIVEN a pull request approved at a commit that is no longer its head
- WHEN the check decides
- THEN it fails, and the description names the head and the approved commit
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "an approval at another commit fails and names both"`

#### Scenario: No verdict
- GIVEN a pull request with reviews and comments, none of them a verdict
- WHEN the check decides
- THEN it fails, saying there is no review verdict yet for the head
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "no verdict fails"`

#### Scenario: Changes requested after an approval
- GIVEN an approval at the head, followed by "Verdict: changes requested" at the head
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a later changes requested wins over an earlier approval"`

#### Scenario: A comment names its commit
- GIVEN a comment whose first line is "**Verdict: approved**" and whose text names the head by its full hash, and one that names it only by a short hash
- WHEN the check decides
- THEN the first passes, and the second names no commit and fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a comment names its commit by a full hash"`

### Criterion: Every event decides the current head
Serves: The check follows the pull request
The check SHALL be decided again on a push, a new target, a label change, a posted, edited or dismissed review, and a posted, edited or deleted comment, and SHALL set its result on the head commit the pull request has when it is read.

#### Scenario: The events that start the check
- GIVEN this repository's workflows
- WHEN their triggers are read
- THEN pushes, target and label changes, comments and reviews each start the check
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"`

#### Scenario: The result lands on the head read now
- GIVEN an event that names an older head of a pull request
- WHEN the check runs
- THEN it reads the pull request again and sets the status "review" on the head it has now
- CHECK: `npx vitest run tests/review-check/run.test.ts -t "the status is set on the head the API gives now"`

#### Scenario: A review on a fork's pull request
- GIVEN a finished review event that lists no pull request, as for a fork
- WHEN the check runs
- THEN it decides the open pull request whose head is the event's commit
- CHECK: `npx vitest run tests/review-check/run.test.ts -t "a review event of a fork finds its pull request by head"`

#### Scenario: A comment on an issue
- GIVEN a comment on an issue that is no pull request
- WHEN the check runs
- THEN it sets no status
- CHECK: `npx vitest run tests/review-check/run.test.ts -t "a comment on an issue decides nothing"`

### Criterion: Doubt fails
Serves: Doubt fails
A verdict whose text names another full commit hash than the commit GitHub records for its review SHALL name no commit. After the approval, a counted review or comment whose first line says "changes requested" in any form, at the head or naming no commit, SHALL fail the check.

#### Scenario: Text and review disagree
- GIVEN a review recorded at the head whose text approves another full commit hash
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a verdict that names another commit than its review names none"`

#### Scenario: Changes requested in another form
- GIVEN an approval at the head, then a review at the head whose first line is "Review of the head (base x): **changes requested**"
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a changes requested in another form after the approval fails"`

### Criterion: Only write access counts
Serves: Only someone with write access gives a verdict
A review or comment SHALL count only when GitHub says its author has write, maintain or admin permission on the repository, or when its author is a named reviewer counted for the pull request. Any other answer, or a failed lookup, SHALL make it not count.

#### Scenario: A verdict from someone without write access
- GIVEN an approval at the head from an account with read access only, and one whose permission cannot be read
- WHEN the check decides
- THEN neither counts and the check fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a verdict without write access is ignored"`

#### Scenario: Changes requested without write access
- GIVEN an approval at the head from the owner, then "Verdict: changes requested" from an account without write access
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a changes requested without write access blocks nothing"`

### Criterion: An owner step's pull request passes
Serves: An owner step's pull request passes
A pull request labelled `owner-step` whose head branch starts with `owner-step/` SHALL pass without a verdict, with a description that says so. The label or the branch alone SHALL NOT pass.

#### Scenario: The owner step's pull request
- GIVEN a pull request labelled owner-step on a branch named owner-step/approve-x, without verdicts
- WHEN the check decides
- THEN it passes and says it is an owner step
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "an owner step pull request passes without a verdict"`

#### Scenario: Only one of the two
- GIVEN a pull request with the label on another branch, and one on such a branch without the label
- WHEN the check decides
- THEN both fail
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "the label or the branch alone does not pass"`

### Criterion: The owner's step is written down
Serves: The owner's step is named
The CI documentation SHALL describe the review check, its limit, and the owner's one step: add `review` as a required status check in the `Main` ruleset.

#### Scenario: The documentation
- GIVEN the CI documentation, the README and the agents' rules
- WHEN they are read
- THEN they name the review check, the verdict form, its limit and the owner's one step
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names the owner's one step"`

### Criterion: No pull request code runs
Serves: No pull request code runs
The workflow that sets the status SHALL run only on events that take the workflow from the base branch, SHALL check out only the check's script and nothing of the pull request, SHALL keep no credential in the checkout, and SHALL hold no right but reading and setting commit statuses. The workflow that a review starts SHALL hold no right and run nothing but a message.

#### Scenario: The status workflow
- GIVEN this repository's workflows
- WHEN the one that sets the status is read
- THEN it runs only on base branch events, reads only the base branch's script and holds only the right to set statuses
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"`

#### Scenario: The review event workflow
- GIVEN this repository's workflows
- WHEN the one a review starts is read
- THEN it holds no right, names no secret and runs nothing of the pull request
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review event workflow holds no right"`

### Criterion: The check is quick
Serves: Fast enough not to race the merge
The status workflow SHALL install no package, run one script, and stop within two minutes.

#### Scenario: Nothing to install
- GIVEN the status workflow
- WHEN its steps are read
- THEN it installs nothing, runs one script and has a two minute limit
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check installs nothing and stops within two minutes"`

### Criterion: The check's script is a zone
Serves: Its code is a zone
The project's zones SHALL include the check's script, and a pull request that changes it SHALL need a change at high risk with an approved intent.

#### Scenario: The zone
- GIVEN this repository's config
- WHEN its zones are read
- THEN the check's script and the workflows are zones
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`

### Criterion: The CLI stays as it is
Serves: The CLI is unchanged
No source of the CLI SHALL name the review check, the package SHALL NOT ship it, and the runtime dependencies SHALL stay `commander` and `yaml`.

#### Scenario: The package
- GIVEN the package and the CLI's sources
- WHEN they are read
- THEN the review check is in neither, and the dependencies are the two
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the CLI and its dependencies are untouched by the review check"`
- BASELINE: the CLI never named a review check, and this change adds none; the check guards that it stays so

### Criterion: A verdict phrase at the start or after the commit reference
Serves: A verdict after the commit reference counts
The check SHALL read a review or comment as a verdict when the first non-empty line of its text, with bold, italic and code marks taken out, holds exactly one verdict phrase that does not stand in code, `Verdict: approved` or `Verdict: changes requested` in any case, at the start of the line or with only a commit reference before it, and does not otherwise say "changes requested". A commit reference is "Review of", "Re-review of", "Re-review at" or "Reviewed commit", optionally the word "commit", a commit hash, optionally one remark in parentheses, then optionally a full stop, colon or comma. A verdict phrase with any other words before it SHALL be none. A first line that holds `Verdict: approved` and also says "changes requested" SHALL be no verdict. A first line that holds two or more verdict phrases, the same or different, SHALL be no verdict, and a verdict phrase only on a later line SHALL be none.

#### Scenario: A review that names the commit first
- GIVEN a review at the head whose first line is "Review of 1c67f66f (base 88faefb8, merge of main 3c1d9a02). **Verdict: approved.** Ready to merge."
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a review with the verdict after the commit passes"`

#### Scenario: A re-review that names the commit first
- GIVEN a review at the head whose first line is "Re-review at 1c67f66f. **Verdict: approved.**", and one whose first line is the same without bold
- WHEN the check decides each
- THEN both pass
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a re-review with the verdict after the commit passes, bold or not"`

#### Scenario: Two verdict phrases in one first line
- GIVEN a review at the head whose first line is "Round 1: Verdict: changes requested. Round 2: **Verdict: approved.**", and one whose first line says "Verdict: approved" twice, each the only review
- WHEN the check decides each
- THEN both fail, saying there is no review verdict yet for the head
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a first line with two verdict phrases is no verdict"`

#### Scenario: A verdict phrase after other words
- GIVEN reviews at the head whose first line has the verdict phrase after words that are no commit reference: a negation, a quote, a code span, a blockquote, and a commit reference followed by more words
- WHEN the check decides each
- THEN each fails, saying there is no review verdict yet for the head
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase after words that are no commit reference is none"`

#### Scenario: A verdict in code at the start of the line
- GIVEN a comment that names the head in full and whose first line holds the approval phrase in code: a code span at the start, an indented code block, the info string of a fence of backticks or tildes, a code span that closes on a later line, the phrase split over two code spans, each also behind a loose phrase in the reference's remark, and an indented code block after a lone carriage return; each alone and after a request for changes at an older commit
- WHEN the check decides each
- THEN each fails: a verdict phrase in code is none, wherever it stands
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a verdict phrase in code is none, also at the start of the line"`

#### Scenario: A note that a verdict is still awaited
- GIVEN a comment that names the head in full and says a verdict is still awaited, alone, after a request for changes at an older commit, and after a request for changes at the head
- WHEN the check decides each
- THEN each fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a note that a verdict is awaited never passes"`

#### Scenario: The verdict on a later line
- GIVEN a review at the head whose first line is "Review of 1c67f66f (base 88faefb8)." and whose second line is "**Verdict: approved.**"
- WHEN the check decides
- THEN it fails, saying there is no review verdict yet for the head
- BASELINE: the check read a verdict only at the start of the first line, so a verdict on a later line was none before; the check guards that loosening the first line does not reach the lines after it
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a verdict only on a later line is none"`

### Criterion: The commit is read as before
Serves: The verdict's commit is read as before
A comment SHALL name the first full hash in its text, wherever it stands; a review SHALL name the commit GitHub records for it, and none when the first full hash in its text is another commit. A short hash SHALL name no commit and contradict none.

#### Scenario: A comment with the head in full in the first line
- GIVEN a comment whose first line is "Review of <the head's full hash> (base 88faefb8). **Verdict: approved.**"
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a comment that names the head in full before the verdict passes"`

#### Scenario: A comment with the head short first and in full later
- GIVEN a comment whose first line is "Re-review at <the head's short hash>. **Verdict: approved.**" and whose third line names the head in full, and the same comment without the full hash
- WHEN the check decides each
- THEN the first passes, and the second names no commit and fails
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a short hash before the verdict names no commit"`

#### Scenario: The base in full before the head
- GIVEN a comment whose first line is "Review of <the base's full hash> (head <the head's full hash>). **Verdict: approved.**", and a review at the head with the same first line
- WHEN the check decides each
- THEN both fail, and the descriptions say the latest verdict is approved at the base's short hash for the comment, and at no commit for the review
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a full hash of the base before the head names the base"`

#### Scenario: A short hash of another commit
- GIVEN a review at the head whose first line is "Re-review at 0badc0de. **Verdict: approved.**", where 0badc0de is not the head's short hash
- WHEN the check decides
- THEN it passes: a short hash contradicts nothing
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a short hash of another commit contradicts nothing"`

### Criterion: Changes requested never passes
Serves: Changes requested never passes
A first line says "changes requested" when it holds "change requested", "changes requested" or "requesting changes", in any case, with the two words joined by any run of spacing, hyphens and dashes, mixed or not, or by nothing (every Unicode dash punctuation character counts as a dash), or when its verdict phrase is followed by a question mark. A verdict phrase SHALL read the two words of "changes requested" joined the same way. Such a line SHALL NOT be an approval. A latest verdict that asks for changes SHALL fail the check wherever its phrase stands, and so SHALL a counted first line that says "changes requested" after the approval, at the head or naming no commit. A first line that starts with `Verdict: changes requested`, in any of these joined forms, SHALL be a request for changes whatever follows. A request for changes SHALL become no verdict only through what the check read as a mention of changes requested before this change: a mention with a space, or a second verdict phrase with one.

#### Scenario: Changes requested after the commit
- GIVEN an approval at the head, then a review at the head whose first line is "Re-review at 1c67f66f. **Verdict: changes requested.**"
- WHEN the check decides
- THEN it fails, and the description says the latest verdict is changes requested
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "a changes requested after the commit fails"`

#### Scenario: An approval phrase beside changes requested
- GIVEN a review at the head whose first line is "**Verdict: approved.** The changes requested in round 1 are fixed.", the only review
- WHEN the check decides
- THEN it fails, saying there is no review verdict yet for the head
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "an approval phrase beside changes requested is no approval"`

#### Scenario: Every form of changes requested the check names
- GIVEN an approval at the head, followed by a review or comment at the head whose first line says "changes requested" in each form the check names and the check read as an approval before: a verdict phrase followed by a question mark, "requesting changes", "change requested", "changes" and "requested" with more than one space between them, and with none once marks are taken out (as in GitHub's term with an underscore); a first line in the form "Requesting changes: …" after the approval; and a request for changes after a commit reference whose first line also holds code, or also mentions changes requested in a form only the wider spacing reads (as GitHub's state term), naming another commit, after the approval
- WHEN the check decides each
- THEN each fails, and none of them alone is an approval
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "every form of changes requested the check names fails"`

#### Scenario: Changes requested joined by hyphens or dashes
- GIVEN an approval at the head, followed by a review at the head, a comment naming the head and a comment naming no commit, whose first line asks for changes with the two words joined by a hyphen, two hyphens, each Unicode dash (hyphen, non-breaking hyphen, figure dash, en dash, em dash, horizontal bar, two-em dash, small and full-width hyphen-minus), a dash between spaces, and a run that mixes spaces, a non-breaking space and dashes: as the verdict phrase at the start, in bold, after a commit reference and in capitals, and as "Changes-requested: …", "Requesting-changes …" and "Change-requested …" without a verdict phrase
- WHEN the check decides each
- THEN each fails: the verdict phrase is read as a request for changes and the description says the latest verdict is changes requested, and the words without a phrase are a request for changes after the approval
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "changes requested joined by hyphens or dashes fails"`

#### Scenario: An approval beside changes requested joined by hyphens or dashes
- GIVEN reviews at the head whose first line holds `Verdict: approved` and also changes requested joined by each of those hyphens and dashes: an earlier round fixed, a negated one, "requesting changes" below, one in the commit reference's remark, and a second verdict phrase in the joined form
- WHEN the check decides each, alone and after the same review at an older commit
- THEN each fails, and alone the description says there is no review verdict yet for the head
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "an approval beside changes requested joined by hyphens or dashes is no approval"`

#### Scenario: Other marks and other words leave an approval
- GIVEN reviews at the head whose first line is an approval that also holds "change-request" (no "requested"), "Changes, requested by …" (a comma), "Changes/requested" (a slash) or "Re-requested"
- WHEN the check decides each
- THEN each passes: only spacing, hyphens and dashes join the two words
- BASELINE: these approvals passed before; the check guards that the joined reading reaches no further than the intent's term
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "words joined by other marks, or other words joined by a hyphen, leave an approval"`

#### Scenario: No first line reads as less than the check read it
- GIVEN a generated table of first lines (leading code marks or indents, commit references, every form of the verdict phrase, also joined by hyphens and dashes, and words after it), read by the check as it was before the change review-verdict-line, as main had it after that change's first pull request, as it was before this change, and as it is now
- WHEN each line is read, alone and after an approval at the head, naming the head, another commit or none
- THEN no line that any earlier check read as a request for changes reads as anything else, no line main or the check before this change read as no approval reads as an approval, and no status passes where main's or the one before this change failed for a request for changes
- BASELINE: the earlier readings are frozen copies; the check guards that the joined reading never turns a request for changes into a pass, and now also decides a request for changes after the approval that names no commit
- CHECK: `npx vitest run tests/review-check/differential.test.ts -t "no first line that the check read as a request for changes, or as no approval, reads as one less now"`

#### Scenario: No form of changes requested passes
- GIVEN an approval at the head, followed by a review at the head whose first line asks for changes in each form the check reads: at the start, after the commit, without bold, and in words without the verdict phrase
- WHEN the check decides each
- THEN each fails
- BASELINE: each form already failed, the verdict at the start as the latest verdict and the others as a request for changes after the approval; the check guards that reading more first lines turns none of them into a pass
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "no form of changes requested passes"`

### Criterion: The documentation says where the verdict is read
Serves: The documented form follows the check
The CI documentation and the agents' rules SHALL say that the check reads a verdict phrase at the start of the first line or straight after a commit reference, SHALL show a first line with the commit before the verdict as an approval, and SHALL still advise putting the verdict first. They SHALL say that "changes requested" joined by hyphens or dashes counts as a request for changes, and that an approval's first line therefore never mentions a request for changes in any form.

#### Scenario: The documentation
- GIVEN the CI documentation and the agents' rules
- WHEN they are read
- THEN they say the verdict phrase counts at the start of the first line or straight after a commit reference, show "Re-review at 1c67f66f. **Verdict: approved.**" as an approval, and advise starting the first line with the verdict
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict at the start or after the commit reference"`

#### Scenario: The documentation names the joined form
- GIVEN the CI documentation and the agents' rules
- WHEN they are read
- THEN they say that the two words joined by hyphens or dashes count, show `Verdict: changes-requested` as a request for changes, and say that an approval's first line never mentions a request for changes in any form; and that request, after an approval at the head, fails the check
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads changes requested joined by hyphens or dashes"`

### Criterion: Nothing else changes
Serves: Nothing else changes
With a verdict phrase after the commit, a verdict SHALL still count only from an account with write, maintain or admin permission, and a failed permission lookup SHALL still count for nothing. How an owner-step pull request passes, the events and the code the check runs are kept by the checks review-check already has.

#### Scenario: The other rules with the new form
- GIVEN reviews at the head whose first line is "Re-review at 1c67f66f. **Verdict: approved.**", from an account with read access only, and from one whose permission cannot be read
- WHEN the check decides each
- THEN both fail, as they would with the verdict first
- BASELINE: these rules held before for a verdict at the start of the line; the check guards that they hold for the new form too
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "the new form changes no other rule"`

### Criterion: A carried verdict counts at the head
Serves: The check passes only on an approval at the head, The check follows the pull request, A verdict carries over a clean merge of main
The check SHALL count a verdict at commit R as a verdict at the head when the head carries R. It carries R only when: the base branch is the default branch; R is in the head's history; and every commit reachable from the head and not from R or the default branch has exactly two parents, one R or the merge before it and the other a commit of the default branch, in either order. A commit of the default branch SHALL be one reachable from the base repository's default-branch head when the check runs, never a fork's own branch. For each such merge, no file may be changed both on the pull request's side and on main's side since the merge base of its parents, and every file SHALL have the pull request side's content where that side changed it and the default-branch parent's content elsewhere. A file SHALL be every path in either parent, the merge base or the merge, so an added and a deleted path count. A rename SHALL count as a change of both paths. Content SHALL include the mode, so a change of the mode alone is a change. When more than 20 commits are reachable from the head and not from R or the default branch, the head SHALL NOT carry R; the default branch's commits a merge brings in SHALL NOT count towards the 20. In every other case the verdict SHALL count only at the commit it names.

#### Scenario: One clean merge of main
- GIVEN an approval at R, then a head that is a merge of R and a commit of main, where main changed only files the pull request did not
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over a clean merge of main"`

#### Scenario: Two merges of main in a row
- GIVEN an approval at R, then two clean merges of main, one after the other
- WHEN the check decides
- THEN it passes, naming both merges in the log
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over two merges of main"`

#### Scenario: A file both sides changed
- GIVEN an approval at R, then a merge of main where main and the pull request changed the same file in different lines, so git merges it without a conflict
- WHEN the check decides
- THEN it fails, naming the merge and the file
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a file both sides changed carries nothing"`

#### Scenario: A commit besides the merge
- GIVEN an approval at R, then a commit of the pull request's own and a merge of main, in either order
- WHEN the check decides
- THEN it fails, naming the commit that is no merge of main
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "any other commit since the verdict carries nothing"`

#### Scenario: A rebase
- GIVEN an approval at R, then a head rebased on main, so R is not in its history
- WHEN the check decides
- THEN it fails, saying the commit is not in the head's history
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a rebase carries nothing"`

#### Scenario: Another base branch
- GIVEN an approval at R on a pull request whose base is not the default branch, then a clean merge of that base
- WHEN the check decides
- THEN it fails, saying the base is not the default branch
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a base other than the default branch carries nothing"`

#### Scenario: Every path counts
- GIVEN an approval at R, then clean merges of main where the pull request added a file, main deleted one, main renamed one and the pull request changed only a file's mode; and merges whose only difference from the clean merge is, in turn, an added file, a deleted file, a renamed file and a file whose mode alone changed; and merges where the pull request renamed a file main changed, and where main changed only the mode of a file the pull request changed
- WHEN the check decides each
- THEN the clean merges pass, and each other fails, naming the merge and a file
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "every path counts: added, deleted, renamed and mode-only files"`

#### Scenario: The parent order of a merge
- GIVEN an approval at R, then the same clean merge of main twice, once with R as its first parent and once with main's commit first, and the same merge with a change of its own in both orders
- WHEN the check decides each
- THEN the clean merges both pass and the others both fail with the same reason
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "the parent order of a merge does not matter"`

### Criterion: A zone both sides touch carries nothing
Serves: A zone both sides touch carries nothing
For each merge of main, the check SHALL read the `force_high` patterns from `ivk/config.yaml` at the default branch's head when the check runs, never from the pull request, and SHALL carry nothing when a file the pull request changed since the merge base and a file main's side changed match the same pattern. Main's changes to a zone the pull request does not touch SHALL still carry, including a change to the check itself when the pull request touches none of its zone. A zone list that cannot be read or parsed SHALL carry nothing. The failure SHALL name the zone.

#### Scenario: Both sides in one zone, different files
- GIVEN an approval at R, a zone `src/guard/**` on the default branch, a pull request that changed `src/guard/a.ts`, then a clean merge of main that changed `src/guard/b.ts`
- WHEN the check decides
- THEN it fails, naming the zone
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a zone both sides touch carries nothing"`

#### Scenario: Main alone touches a zone or the check
- GIVEN an approval at R on a pull request that touches no zone, then a clean merge of main that changed a zoned file and the check's script
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a zone only main touches still carries"`

#### Scenario: The check's own zone
- GIVEN an approval at R on a pull request that changed a workflow, then a clean merge of main that changed the review workflow
- WHEN the check decides
- THEN it fails, naming the zone of the workflows
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a change of main to the check carries only when the pull request touches none of its zone"`

#### Scenario: The zones come from the default branch
- GIVEN the same as the first scenario, where the pull request's own `ivk/config.yaml` removes the zone
- WHEN the check decides
- THEN it fails, naming the zone the default branch holds
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "the zones are read from the default branch"`

#### Scenario: Zones that cannot be read
- GIVEN an approval at R and a clean merge of main, where the default branch's `ivk/config.yaml` cannot be read, and then cannot be parsed
- WHEN the check decides each
- THEN each fails, saying the carry could not be decided
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "zones that cannot be read carry nothing"`

### Criterion: A request for changes is carried
Serves: A request for changes carries too
A verdict of "changes requested" at R, and a later first line asking for changes at R, SHALL count at a head that carries R, exactly as an approval does.

#### Scenario: Changes requested, then a merge of main
- GIVEN a latest verdict of changes requested at R, then a clean merge of main
- WHEN the check decides
- THEN it fails, and the description says the request was carried from R to the head
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a request for changes carries over a merge of main"`

#### Scenario: An objection after the approval
- GIVEN an approval at R, then a first line asking for changes at R, then a clean merge of main
- WHEN the check decides
- THEN it fails: changes requested after the approval
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "an objection at a carried commit still blocks"`

### Criterion: Only content decides the carry
Serves: Nothing written makes a change look like a merge
The carry SHALL read only commits, their parents and their files from GitHub, and the default branch's history. No commit message, author, committer, date, branch name, pull request title, body or label, and no review or comment text other than the verdict and the commit it names, SHALL change it.

#### Scenario: A merge that keeps a change of its own
- GIVEN an approval at R, then a commit with the message "Merge branch 'main'" and a main parent whose content differs from git's merge in one file
- WHEN the check decides
- THEN it fails, naming the merge and the file
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a merge with a change of its own carries nothing"`

#### Scenario: Merges that are not of main
- GIVEN an approval at R, then, in turn, a merge of a commit that is not on the default branch, a merge of a fork's own main that the base repository's default branch does not hold, and a merge with three parents
- WHEN the check decides each
- THEN each fails, naming the commit that is no merge of main
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a merge of another branch or of three parents carries nothing"`

#### Scenario: Words change nothing
- GIVEN the same commits twice, with different commit messages, authors, dates, branch names, pull request text and labels other than owner-step
- WHEN the check decides each
- THEN both results are the same
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "messages, names and pull request text do not change the carry"`

### Criterion: CI does not read the carry
Serves: CI still judges the merged code
No workflow other than the review workflow and the review event workflow that starts it SHALL name the review check's script or the status `review`, and no step of CI SHALL depend on it.

#### Scenario: The workflows
- GIVEN this repository's workflows
- WHEN they are read
- THEN only the review workflow runs the check's script, and no other workflow names its status or skips a step on it
- BASELINE: no workflow read the check before this change, and this change adds none; the check guards that it stays so
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "no other workflow reads the review check"`

### Criterion: The description names what was carried
Serves: The check says what it carried
On a carried approval the description SHALL name the reviewed commit, the head and the number of merges of main. The log SHALL name the full hashes of the reviewed commit, each merge and each merge's default-branch parent. When the latest verdict's commit is not carried, the description SHALL keep today's text and add the first reason from the fixed list. When a carried verdict asks for changes, it SHALL say so. No description SHALL exceed GitHub's 140 characters.

#### Scenario: A carried approval
- GIVEN an approval at R carried over two merges of main
- WHEN the check decides
- THEN the description is "approved at <R>, carried to <head> over 2 merges of main", and the log names every full hash
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a carried approval names its commit, the head and the merges"`

#### Scenario: A carry that fails
- GIVEN an approval at R and a head whose path from R holds a commit that is no merge of main
- WHEN the check decides
- THEN the description is today's failure followed by "not carried:" and the reason naming that commit, within 140 characters
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a failed carry names its first reason"`

### Criterion: The documentation gives the rule
Serves: The documentation says when a verdict carries
`docs/ci.md`, the README and `CLAUDE.md` SHALL say that a verdict carries over a merge of main and nothing else, that a rebase never carries, that a merge pushed with a fix needs a new verdict, and that CI, not a reviewer, judges the merged code.

#### Scenario: The pages
- GIVEN the CI documentation, the README and the agents' rules
- WHEN they are read
- THEN each names the carry, the rebase, the merge with a fix and CI's part
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict carries"`

### Criterion: A named reviewer's verdict counts
Serves: A named reviewer's verdict counts, Only someone with write access gives a verdict
A review or comment whose author is a named reviewer counted for the pull request SHALL count in every rule of the check as one from an account with write access does: how its first line is read, which commit it names, the carry and a later request for changes. Logins SHALL be compared without case.

#### Scenario: A named reviewer approves the head
- GIVEN a named reviewer that GitHub says has no write access, and its review "**Verdict: approved.**" at the head
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's approval at the head passes"`

#### Scenario: A named reviewer asks for changes after an approval
- GIVEN an approval at the head by the owner, then a named reviewer's comment at the head whose first line is "Verdict: changes requested"
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's request for changes after an approval fails"`

#### Scenario: A named reviewer's approval carries
- GIVEN a named reviewer's approval at R, then a clean merge of main
- WHEN the check decides
- THEN it passes, carried to the head
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's approval carries over a clean merge of main"`

#### Scenario: The name in another case
- GIVEN the variable names "Proofworks-Reviewer[BOT]" and the review's author is "proofworks-reviewer[bot]"
- WHEN the check decides
- THEN the approval counts
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer is found in any case"`

### Criterion: Only the owner names a reviewer
Serves: Only the owner names a reviewer
The check SHALL take the named reviewers only from the repository variable `IVK_REVIEWERS`, which the base branch's workflow hands to the script: a list of GitHub logins separated by commas or white space. A value with any part that is no GitHub login SHALL name nobody. With no reviewer named, the check SHALL decide every pull request as it did before, with the same calls to GitHub.

#### Scenario: The workflow hands over the variable
- GIVEN this repository's review workflow
- WHEN it is read
- THEN the script gets the variable `IVK_REVIEWERS` and nothing else names a reviewer
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check takes the reviewers from a repository variable"`

#### Scenario: A value that does not read
- GIVEN values such as "reviewer[bot];other", "https://github.com/reviewer", "-reviewer" and "re--viewer"
- WHEN the check reads them
- THEN each names nobody, and a reviewer's approval in such a pull request does not count
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a value that does not read names nobody"`

#### Scenario: Several names
- GIVEN the value "alice, proofworks-reviewer[bot]  bob"
- WHEN the check reads it
- THEN it names the three logins
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "the names are separated by commas or white space"`

#### Scenario: Nobody named
- GIVEN pull requests with reviews, comments, carries and owner steps, and no reviewer named (the variable unset or empty)
- WHEN the check decides each
- THEN it sets the same status and makes the same calls as the check before this change
- BASELINE: the check already decides these pull requests; the check keeps the named reviewers from changing any of them when none is named
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"`

### Criterion: A named reviewer's commit comment is a verdict
Serves: A named reviewer may post on the head commit
A comment on a commit of the pull request SHALL be read as a review is when its author, as GitHub records it, is a named reviewer counted for the pull request; its commit SHALL be the commit GitHub records, or none when the first full hash in its text names another. Anyone else's commit comment SHALL count for nothing. The check SHALL read the comments of every commit GitHub lists for the pull request at every event that decides it.

#### Scenario: An approval on the head commit
- GIVEN a locked conversation and a named reviewer's comment "**Verdict: approved.**" on the head commit
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's comment on the head commit approves it"`

#### Scenario: Anyone else's commit comment
- GIVEN a named reviewer, and an approval as a comment on the head commit by the owner, who has write access, and one by an account that is not named
- WHEN the check decides
- THEN neither counts and the check fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment by anyone but a named reviewer counts for nothing"`

#### Scenario: A commit comment that names another commit
- GIVEN a named reviewer's comment on the head commit whose text approves another full commit hash
- WHEN the check decides
- THEN it names no commit and the check fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment whose text names another commit names none"`

#### Scenario: A commit comment on an older commit
- GIVEN a named reviewer's approval as a comment on R, then a commit of the pull request's own
- WHEN the check decides
- THEN it fails, naming R
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment on an older commit is no approval at the head"`

#### Scenario: A commit comment's approval carries
- GIVEN a named reviewer's approval as a comment on R, then a clean merge of main
- WHEN the check decides
- THEN it passes, carried to the head
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment's approval carries over a clean merge of main"`

#### Scenario: A request for changes on the head commit after an approval
- GIVEN a named reviewer's approval at the head, then its comment on the head commit "Verdict: changes requested"
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a commit comment asking for changes after the approval fails"`

### Criterion: A reviewer never approves its own work
Serves: A reviewer never approves its own work
A named reviewer's review, comment or commit comment SHALL count for nothing on a pull request whose author GitHub gives as that reviewer, or one with a commit whose GitHub author or committer is that reviewer, or one whose commits cannot all be read. An account with write access that is not named SHALL count as before, whoever wrote the code.

#### Scenario: The reviewer opened the pull request
- GIVEN a pull request opened by the named reviewer, and its approval at the head
- WHEN the check decides
- THEN it fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's verdict on a pull request it opened counts for nothing"`

#### Scenario: The reviewer wrote or committed a commit
- GIVEN a pull request with one commit whose GitHub author is the named reviewer, and one with a commit whose GitHub committer is that reviewer, each with that reviewer's approval at the head as a review and as a commit comment
- WHEN the check decides each
- THEN each fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer's verdict on a pull request it has a commit in counts for nothing"`

#### Scenario: The commits cannot all be read
- GIVEN a named reviewer's approval at the head, where listing the pull request's commits fails, and where GitHub lists fewer commits than the pull request has
- WHEN the check decides each
- THEN each fails
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a named reviewer counts for nothing when the commits cannot all be read"`

#### Scenario: A writer beside a named reviewer
- GIVEN a named reviewer, and a pull request opened by the owner with commits by the owner, and the owner's approval at the head
- WHEN the check decides
- THEN it passes, as before
- BASELINE: an account with write access counted before whoever wrote the code; the check keeps naming a reviewer from changing that
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "an account with write access counts as before beside a named reviewer"`

### Criterion: The status names the reviewer
Serves: The check says whose verdict it counted
When the verdict or request for changes that decides the check is a named reviewer's, the status description SHALL end with "by reviewer" and its login. The log SHALL give the named reviewers, and for each login whose text was read whether it counted by write access, as a named reviewer, or not at all and why.

#### Scenario: The description
- GIVEN a named reviewer's approval at the head, its approval carried over a merge of main, and its request for changes
- WHEN the check decides each
- THEN the descriptions read "approved at <head> by reviewer <login>", "approved at <R>, carried to <head> over 1 merge of main by reviewer <login>", and the failure followed by "by reviewer <login>"
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "the description names the reviewer whose verdict decided"`

#### Scenario: The log
- GIVEN texts by the owner, a named reviewer, an excluded named reviewer and an account that is neither
- WHEN the check decides
- THEN the log names the reviewers, and gives for each login whether it counted and why
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "the log says how each login counted"`

### Criterion: The documentation names the factory's part and what the check proves
Serves: The documentation says what the factory provides, The documentation says what the check proves
`docs/ci.md` SHALL name the reviewer's own identity, whose credential no worker holds, the variable that names it, the comment on the head commit for a locked conversation and the marker label the reviewer then adds, and SHALL say that nothing in this repository provides them. `docs/ci.md`, the README, `CLAUDE.md`, the script and the workflow SHALL no longer say that verdicts come from the owner's account. They SHALL say what a passing `review` shows, that it is a proof only as far as the credentials are kept from the workers, and that merging, the `owner-step` label and every owner step stay the owner's.

#### Scenario: What the factory provides
- GIVEN the CI documentation
- WHEN its review check section is read
- THEN it names the reviewer's own identity and credential, the variable `IVK_REVIEWERS`, the comment on the head commit for a locked conversation and the marker label, as the factory's to provide
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation names what the factory provides for a reviewer"`

#### Scenario: What the check proves
- GIVEN the CI documentation, the README, the agents' rules, the script and the workflow
- WHEN they are read
- THEN none says verdicts are posted from the owner's account, and the documentation says what a passing check shows, its limit, and what stays the owner's
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says what a passing review check proves"`

### Criterion: The review workflow runs on events GitHub offers
Serves: The review workflow is valid, Main stays green
The review workflow SHALL run on `pull_request_target`, `issue_comment` and `workflow_run`, with the activity types it had before #801, and on no other event; it SHALL name no `commit_comment` trigger and no concurrency key for a comment's commit.

#### Scenario: The triggers of the review workflow
- GIVEN this repository's review workflow
- WHEN its triggers are read
- THEN they are exactly pushes and other pull request changes, comments, and the end of the review event workflow, as before #801
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs on pushes, reviews, comments and labels"`

### Criterion: Every workflow names only what GitHub offers
Serves: A trigger GitHub does not offer fails a test, The review workflow is valid
A test SHALL read every workflow under `.github/workflows/`, and any workflow file named in `IVK_WORKFLOW_FILES` (a proposed text, outside the repository), and fail when one is not valid YAML, has a top-level key GitHub's workflow syntax does not list, names an event that is not one of GitHub Actions' workflow events, names an activity type GitHub does not list for its event, or has a job with neither `runs-on` nor `uses`. The test SHALL hold GitHub's lists with their source and the date they were read.

#### Scenario: The repository's workflows
- GIVEN this repository's workflows, and texts with `commit_comment`, an unknown activity type, an unknown top-level key, a job without `runs-on`, and YAML that does not read
- WHEN the test reads them
- THEN every workflow of the repository passes, and each of those texts is named with its fault
- CHECK: `npx vitest run tests/review-check/workflow-events.test.ts -t "every workflow names only events and activity types GitHub offers"`

### Criterion: A label change reads a commit comment
Serves: A commit comment's verdict counts at the next event, A named reviewer may post on the head commit
A label change on a pull request SHALL decide it, and the check SHALL then read a named reviewer's comments on the pull request's commits, so the reviewer causes the event at once with a label of its own choosing. The label SHALL count for nothing itself.

#### Scenario: A label after a commit comment
- GIVEN a named reviewer's approval as a comment on the head commit, and a label added to the pull request
- WHEN the check runs on the label event
- THEN it passes, and the same run with the label but no such comment fails
- BASELINE: the check already runs on a label change and reads commit comments; this keeps the route the documentation names
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "a label change picks up a named reviewer's commit comment"`

### Criterion: The documentation says when a commit comment counts
Serves: The documentation says when a commit comment counts, The documentation says what the factory provides
`docs/ci.md` SHALL say that GitHub has no workflow event for a comment on a commit, that such a verdict counts at the pull request's next push, label change, comment or review, that the reviewer causes that event with a marker label (not `owner-step`), that the label grants nothing, and, in the part on what the factory provides, that the reviewer adds that label. No page SHALL name `commit_comment` as an event the check runs on.

#### Scenario: When it counts
- GIVEN the CI documentation and the agents' rules
- WHEN their review check parts are read
- THEN they say when a verdict on a commit counts and how the label causes the event, and name no `commit_comment` trigger
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict on a commit counts"`

## Constraint Checks

### Constraint: Doubt carries nothing
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a carry that cannot be decided is no carry: a failed call, a truncated list, an unreadable file, more than 20 commits"`

### Constraint: The carry is bounded and quick
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "the carry walks at most 20 commits and reads only the API"`

### Constraint: Nothing else changes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"`
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"`
- CHECK: `npx vitest run tests/review-check/differential.test.ts -t "a first line without changes requested joined by hyphens or dashes reads as before"`
- BASELINE: the check already decides these pull requests, and the check before this change is a frozen copy; the checks keep the carry and the named reviewers from changing any decision, and every first line of the table without the joined form, alone and after an approval, read and decided as before, so the joined reading is the only one that changes

### Constraint: The owner patches the check
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"`
- BASELINE: the script and the workflow are already a zone and the workflow already holds one write right; the checks keep both, so the owner's patch stays at high risk and adds no right

### Constraint: The owner applies the reading
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`
- BASELINE: the script is already a zone; the check keeps it one, so a change to it stays at high risk and the owner applies it

## Assumptions

### Assumption: The variable's name and form
The intent names a repository variable and leaves its name and form open. It is `IVK_REVIEWERS`, a list of logins separated by commas or white space, because one variable is easy to set and to read in GitHub's settings. A value that does not read names nobody, as "A value the check cannot read for sure names nobody" asks.

### Assumption: A named reviewer is judged as one
A login that is both named and has write access is judged as a named reviewer: on a pull request it opened or has a commit in, its text counts for nothing. The outcome "A reviewer never approves its own work" says a named reviewer's text counts for nothing there; the stricter reading keeps that true whatever else the login may do.

### Assumption: Has a commit in
"Has a commit in" is read from the commits GitHub lists for the pull request (the commits reachable from the head and not from the base branch), by the GitHub login GitHub links to each commit's author and committer. Main's commits a merge brings in are not the pull request's work and are not listed. GitHub lists at most 250 commits; a pull request with more cannot have them all read, so a named reviewer counts for nothing there.

### Assumption: An edited commit comment waits for the next event
GitHub starts a workflow only when a commit comment is created, not when it is edited or deleted. The check reads the comment's present text at the next event of the pull request. An edit that withdraws an approval therefore does not fail the check until then, and the documentation says so.

### Assumption: The script keeps its commit-comment branch
The script's branch for a `commit_comment` event can no longer run, since no workflow names that event. It is left as it is: removing it would be a second owner's patch to a script `changes-requested-hyphen` is also changing, for code that does nothing. The run test of that branch goes with the scenario it served.

### Assumption: Any label but owner-step
Nothing in the repository reads the marker label, so its name is the factory's to choose; the documentation suggests `review-posted`. Adding a label that is already on the pull request starts no event, so the reviewer takes it off and adds it again.

### Assumption: A joined mention cancels no request for changes
The outcome reads words joined by hyphens or dashes as words joined by spaces, and also says that a line the check read before as a request for changes stays one and that no request for changes turns into a pass. A request for changes after a commit reference becomes no verdict when the rest of its line mentions changes requested with a space; read the same way, a joined mention would turn such requests into no verdict, and a comment naming another commit could then let an earlier approval pass. So a joined mention, like a mention without a space, never cancels a request for changes: the joined reading only adds requests for changes and removes approvals, which keeps both sentences of the outcome.

### Assumption: Dashes are the Unicode dash punctuation characters
The intent counts every Unicode dash punctuation character (general category Pd) as a dash. Characters outside that category that look like a dash, such as the minus sign or a soft hyphen, join nothing; the check reads the category, not a list, so no dash punctuation character is missed.
