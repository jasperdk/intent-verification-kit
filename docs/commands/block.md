# `openintend block <change> --reason <text> [--item <name>]`, `openintend block <change> --lift`

Records that the agent cannot go on without the owner. It is the agent's statement,
not a decision, so an agent may run it and it needs no interactive terminal. It is for
three cases:

- a check and the intent conflict, so that passing the check would work against an
  outcome or a constraint;
- two parts of the intent cannot both hold;
- the intent is silent on something too large to settle as an assumption in the spec.

```text
$ openintend block shift-handover --reason "Read only and One click to hand over cannot both hold" --item "Read only"
shift-handover: blocked. Next (owner): read the block, then openintend approve shift-handover or openintend block shift-handover --lift
```

`--reason` is required and says what the owner must decide. `--item` names the
outcome, constraint, criterion or scenario the block is about. The block is recorded
in the change's [`loop.yaml`](../file-formats.md#loopyaml). While it stands,
[`loop`](loop.md) answers `stop (blocked)` and `status` gives
the step above to the owner, with the reason as the note.

A block ends in one of two ways:

- The owner approves again with `openintend approve <change>`, after changing the
  intent or without changing it, to say "go on". An acceptance ends it too.
- `openintend block <change> --lift` prints `<change>: block lifted`. An agent may run
  it: it is for the case where the owner answered in conversation.

A block is a signal about the loop, not a gate: `gate`, `verify` and `archive` behave
the same with and without one, and with and without a spent budget.

| Exit | When |
|---|---|
| `0` | The block, or the lift, was recorded |
| `1` | A block already stands, or `--lift` with no block standing; nothing is recorded |
| `2` | No `--reason` and no `--lift`; an empty reason or item; `--lift` together with `--reason` or `--item`; an unknown change, a change without `flow: 2` or an archived change |

A recorded block fires the event `blocked` after it is written to `loop.yaml`; a lift and a refused block fire nothing. See [Event commands](../file-formats.md#event-commands).
