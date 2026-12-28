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

## ADDED Outcomes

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
A named reviewer's comment on a commit of the pull request is read as a review is, so a
verdict arrives while the factory keeps the pull request's conversation locked (the
owner's decision, 26 December 2026). Only the comment's author as GitHub records it shows
it is the reviewer's, and only the commit GitHub records it on gives its commit; a full
hash in its text naming another commit makes it name none. Such comments are read on
every commit GitHub lists for the pull request, and posting one decides `review` again.
Anyone else's commit comment is ignored.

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
head commit, because GitHub refuses a review there from an account without write access.

### Outcome: The documentation says what the check proves
`docs/ci.md`, the README, `CLAUDE.md` and the comments in the script and the workflow no
longer say that verdicts come from the owner's account. They say that a passing `review`
shows an approval at the head by an account with write access or by a named reviewer
that did not write the pull request, and give the limit under Out of Scope. They say
that a reviewer's verdict decides `review` and nothing else: merging, the `owner-step`
label and every owner step stay the owner's. The rule that nobody posts a verdict on a
pull request they worked on stays.

## MODIFIED Outcomes

### Outcome: Only someone with write access gives a verdict
A review verdict counts only from an account that may push to the repository, or from a
named reviewer. Anyone else's text is ignored.

## MODIFIED Constraints

### Constraint: Nothing else changes
How a first line is read, how an owner-step pull request passes, which events decide the
check (one is added: a comment on a commit), that a lookup which fails counts for nothing, and what code the check runs all stay
as they are. Who may give a verdict changes only by the named reviewers. A pull request
with no merge of main since its latest verdict is decided as before.

### Constraint: The owner patches the check
`scripts/review-check.mjs` is a `force_high` zone deciding a required check, hence
`high` risk. The owner applies the build's changes to it and to the workflow; the agent
writes the tests, the documentation and the patch. The workflow changes only to hand the
reviewers' names to the script and to run on a comment on a commit, and gets no new right. The owner sets the names.

## REPLACED Out of Scope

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
