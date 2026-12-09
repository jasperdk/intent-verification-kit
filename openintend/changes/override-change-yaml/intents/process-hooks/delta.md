# Delta: process-hooks

<!--
Refs #333. `openintend override <change> change.yaml --from <path>` opened owner-step
pull requests #330 and #331 with no file changes and put the owner's checkout back,
so the edit was lost. The publishing code treats every change.yaml as a record write
and lays only added approvals and reviews onto the default branch's file.
-->

## ADDED Outcomes

### Outcome: The override's pull request holds the edit
When the owner confirms an override, the `owner-step` pull request it opens holds the
owner's edit of that file, exactly as written, whether the file is `change.yaml` or
under `intents/`, `design.md` or `tasks.md`. The checkout is put back only once that
pull request holds the edit. *My call:* the edit is published only when the default
branch's file equals the file as the owner saw it before the edit; otherwise nothing
is committed or pushed, the file stays as written, and the commands that publish it
are printed, as for an approval whose files differ on the default branch.

## ADDED Constraints

### Constraint: No owner step opens an empty pull request
An owner step (`approve`, `accept`, `verdict`, `fidelity --review`, `override`) never
commits, pushes or opens a pull request whose commit changes nothing on the default
branch. When the commit it would make has no changes, it opens nothing, leaves the
files it wrote as they are in the checkout, and says that nothing was published and
why.
