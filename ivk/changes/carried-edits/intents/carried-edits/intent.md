# carried-edits

## Intent

The owner approves a change, then another change is archived, and the first one is asked
again, often without a word of its own having changed. Of 19 approvals given again here,
at least two, and probably six, were only for that. Most of the owner's time goes into
approvals, so asking again for nothing is the most avoidable cost there is.

Success: the owner is asked again only when the change itself says something new. Where
the tool cannot show that, it asks as today.

## Domain Context

- **Approved text:** the change's intent files and the facts of its `change.yaml`, as the owner approved them, by hash.
- **Another archive's edit:** what an archived change, approved by the owner and on the default branch, changed in a canonical intent.
- **Carried:** the approved text with only other archives' edits applied, each exactly as made.

## Outcomes

### Outcome: A carried edit keeps the approval
An approval stays valid when the change's text differs from what the owner approved only by other archives' edits, carried word for word, with nothing else changed.

### Outcome: Anything else asks again
Any other difference, however small, closes the gate as today: a word of the change's own, a fact in `change.yaml`, or an edit that is not carried exactly.

### Outcome: The owner sees what was carried
`status` and `approve` name each carried edit and the archive it came from. The archive of the change records that its approval was kept that way.

## Constraints

### Constraint: The tool decides, not the agent
Whether an edit is carried is decided by comparing text. No judgement and no setting can widen it, and an agent cannot claim it.

### Constraint: Only the owner's own edits
An edit counts only when the change that made it was approved by the owner and archived on the default branch. *My call (recommended):* not an archive in the same pull request, so every carried edit has already been through the owner and the guard.

### Constraint: The guard judges the same way
The guard in CI decides from the base branch whether an approval was kept this way. A pull request that only claims it gets a finding.

## Out of Scope

Edits that keep the meaning in other words, and renames that no archive made. They still ask again. Changing how an approval is recorded, or asking less for approvals that were never given.

## Ethical Considerations

The owner gives up seeing the same change twice. They lose nothing they could act on: the carried words are their own earlier decisions, and they are named. The risk is a fault in the comparison that lets the agent's own words through. So the rule is narrow, and when in doubt the owner is asked.
