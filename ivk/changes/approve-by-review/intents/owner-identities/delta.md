# Delta: owner-identities

## ADDED Outcomes

### Outcome: An owner approves an intent by a review
Where the default branch names owners and turns the review route on, an owner approves a change's intent by an approving review, in the GitHub web or mobile app, of the pull request that adds or changes its approved files. Once that pull request is merged, the approval is recorded on the default branch with no terminal and no `owner-step` pull request, and `ivk gate <change> intent` exits `0`. *My call:* whoever may merge the pull request merges it.

### Outcome: The review shows what is approved
The pull request must change at least one approved file of the change, so the owner reads the intent, or its diff, in its changed files. *My call:* an intent already on the default branch is approved at a terminal; a phone route for it is a follow-up.

### Outcome: The approval is bound to the reviewed commit
An approval is recorded only when the approved files' digest at the reviewed commit equals their digest at the merge; the recorded digest is the one `ivk approve` would record. After a push that changes an approved file, `ivk status <change>` says the review was given on other text.

### Outcome: Only a named owner's latest review counts
Only the latest review before the merge of a login named in `owners` on the default branch counts, and only when it says approved and was not dismissed. Nothing else counts.

### Outcome: The record says it came from a review
The approval entry keeps every key `ivk approve` writes and adds which review gave it; `ivk status` shows it as given by review. *My call:* `by` is the owner's login.

### Outcome: The route is a setting only an owner changes
The route is off unless `ivk/config.yaml` on the default branch turns it on. Turning it on or off is a guard finding only the owner's label turns into a notice. `validate` reports a value it cannot read as an error.

### Outcome: What a review proves is written down
The README and the `config.yaml` page say that an approval by review proves that a login named in `owners` gave it at that commit; that where agents act through an owner's account it proves no more than the `owner-step` label and no terminal stands in the way; and that agents should get their own identity first.

## ADDED Constraints

### Constraint: The pull request cannot change its judge
The recording workflow starts no code of the merged pull request with a credential that can write, reads the reviews with read-only access, and takes its tool from the default branch before the merge. A pull request that changes or removes the workflow or its script fails the guard, as for the archive job.

### Constraint: Doubt records nothing
When GitHub cannot be asked, the digests differ, or `ivk approve` would refuse the change, nothing is recorded and the run and `ivk status` say why. A change already approved at that digest gets no second approval.

### Constraint: Agents still record nothing
No command, option or file lets an agent record an approval by review. The guard still fails a pull request that changes `approvals:`.

### Constraint: The other owner steps are unchanged
`ivk approve` works as before with the route on; `accept`, `verdict`, `override`, `fidelity --review` and the `owner-step` label are unchanged.
