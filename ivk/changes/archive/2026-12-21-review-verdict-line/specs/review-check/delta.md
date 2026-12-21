# Spec delta: review-check

## ADDED Criteria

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
