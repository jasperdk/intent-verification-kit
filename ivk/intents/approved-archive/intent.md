# Approved archive

## Intent

An archive makes an intent binding for the whole project. The archive command checks that the owner approved it, but that check runs on the agent's machine. The guard in CI only compares the approvals with the base branch, so an agent can forge an approval, archive, and put the old records back: nothing shows. The same happens when a protected file is a link and its target is edited.

Success is that a green guard means what the owner reads it to mean: the owner approved what was archived.

## Domain Context

- **Guard:** the check in CI that compares a pull request with its base branch and reports broken rules.
- **Approved content:** what an approval covers: the change's intent files and the facts in its `change.yaml`, such as its risk.
- **Canonical intent:** the project's binding intent of a capability, written by the archive command.
- **Protected file:** a file whose change the guard reports: one named by an owner event command or the publish command, or one in a high-risk zone.

## Outcomes

### Outcome: What is archived is what was approved
For every change a pull request archives, the guard itself checks that an approval covers the approved content in the archive. That approval is on the base branch, or it was added in the pull request and needs the owner's label as today. Otherwise the guard fails, with or without the label, whatever the order of the edits.

### Outcome: An acceptance that was asked for is there
When an archived change needed the owner's acceptance, the guard checks in the same way that one was given. *My call:* included, because a missing acceptance can be hidden exactly like a missing approval. I recommend keeping it.

### Outcome: The canonical intent is what the approved intent gives
The guard fails, with or without the label, when the canonical intent after an archive differs from what the approved intents give on top of the base branch's text. When a pull request archives several changes, they count in the order they were archived.

### Outcome: A link is compared by its content
When a protected file is a link, the guard also reports a change to the content it leads to, as if the file itself had changed.

### Outcome: What the archive command refuses, the guard fails
For every change a pull request archives or queues, the guard fails, with or without the label, when `ivk archive` would refuse it on the base branch, and names the refusal. A queued change is judged as `archive --queue` judges it, so a missing acceptance the archive job waits for is no finding. Today the guard repeats only the gates. *My call (recommended):* this holds in general, not only for the gates: also for what a change corrects, its decision records, its items and the other rules `archive` applies before it publishes, because an archive those rules would stop is not one the workflow allows, whoever approved the change. Left out are the refusals that depend on what only the agent's machine knows: running the checks, the state of the working tree and the moment it ran. The guard runs no check. The cost: a pull request that relaxes one of these rules cannot also archive on the relaxed rule, since the guard comes from the base branch; the relaxation is merged first.

## Constraints

### Constraint: Approved work passes as before
A pull request that archives what the owner approved, unchanged, gets no new finding and needs no new label, also when it archives several changes or undid an archive on the way. Nobody gets a new step.

### Constraint: Doubt is a finding
When the guard cannot read or judge an archived change, it fails and says why. *My call:* I recommend this over a notice, since a notice can be overlooked.

## Out of Scope

Archives already on the default branch. Whether the checks and their recorded runs are honest: CI runs the checks itself. Proving who typed an approval: the owner's label stays the answer to that. Files that a protected file calls.

## Ethical Considerations

The owner relies on a green guard, and so does anyone who reads the project's record. The harm this reduces is an intent that carries the owner's name without their decision. The harm to avoid is refusing honest work, which would teach the owner to merge past the guard.
