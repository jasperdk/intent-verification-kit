# Delta: owner-identities

## ADDED Outcomes

### Outcome: A project names its approvers
`approvers` in `ivk/config.yaml` names the approvers' GitHub logins, read from the base branch; changing it is an owner's step, as for `owners`. A login named as both is no approver.

### Outcome: Only the approver's pull request carries its answer
The guard accepts an added `approver:` record only when GitHub says a named approver opened the pull request and pushed every commit in it, and it changes nothing else. Any other change to an `approver:` record fails, label or not.

### Outcome: The approver did not build the change
The guard refuses the record when the approver's login opened or pushed to a pull request that changed the change's folder. Where builders and approver share one identity, every record fails.

## ADDED Constraints

### Constraint: An approver is no person's account
GitHub must report each approver as an app's account, not a user's; otherwise its records fail and `status` says the step waits for a person. So the feature cannot turn on where agents share a user account.

### Constraint: Not knowing fails for the approver too
If the guard cannot find out who acted on the approver's pull request or on the change's earlier ones, it fails and counts no record.

### Constraint: What is not proven is said
The documentation and `status` say what the guard proves (which identity acted, and that it did not build the change) and what it cannot (who holds the approver's credentials, and that it judged at all).
