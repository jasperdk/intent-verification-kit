# Delta: owner-identities

## ADDED Outcomes

### Outcome: A project names its approvers
`approvers` in `ivk/config.yaml` names the approvers' GitHub logins, read from the default branch; changing it is an owner's step, as for `owners`. A login named as both is no approver.

### Outcome: Only a named approver's review counts
As for an owner's review (`approve-by-review`), the workflow counts a named approver's latest review before the merge, bound to the digest at the reviewed commit. An acceptance is a review of the change's closing pull request, bound to its verify run. A pull request that adds, changes or removes an `approver:` record fails the guard, label or not.

### Outcome: The approver did not build the change
The workflow records nothing from an approver whose login opened or pushed to a pull request that changed the change's folder, and says so. Where builders and approver share one identity, nothing is recorded.

## ADDED Constraints

### Constraint: An approver is no person's account
GitHub must report each approver as an app's account, not a user's; otherwise nothing of it is recorded and `status` says the step waits for a person. So the feature cannot turn on where agents share a user account.

### Constraint: Not knowing records nothing
If the workflow cannot find out who reviewed, or who opened and pushed to the change's pull requests, it records nothing and says why.

### Constraint: What is not proven is said
The documentation and `status` say what is proven (which identity reviewed, and that it did not build the change) and what is not (who holds the approver's credentials, and that it judged at all).
