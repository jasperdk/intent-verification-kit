# item-states

## Intent

The owner asked: "intents, requirements and decisions should have ids and states, and they should be superseded if they change drastically".

Today an outcome, a constraint or a criterion is known only by its name. Rename it and it is a different item; change what it promises under the same name and nothing records that the promise changed. A removed item leaves no trace in the canonical files, and nothing says what replaced it. A person or an agent reading a capability cannot tell an item that has held since the first archive from one rewritten yesterday, and a link to an item breaks when its name changes. Decision records already have this (`decision-records`): a record is current or superseded and names its successor. Intents and requirements do not.

Success is that every item in the current format has an id that never changes and a state that says whether it holds, that an item whose promise changed is superseded by a new one instead of rewritten in place, and that the old one stays readable and names its successor.

## Domain Context

- **Item:** an outcome or a constraint of a canonical intent, a criterion of a canonical spec (a requirement), or a decision record as `decision-records` defines it. *Owner's choice:* requirements are the criteria of a spec. Contexts, rule sets and scenarios have no ids.
- **Item id:** an id that `ivk archive` gives an item once, never changes and never gives again. *Owner's choice:* `<capability>#O3` for an outcome, `#C2` for a constraint and `#R5` for a criterion, kept in a file beside the canonical files, and `D<n>` for a decision in its scope. *Owner's choice (2026-12-15):* a decision's `D<n>` follows the order in which the ledger published the records of its scope, then their paths. The ledger only grows and a record is never deleted, so the id never moves. No file of ids is kept under `ivk/decisions/` or a context's `decisions/`.
- **State:** *Owner's choice:* `proposed` (in an open change, not archived; follows from where the item is and is not stored), `active` (archived and in force; a decision's "current"), `superseded` (replaced by a named successor) or `removed` (taken out with a reason, no successor).
- **Promise:** what an item says must hold: its text, without its name, its `Id:` and `Supersedes:` lines, its whitespace and the edits of other archives that it carries word for word (`carried-edits`). A criterion's promise also leaves out its `Serves:` line and its `CHECK:`, `BASELINE:` and `REPLAY:` lines. An outcome or a constraint has no such lines: every other line of its text is part of its promise.
- **Revision:** a change to an active item that keeps its promise. The item keeps its id.
- **Drastic change:** *Owner's choice:* a change to what an outcome, a constraint or a criterion promises. A rewording, a rename, or a moved or renamed test is not one.
- **Supersede:** to replace an active item with a new item that has its own id. The old item's state becomes `superseded` and it names the new one.

## Outcomes

### Outcome: Every item has an id
`ivk archive` gives each new item an id, and `ivk show` prints the id beside the item. Items already canonical in the current format get theirs when this change is archived; an old-format intent gets them when a change replaces it. A rename keeps the id. `Serves:` and the operations of a delta may name an item by its id as well as by its name.

### Outcome: Every item has a state
`ivk show` prints each item's state, and `ivk status <change>` names the items the change proposes, revises, supersedes and removes.

### Outcome: What never counts as drastic is decided by the tool
When a changed item differs from its active text only in its name, its whitespace or carried edits, or a criterion also in its `Serves:`, `CHECK:`, `BASELINE:` or `REPLAY:` lines, the tool treats it as a revision, and nobody is asked about it. An outcome or a constraint whose other lines changed is not decided by the tool.

### Outcome: The owner decides whether an intent item's promise changed
A change supersedes or removes an outcome or a constraint only when its `change.yaml` names the item's id, as it names a decision it supersedes. `ivk approve` shows each other changed outcome or constraint as a revision, with its old and its new text, and one line for each item the change supersedes or removes, with its successor. `ivk validate` and `ivk archive` refuse a supersede that is not named. *My call:* a promise change is not something a tool can tell from text, so the owner's approval of the named list is what decides it. Everything a tool can decide is decided by the tool.

### Outcome: A criterion follows what it serves
A criterion whose `Serves:` names another item than before, or that serves an item the change supersedes, is superseded. Any other changed criterion is a revision unless the spec delta declares that it supersedes it. The fidelity report lists every criterion the change revises or supersedes. *My call:* specs are not approved by the owner, so the agent declares a criterion's supersede, and the tool forces the cases it can see.

### Outcome: A superseded item stays readable
`ivk show` prints a superseded or removed item by its id, with its last text, its state, the change that ended it and, for a superseded item, its successor.

### Outcome: The documentation describes ids and states
The README and the documentation pages describe ids, the four states, what counts as a drastic change, and how a change supersedes an item.

### Outcome: A supersede closes the gate of an open change that names the item
When an archive supersedes an outcome or a constraint that another open change's intent approval is bound to, that change's intent gate closes with the reason `canonical changed: <capability>: <Kind> "<name>" superseded by <id>`, also when the successor keeps the item's name and its text. The other change's delta is never applied to the successor until the owner approves it again. Removing such an item closes the gate as it does today.

### Outcome: A Serves line names only its own capability's items
`ivk validate` reports, with its line, a part of a `Serves:` line that is an item id of another capability (`<other>#O2`), and does not read it as an item of the criterion's own capability. An id with the criterion's own capability (`<capability>#O2`) names that item as `O2` does.

### Outcome: Only a criterion leaves lines out of its promise
An outcome or a constraint with a line that reads like a `Serves:`, `- Check:`, `CHECK:`, `BASELINE:` or `REPLAY:` line keeps that line in its promise: changing only that line is a changed promise, shown to the owner at `ivk approve` as one. A criterion's such lines stay out of its promise.

## Constraints

### Constraint: No promise changes unseen
An outcome or a constraint whose text changed beyond what the tool treats as a revision is shown to the owner at `approve`, old beside new, with how the change classes it. An agent cannot make a supersede look like a revision without the owner seeing both texts.

### Constraint: Ids and states change only through archive
Only `ivk archive` assigns ids and records states. The hooks and the guard protect them as they protect a canonical spec.

### Constraint: Ids are never reused
An id, once given, belongs to one item forever, also after it is superseded or removed.

### Constraint: Introducing ids decides nothing again
No intent gate closes and no acceptance ends because ids and states are introduced. Superseding or removing an item another open change names closes that change's gate as removing it does today. Carried edits are judged as today.

### Constraint: Decisions keep their records
Decision records keep their format, their `current` and `superseded` marks and how they are superseded. This change gives them ids and shows their state as the other items' is shown.

### Constraint: Records only grow
The text of a superseded or removed item is never deleted from the record.

### Constraint: Nothing new for a person to do
No command, option, label or question is added for a person.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Ids or states for scenarios, assumptions, domain terms, contexts or rule sets. A tool that judges whether new words keep the old meaning. Converting old-format canonical intents: they get ids when a change replaces them. Matching carried edits by id. A `deprecated` state or a date by which an item ends.

## Ethical Considerations

The people affected are the owner and everyone who later reads a capability as the record of what was promised. The harm to avoid is false continuity: an item that keeps its id and its name while what it promises has changed, so that a reader trusts an approval given to other words. The owner sees every intent item's old and new text at `approve` and decides; the tool removes only what can never be a promise change, so the owner is not asked about renames and moved tests. A criterion's revision is the agent's call, which the fidelity report makes visible.
