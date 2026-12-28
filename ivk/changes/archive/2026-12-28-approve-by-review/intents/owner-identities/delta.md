# Delta: owner-identities

## ADDED Outcomes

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

## ADDED Constraints

### Constraint: The pull request cannot change its judge
The recording has its own workflow and script, protected by the guard and in `force_high` as the archive job's are. It starts no code of the merged pull request with a write credential, reads reviews read-only, takes its tool from that same tip, and runs one at a time with the archive job. A failed push records nothing.

### Constraint: Doubt records nothing
When GitHub cannot be asked, a condition above does not hold, or `ivk approve` would refuse the change, nothing is recorded and the run's log says why. A change already approved at that digest gets no second approval.

### Constraint: Agents still record nothing
No command, option or file lets an agent record an approval by review: what the recording script writes outside its workflow is a change of `approvals:`, which the guard fails.

### Constraint: The other owner steps are unchanged
`ivk approve` works as before with the route on; `accept`, `verdict`, `override` and the `owner-step` label are unchanged.
