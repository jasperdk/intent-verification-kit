# `ivk show <name> [--json]`

Prints an intent and its spec in outline. It writes nothing.

`name` is an open change or a capability path. For a capability it shows the
canonical files: each outcome, each constraint, then each criterion of the spec with
what it serves and its scenarios:

```
$ ivk show shift-handover
shift-handover
  Outcome: The next shift knows what is left  [O1, active]
  Constraint: Read only  [C1, active]
  Criterion: The note lists outstanding tasks → The next shift knows what is left  [R1, active]
    Scenario: One task done, one open
```

Each item of a canonical capability in the current format ends with its
[id and state](../intents-and-specs.md#ids-and-states), `active` for every item it holds
(an item of an open change is `proposed` and is shown without one; `ivk status <change>`
names what the change does with each id). The ids come from the capability's
`items.yaml`, or from the order of its items while it has none. After the items, one line
for each item that has ended: `O1 Outcome: <name>  [superseded by <capability>#O3 in change <change>]`
or `[removed in change <change>]`.

`ivk show <capability>#<id>` prints one item, also one that has ended: its id, kind and
name, `State:`, `Since:`, `Ended by:` and `Successor:` where they apply, and its text, for
an ended item the last text `items.yaml` keeps. A change's `Supersedes:` and
`items.supersede` name these ids.

A capability that lives in a [context](../contexts.md) gets two more parts after its
name: `Context: <context>` and the terms of the context's language, one per line. With
`--json`, `context` and `language` are added. For a change, a line such as
`Contexts: invoices in billing, old-report -> billing` comes first when a capability it
touches is, or will be, in a context. A project without contexts shows neither.

For a change with [rules](../rules.md) in scope, an `Inherited rules` part comes last:
each rule set in scope, and under it each of its rules in scope as
`Constraint: <name>` with its whole text and its `CHECK:` lines. Rules that are not in
scope are not printed. With `--json`, `rules` lists them by rule set. `ivk show rules`
and `ivk show rules/<context>` show a rule set like a capability.

For a change it shows, for each capability the change touches, the files as they will
be once the change is archived, marked against the canonical intent and spec in the
first column:

| Marker | Meaning |
|---|---|
| `+` | added: not in the canonical file |
| `~` | modified: a criterion whose statement (with its `Serves:` line) or any scenario differs, or an outcome, constraint or scenario whose text differs |
| `-` | removed: listed from the canonical file, after the items of its kind that remain |
| blank | unchanged |

For a change with a spec, each scenario and each constraint with a
constraint check entry ends with its [class](../intents-and-specs.md#scenario-classes): `[new]`,
`[regression]` or `[baseline: <reason>]`; a removed item has none. For a change with
`red: required`, or one with a red run, a new item also says what the red runs show:
`[new, red in run 1]`, `[new, red stale]`, `[new, red error]` (its checks failed only
for a reason that is not red) or `[new, no red]` (`red` in `--json`):

```
$ ivk show handover-totals
shift-handover
  Outcome: The next shift knows what is left
  Constraint: Read only  [regression]
~ Criterion: The note lists outstanding tasks → The next shift knows what is left
    Scenario: One task done, one open  [regression]
+   Scenario: An empty list  [baseline: the note has said this since 0.3]
```

Differences in trailing whitespace and blank lines do not count as changes. A
capability with no canonical intent shows every item as `+`, and so does a change to
an old-format capability. A change without a spec yet shows its intent only. A
scenario is listed under the criterion it sits in, so a misplaced scenario is easy to
spot.

`show` lists the issues of both files that stop it from working out the merged files,
in the format `validate` uses, and still exits `0`. When the intent has errors it
shows the canonical outline unmarked; when only the spec has errors, or there is no
spec yet, it shows the marked intent without criteria. It does not validate the
result: run `ivk validate` for that. A capability whose intent is in the
[old format](../earlier-workflow.md#old-format-intents) is outlined as criteria with their
scenarios, then constraints.

An open change wins over a capability of the same name; the first line then says
`"<name>" is both a change and a capability; showing the change.` A name that is
neither, or running outside a project, exits `2`.

A [project section](../workflow.md#the-risk-policy) of an intent in the intent-driven format is shown
after the items as `  Section: <name>: <first paragraph>`, and in `--json` as
`"sections": [{ "name", "text" }]` on its capability; without project sections the key
is absent.

`--json` prints `{ "kind", "name", "capabilities" }`, with `kind` `"change"` or
`"capability"`. For a change each entry of `capabilities` is
`{ "capability", "intent", "spec", "items" }`, where `intent` and `spec` are
`{ "source", "file", "issues" }` (`source` is `file`, `delta`, `canonical` or
`none`). Each item is `{ "marker", "kind", "name", "serves", "scenarios" }` with
`kind` `outcome`, `constraint` or `criterion`; `serves` and `scenarios` are empty
except for a criterion, each scenario is `{ "marker", "name" }`, and an unchanged
item's marker is `""`. In a change, a scenario and a constraint with a class also
have `"class"`, and a baseline `"reason"`. For an old-format capability
each entry is `{ "capability", "items" }` and each item
`{ "marker", "kind", "name", "scenarios" }` with `kind` `criterion` or `constraint`.
