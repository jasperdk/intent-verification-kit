# review-check

## Intent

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

Every push after a verdict still needs a new one, also a merge of `main` that git made
on its own and that leaves the pull request's own changes as they were reviewed. #688
needed five verdicts, and #650, #667, #686 and #687 three each. Measured on the last 80
merged pull requests, 1 of 60 re-reviews at a new head (#601) differed from the reviewed
head only by such a merge; in 32 more a merge of `main` came together with a fix, which
still needs a review. Success is that the merge-only re-review is not asked again, while
what must never weaken holds: a verdict carries over only when the new head differs from
the reviewed head by merges of the default branch, with no hand-resolved conflict and no
other commit. Anything else needs a fresh review.

## Domain Context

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

## Outcomes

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

### Outcome: Doubt fails
A verdict whose text names another commit than the one GitHub records counts for
neither. A review or comment at the head that says "changes requested" in its first
line, in any form, posted after the approval, makes `review` fail.

### Outcome: Only someone with write access gives a verdict
A review verdict counts only from an account that may push to the repository. Anyone
else's text is ignored.

### Outcome: An owner step's pull request passes
An owner-step pull request, labelled `owner-step` on a branch named `owner-step/…`,
passes `review` without a verdict, and the check says why.

### Outcome: The owner's step is named
The documentation, and the pull request that completes this change, give the one step
the owner takes once: add `review` as a required status check in the `Main` ruleset.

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

### Outcome: A verdict carries over a clean merge of main
A head carries the reviewed commit R only when the base branch is the default branch,
R is in the head's history, and every commit reachable from the head but not from R or the default branch is a clean
merge of main: two parents, R or the merge before it and a commit of the default branch;
no file changed on both sides since their merge base, even where git merges it cleanly;
each file with the pull request side's content where that side changed it, and the
default branch's elsewhere. A rename changes both paths; content includes the mode. A
rebase, a squash or any other commit carries nothing. A carried verdict counts at the
head in every rule of this check.

### Outcome: A zone both sides touch carries nothing
A merge of main carries nothing when the pull request's changes since the merge base and
main's merged changes each touch a file of the same zone, even different files. The zones
are the `force_high` patterns of `ivk/config.yaml` on the default branch when the check
runs, never the pull request's. Main's changes to a zone the pull request does not touch,
or to the check itself, still carry. A zone list that cannot be read or parsed carries
nothing. The failure names the zone.

### Outcome: A request for changes carries too
"Changes requested" at R, as a verdict or a later first line, carries exactly as an
approval does. Merging main never turns a request for changes into a pass.

### Outcome: Nothing written makes a change look like a merge
Only commits, their parents and their files as GitHub returns them decide the carry,
never a commit message, author, date, branch name, pull request text, label, or review
text beyond the verdict and its commit. A "Merge branch 'main'" commit that differs from
the clean merge, a merge of another branch, or one with three parents carries nothing.

### Outcome: CI still judges the merged code
A carried verdict decides only `review`. Every other check runs at the new head, and
nothing reads the carry or skips because of it, so a merge of main that changes how the
reviewed code behaves, breaks a test, or closes a gate is caught there.

### Outcome: The check says what it carried
On a carried approval the description names the reviewed commit, the head and the
merges, as in `approved at 1c67f66f, carried to 9d0f0b8e over 2 merges of main`; the log
names every full hash. A verdict that does not carry gets today's failure plus the first
reason from a fixed list, naming the commit or file. A carried request for changes says so.

### Outcome: The documentation says when a verdict carries
`docs/ci.md`, the README and `CLAUDE.md` give the rule, say a rebase or a merge pushed
with a fix needs a new verdict, and say CI, not a reviewer, judged the code with main's.

## Constraints

### Constraint: No pull request code runs
The check runs only workflow and code from the base branch, as the guard does. It reads
the pull request through GitHub's API and never checks it out. It holds no right but
reading the repository and setting a commit status. A pull request from a fork is
judged the same way.

### Constraint: Fast enough not to race the merge
The status on a new head is set within a minute of the event, so the habit of merging
soon after CI passes meets a failing or pending `review`, not a missing one.

### Constraint: Its code is a zone
The check's script is added to `force_high` in `ivk/config.yaml`, like the workflows.

### Constraint: The CLI is unchanged
No `ivk` command, output or exit code changes, and no runtime dependency is added.

### Constraint: Nothing else changes
Who may give a verdict, how a first line is read, how an owner-step pull request passes,
which events decide the check, that a lookup which fails counts for nothing, and what
code the check runs all stay as they are. A pull request with no merge of main since its
latest verdict is decided as before.

### Constraint: Doubt carries nothing
A failed or truncated API answer, an unreadable file, or more than 20 commits since R
make no carry: the verdict counts only at its own commit, the description says so, and
nothing becomes an error. 20 is above the longest range in the sample (13).

### Constraint: The carry is bounded and quick
Decided by the same base-branch script through GitHub's API, within constraints "Fast
enough not to race the merge" and "No pull request code runs", with no new right or
dependency.

### Constraint: The owner patches the check
`scripts/review-check.mjs` is a `force_high` zone deciding a required check, hence
`high` risk. The owner applies the build's changes to it and to any workflow; the agent
writes the tests, the documentation and the patch. No workflow is meant to change.

## Out of Scope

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

## Ethical Considerations

The owner and the agents are affected. The harm to avoid is false comfort: a green
`review` read as proof that someone read the code. Its description says it shows only
that an approval text exists at the head. A carried approval says less: someone read the
pull request's own changes, and nobody read them together with main's new code. So the
description says it was carried, and from which commit, and the documentation says that
CI, not a reviewer, judged the merged code. The opposite harm is blocking honest work, so
every failure names the head and what is missing, a failed carry names why, and an owner
step's pull request is not held up.
