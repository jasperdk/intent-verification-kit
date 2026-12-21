# Delta: review-check

## MODIFIED Outcomes

### Outcome: The check passes only on an approval at the head
`review` passes when the latest review verdict on the pull request says approved and
names its head commit, or a commit the head carries. It fails otherwise, naming the head
and the latest verdict. A review's commit is the one GitHub records for it; a comment
names a full commit hash.

### Outcome: The check follows the pull request
`review` is decided again when commits are pushed, when a review or comment is posted
or edited, and when a label changes. The result is always set on the current head, so
a push after a verdict leaves `review` failing until a new verdict, unless the new head
carries the commit that verdict names.

## ADDED Outcomes

### Outcome: A verdict carries over a clean merge of main
A head carries the reviewed commit R only when the base branch is the default branch, R
is in the head's history, and every commit reachable from the head but not from R or the
default branch is a clean merge of main. A clean merge of main has exactly two parents:
R or the merge before it, and a commit of the default branch. No file is changed on both
sides since the parents' merge base. Each file has the pull request side's content where
that side changed it, and the default branch's content everywhere else. A rename changes
both paths, and content includes the mode. A rebase, a squash or any other commit carries
nothing. A carried verdict counts at the head in every rule of this check. *My call:* a
file both sides changed carries nothing, even when git merges it without a conflict. Only
the default branch, because each of its commits came through a reviewed pull request.

### Outcome: A request for changes carries too
"Changes requested" at R, as a verdict or a later first line, carries exactly as an
approval does. Merging main never turns a request for changes into a pass.

### Outcome: Nothing written makes a change look like a merge
The carry is decided only from commits, their parents and their files as GitHub returns
them. Commit messages, authors, dates, branch names, pull request text and labels are not
read, and neither is any review or comment text beyond the verdict and its commit. A
"Merge branch 'main'" commit whose content differs from the clean merge carries nothing.
Nor does a merge of a branch not on the default branch, or one with three parents.

### Outcome: CI still judges the merged code
A carried verdict decides only `review`. The tests, `validate`, `verify`, `replay`,
`ledger --check` and the guard run at the new head as at any head, and nothing reads the
carry or skips because of it. So a merge of main that changes how the reviewed code
behaves, a test it breaks, or a gate another archive closes is caught there.

### Outcome: The check says what it carried
On a carried approval the description names the reviewed commit, the head and the
number of merges, as in `approved at 1c67f66f, carried to 9d0f0b8e over 2 merges of
main`. The job's log names every full hash. When the latest verdict's commit is not
carried, the description is today's failure plus the first reason from a fixed list.
For example, a commit that is no merge of main, or a file changed on both sides, each
named. A carried request for changes says it was carried.

### Outcome: The documentation says when a verdict carries
`docs/ci.md`, the README and `CLAUDE.md` give the rule. They say a rebase never carries,
and a merge pushed with a fix needs a new verdict. They also say a carried approval
means nobody reviewed the code together with main's new code: CI judges that.

## ADDED Constraints

### Constraint: Doubt carries nothing
A failed or truncated API answer, a file that cannot be compared, or more than 20
commits since R make no carry. The verdict counts only at its own commit, and the
description says the carry could not be decided. A carry never turns a failure into an
error. *My call:* 20 commits, more than any range between two verdicts in the last 80
merged pull requests (at most 13).

### Constraint: The carry is bounded and quick
It is decided by the same base-branch script through GitHub's API, within constraint
"Fast enough not to race the merge" and constraint "No pull request code runs". It adds
no right and no runtime dependency.

### Constraint: Only the carry changes
Who may give a verdict, how a first line is read, how an owner-step pull request passes,
which events decide the check, and how a verdict at the head is judged stay as they are.
A pull request with no merge of main since its latest verdict is decided as before.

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

Carrying a verdict over anything but a merge of main: a rebase, a conflict resolution,
a merge of another branch, or a commit that only touches files the reviewer would not
care about. Judging whether main's new code changes how the pull request behaves: that
is CI's job at the new head. Carrying a verdict on a pull request whose base is not the
default branch. Running git, or checking out any commit, to decide a carry. Changing
the Main ruleset, for instance to require an up-to-date branch.

## REPLACED Ethical Considerations

The owner and the agents are affected. The harm to avoid is false comfort: a green
`review` read as proof that someone read the code. Its description says it shows only
that an approval text exists at the head. A carried approval says less: someone read the
pull request's own changes, and nobody read them together with main's new code. So the
description says it was carried, and from which commit, and the documentation says that
CI, not a reviewer, judged the merged code. The opposite harm is blocking honest work, so
every failure names the head and what is missing, a failed carry names why, and an owner
step's pull request is not held up.
