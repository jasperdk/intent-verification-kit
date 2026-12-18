# Lasting decisions

## Intent

A person makes few decisions about a change, and each should be asked once. Today archiving one change undoes decisions on others. An acceptance is bound to the whole text of every capability its change touches, so an archive that adds an unrelated item makes it stale: the owner accepted one change four times in an afternoon, each time for the same unchecked row, which nobody had touched. An archive that alters an item another approved change names closes that change's gate, which is right, but the guard then fails the archive, and the owner has to carry files by hand to get out. And two archives always collide on the last line of the ledger, so the later one is taken back, verified and made again although nothing it published is affected.

Success is that a decision stands for as long as the text it was made on stands, and that when that text did move, the person is asked once, is shown what moved, and no other work waits for the answer. A person still approves every intent.

## Domain Context

- **Decision:** an approval of an intent (`approve`) or an acceptance of a verified result (`accept`).
- **Own files:** the files under a change's `intents/` and `specs/`.
- **Named item:** an item of a canonical intent or spec that the change's own files add, modify or remove.
- **Unchecked row:** an outcome or constraint of a touched capability that no check shows, with the reason the spec gives.
- **What an acceptance was made on:** the change's own files, the canonical text of its named items, and the unchecked rows with their reasons.
- **Unrelated archive:** the archive of another change that alters nothing a decision was made on.
- **Moved item:** a named item whose canonical text another archive altered, added or removed after the decision.
- **Unmerged archive:** an archive whose ledger line is not on the default branch.

## Outcomes

### Outcome: An acceptance survives an unrelated archive
An acceptance stays current when an unrelated archive changes a capability its change touches. The checks have to pass again on the new merged text before the change is archived, and no person is asked.

### Outcome: An acceptance ends when what it was made on changed
When the change's own files or a named item changed after the acceptance, or a row is unchecked that was not unchecked in the same words then, the `accept` gate is closed as it is today, and the reason names what changed.

### Outcome: An archive may close the gate of another change
When a pull request archives a change and that closes the intent gate of another open change, the guard passes and prints a notice that names the other change and the moved items. The other change stays closed until a person approves it again. *My call:* this holds only when no file of the other change differs from the base branch and the canonical text moved only through the archive; in any other case it is a finding, as today.

### Outcome: A moved intent is corrected before the owner is asked
When a moved item has closed a change's intent gate, the agent may edit that change's files under `intents/` to fit the new text, without an owner override. *My call:* `change.yaml` stays protected, and so do the intents of every change whose gate is open or closed for any other reason.

### Outcome: A repeated question shows what moved
When a person is asked to approve or accept again, the prompt ends, directly above the question, with what differs from what they decided on before: for an approval the old and the new text of each item that moved or was edited, for an acceptance the names of what changed. The whole summary stays above it. When the earlier text cannot be found, the prompt says so and names the moved items.

### Outcome: A branch that archived follows main without starting over
After a merge of the default branch into a branch with an unmerged archive, `openintend archive <change>` puts the branch's ledger line after the default branch's lines, with the right chain, and the archive stands: nothing is taken back, verified or accepted again. When the default branch published a capability that this archive published too, it refuses, writes nothing and says how to start over: leave the merge first, and only then take the archive back.

### Outcome: The documentation says how long a decision lasts
The pages for `approve`, `accept`, `archive` and `guard`, `docs/workflow.md` and `CLAUDE.md` say what ends a decision and what does not, and what to do on a branch that archived when the default branch moved. For the case that is refused they give the order: leave the merge, take the archive back and commit, then merge, verify and archive.

### Outcome: An unchecked scenario is bound to its own words
An acceptance made on an unchecked scenario ends when the scenario's own text or the statement of the criterion it is under changed, and not when another archive changed another scenario of a criterion this change does not name. An edit of the change's own files or of a named item still ends it. *My call (recommended):* narrow it. A changed scenario that is checked must pass again before the archive, and one that becomes unchecked is a new row, which ends the acceptance as today.

## Constraints

### Constraint: A person or the owner's policy opens every intent gate
No intent gate that is closed today is open after this change. An item another archive altered still closes the gate, and only `ivk approve`, answered by a person at a terminal, opens it, or the policy where `risk-policy` hands the step over.

### Constraint: Nothing is decided unseen
No prompt leaves out anything it shows today. What moved is shown in addition, and an unchecked row the person was not shown always ends their acceptance.

### Constraint: Only passing checks publish a change
A change is archived only after a verify run that passed on the merged intent and spec as they are at that moment, as today.

### Constraint: Records on the default branch only grow
No command of this change alters or removes a ledger line, a canonical file or an archive folder that is on the default branch. Of the branch's own ledger lines only the hash of the line before changes.

### Constraint: Recorded decisions keep their state
An approval or acceptance recorded before this change is current afterwards wherever it is current today. *My call:* an acceptance recorded without what it was made on stays bound to the whole merged text, as today.

### Constraint: Nothing new for a person to do
No command, option, label or question is added for a person, at any risk class.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

### Constraint: Narrowing ends no acceptance
An acceptance that is current before this change is current afterwards. The narrower binding only lets more acceptances stand; it ends none that stand today.

## Out of Scope

Whether an unchecked row that the change itself does not touch should ask for an acceptance at all. It does today, and it is why `docs-split` was asked; a change can break a constraint no check shows, so dropping that question is a decision of its own.

Combining two changes to the same item automatically: the result would be text no person has read. Re-approvals inside the archive's own pull request: the archive no longer waits for them. The rule of this repository that a push after an approving review needs a new review: following the default branch is still a push. Files that changed after an acceptance, which the change `acceptance-binding` records and shows. Changes without `flow: 2`. The text of the capability `intent-first-workflow`, which ties an acceptance to the merged intent and spec: it is in the earlier format, cannot take a delta, and is revised when that capability is converted.

## Ethical Considerations

The people affected are the owner, whose name stands on every decision, and anyone who later reads that name as evidence that a person looked. Asking the same question again and again does harm of its own: it teaches a person to answer without reading, and then the decisions that matter are worth less. The harm to avoid is the opposite one, a decision that outlives what it was made on. Three things limit it: the change's own text, the items it names and every unchecked row still end the decision when they change; every other change to the surroundings comes from an intent a person approved; and the checks run again on the result.

What is lost is that a person is no longer told, by being asked again, that the surroundings of an accepted change moved. A guard that passes where it failed could also hide something, so it still prints what closed and why, and what it lets through only blocks more work, never less.
