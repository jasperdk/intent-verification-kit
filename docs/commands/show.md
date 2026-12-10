# `openintend show <name> [--json]`

Prints an intent and its spec in outline. It writes nothing.

`name` is an open change or a capability path. For a capability it shows the
canonical files: each outcome, each constraint, then each criterion of the spec with
what it serves and its scenarios:

```
$ openintend show shift-handover
shift-handover
  Outcome: The next shift knows what is left
  Constraint: Read only
  Criterion: The note lists outstanding tasks → The next shift knows what is left
    Scenario: One task done, one open
```

For a change it shows, for each capability the change touches, the files as they will
be once the change is archived, marked against the canonical intent and spec in the
first column:

| Marker | Meaning |
|---|---|
| `+` | added: not in the canonical file |
| `~` | modified: a criterion whose statement (with its `Serves:` line) or any scenario differs, or an outcome, constraint or scenario whose text differs |
| `-` | removed: listed from the canonical file, after the items of its kind that remain |
| blank | unchanged |

For a `flow: 2` change with a spec, each scenario and each constraint with a
constraint check entry ends with its [class](../intents-and-specs.md#scenario-classes): `[new]`,
`[regression]` or `[baseline: <reason>]`; a removed item has none. For a change with
`red: required`, or one with a red run, a new item also says what the red runs show:
`[new, red in run 1]`, `[new, red stale]`, `[new, red error]` (its checks failed only
for a reason that is not red) or `[new, no red]` (`red` in `--json`):

```
$ openintend show handover-totals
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
result: run `openintend validate` for that. An old-format capability, and a change
without `flow: 2`, are outlined as criteria with their scenarios, then constraints.

An open change wins over a capability of the same name; the first line then says
`"<name>" is both a change and a capability; showing the change.` A name that is
neither, or running outside a project, exits `2`.

A [project section](../workflow.md#the-risk-policy) of an intent in the intent-driven format is shown
after the items as `  Section: <name>: <first paragraph>`, and in `--json` as
`"sections": [{ "name", "text" }]` on its capability; without project sections the key
is absent.

`--json` prints `{ "kind", "name", "capabilities" }`, with `kind` `"change"` or
`"capability"`. For a `flow: 2` change each entry of `capabilities` is
`{ "capability", "intent", "spec", "items" }`, where `intent` and `spec` are
`{ "source", "file", "issues" }` (`source` is `file`, `delta`, `canonical` or
`none`). Each item is `{ "marker", "kind", "name", "serves", "scenarios" }` with
`kind` `outcome`, `constraint` or `criterion`; `serves` and `scenarios` are empty
except for a criterion, each scenario is `{ "marker", "name" }`, and an unchanged
item's marker is `""`. In a change, a scenario and a constraint with a class also
have `"class"`, and a baseline `"reason"`. For an old-format capability or a change without `flow: 2`,
each entry is `{ "capability", "source"?, "issues"?, "items" }` and each item
`{ "marker", "kind", "name", "scenarios" }` with `kind` `criterion` or `constraint`.
