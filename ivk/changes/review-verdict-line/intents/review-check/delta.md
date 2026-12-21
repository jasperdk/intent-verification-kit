# Delta: review-check

## REPLACED Intent

The rule that a pull request merges only once the latest review verdict on it says
approved at its head commit is written down, but nothing checks it. On 15 and 16
December 2026, eleven pull requests merged without that verdict (#479, #480, #482,
#488, #489, #505, #511, #520, #531, #534, #536). #488, for one, merged at `7e0856db`;
its last verdict was "changes requested", at `8071840a`.

Success is that this repository's `main` refuses such a merge by accident. One required
check says whether the head has the approval, and its result never comes from code in
the pull request.

Once the check was live, it failed honest approvals. About half of the reviewer's
approvals named the commit before the verdict, as in "Re-review at 1c67f66f.
**Verdict: approved.**", and the check read a verdict only at the start of the first
line. Success is also that such an approval passes, while a line that only mentions a
verdict, such as a quote or a note that one is still missing, gives none, and a request
for changes, in any form, still never passes.

## REPLACED Domain Context

- **Review verdict:** a review or comment on a pull request whose first line holds
  exactly one verdict phrase, either at the start of the line or straight after a
  commit reference, and does not otherwise say "changes requested". Not `ivk verdict`,
  which records the owner's verdict on a change in the ledger.
- **Verdict phrase:** `Verdict: approved` or `Verdict: changes requested`, in any case,
  bold or not.
- **Commit reference:** the opening the reviewers use to name the commit they read:
  "Review of", "Re-review of", "Re-review at" or "Reviewed commit", optionally the
  word "commit", a commit hash, optionally one remark in parentheses, then optionally a
  full stop, colon or comma. Nothing else may stand before a verdict phrase.
- **Says "changes requested":** a first line that holds "change requested", "changes
  requested" or "requesting changes", in any case and with any spacing, or whose verdict
  phrase is followed by a question mark.
- **Head commit:** the commit a pull request would merge now.
- **Full hash, short hash:** a commit named by all 40 hexadecimal characters, or by
  fewer.
- **Owner-step pull request:** one an owner step opens, labelled `owner-step`.
- **The `review` check:** the required status the change review-check added.

## ADDED Outcomes

### Outcome: A verdict after the commit reference counts
A review or comment whose first line holds one verdict phrase, at the start or straight
after a commit reference, and does not otherwise say "changes requested", is a verdict,
so "Review of 1c67f66f (base 88faefb8). **Verdict: approved.**" reads as an approval. A
verdict phrase with any other words before it is none, so a quote of a verdict, a verdict
in code, or a note that a verdict is still missing or not given never counts. A first line
holding two verdict phrases, the same or different, is no verdict. A verdict phrase only
on a later line is still none.

### Outcome: The verdict's commit is read as before
A comment names the first full hash in its text, and a review the commit GitHub records
for it, or none when that first full hash is another commit. A short hash, before or
after the verdict, names no commit and contradicts none.

### Outcome: Changes requested never passes
A first line that says "changes requested" in any form is never an approval: beside
`Verdict: approved` it is no verdict. A latest
verdict that asks for changes, in any form the check reads, fails `review`, as does a
first line asking for changes after the approval. A line the check read before as a
request for changes stays one. Reading more first lines can turn a missed approval into
a pass, never a request for changes.

### Outcome: The documented form follows the check
The CI documentation and the agents' rules say that the check reads a verdict phrase at
the start of the first line or straight after a commit reference, show a first line with
the commit before the verdict as an approval, and still advise putting the verdict first.

## ADDED Constraints

### Constraint: Nothing else changes
Who may give a verdict, how an owner-step pull request passes, which events decide the
check, that a lookup which fails counts for nothing, and what code the check runs all
stay as they are. Only how a first line is read changes.

## REPLACED Out of Scope

The limit, said plainly: every verdict here is posted from the owner's own account,
also by Orchestrator's reviewer, and agents work with that account's token. So
`review` stops an accidental merge, not a deliberate one: anyone holding the token can
post `Verdict: approved` or set the status. It is a reminder that binds, not a proof
of review.

Shipping the check to other projects through `ivk hooks install`; the verdict form is
this repository's convention. Judging what a review says beyond its first line.
Branch protection settings other than the one required check.

Reading what a first line means beyond its words: a request for changes put in other
words ("approved, but please fix the tests first", "not approved"), or a remark in the
parentheses of a commit reference that takes the verdict back, is not recognised. Such
a line still never turns a request for changes the check reads into a pass.
