# Close in one pull request

## Intent

A change is finished when it is archived: only then are its intent and spec the canonical ones and its line in the ledger. `openintend archive` and the CI guard already accept an archive in the pull request that builds the change, and about half of the intent-first changes were closed that way. The other half needed a second pull request, and some a new approval from the owner, for reasons that have nothing to do with the change itself. Until that second pull request merges, the code is on `main` and the change is still open, its capabilities are `pending`, and somebody has to remember to finish it.

Four things cause this. An approval of a change with a delta is bound to the whole canonical intent of the capability, so the archive of any other change on that capability makes it stale. An archive inside a pull request cannot be taken back, so a review fix or a merge of `main` after it has to be done by hand on files nobody may edit by hand. Nothing says that the pull request that finishes the build also archives. And an intent can hold an outcome that only shows after the merge, which no pull request can close.

Success is that merging one pull request finishes a change: the code, the spec, the verify run and the archive land together. The owner approves an intent once and is not asked again because another change was archived first.

## Domain Context

- **Closing pull request:** the pull request that completes the build of a `flow: 2` change. For a change without a task list it is the only one; for a change with a task list it is the pull request of the last task.
- **Canonical base:** the canonical `intent.md` of each capability a change touches, as it is when the owner approves. An approval records a hash of it, and today any difference makes the approval stale.
- **Named item:** an outcome or a constraint that a change's `delta.md` lists under `MODIFIED` or `REMOVED`, or the name of one it lists under `ADDED`.
- **Unrelated archive:** the archive of another change that alters a capability's canonical intent without altering, removing or adding under the same name any named item of this change.
- **Unmerged archive:** an archive whose ledger line is not on the default branch of the remote.
- **Default branch:** the branch `origin/HEAD` names, `main` in this repository.

## Outcomes

### Outcome: The closing pull request holds the archive
`openintend instructions loop`, `README.md` and `CLAUDE.md` say that the closing pull request of a `flow: 2` change ends with its archive, and that an implementer who leaves the archive out says in the pull request which of the named exceptions applies.

### Outcome: An approval survives an unrelated archive
The intent approval of a change with a delta stays current when an unrelated archive changes the canonical base, so `openintend gate <change> intent` still exits `0` and the CI guard reports nothing for that change.

### Outcome: A named item is still bound
When another archive alters or removes a named item of a change, or adds an item under a name the change adds, the change's intent gate closes as it does today, and the reason names the item.

### Outcome: An unmerged archive can be taken back
One command restores an archived change to an open change, with the canonical files and the ledger as they were before its archive, when the archive is unmerged. *My call:* the command is `openintend archive <change> --undo`, and anyone may run it.

### Outcome: A merged archive is never taken back
For an archive whose ledger line is on the default branch, or when the default branch cannot be read, the command refuses with exit `1`, says why and writes nothing.

### Outcome: A branch that archived can follow main
After an archive is taken back, the branch can merge the default branch, be verified and be archived again with the CLI alone, without a hand edit to the ledger, a canonical file or the archive, and the CI guard accepts the resulting pull request.

### Outcome: An intent holds only what can be checked before the merge
`openintend instructions intent` and `openintend instructions elicit` say that an outcome must be checkable in the closing pull request, and that what only shows once the work is merged or in use belongs to the verdict or to a later change.

## Constraints

### Constraint: No new step for a person
Nothing is added for a person to approve, accept or tick, at any risk class.

### Constraint: Recorded approvals keep their state
An approval recorded before this change is current afterwards wherever it is current today, without being recorded again.

### Constraint: Records on the default branch only grow
No command of this change removes or alters a ledger line, a canonical file or an archive folder that is on the default branch.

### Constraint: The rules for the agent stay
The agent still never records an approval, an acceptance or a verdict, and never edits the ledger, a canonical file or the archive by hand. Taking an archive back is done by the CLI.

### Constraint: A new capability is bound as today
A change that supplies a complete `intent.md` for a capability is bound to its canonical base exactly as today.

## Out of Scope

A `high` change with an unchecked row: `openintend accept` works on files that are on the default branch, so that change is merged first, accepted, and archived in a second pull request. It is the named exception, and making `accept` work on a pull request branch is left out because it would put the `owner-step` label on an implementation pull request.

Changes without `flow: 2`. An archive made by CI at merge time. A CI guard finding for a closing pull request that does not archive: *My call:* the rule is in the instructions and is not enforced, because the exception above and a stale approval are legitimate reasons. The format of the ledger, including the chain the open change `ledger-binding` adds: two pull requests that archive at the same time still conflict on the ledger, and the second one takes its archive back, merges and archives again. A warning from `validate` about an outcome that reads as checkable only after the merge: the instructions say it, and nothing detects it.

## Ethical Considerations

The person affected is the owner, whose approval is the one decision a person makes about a change. Today the approval of a delta covers the whole canonical intent it was read against; after this change it covers the delta and the items the delta names. The harm to avoid is an approved change being published into a capability whose surrounding text the owner would not have accepted it next to. Two things limit that: every other archive on the capability comes from an intent the same owner approved, and an item the change itself touches still closes the gate. What is lost is that the owner is told when the surroundings moved; what is gained is that the owner is no longer asked to approve the same text twice, which teaches approving without reading.

Taking an archive back is a way to remove a ledger line and rewrite canonical files, which is what the ledger exists to prevent. It is limited to archives that are not on the default branch, so no record that anyone has relied on can be withdrawn, and the guard still compares every pull request with its base.
