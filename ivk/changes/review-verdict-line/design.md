# Design: review-verdict-line

## Approach

Only how `scripts/review-check.mjs` reads a first line changes. `firstLine` (the first
non-empty line, `*`, `_` and backticks taken out) stays as it is. `verdictOf` changes from
"the line starts with a verdict phrase" to:

1. Find every verdict phrase in the line: `\bverdict:\s*(approved|changes requested)\b`,
   case-insensitive, anywhere.
2. Exactly one phrase, `approved`, and the line nowhere says "changes requested" (the same
   `/changes requested/i` the objection rule uses): an approval.
3. Exactly one phrase, `changes requested`: a request for changes.
4. Anything else (no phrase, two or more phrases, an approval phrase beside "changes
   requested"): no verdict.
5. Floor: a line that **starts** with `Verdict: changes requested` is a request for changes,
   whatever follows. That is how the check read it before this change.

`decide`, `commitOf`, the objection rule, the permission lookup, the owner-step rule, `run`
and the workflows are untouched. The commit a verdict names is still the first full hash
in the whole text (comments) or GitHub's `commit_id` (reviews, none when the text's first
full hash is another commit); a short hash still matches nothing, so it names no commit
and contradicts none.

### Why the floor (step 5)

The spec says a first line with two phrases, or with "changes requested" beside its one
phrase, is no verdict. Read literally for a line that starts with `Verdict: changes
requested`, that would turn a request for changes the old check read into no verdict. In
one case that changes the result from fail to pass: an approval at the head, then a
comment that names another commit in full and starts "Verdict: changes requested ...
Verdict: approved". As the latest verdict (old reading) it failed `review`; as no verdict
it is ignored, because the objection rule counts only a first line at the head or naming no
commit. The intent says reading more first lines can turn a missed approval into a pass,
never a request for changes, so the floor keeps every line the old check read as a request
for changes a request for changes. The step only matters for lines that start with the
phrase; "Round 1: Verdict: changes requested. Round 2: **Verdict: approved.**" is still no
verdict, as the spec's scenario says. This is listed as a difference in the pull request.

Why the loosening cannot otherwise turn a refusal into a pass: a line the old check read
as `approved` started with `Verdict: approved`; the new reading of it is `approved` or no
verdict, never a pass where it failed, since dropping an approval can only fail more. A
line the old check read as `changes requested` stays one (step 5). A line the old check
read as no verdict and the new one reads as `changes requested` fails more. Only lines
the old check read as no verdict and the new one reads as `approved` can newly pass, and
those say `Verdict: approved` once and never "changes requested".

## Files

- `scripts/review-check.mjs`: `verdictOf` and its comment. A `force_high` zone; this change
  is `high` with an approved intent.
- `tests/review-check/decide.test.ts`: the spec's scenarios, plus the first lines reviewers
  wrote on this repository's pull requests (read with `gh api`, quoted as written) with the
  reading each gets.
- `tests/review-check/workflow.test.ts`: the documentation scenario; the test that read the
  counter-example in CLAUDE.md as no verdict now reads it as an approval.
- `docs/ci.md` (The review check) and `CLAUDE.md` (Writing a review verdict): the verdict
  phrase counts anywhere in the first line, `Re-review at 1c67f66f. **Verdict:
  approved.**` is an approval, and the advice to start with the verdict stays.

## Out of scope

The workflows (`review.yml`, `review-event.yml`) and everything `decide` does after
reading the line. Phrases other than `Verdict: …` ("**approved**", "Requesting changes")
stay no verdict, as the intent's domain context defines a verdict phrase.
