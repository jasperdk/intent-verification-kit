# Delta: item-states

## REPLACED Domain Context

- **Item:** an outcome or a constraint of a canonical intent, a criterion of a canonical spec (a requirement), or a decision record as `decision-records` defines it. *Owner's choice:* requirements are the criteria of a spec. Contexts, rule sets and scenarios have no ids.
- **Item id:** an id that `ivk archive` gives an item once, never changes and never gives again. *Owner's choice:* `<capability>#O3` for an outcome, `#C2` for a constraint and `#R5` for a criterion, kept in a file beside the canonical files, and `D<n>` for a decision in its scope. *Owner's choice (2026-12-15):* a decision's `D<n>` follows the order in which the ledger published the records of its scope, then their paths. The ledger only grows and a record is never deleted, so the id never moves. No file of ids is kept under `ivk/decisions/` or a context's `decisions/`.
- **State:** *Owner's choice:* `proposed` (in an open change, not archived; follows from where the item is and is not stored), `active` (archived and in force; a decision's "current"), `superseded` (replaced by a named successor) or `removed` (taken out with a reason, no successor).
- **Promise:** what an item says must hold: its text, without its name, its `Id:` and `Supersedes:` lines, its whitespace and the edits of other archives that it carries word for word (`carried-edits`). A criterion's promise also leaves out its `Serves:` line and its `CHECK:`, `BASELINE:` and `REPLAY:` lines. An outcome or a constraint has no such lines: every other line of its text is part of its promise.
- **Revision:** a change to an active item that keeps its promise. The item keeps its id.
- **Drastic change:** *Owner's choice:* a change to what an outcome, a constraint or a criterion promises. A rewording, a rename, or a moved or renamed test is not one.
- **Supersede:** to replace an active item with a new item that has its own id. The old item's state becomes `superseded` and it names the new one.

## MODIFIED Outcomes

### Outcome: What never counts as drastic is decided by the tool
When a changed item differs from its active text only in its name, its whitespace or carried edits, or a criterion also in its `Serves:`, `CHECK:`, `BASELINE:` or `REPLAY:` lines, the tool treats it as a revision, and nobody is asked about it. An outcome or a constraint whose other lines changed is not decided by the tool.

## ADDED Outcomes

### Outcome: A supersede closes the gate of an open change that names the item
When an archive supersedes an outcome or a constraint that another open change's intent approval is bound to, that change's intent gate closes with the reason `canonical changed: <capability>: <Kind> "<name>" superseded by <id>`, also when the successor keeps the item's name and its text. The other change's delta is never applied to the successor until the owner approves it again. Removing such an item closes the gate as it does today.

### Outcome: A Serves line names only its own capability's items
`ivk validate` reports, with its line, a part of a `Serves:` line that is an item id of another capability (`<other>#O2`), and does not read it as an item of the criterion's own capability. An id with the criterion's own capability (`<capability>#O2`) names that item as `O2` does.

### Outcome: Only a criterion leaves lines out of its promise
An outcome or a constraint with a line that reads like a `Serves:`, `- Check:`, `CHECK:`, `BASELINE:` or `REPLAY:` line keeps that line in its promise: changing only that line is a changed promise, shown to the owner at `ivk approve` as one. A criterion's such lines stay out of its promise.
