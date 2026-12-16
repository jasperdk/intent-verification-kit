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

## Constraints

### Constraint: Not knowing fails
If the guard can't find out who did it, it fails.

### Constraint: Without the setting, nothing changes
Without the setting, nothing changes.

## Out of Scope

- Hosts other than GitHub: the guard asks only GitHub who opened a pull request and who added the label.
- The agent identity itself: creating the machine account or GitHub App for the agents (the rest of #31) is not part of this change.

## Ethical Considerations

Owners, and anyone who reads a green guard as proof that the owner decided. The harm it reduces is a decision accepted in the owner's name that the owner did not make. The opposite harm is an owner locked out of their own steps by a wrong or outdated name, so a failure says who GitHub named and where the names are set. A login is public, but it names a person in the repository: the owner chooses to write it there. It should exist: a label anyone can add proves nothing.
