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
  requested" or "requesting changes", in any case, with any spacing, hyphens or dashes
  between the two words, or whose verdict phrase is followed by a question mark.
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
approval. Words joined by a hyphen or a dash count as a request just as words joined by
spaces do, so an approval whose first line mentions an earlier round that way is no
verdict, like one that mentions it with spaces. This holds for a later line naming the
head, another commit or none. A line the check read before as a request for changes stays
one. Reading more first lines can turn a missed approval into a pass, or a pass into a
failure, never a request for changes into a pass.

### Outcome: The documented form follows the check
The CI documentation and the agents' rules say that the check reads a verdict phrase at
the start of the first line or straight after a commit reference, show a first line with
the commit before the verdict as an approval, and still advise putting the verdict first.
They say that "changes requested" joined by a hyphen or dash counts as a request, and
that an approval's first line therefore names no earlier request for changes in any form.

## ADDED Constraints

### Constraint: The owner applies the reading
`scripts/review-check.mjs` is a `force_high` zone deciding a required check, hence `high`
risk. The owner applies the build's change to it; the agent writes the tests, the
documentation and that change as a patch. No workflow changes.
