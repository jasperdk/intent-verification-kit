# Delta: owner-identities

## ADDED Outcomes

### Outcome: A project names its approvers
`approvers` in `ivk/config.yaml` names the approvers' GitHub logins, read from the default branch, matched by account id; changing it is an owner's step. A login named as both is no approver.

### Outcome: Only a named approver's review counts
The workflow counts a named approver's latest review before the merge as it counts an owner's ("Only a named owner's review counts", "Only what the review saw is approved"); for an acceptance, on the closing pull request, bound to its verify run. A pull request changing an `approver:` record fails the guard, label or not. *My call:* the policy's `approver` turns this on, also where an owner's approval by review is off.

### Outcome: The approver did not build the change
The workflow records nothing from an approver account that opened a pull request, pushed to a branch or authored a commit in the repository, or that a workflow of it acts as.

## ADDED Constraints

### Constraint: An approver is no person's account
GitHub must report each approver as an app's account, or nothing of it is recorded.

### Constraint: Not knowing records nothing
"Doubt records nothing" holds for an approver's review too: if the workflow cannot find out who reviewed, or what the approver did in the repository, it records nothing and says why.

### Constraint: What is not proven is said
The documentation says what the record does not prove, among them who holds the approver's credentials, whether its review counts toward branch protection, and, where builders push as an owner's account, who named the approver.
