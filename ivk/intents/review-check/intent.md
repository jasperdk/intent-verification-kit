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

Since the agents got a GitHub identity of their own (#31), the reviewer's verdict no
longer reaches the check. Orchestrator's reviewer and the workers act as one app, which
has no write access as GitHub's collaborator permission reads it, so its verdict counts
for nothing; and the factory locks each worker pull request's conversation, so the review
is refused before that (#770 to #775, #777, #779, #782). The owner copies the reviewer's
first line by hand and posts it, once per head commit. The owner, on 25 December 2026:
"This is way to manual. Find another way to do this" (#783). Success is that a pull
request the reviewer approved at its head gets a passing `review` without the owner
posting anything, and that the code's author can still not be the one who approves it.

## Domain Context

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
A review verdict counts only from an account that may push to the repository, or from a
named reviewer. Anyone else's text is ignored.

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

### Outcome: A named reviewer's verdict counts
A named reviewer is a GitHub login the owner names as one, a person's or an app's. Its
verdict counts in every rule of this check as one from an account with write access does:
how its first line is read, which commit it names, the carry, a later request for changes.
So a pull request whose latest verdict is a named reviewer's approval at the head passes
`review`, and the owner posts nothing.

### Outcome: Only the owner names a reviewer
The names are a repository variable, set in GitHub's settings by an administrator (the
owner's decision, 26 December 2026); no pull request, file, label or comment changes them. With no reviewer
named the check decides every pull request as it does today. A value the check cannot
read for sure names nobody.

### Outcome: A named reviewer may post on the head commit
A named reviewer's comment on a commit of the pull request is read as a review is, so a verdict arrives while the factory keeps the pull request's conversation locked (the owner's decision, 26 December 2026). Only the comment's author as GitHub records it shows it is the reviewer's, and only the commit GitHub records it on gives its commit; a full hash in its text naming another commit makes it name none. Such comments are read on every commit GitHub lists for the pull request, at every event that decides `review`. Anyone else's commit comment is ignored.

### Outcome: A reviewer never approves its own work
A named reviewer's text, a commit comment too, counts for nothing on a pull request it opened, or one where
GitHub gives it as the author or committer of a commit; the same when the commits cannot
all be read. The reviewer acts under a GitHub identity of its own, separate from the
workers' (the owner's decision on #31, 26 December 2026), so only the reviewer's own
identity is compared, and the workers' is never named. An account with write
access is judged as today, whoever wrote the code.

### Outcome: The check says whose verdict it counted
When the verdict that decides `review` is a named reviewer's, the status description says
so and gives the login, as in `approved at 1c67f66f by reviewer <login>`. The log names,
for each login whose text it read, whether it counted by write access, as a named
reviewer, or not at all and why.

### Outcome: The documentation says what the factory provides
`docs/ci.md` names what must hold outside this repository for a reviewer's verdict to
arrive, and that nothing here provides it: the reviewer acts under a GitHub identity of
its own, whose credential no worker holds; the owner names that identity; and, where the
pull request's conversation is locked, the reviewer posts its verdict as a comment on the
head commit, because GitHub refuses a review there from an account without write access,
and then adds the marker label to the pull request so the check reads it at once.

### Outcome: The documentation says what the check proves
`docs/ci.md`, the README, `CLAUDE.md` and the comments in the script and the workflow no
longer say that verdicts come from the owner's account. They say that a passing `review`
shows an approval at the head by an account with write access or by a named reviewer
that did not write the pull request, and give the limit under Out of Scope. They say
that a reviewer's verdict decides `review` and nothing else: merging, the `owner-step`
label and every owner step stay the owner's. The rule that nobody posts a verdict on a
pull request they worked on stays.

### Outcome: The review workflow is valid
GitHub accepts `.github/workflows/review.yml` again, and the `review` status is set on pull requests on every event it was set on before #801, with the named reviewers of `IVK_REVIEWERS` counted. The trigger `commit_comment`, which GitHub Actions does not offer (#813; checked against the source of GitHub's page "Events that trigger workflows" on 28 December 2026), is gone.

### Outcome: A commit comment's verdict counts at the next event
*The orchestrator's call, 28 December 2026, not the owner's words:* a named reviewer's verdict posted as a comment on a commit of the pull request counts at the pull request's next event that decides `review`, and whoever posts it causes that event at once by adding a plain marker label to the pull request (taking it off and adding it again when it is already there). The workflow already runs on a label change, so no event and no schedule is added. The label grants nothing: the check still counts only what a named reviewer wrote, and the label is never `owner-step`. Checked on 28 December 2026: the factory's identity added and removed a label on locked #801, and each change started a guard run; the guard reads only the labels `owner-step` and `ivk-request`, so it treats such a label as nothing. Each label change costs one run of the review workflow and one of the guard.

### Outcome: The documentation says when a commit comment counts
`docs/ci.md` says plainly that GitHub has no workflow event for a comment on a commit, that a verdict posted as one counts at the pull request's next push, label change, comment or review, and how the reviewer causes that event with the label.

### Outcome: A trigger GitHub does not offer fails a test
A test fails when any workflow under `.github/workflows/` names an event that is not one of GitHub Actions' workflow events, or an activity type GitHub does not list for that event. The list in the test names its source, GitHub's page "Events that trigger workflows", and the date it was read. *My call (recommended):* the same test also fails on a workflow that is not valid YAML, a top-level key GitHub does not read, or a job with neither `runs-on` nor `uses`; anything more needs a validator this project does not depend on.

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
How an owner-step pull request passes, which events decide the check (those before #801),
that a lookup which fails counts for nothing, and what code the check
runs all stay as they are. Who may give a verdict changes only by the named reviewers. How a
first line is read stays as it is but for one reading: the two words of "changes requested"
joined by hyphens or dashes read as the words joined by spaces do (outcome "Changes
requested never passes"). A pull request with no merge of main since its latest verdict is
decided as before, but for that reading.

### Constraint: Doubt carries nothing
A failed or truncated API answer, an unreadable file, or more than 20 commits since R
make no carry: the verdict counts only at its own commit, the description says so, and
nothing becomes an error. 20 is above the longest range in the sample (13).

### Constraint: The carry is bounded and quick
Decided by the same base-branch script through GitHub's API, within constraints "Fast
enough not to race the merge" and "No pull request code runs", with no new right or
dependency.

### Constraint: The owner patches the check
`scripts/review-check.mjs` is a `force_high` zone deciding a required check, hence `high` risk. The owner applies the build's changes to it and to the workflow; the agent writes the tests, the documentation and the patch, and writes no file under `.github/workflows/`. The workflow gets no new right.

### Constraint: Main stays green
The tests and documentation that require the invalid trigger change in the same pull request as the owner's patch, so `main` is green at every merge.

### Constraint: The owner applies the reading
`scripts/review-check.mjs` is a `force_high` zone deciding a required check, hence `high`
risk. The owner applies the build's change to it; the agent writes the tests, the
documentation and that change as a patch. No workflow changes.

## Out of Scope

The limit, said plainly: `review` reads who posted a text, never who held the credential.
Anyone holding a token of an account with write access, or a named reviewer's, can post
`Verdict: approved`, and a token that may write statuses can set the status. So `review`
is a proof of review only as far as the factory keeps those credentials from the workers;
this repository cannot check that.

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

Creating the reviewer's identity, giving it a credential, and the factory's lock on a
pull request's conversation (#31, #783): the documentation names them and nothing here
changes them. Reading a verdict from anywhere but a review or comment on the pull request,
or a named reviewer's comment on one of its commits; a commit comment by an account with
write access stays ignored.
Naming reviewers in `ivk/config.yaml` or shipping that to other projects. GitHub's own
required approving review.

## Ethical Considerations

The owner and the agents are affected. The harm to avoid is false comfort: a green
`review` read as proof that someone read the code. Its description says it shows only
that an approval text exists at the head. A carried approval says less: someone read the
pull request's own changes, and nobody read them together with main's new code. So the
description says it was carried, and from which commit, and the documentation says that
CI, not a reviewer, judged the merged code. The opposite harm is blocking honest work, so
every failure names the head and what is missing, a failed carry names why, and an owner
step's pull request is not held up.
