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
A review or comment SHALL count only when GitHub says its author has write, maintain or admin permission on the repository. Any other answer, or a failed lookup, SHALL make it not count.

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
A first line says "changes requested" when it holds "change requested", "changes requested" or "requesting changes", in any case and with any spacing, or when its verdict phrase is followed by a question mark. Such a line SHALL NOT be an approval. A latest verdict that asks for changes SHALL fail the check wherever its phrase stands, and so SHALL a counted first line that says "changes requested" after the approval, at the head or naming no commit. A first line that starts with `Verdict: changes requested` SHALL be a request for changes whatever follows.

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

#### Scenario: No first line reads as less than the check read it
- GIVEN a generated table of first lines (leading code marks or indents, commit references, every form of the verdict phrase and words after it), read by the check as it was before this change, as main had it after its first pull request, and as it is now
- WHEN each line is read, alone and after an approval at the head, naming the head, another commit or none
- THEN no line that the check read before or on main as a request for changes reads as anything else, no line main read as no approval reads as an approval, and no status passes where main's failed for a request for changes
- CHECK: `npx vitest run tests/review-check/differential.test.ts -t "no first line that the check read as a request for changes, or as no approval, reads as one less now"`

#### Scenario: No form of changes requested passes
- GIVEN an approval at the head, followed by a review at the head whose first line asks for changes in each form the check reads: at the start, after the commit, without bold, and in words without the verdict phrase
- WHEN the check decides each
- THEN each fails
- BASELINE: each form already failed, the verdict at the start as the latest verdict and the others as a request for changes after the approval; the check guards that reading more first lines turns none of them into a pass
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "no form of changes requested passes"`

### Criterion: The documentation says where the verdict is read
Serves: The documented form follows the check
The CI documentation and the agents' rules SHALL say that the check reads a verdict phrase at the start of the first line or straight after a commit reference, SHALL show a first line with the commit before the verdict as an approval, and SHALL still advise putting the verdict first.

#### Scenario: The documentation
- GIVEN the CI documentation and the agents' rules
- WHEN they are read
- THEN they say the verdict phrase counts at the start of the first line or straight after a commit reference, show "Re-review at 1c67f66f. **Verdict: approved.**" as an approval, and advise starting the first line with the verdict
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation reads a verdict at the start or after the commit reference"`

### Criterion: Nothing else changes
Serves: Nothing else changes
With a verdict phrase after the commit, a verdict SHALL still count only from an account with write, maintain or admin permission, and a failed permission lookup SHALL still count for nothing. How an owner-step pull request passes, the events and the code the check runs are kept by the checks review-check already has.

#### Scenario: The other rules with the new form
- GIVEN reviews at the head whose first line is "Re-review at 1c67f66f. **Verdict: approved.**", from an account with read access only, and from one whose permission cannot be read
- WHEN the check decides each
- THEN both fail, as they would with the verdict first
- BASELINE: these rules held before for a verdict at the start of the line; the check guards that they hold for the new form too
- CHECK: `npx vitest run tests/review-check/decide.test.ts -t "the new form changes no other rule"`
