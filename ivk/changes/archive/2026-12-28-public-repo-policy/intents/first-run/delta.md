# Delta: first-run

## ADDED Outcomes

### Outcome: A public repository is told what lets the guard start
GitHub blocks `pull_request_target` in a public repository unless an Actions policy allows it, so there the guard workflow never starts, the required `guard` check never reports, and no pull request can be merged. Wherever the guard workflow is installed, `hooks install` and `hooks status` say that a public repository on GitHub needs an Actions policy that allows `pull_request_target` for the guard workflow, and where to create it; a private repository needs none. The hooks documentation lists the policy beside the branch protection steps: where to create it in the repository's settings, and the API request that creates the same policy. *My call (recommended):* a note with the same exit code, printed whether or not the repository is public, since the tool cannot tell without asking GitHub.

## REPLACED Out of Scope

Publishing the package. Agents other than Claude Code. Refusing product code while a gate is
closed. Merging or pulling for the owner. Creating the Actions policy for the owner, or asking
GitHub whether a repository is public or already has the policy.
