# `ivk gate <change> <step> [--json]`

Reports whether a step is open. `step` is `intent`, `accept` or `archive`; any
other word exits `2`, naming the three. Exit `0` when open, `1` when closed. Agents call it before
starting work and stop when it exits `1`.

```
$ ivk gate shift-handover intent
shift-handover intent: closed (no approval)
Next (owner): ivk approve shift-handover. An agent stops here and says so.
```

A closed gate is followed by the hint that opens it: `intent` closed is the owner's
`ivk approve <id>`; `accept` closed is the owner's `ivk accept <id>` after
a passing verify (the agent's fix and verify when the last acceptance answered `fix`);
`archive` closed is the agent's `ivk verify <id>`, unless an earlier gate is
closed.

| Step | Open when | Closed reasons |
|---|---|---|
| `intent` | The latest intent approval matches `change.yaml` and `intents/` as they are now, the canonical intents it was made against have not changed, and no later acceptance answered `revise-intent`; or the files differ only by [carried edits](../workflow.md#carried-edits) of archives on the default branch (`approved by <name> at <time>; kept: carried edits from <ids>`) | `no approval`, `stale`, `canonical changed`, `canonical changed: <capability>: <Kind> "<name>" altered by another archive` (or `removed`, `added`), `canonical changed: <capability>: <Kind> "<name>" superseded by <id>` (also under the same name and text; see [Changes and gates](../workflow.md#changes-and-gates)), `superseded by revise-intent` |
| `accept` | Follows the acceptance rule of the effective risk in the [risk policy](../workflow.md#the-risk-policy) (`risk.<class>.acceptance`; by default `when-unchecked` at `high` and `never` below). At `never`: always (`not asked at this risk`). Otherwise: the latest acceptance answered `accept` or `accept-with-gaps` and [what it was made on](accept.md) still stands, or, at `when-unchecked` only, no acceptance is asked because no row is `unchecked` and the latest acceptance did not answer `fix` (`not asked: every row is checked`). At `always` an acceptance is asked even when every row is checked | `intent closed`, `no acceptance`, `stale: <what changed>` (`stale` alone for an acceptance recorded without what it was made on), `answered <answer>` |
| `archive` | `intent` and `accept` are open and the latest run in `verify.yaml` passed on the current merged intent and spec; for a change with `red: required`, every new item was [seen red](../intents-and-specs.md#red-before-green) and a correction [has a reproduction](../intents-and-specs.md#a-correction-reproduces-the-fault-first) | the first closed gate's reason, `no verify run`, `last verify run failed`, `verified against other files`, and for a change with `red: required` `no red: <n> new item(s)` or `no reproduction: corrects <ids> but has no check that failed before the correction` |

An open gate prints what opened it. An edit of the change's spec makes an earlier
acceptance `stale`; any change to the merged spec means `archive` needs a new passing run
on it. See [How long a decision lasts](../workflow.md#how-long-a-decision-lasts).
`gate <change> archive` reports the last recorded run; `archive` publishes on that run
only when no file has changed since it was made, and otherwise runs the checks again
itself.

`--json` prints `{ "change", "step", "open": true, "by", "at", "note"?, "carried"? }` or
`{ "change", "step", "open": false, "reason", "hint" }`. `carried` lists each carried edit
of an `intent` gate kept that way: `{ "from", "capability", "item", "removed", "added" }`,
where `from` is the archived change and `item` is `Outcome "<name>"`, `Constraint "<name>"`
or `intent.md` for a complete intent.
