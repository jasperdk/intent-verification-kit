# Delta: decision-prompts

## ADDED Outcomes

### Outcome: A step that cannot publish asks nothing
The issue: "`ivk approve`, `accept` and `verdict` check before they ask anything that the step can be published on the project's route [...] and say what is missing." On the `github` route in a repository with a remote `origin`, an owner step checks before it asks that git has an identity to commit with and that `gh` is installed and logged in. When one is missing it names each missing thing with what fixes it, asks nothing, records nothing and exits `1`. *My call:* this holds for `approve` (with `--all` too), `accept`, `verdict` and `override`, not only the three the issue names. *My call:* a repository without `origin` keeps its local route, where the decision counts in the folder. *My call:* the message names `--no-pr` and `publish.via` as the ways to record without publishing.

### Outcome: A failed publish records nothing
When a git command fails after the owner answered and before the branch is pushed, the step puts back the files it wrote, says what failed, that nothing was recorded and to run it again. Once the branch is pushed the decision stays recorded, and the step says plainly that it is only in this checkout until the pull request is merged, and prints what remains. *My call:* the record is taken back rather than kept with a warning, as the owner asked, because a record nobody else sees reads as a decision that counts. *My call:* a decision on files that differ from the default branch is still recorded and printed as today: that is the text, not the route.

### Outcome: A sole code owner merges their own step
The documentation says that a repository requiring a code owner's review, where the owner is the only code owner, cannot have the owner approve their own `owner-step` pull request; that this is expected; and how to merge it as an administrator or allow the owner past the rule.

## MODIFIED Constraints

### Constraint: The checkout is left as it was once the pull request is open
Once the pull request is open, the files the step wrote in the owner's checkout are
put back as they were before the step, and files it created are removed, so that
pulling the default branch after the merge does not trip over the same edit left
uncommitted. Only those files are touched, and each only while it still holds exactly
what the step wrote; a file changed since is left as it is and named, with the
command that restores it. The output says so and that the record arrives with the
merge. Until then the decision is in the pull request, not in the checkout. When the
pull request is not opened the written files stay as written, unless a failed publish
took the record back.

### Constraint: Git and gh stay optional
When the project is not in a git repository the step says which files it wrote and
nothing more. When git has no remote `origin`, or `--no-pr` is given, or
`publish.via` is `none`, the step records the decision, makes no branch or commit,
leaves the written files as they are and prints the exact commands that publish it,
with the branch, the files, the commit subject and the label filled in. With a remote
`origin` on the `github` route, a git identity and a logged-in `gh` are needed: what
is missing stops the step before it asks, and a git command that fails before
the push takes the record back. Git and `gh` are programs the tool runs when present, not
runtime dependencies. This replaces, for owner steps, the sentence "Nothing else is
read from git" of the canonical capability `governed-workflow`; that capability is
in the earlier format, cannot take a delta, and is revised when it is next
rewritten.
