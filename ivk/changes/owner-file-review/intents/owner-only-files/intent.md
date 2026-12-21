# owner-only-files

## Intent

The archive job's workflow and script hold a credential that may push to the default branch, so the guard fails every pull request that changes them, label or not. Each change to them leaves the workflow: a patch approved by its sha256, a hand commit by the owner, a failing guard, and a merge through a bypass added to the branch ruleset and taken out again. That happened five times in one week, each time with the whole protection off for the whole pull request.

This is for an owner whose agents have a GitHub identity of their own. Success is that the owner changes these files through the pull request itself, with no bypass, and that the guard lets through exactly the bytes an owner's review names.

Gated on agent identity (#31). While agents act through an owner's account, an agent can write each part of any proof: the review, the label, `owners`, the setting, any commit. The route would then be an agent-settable bypass, which `guard-hardening` forbids. `approve-by-review` may go first because verify, the review verdict and the archive still follow its approval; here the owner's review is the last protection before code with a write credential.

## Domain Context

- **Owner-only file:** `.github/workflows/archive.yml` or `scripts/archive-job.mjs`.
- **Owner:** a login under `owners` in `ivk/config.yaml` on the base branch (`owner-identities`).
- **Owner-files digest:** the sha256, in 64 lowercase hex digits, of one line per owner-only file the pull request changes, sorted by path: the path, a space, and the sha256 of its bytes at the head or the word `removed`, then a line feed. A file that is not a regular file keeps the finding. *My call (recommended):* files, not a patch, whose hash depends on how the diff was made.
- **Owner's file review:** an approving review on this pull request, by an owner, at its head commit, whose first line is `Owner files: <digest>`.
- **Separate login:** a GitHub user account, never a bot or app account, with write access to the repository, as the `review` check counts a verdict's author, and not in `owners`. *My call (recommended):* rewritten if #31 makes the agents an app.
- **Counted review:** of each owner, the latest review that approves or asks for changes, not dismissed, not edited by another login.

## Outcomes

### Outcome: An owner's review lets the reviewed files through
Where the route is on, the guard passes the owner-only files when an owner's counted review is an owner's file review naming their digest. It reports a notice naming the review and the digest, and the pull request merges with no bypass.

### Outcome: Only separate identities open the route
The route lets nothing through unless GitHub shows that a separate login opened the pull request and made every push to its branch, and that the review verdict at the head is from one. This keeps the route shut only while agents have no separate login of their own; where they share an owner's account it never holds, whatever the setting says.

### Outcome: Only the bytes that land pass
The finding stays when a byte differs from the named digest, when the head is not the reviewed commit, as after a push or a merge, or when the base branch's tip changed an owner-only file since the merge base, so the merged files are the reviewed ones. To hold at the merge, the guard passes only where the default branch requires a branch to be up to date before it merges, a setting the guard reads and fails without. It stays when any owner's counted review asks for changes or is no file review.

### Outcome: Nothing rides along
A pull request that takes the route changes only owner-only files; any other file keeps the finding. Every other finding is judged as without the route, including those the label covers. *My call (recommended):* the job's tests follow in the next pull request.

### Outcome: The proof is a review, never a commit
No commit author, committer, signature, label, pull request text or repository file proves the owner's decision; only the review does. *My call (recommended):* the agent applies the reviewed patch, so the owner can decide from a phone; the tool-call hook allowing it is a separate `process-hooks` change.

### Outcome: The review verdict is still needed
The owner's file review is no review verdict, nor the reverse: the `review` check still needs its verdict at the head. A first line with both counts as neither.

### Outcome: A review is judged when it is given
Submitting, editing or dismissing a review runs the guard again, from the base branch's definition and tool, as the `review` check is run again through its review relay. The pull request's code is not run.

### Outcome: The guard names what the owner reviews
The guard's finding for a changed owner-only file gives the digest at the head and the first line an owner's file review needs.

### Outcome: The route is the owner's, off by default
One boolean in `ivk/config.yaml`, read from the base branch, turns the route on; off by default, and without effect where no `owners` are named. Changing it is a finding only an owner's label turns into a notice. `validate` reports a value that is not a boolean.

### Outcome: The documentation drops the bypass
`docs/ci.md`, `docs/commands/guard.md` and the README describe the route in place of the hand commit and the bypass, say what the review proves, and say it proves nothing while agents share an owner's account.

## Constraints

### Constraint: Gated on agent identity
Approved and built only after #31 is done here. *My call (recommended):* if #31 makes GitHub's own code-owner review the better proof, this intent is rewritten first.

### Constraint: The judge is the base branch
Reviews and settings are read with read access only, by the base branch's guard. A pull request that changes the guard, the setting or `owners` is judged by the rules from before it.

### Constraint: Not knowing fails
When GitHub cannot be asked, or a review's author, state, commit or text cannot be read, the finding stays and says why.

### Constraint: The rest stays
The installed hooks still change only by `ivk hooks install`. `ivk override` with its companions (#696), `approve-by-review`, `accept`, `verdict` and the label work as before; the label never lets an owner-only file through. No new runtime dependency.

## Out of Scope

- The agent identity itself (#31), and changing the branch ruleset.
- Signed commits, other owner-only files, hosts other than GitHub.

## Ethical Considerations

The owner is affected, and anyone who reads a green guard as proof that the archive job's code was the owner's decision. The harm to avoid is a write credential running code no owner approved; a routine route makes it easier than a rare bypass, so it must not open where an agent can write its proof. The opposite harm is today's: the whole protection off for a whole pull request.
