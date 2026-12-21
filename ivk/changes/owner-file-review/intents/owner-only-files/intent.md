# owner-only-files

## Intent

Some files only an owner changes, because they run with more power than a pull request has. Today these are the archive job's workflow and script, which hold a credential that may push to the default branch. The guard fails every pull request that changes them, and the label `owner-step` does not cover it. So each change to them leaves the workflow: an agent writes a patch, reviewers approve it by its sha256, the owner commits it by hand, the guard fails, and the owner merges by adding a bypass to the branch ruleset and taking it out again. That happened five times in one week, and each time the whole protection was off for the whole pull request.

This is for an owner whose agents have a GitHub identity of their own. Success is that the owner changes an owner-only file through the pull request itself, with no bypass. The guard passes that file only when an owner's review names exactly the bytes the pull request gives it, and judges everything else as today.

Gated on agent identity (#31). While agents act through an owner's account, an agent can write each part of any proof: a review in the owner's name, the label, the owners' names, the setting, a commit with any author. The route would then be an agent-settable bypass, which the guard must never have (`guard-hardening`). Today's bypass proves no more, but it is a rare, deliberate act outside the workflow.

## Domain Context

- **Owner-only file:** a file the guard fails in any pull request, with or without the label: `.github/workflows/archive.yml` and `scripts/archive-job.mjs`.
- **Owner:** a GitHub login under `owners` in `ivk/config.yaml` on the base branch (`owner-identities`).
- **Owner-files digest:** one sha256 over the paths and head contents of the owner-only files the pull request changes; a removed file counts as removed. *My call (recommended):* the files, not a patch, whose hash depends on how the diff was made.
- **Owner's file review:** an owner's approving review at the head commit whose first line names the owner-files digest.
- **Counted review:** as in `approve-by-review`: each owner's latest review that approves or asks for changes, not dismissed, not edited by another login.
- **Review verdict:** the reviewer's `Verdict: approved` at the head, read by the `review` check.

## Outcomes

### Outcome: An owner's review lets the reviewed files through
Where the route is on, a pull request that changes owner-only files passes the guard for those files when an owner's counted review approves it at its head commit and names the digest of those files at that head. The guard reports a notice naming the review and the digest. The pull request merges without a ruleset bypass.

### Outcome: Only the reviewed bytes pass
The finding stays when one byte differs from the named digest, when another owner-only file changed, or when the head is not the reviewed commit, as after a push or a merge of the base branch. It also stays when an owner's counted review asks for changes, or names no digest or another one.

### Outcome: Nothing rides along
The owner's file review covers the owner-only files and nothing else. Every other finding is judged as if the route did not exist, including what only the label turns into a notice. *My call (recommended):* the pull request may hold other files; the review verdict at the head covers them, as on #682.

### Outcome: The proof is a review, never a commit
No commit author, committer, signature, label, pull request text or repository file proves the owner's decision; only a review GitHub records from an owner does. Who committed or pushed the files does not matter. *My call (recommended):* the agent applies the reviewed patch, so the owner can decide from a phone. Letting the tool-call hook allow that where the route is on is a change to `process-hooks`, made separately; until then the owner commits the patch, without the bypass.

### Outcome: The review verdict is still needed
The owner's file review is not a review verdict, nor the reverse: the `review` check still needs its verdict at the head. A first line that holds both counts as neither. *My call (recommended):* the verdict is the reviewer's check of the patch, the owner's review the authorisation, so the review requirement stays.

### Outcome: The guard names what the owner reviews
The guard's finding for a changed owner-only file names the owner-files digest at the head and the first line an owner's review needs, so owner and reviewer compare the same number with no command.

### Outcome: The route is the owner's, off by default
One boolean in `ivk/config.yaml`, read from the base branch, turns the route on. It is off by default and has no effect where the base branch names no `owners`. Changing it is a finding only an owner's label turns into a notice, as `owner-identities` checks it. `validate` reports a value that is not a boolean.

### Outcome: The documentation drops the bypass
`docs/ci.md`, `docs/commands/guard.md` and the README describe the route in place of the hand commit and the ruleset bypass. They say the review proves that a login in `owners` approved these bytes at this commit, that it proves nothing where agents act through an owner's account, and that the route stays off until agents have an identity of their own.

## Constraints

### Constraint: Gated on agent identity
Built only after #31 is done here: agents push and review under their own identity, which cannot change rulesets, settings or labels, and `owners` names only the owner. *My call (recommended):* no route before, since an agent could write all of its proof.

### Constraint: The judge is the base branch
The guard of the base branch reads the reviews and the setting from the `pull_request_target` workflow, with read access only. A pull request that changes the guard, the setting or `owners` is judged by the rules from before it.

### Constraint: Not knowing fails
When GitHub cannot be asked, or a review's author, state, commit or text cannot be read, the finding stays and says why.

### Constraint: The list and the other steps stay
The owner-only files are the archive job's two. The installed hooks still change only by `ivk hooks install`. `ivk override` with its companion files (#696), `approve-by-review`, `accept`, `verdict` and the label work as before; the label never lets an owner-only file through. No new runtime dependency.

## Out of Scope

- The agent identity itself (#31).
- The branch ruleset: the kit neither reads nor changes it.
- Signed commits, or a signing key the guard trusts.
- Other owner-only files, and hosts other than GitHub.

## Ethical Considerations

The owner is affected, and anyone who reads a green guard as proof that the archive job's code was the owner's decision. The harm to avoid is the job's write credential running code no owner approved. A routine route makes that harm easier than a rare bypass, so it must not exist where an agent can write its proof. The opposite harm is today's: the whole protection off for a whole pull request, five times a week.
