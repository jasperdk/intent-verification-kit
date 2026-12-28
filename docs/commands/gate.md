# `ivk gate <change> <step> [--json]`

Reports whether a step is open. `step` is `intent`, `accept` or `archive`; any
other word exits `2`, naming the three. Exit `0` when open, `1` when closed. Agents call it before
starting work and stop when it exits `1`. A change whose folder `ivk/changes/<id>` is a link exits `2` (`the change folder ivk/changes/<id> is a link`): a change folder is a plain folder ([file formats](../file-formats.md#project-layout)).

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

**Opened by the risk policy.** Where the [risk policy](../workflow.md#person-steps-and-a-lights-off-project)
hands a step over at the change's class (`risk.<class>.intent: policy`, or an acceptance rule of
`never` where the default rules would ask), the gate opens without a person and says so:
`open (by policy risk.standard.intent: policy at 3f2a9c1e0b7d)`. The setting, `default_risk`
included, is read from the default branch, not the checkout: a branch that raises its own
`default_risk` moves no gate. A change with a risk statement or a `risk` below `default_risk`,
or a checkout whose `config.yaml` weakens the default branch's, stays closed with
`not opened by policy <key>: <why>`, and so does one whose intent does not validate yet. A person's
approval opens the gate as before.

**A zone path.** The policy reads no zone: `gate` cannot know which paths a change will touch,
so a zone raise is the [guard's](guard.md) (a pull request that touches a `force_high` zone
needs a covering change of risk `high`). Where the policy opens the `intent` gate of a change
whose own `risk` is below `high` in a project with zones, `gate` says so in a second line:

```
$ ivk gate tidy-logs intent
tidy-logs intent: open (by policy risk.standard.intent: policy at 3f2a9c1e0b7d)
Note: a zone path needs a change of risk high (force_high in ivk/config.yaml): gate cannot see which paths a change touches, and the guard reports a pull request that touches a zone without one.
```

A change of risk `high`, a gate a person's approval opened and a project without zones get
no such line.

**A request.** Where `risk.<class>.request: required` at the change's class
([only work an owner asked for](../workflow.md#only-work-an-owner-asked-for)), the policy opens
the gate only for a change whose `change.yaml` names a request (`request: 12`) that no other
change, open or archived, names. `gate` cannot ask GitHub, so it checks that form, opens the
gate and says the guard checks the rest:
`open (by policy risk.standard.intent: policy, request #12, which the guard checks)`. Without
a request, with one that is no issue number or with one another change names, it stays closed
(`not opened by policy risk.standard.intent: risk.standard.request is required and change.yaml names no request`)
and names `ivk approve`, which opens it with or without a request.

An open gate prints what opened it. An edit of the change's spec makes an earlier
acceptance `stale`; any change to the merged spec means `archive` needs a new passing run
on it. See [How long a decision lasts](../workflow.md#how-long-a-decision-lasts).
`gate <change> archive` reports the last recorded run; `archive` publishes on that run
only when no file has changed since it was made, and otherwise runs the checks again
itself.

`--json` prints `{ "change", "step", "open": true, "by", "at", "note"?, "carried"?, "policy"?, "zones"? }` or
`{ "change", "step", "open": false, "reason", "hint" }`. `carried` lists each carried edit
of an `intent` gate kept that way: `{ "from", "capability", "item", "removed", "added" }`,
where `from` is the archived change and `item` is `Outcome "<name>"`, `Constraint "<name>"`
or `intent.md` for a complete intent. `policy` is the record of a gate the risk policy opened:
`{ "step", "key", "value", "commit" }`, as `verify` writes it to `change.yaml`. `zones` is the
text of the zone line above, where `gate` prints one.
