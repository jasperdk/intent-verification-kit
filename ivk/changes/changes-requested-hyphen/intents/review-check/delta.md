# Delta: review-check

## REPLACED Domain Context

- **Review verdict:** a review or comment on a pull request whose first line holds
  exactly one verdict phrase, either at the start of the line or straight after a
  commit reference, and does not otherwise say "changes requested". Not `ivk verdict`,
  which records the owner's verdict on a change in the ledger.
- **Verdict phrase:** `Verdict: approved` or `Verdict: changes requested`, in any case,
  bold or not, with the two words of "changes requested" joined as in the term below.
- **Commit reference:** the opening the reviewers use to name the commit they read:
  "Review of", "Re-review of", "Re-review at" or "Reviewed commit", optionally the
  word "commit", a commit hash, optionally one remark in parentheses, then optionally a
  full stop, colon or comma. Nothing else may stand before a verdict phrase.
- **Says "changes requested":** a first line that holds "change requested", "changes
  requested" or "requesting changes", in any case, with the two words joined by any run of
  spacing, hyphens and dashes, mixed or not (every Unicode dash punctuation character
  counts as a dash), or whose verdict phrase is followed by a question mark.
- **Head commit:** the commit a pull request would merge now.
- **Full hash, short hash:** a commit named by all 40 hexadecimal characters, or by
  fewer.
- **Owner-step pull request:** one an owner step opens, labelled `owner-step`.
- **The `review` check:** the required status the change review-check added.

## MODIFIED Outcomes

### Outcome: Changes requested never passes
A first line that says "changes requested" in any form is never an approval: beside
`Verdict: approved` it is no verdict. A latest verdict that asks for changes, in any form
the check reads, fails `review`, as does a first line asking for changes after the
approval. Words joined by hyphens or dashes read as words joined by spaces do, in every
position: a review or comment posted after the approval, at the head or naming no commit,
whose first line asks for changes in the joined form fails `review` as the spaced form
does, and an approval whose first line mentions an earlier round in the joined form is no
verdict, like one that mentions it with spaces. A line the check read before as a request
for changes stays one. Reading more first lines can turn a missed approval into a pass, or a pass into a
failure, never a request for changes into a pass.

### Outcome: The documented form follows the check
The CI documentation and the agents' rules say that the check reads a verdict phrase at
the start of the first line or straight after a commit reference, show a first line with
the commit before the verdict as an approval, and still advise putting the verdict first.
They say that "changes requested" joined by hyphens or dashes counts as a request, and
that an approval's first line therefore names no earlier request for changes in any form.

## MODIFIED Constraints

### Constraint: Nothing else changes
How an owner-step pull request passes, which events decide the check (one is added: a
comment on a commit), that a lookup which fails counts for nothing, and what code the check
runs all stay as they are. Who may give a verdict changes only by the named reviewers. How a
first line is read stays as it is but for one reading: the two words of "changes requested"
joined by hyphens or dashes read as the words joined by spaces do (outcome "Changes
requested never passes"). A pull request with no merge of main since its latest verdict is
decided as before, but for that reading.

## ADDED Constraints

### Constraint: The owner applies the reading
`scripts/review-check.mjs` is a `force_high` zone deciding a required check, hence `high`
risk. The owner applies the build's change to it; the agent writes the tests, the
documentation and that change as a patch. No workflow changes.
