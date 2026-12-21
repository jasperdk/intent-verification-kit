# Design: review-verdict-line

## Approach

Only how `scripts/review-check.mjs` reads a first line changes. `firstLine` (the first
non-empty line, `*`, `_` and backticks taken out) stays as it is. `verdictOf` changes from
"the line starts with a verdict phrase" to:

1. Floor: a line that **starts** with `Verdict: changes requested` is a request for changes,
   whatever follows. That is how the check read it before this change.
2. Find every verdict phrase in the line: `\bverdict:\s*(approved|changes\s*requested)\b`,
   case-insensitive. None is no verdict. Two or more are no verdict, except when none of them
   says approved and at most one is a phrase as the check read it before
   (`changes\s+requested`): then the first is read as the one request for changes. So a
   request for changes is never cancelled by a second phrase that only the wider spacing reads
   (as GitHub's `CHANGES_REQUESTED` once its underscore is taken out).
3. The text before the phrase is empty, or is exactly one commit reference (`REFERENCE`):
   "Review of", "Re-review of", "Re-review at" or "Reviewed commit", optionally "commit", a
   hash of 7 to 40 hexadecimal characters, optionally one remark in parentheses (no nested
   parentheses), then optionally `.`, `:` or `,`. Anything else before it is no verdict. It
   is an allow-list: a negation, a quote, a code span, a blockquote or a note that a verdict
   is still awaited is no verdict without being named.
4. The line does not otherwise say "changes requested" (`saysChangesRequested`): "change
   requested", "changes requested" or "requesting changes", any case and spacing, also none
   (GitHub's `CHANGES_REQUESTED` loses its underscore with the marks), or a
   verdict phrase followed by `?`. For an approval the whole line is tested, with any
   spacing. For a request for changes the line without its own phrase is tested as the check
   read it before (`changes?\s+requested`, `requesting\s+changes`): a mention that only the
   wider spacing reads never turns a request for changes the check read into no verdict.
5. An approval in code is none: a verdict in code never counts. The line as written is
   read for code that holds or opens before the approval phrase: a code span that holds
   `verdict:`, a backtick before the end of the phrase (a span that closes on a later
   line, a fence's info string, a phrase split over two spans), a fence of tildes, or an
   indent of four columns or more (an indented code block), also after a lone carriage return.
   The phrase is the one loose match on the line as written (`verdict`, marks, `:`, marks,
   `approved` as a whole word); none or more than one is code the check cannot place, and the
   approval is none. A code span that holds only a
   hash is no code here, so `` Review of `1c67f66f`. **Verdict: approved.** `` still reads.
   Only an approval is tested this way: a request for changes stays one wherever code
   stands, so the rule never turns a request for changes the check read into a pass.

The objection rule (a counted first line asking for changes after the approval, at the head
or naming no commit) uses the same `saysChangesRequested`, so it also sees "Requesting
changes: …" and the other forms the check names.

`decide`, `commitOf`, the permission lookup, the owner-step rule, `run` and the workflows are
untouched. The commit a verdict names is still the first full hash in the whole text
(comments) or GitHub's `commit_id` (reviews, none when the text's first full hash is another
commit); a short hash still matches nothing, so it names no commit and contradicts none.

### Why the floor (step 1)

Without it a line that starts with `Verdict: changes requested` and also holds a second
phrase or says "changes requested" again would be no verdict. In one case that turns a fail
into a pass: an approval at the head, then a comment that names another commit in full and
starts that way. As the latest verdict (the old reading) it failed `review`; as no verdict
it is ignored, because the objection rule counts only a first line at the head or naming no
commit. The intent says a line the check read before as a request for changes stays one.

### What reading more lines can and cannot pass

Compared with the check before this change, by how the old check read a line:

- **A request for changes** stays one (step 1). The old check read nothing else as one.
- **No verdict.** The new reading is no verdict, a request for changes (fails more), or an
  approval. An approval needs the phrase at the start or after a commit reference, once, and
  no "changes requested" in any form the check names. These are the approvals the change
  sets out to read.
- **An approval** (the line started with `Verdict: approved`). The new reading is an
  approval or no verdict. Dropping it to no verdict can change a result two ways: an earlier
  request for changes becomes the latest verdict (fails more), or an earlier verdict that
  was an approval at the head becomes the latest again. The second can pass where the old
  check failed: an approval at the head, then a comment `Verdict: approved. The changes
  requested at <X in full> are fixed.` that names another commit X. The old check read it as
  an approval at X and failed; the new one reads no verdict, not an objection (it names X),
  and the approval at the head decides. That pass rests on a real approval at the head, and
  the dropped line is no request for changes, so the intent's rule holds: no request for
  changes turns into a pass.

The limit, as the intent's Out of Scope says: a request for changes in other words ("please
fix first", "not approved"), or a remark in a commit reference's parentheses that takes the
verdict back, is not recognised.

## Files

- `scripts/review-check.mjs`: `verdictOf`, `REFERENCE`, `saysChangesRequested`, and
  `asksForChanges`, which now uses `saysChangesRequested`. A `force_high` zone; this change is
  `high` with an approved intent.
- `tests/review-check/decide.test.ts`: the spec's scenarios; the first lines reviewers wrote
  on this repository's pull requests (read with `gh api`, quoted as written) with the
  reading each gets; and the cases a review of the first build found, by category.
- `tests/review-check/workflow.test.ts`: the documentation scenario; the test that read the
  counter-example in CLAUDE.md as no verdict now reads it as an approval.
- `docs/ci.md` (The review check) and `CLAUDE.md` (Writing a review verdict): where the
  phrase is read, the commit reference, the forms of "changes requested", and the advice to
  start with the verdict.

## Out of scope

The workflows (`review.yml`, `review-event.yml`) and everything `decide` does after
reading the line. Phrases other than `Verdict: …` ("**approved**", "Requesting changes" as
an approval's opposite) are no verdict, as the intent's domain context defines a verdict
phrase; "requesting changes" still counts as an objection after an approval.
