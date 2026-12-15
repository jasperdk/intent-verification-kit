# item-states

## Intent

The owner asked: "intents, requirements and decisions should have ids and states, and they should be superseded if they change drastically".

Today an outcome, a constraint or a criterion is known only by its name. Rename it and it is a different item; change what it promises under the same name and nothing records that the promise changed. A removed item leaves no trace in the canonical files, and nothing says what replaced it. A person or an agent reading a capability cannot tell an item that has held since the first archive from one rewritten yesterday, and a link to an item breaks when its name changes.

Success is that every intent, requirement and decision in the current format has an id that never changes and a state that says whether it holds, that an item whose promise changed is superseded by a new one instead of rewritten in place, and that the old one stays readable and names its successor.

## Domain Context

- **Item:** an outcome or a constraint of a canonical intent, a criterion of a canonical spec (a requirement), or a decision record as the change `decision-records` defines it. *My call:* "requirements" in the request are the criteria of a spec.
- **Capability id:** the name of the capability's folder, already stable today.
- **Item id:** an id that `ivk archive` gives an item once, never changes and never gives again.
- **State:** `proposed` (in an open change, not archived), `active` (archived and in force), `superseded` (replaced by a named successor) or `removed` (taken out with a reason, no successor). *My call:* `proposed` follows from where the item is and is not stored.
- **Revision:** a change to an active item that keeps its promise. The item keeps its id.
- **Drastic change:** a change to an active item after which a check that showed it no longer does: the check is removed, or its selection or command is altered. A check of an outcome or a constraint is a check of a criterion that serves it.
- **Supersede:** to replace an active item with a new item that has its own id. The old item's state becomes `superseded` and it names the new one.

## Outcomes

### Outcome: Every item has an id
`ivk archive` gives each new item an id, and `ivk show` prints the id beside the item. Items already canonical in the current format get theirs when this change is archived; an old-format intent gets them when a change replaces it. A rename keeps the id. `Serves:` and the operations of a delta may name an item by its id as well as by its name.

### Outcome: Every item has a state
`ivk show` prints each item's state, and `ivk status <change>` names the items the change proposes, revises, supersedes and removes.

### Outcome: A drastic change supersedes
A change that changes an active item drastically supersedes it: it says so in its own files and names the item. `ivk validate`, `ivk verify` and `ivk archive` refuse a drastic change that is not declared, and name the check that no longer shows the item. A change may also supersede an item when no check forces it.

### Outcome: The owner sees each superseded or removed intent item
`ivk approve` shows one line for each outcome or constraint the change supersedes or removes, with its id and its successor.

### Outcome: A superseded item stays readable
`ivk show` prints a superseded or removed item by its id, with its last text, its state, the change that ended it and, for a superseded item, its successor.

### Outcome: The documentation describes ids and states
The README and the documentation pages describe ids, the four states, what counts as a drastic change, and how a change supersedes an item.

## Constraints

### Constraint: The tool decides what is drastic
Whether a change is drastic is decided by comparing checks, not by an agent's judgement. An agent may declare more supersedes than the rule forces, never fewer.

### Constraint: Ids and states change only through archive
Only `ivk archive` assigns ids and records states. The hooks and the guard protect them as they protect a canonical spec.

### Constraint: Ids are never reused
An id, once given, belongs to one item forever, also after it is superseded or removed.

### Constraint: Introducing ids decides nothing again
No intent gate closes and no acceptance ends because ids and states are introduced. Superseding or removing an item another open change names closes that change's gate as removing it does today. Carried edits (`carried-edits`) are judged as today.

### Constraint: Records only grow
The text of a superseded or removed item is never deleted from the record.

### Constraint: Nothing new for a person to do
No command, option, label or question is added for a person.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Ids or states for scenarios, assumptions, domain terms, contexts or rule sets. Judging whether a reworded text keeps its meaning: only a check decides. Converting old-format canonical intents: they get ids when a change replaces them. Matching carried edits by id. A `deprecated` state or a date by which an item ends.

## Ethical Considerations

The people affected are the owner and everyone who later reads a capability as the record of what was promised. The harm to avoid is false continuity: an item that keeps its id and its name while what it promises has changed, so that a reader trusts an approval given to other words. The check-based rule limits it, and the owner still sees every edit to an intent at `approve`. The rule is coarse: a reworded item whose checks all stay is a revision even if a person would call it new, so a change may always declare a supersede.
