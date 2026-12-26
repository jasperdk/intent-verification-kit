# owner-only-files

## Intent

The archive job's workflow and script hold a credential that may push to the default branch, so the guard fails every pull request that changes them, label or not. Each change to them leaves the workflow: a patch approved by its sha256, a hand commit by the owner, a failing guard, and a merge through a bypass added to the branch ruleset and taken out again. That happened five times in one week, each time with the whole protection off for the whole pull request.

Since #31, the factory's workers act under a GitHub identity of their own and never hold an owner's token, and every merge to the default branch already needs the owner's approving review as code owner at the head commit (the ruleset `factory gate`). The owner, 26 December 2026, on #31: that review is the review a merge needs; agents never merge; the owner occasionally runs a session as themselves, on purpose.

Success is that a worker's edit to the archive job's script reaches the owner as that same review click, instead of a hand-made edit: the owner changes it through the pull request itself, with no bypass, and the guard lets it through only by an owner's approving review of exactly the commit that merges. The workflow stays as today: the factory does not let its workers change workflow files, and its app has no permission to push them (the owner, 26 December 2026).

An agent must never be able to write the proof. A pull request an owner's account opened or pushed to, as in the owner's own sessions, where an agent may hold that account's token, never takes the route; it goes as today.

## Domain Context

- **Owner-only file:** `.github/workflows/archive.yml` or `scripts/archive-job.mjs`.
- **Route file:** `scripts/archive-job.mjs`, the one owner-only file the route lets through.
- **Owner:** a login under `owners` in `ivk/config.yaml` on the base branch (`owner-identities`).
- **Owner's file approval:** of an owner, the counted review, as `approve-by-review` counts one (the latest review that approves or asks for changes, not dismissed, not edited by another login), when it approves this pull request at its head commit. It is the same review the ruleset `factory gate` requires, with no special first line and no digest (the owner, 26 December 2026): the head commit already fixes the bytes, and nothing else may ride along.
- **Worker login:** a GitHub account that is not in `owners`, a person's or an app's (the factory's workers act as an app).

## Outcomes

### Outcome: An owner's review lets the reviewed file through
Where the route is on, the guard passes the route file when an owner's file approval is at the head commit. It reports a notice naming the review, its commit and the file, and the pull request merges with no bypass. `.github/workflows/archive.yml` keeps its finding as today, whatever the review.

### Outcome: Only a worker's pull request takes the route
The route lets nothing through unless GitHub shows that a worker login opened the pull request and made every push to its branch. A pull request an owner opened or pushed to keeps the finding, whatever the setting says, and goes as today (the owner, 26 December 2026).

### Outcome: Only the bytes that land pass
The finding stays when the head is not the reviewed commit, as after a push or a merge, or when the base branch's tip changed the route file since the merge base, so the merged file is the reviewed one. To hold at the merge, the guard passes only where the default branch requires a branch to be up to date before it merges, a setting the guard reads and fails without. It stays when any owner's counted review asks for changes. The guard reads the review itself and does not rely on the ruleset that also asks for it.

### Outcome: Nothing rides along
A pull request that takes the route changes only the route file; any other file, `.github/workflows/archive.yml` included, keeps the finding. Every other finding is judged as without the route, including those the label covers. *My call (recommended):* the job's tests follow in the next pull request.

### Outcome: The proof is a review, never a commit
No commit author, committer, signature, label, pull request text or repository file proves the owner's decision; only the owner's review does. *My call (recommended):* the worker writes the route file on its branch; the tool-call hook allowing that is a separate `process-hooks` change.

### Outcome: The review verdict is still needed
The owner's file approval is no review verdict, nor the reverse: the `review` check still needs its verdict at the head, from whoever it counts (`reviewer-verdict`).

### Outcome: A review is judged when it is given
Submitting, editing or dismissing a review runs the guard again, from the base branch's definition and tool, as the `review` check is run again through its review relay. The pull request's code is not run. The trigger this needs in `.github/workflows/ivk-guard.yml` is the owner's edit.

### Outcome: The guard names what the owner reviews
The guard's finding for a changed route file names it and the head commit, and says that an owner's approving review at that commit lets it through, or why it cannot (the route is off, an owner opened or pushed, another file rides along). The finding for `.github/workflows/archive.yml` says the route does not cover it.

### Outcome: The route is the owner's, off by default
One boolean in `ivk/config.yaml`, read from the base branch, turns the route on; off by default, and without effect where no `owners` are named. Changing it is a finding only an owner's label turns into a notice. `validate` reports a value that is not a boolean.

### Outcome: The documentation drops the bypass
`docs/ci.md`, `docs/commands/guard.md` and the README describe the route for the archive job's script in place of the hand commit and the bypass, which stay for `.github/workflows/archive.yml` and for a pull request an owner opened or pushed to. They say what the review proves, and that it proves nothing where an agent acts through an owner's account.

## Constraints

### Constraint: Only where workers have their own identity
Built only because the factory's workers act under their own identity and never hold an owner's token, as the owner decided on #31 (26 December 2026). It does not wait for #31 to close, for `reviewer-verdict`, or for `approve-by-review`; *my call (recommended):* whichever of this and `approve-by-review` is built second reuses the first's reading of reviews.

### Constraint: The judge is the base branch
Reviews and settings are read with read access only, by the base branch's guard. A pull request that changes the guard, the setting or `owners` is judged by the rules from before it.

### Constraint: Not knowing fails
When GitHub cannot be asked, or a review's author, state, commit or text, or a push's author, cannot be read, the finding stays and says why.

### Constraint: The rest stays
The installed hooks still change only by `ivk hooks install`. `ivk override` with its companions (#696), `approve-by-review`, `accept`, `verdict`, the `review` check and the label work as before; the label never lets an owner-only file through. Merging stays the owner's. No new runtime dependency.

## Out of Scope

- The agent identity itself (#31), the branch rulesets, and what the factory permits its workers.
- `.github/workflows/archive.yml` on the route: it needs the factory to let workers change it and its app to hold GitHub's `workflows` permission, which the owner does not give now.
- Signed commits, other owner-only files, hosts other than GitHub.

## Ethical Considerations

The owner is affected, and anyone who reads a green guard as proof that the archive job's code was the owner's decision. The harm to avoid is a write credential running code no owner approved; a routine route makes it easier than a rare bypass, so it must not open where an agent can write its proof. The opposite harm is today's: the whole protection off for a whole pull request.
