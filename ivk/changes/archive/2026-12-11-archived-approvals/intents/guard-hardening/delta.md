# Delta: guard-hardening

<!--
Refs #398. The guard compares the approvals and reviews of open changes only. A change
the pull request archives is no longer open, so an approval added, altered or removed on
the way is not reported, and CI is green without the owner's label.
-->

## ADDED Outcomes

### Outcome: An approval is compared when its change is archived
When a pull request archives a change, the guard compares the approvals, acceptances and
reviews in the archive with those of the same change on the base branch, as it does for
an open change. One that was added is a finding the owner's label `owner-step` covers.
One that was altered or removed is a finding with or without the label. A change that is
opened and archived in one pull request, or archived under another name, is refused as
today.

### Outcome: A linked change folder hides nothing
A change whose folder is a symbolic link is judged like any other change. *My call:* this
belongs here because it is the other way an added approval passes the guard unseen: the
CLI reads such a folder and accepts its approval, and the guard skips it.

## ADDED Constraints

### Constraint: Archiving approved work needs no label
A pull request that archives a change whose approvals, acceptances and reviews are all on
the base branch, unchanged, passes without a label, also when the archive was undone and
made again on the way. Nobody gets a new step.
