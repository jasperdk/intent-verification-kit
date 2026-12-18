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
line. Success is also that such an approval passes, while a request for changes, in
any form, still never does.

## REPLACED Domain Context

- **Review verdict:** a review or comment on a pull request whose first line holds
  exactly one verdict phrase, anywhere in the line, and does not otherwise say
  "changes requested". Not `ivk verdict`, which records
  the owner's verdict on a change in the ledger.
- **Verdict phrase:** `Verdict: approved` or `Verdict: changes requested`, in any case,
  bold or not.
- **Head commit:** the commit a pull request would merge now.
- **Full hash, short hash:** a commit named by all 40 hexadecimal characters, or by
  fewer.
- **Owner-step pull request:** one an owner step opens, labelled `owner-step`.
- **The `review` check:** the required status the change review-check added.

## ADDED Outcomes

### Outcome: A verdict anywhere in the first line counts
A review or comment whose first line holds one verdict phrase, and does not otherwise say
"changes requested", is a verdict, wherever the phrase stands, so "Review of 1c67f66f (base 88faefb8). **Verdict: approved.**" reads as
an approval. A first line holding two verdict phrases, the same or different, is no
verdict. A verdict phrase only on a later line is still none.

### Outcome: The verdict's commit is read as before
A comment names the first full hash in its text, and a review the commit GitHub records
for it, or none when that first full hash is another commit. A short hash, before or
after the verdict, names no commit and contradicts none.

### Outcome: Changes requested never passes
A first line that says "changes requested" in any form is never an approval: beside
`Verdict: approved` it is no verdict. A latest
verdict that asks for changes, in any form the check reads, fails `review`, as does a
first line asking for changes after the approval. Reading more first lines can turn a
missed approval into a pass, never a request for changes.

### Outcome: The documented form follows the check
The CI documentation and the agents' rules say that the check reads a verdict phrase
anywhere in the first line, show a first line with the commit before the verdict as an
approval, and still advise putting the verdict first.

## ADDED Constraints

### Constraint: Nothing else changes
Who may give a verdict, how an owner-step pull request passes, which events decide the
check, that a lookup which fails counts for nothing, and what code the check runs all
stay as they are. Only how a first line is read changes.
