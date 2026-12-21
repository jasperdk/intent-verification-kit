# Delta: owner-identities

## ADDED Outcomes

### Outcome: A project names its approvers
`approvers` in `ivk/config.yaml` names the approvers' GitHub logins, read from the default branch and compared by GitHub's account id; changing it is an owner's step, as for `owners`. A login named as both is no approver.

### Outcome: Only a named approver's review counts
The workflow counts a named approver's latest review before the merge as `approve-by-review` counts an owner's; for an acceptance, on the closing pull request, bound to its verify run. A pull request that changes an `approver:` record fails the guard, label or not.

### Outcome: The approver did not build the change
The workflow records nothing from an approver account that opened, pushed to or committed in any pull request of the repository, or that a workflow of the repository acts as. Where builders and approver share one identity, nothing is recorded. *My call:* the whole repository, not only the change.

## ADDED Constraints

### Constraint: An approver is no person's account
GitHub must report each approver as an app's account; otherwise nothing of it is recorded.

### Constraint: Not knowing records nothing
If the workflow cannot find out who reviewed, or what the approver did in the repository, it records nothing and says why.

### Constraint: What is not proven is said
The documentation says what the record proves and what it does not, among them who holds the approver's credentials and, where builders push as an owner's account, who named the approver.
