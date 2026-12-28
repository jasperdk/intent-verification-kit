# Spec delta: review-check

## MODIFIED Criteria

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

## MODIFIED Constraint Checks

### Constraint: Nothing else changes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"`
- CHECK: `npx vitest run tests/review-check/reviewer.test.ts -t "with no reviewer named every decision and call is as before"`
- CHECK: `npx vitest run tests/review-check/differential.test.ts -t "a first line without changes requested joined by hyphens or dashes reads as before"`
- BASELINE: the check already decides these pull requests, and the check before this change is a frozen copy; the checks keep the carry and the named reviewers from changing any decision, and every first line of the table without the joined form, alone and after an approval, read and decided as before, so the joined reading is the only one that changes

## ADDED Constraint Checks

### Constraint: The owner applies the reading
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`
- BASELINE: the script is already a zone; the check keeps it one, so a change to it stays at high risk and the owner applies it

## ADDED Assumptions

### Assumption: A joined mention cancels no request for changes
The outcome reads words joined by hyphens or dashes as words joined by spaces, and also says that a line the check read before as a request for changes stays one and that no request for changes turns into a pass. A request for changes after a commit reference becomes no verdict when the rest of its line mentions changes requested with a space; read the same way, a joined mention would turn such requests into no verdict, and a comment naming another commit could then let an earlier approval pass. So a joined mention, like a mention without a space, never cancels a request for changes: the joined reading only adds requests for changes and removes approvals, which keeps both sentences of the outcome.

### Assumption: Dashes are the Unicode dash punctuation characters
The intent counts every Unicode dash punctuation character (general category Pd) as a dash. Characters outside that category that look like a dash, such as the minus sign or a soft hyphen, join nothing; the check reads the category, not a list, so no dash punctuation character is missed.
