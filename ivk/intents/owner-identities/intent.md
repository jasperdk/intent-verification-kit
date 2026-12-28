# owner-identities

## Intent

The guard takes the label `owner-step` as proof that the owner made a pull request. But anyone who can label a pull request can add it, and an agent can too (#31).

This is for an owner whose agents work under a GitHub identity of their own. Success is that the guard accepts an owner's step only when GitHub says an owner made it.

Today the guard trusts the label alone.

## Domain Context

- **Guard:** compares a pull request with its base branch.
- **Owner step:** a command only the owner runs at a terminal, which records a decision and opens a pull request with the label.
- **Label:** `owner-step`, which turns the findings an owner step causes into notices.
- **Owner identity:** the GitHub login of a person who may make an owner step, named in the project's settings.
- **Base branch:** the branch a pull request asks to be merged into.

## Outcomes

### Outcome: A project names its owners
A project can name its owners' GitHub identities.

### Outcome: Only an owner's step is accepted
The guard accepts an owner's step only when GitHub says one of them opened the pull request and added the `owner-step` label.

### Outcome: The names come from the base branch
The names are read from the base branch.

### Outcome: Changing the names is an owner's step
Adding, changing or removing the owners' names is itself an owner's step. Otherwise a merged pull request could name anyone.

### Outcome: Another's push ends the acceptance
If someone other than a named owner pushes after the label was added, the guard no longer accepts the owner's step.

### Outcome: GitHub says who marked a request
Where the base branch's policy requires a request, the guard asks GitHub what each request a pull request relies on is, where, who labelled, renamed or changed it when, and how it was closed, judged by the base branch's names. *My call:* the guard workflow `ivk hooks install` writes then gets read access to issues, and nothing more.

### Outcome: This repository names its owners
This repository's `ivk/config.yaml` names its owners, so the guard here counts the label `owner-step` only from them, and the guard workflow has the read access that needs. The owner makes both edits in an owner step; an agent never does.

### Outcome: An owner approves an intent by a review
Where the route is on, an owner approves a change's intent by an approving review, in the GitHub web or mobile app, of a pull request that adds or changes that change's files under `intents/`, the review's first line being `Approve intent: <change-id>`. After the merge, the approval is recorded on the default branch with no terminal and no `owner-step` pull request, and `ivk gate <change> intent` exits `0`. An approving review without that line records nothing. *My call:* whoever may merge the pull request merges it.

### Outcome: Only what the review saw is approved
An approval is recorded only when the change's digest, `base` and bound items are the same at the merge as at the commit of every owner's counted review naming the change, as `ivk approve` would record them. Only a pull request merged into the default branch counts. An intent already on the default branch stays with `ivk approve`.

### Outcome: Only a named owner's review counts
Only reviews from logins in `owners` count. Of each owner, the latest review that approves or asks for changes counts; comment reviews and dismissed reviews do not. If any owner's counted review asks for changes, nothing is recorded. A review whose text was last edited by another login, or after the merge, records nothing.

### Outcome: The record says it came from a review
The approval entry keeps every key `ivk approve` writes, `by` being the owner's login, and adds `via: review`, the review's id and link, and the reviewed commit. `ivk status` shows it as given by review.

### Outcome: The route is an owner's setting, off by default
One boolean in `ivk/config.yaml`, off by default, turns the route on. It and `owners` are read from the default branch's tip before the merge. When that tip is not the merge's first parent, as after a rebase merge, nothing is recorded. Changing it is a guard finding only the owner's label turns into a notice; `validate` reports a value that is not a boolean.

### Outcome: What a review proves is written down
The README and the `config.yaml` page say that an approval by review proves that a login named in `owners` gave it at that commit; that the approval also covers the change's `change.yaml` and `contexts/` the diff may not show; that where agents act through an owner's account it proves no more than the `owner-step` label, and only the tool-call hook stands in the way; and that agents should get their own identity first.

## Constraints

### Constraint: Not knowing fails
If the guard can't find out who did it, it fails.

### Constraint: Without the setting, nothing changes
Without the setting, nothing changes.

### Constraint: New access is read-only
If the guard's job needs a new permission to see who added the label, it gets read-only access and nothing more.

### Constraint: Not knowing a request fails
If the guard cannot find out what a request is or who marked or changed it, it reports a finding that says why. No file, option or environment variable an agent can set makes a request count.

### Constraint: The pull request cannot change its judge
The recording has its own workflow and script, protected by the guard and in `force_high` as the archive job's are. It starts no code of the merged pull request with a write credential, reads reviews read-only, takes its tool from that same tip, and runs one at a time with the archive job. A failed push records nothing.

### Constraint: Doubt records nothing
When GitHub cannot be asked, a condition above does not hold, or `ivk approve` would refuse the change, nothing is recorded and the run's log says why. A change already approved at that digest gets no second approval.

### Constraint: Agents still record nothing
No command, option or file lets an agent record an approval by review: what the recording script writes outside its workflow is a change of `approvals:`, which the guard fails.

### Constraint: The other owner steps are unchanged
`ivk approve` works as before with the route on; `accept`, `verdict`, `override` and the `owner-step` label are unchanged.

## Out of Scope

- Hosts other than GitHub: the guard asks only GitHub who opened a pull request and who added the label.
- The agent identity itself: creating the machine account or GitHub App for the agents (the rest of #31) is not part of this change.

## Ethical Considerations

Owners, and anyone who reads a green guard as proof that the owner decided. The harm it reduces is a decision accepted in the owner's name that the owner did not make. The opposite harm is an owner locked out of their own steps by a wrong or outdated name, so a failure says who GitHub named and where the names are set. A login is public, but it names a person in the repository: the owner chooses to write it there. It should exist: a label anyone can add proves nothing.
