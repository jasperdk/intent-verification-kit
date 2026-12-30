# `ivk loop <change> [--json]`

Says whether the agent working on a change may stop. It is made for a
harness that keeps an agent working until a condition holds: the answer is the exit
code.

| Exit | Answer | Printed |
|---|---|---|
| `0` | stop | one line on stdout, with the reason and the owner's command |
| `1` | continue | one line on stderr, with the round and the next step |
| `2` | no answer | wrong usage or a broken project file |

```text
$ ivk loop shift-handover
shift-handover: continue (round 2 of 3). Next (implementer): ivk verify shift-handover
$ echo $?
1

$ ivk loop shift-handover
shift-handover: stop (budget: 3 of 3 rounds used). Next (owner): ivk approve shift-handover
$ echo $?
0
```

The answer follows from the change's files and the ledger, with the same next step as
[`status`](status.md); nothing on the command line changes it.
The agent may stop for one of four reasons, and at no other time: the change is
finished (archived, or queued for the archive job with nothing left), the next step is
the owner's, the budget is spent, or a block stands. A stop for no progress is the
owner's step with a reason of its own:

| Reason | When | Line |
|---|---|---|
| `archived` | the change is in the ledger | `<id>: stop (archived)` |
| `queued` | the change holds a queue record and its next step is the archive job's | `<id>: stop (queued). Next (implementer): nothing: the archive job archives <id> after the merge that queued it` |
| `owner` | the next step, or the step after it, is the owner's | `<id>: stop (owner). Next (owner): <command>`; after [an approver's refusal](../ci.md#an-approvers-reviews) a second line gives it: `The intent was refused by approver <login>: <reason>` |
| `budget` | the round budget is spent and there is work left | `<id>: stop (budget: <n> of <n> rounds used). Next (owner): ivk approve <id>` |
| `blocked` | a block stands | `<id>: stop (blocked). Next (owner): …` |
| `no-progress` | the latest run failed the same checks at the last rounds, and there is work left | `<id>: stop (no progress: the same checks failed at rounds <a>-<b>: <check>, …). Next (owner): ivk approve <id>. The agent may say why: ivk block <id> --reason "<text>"` |

Otherwise the answer is `<id>: continue (round <n> of <max>). Next (implementer): <command>`,
without `of <max>` for a change with no budget. When the step is followed by another,
as after a `revise-intent`, the line ends with `. Then (<who>): <command>`: the agent revises
the intent and then waits for the approval. When the step has a note, it follows in
parentheses: `Next (implementer): ivk verify <id> --red (before writing product
code; no red: <capability> > <item>)`. A change whose latest run passed on the
files as they are is never stopped for its budget: the answer is `continue` with
`ivk archive <id>`, `stop (queued)`, or `stop (owner)` with the acceptance.

**A queued change.** After [`archive --queue`](archive.md#queueing-the-archive---queue), while
[`status`](status.md) says nothing is left because the [archive job](../ci.md#the-archive-job)
archives the change after the merge, the answer is `stop (queued)`: no round is counted and
nothing is written, so the closing pull request stays as the agent committed it. The loop never
names `ivk archive <id>` for a queued change. When a gate or a run moved after the queuing, the
answer is as for any change (`ivk verify <id>` after a spec edit, for example). When the job
refused the change and its `refused.yaml` names the commit that queued it now, the answer is
`continue` with the fix `status` names: correct what the refusal names in a new pull request,
verify, and queue again. A standing block, a gate that waits for the owner, and a spent budget or
no progress with the fix still to do come first and stop the loop, in `status` alike. A refused
change is the one exception to the budget rule above: its run may pass, but the fix is work left,
so a spent budget stops it with `ivk approve <id>`, and approving again grants the rounds anew.
A queued change with no current refusal is never stopped for its budget.

Each answer is recorded in the change's [`loop.yaml`](../file-formats.md#loopyaml) before it is given: a
`round` on continue, with the number of the latest verify run, and a `stop` on stop. A
stop that repeats the previous event is not recorded again, so the file does not grow
while a harness waits for the owner. For an archived change, and for a stop as queued, nothing is written. Rounds
are counted since the owner's latest approval or acceptance, so approving again
grants the rounds anew. An edit of `loop.max_rounds` closes the `intent` gate like any
other edit of `change.yaml`: an agent that raises its own budget gets `stop (owner)`.

**No progress.** A round also records which checks the latest verify run failed and
the spec it ran on. When the latest run at each of the last `loop.no_progress_rounds`
rounds (in `config.yaml`, `3` when omitted) failed the same checks on the same spec,
and the latest run still does, the answer is `stop (no progress)`. The budget wins
when both hold: at the default budget of 3 and the default of 3 rounds without progress,
the budget stop comes first and this answer is not given (`status` still shows the rounds
without progress). It needs `loop.no_progress_rounds` below the change's budget. The
example is of a change with a budget of 20:

```text
$ ivk loop shift-handover
shift-handover: stop (no progress: the same checks failed at rounds 4-6: npx vitest run tests/handover.test.ts). Next (owner): ivk approve shift-handover. The agent may say why: ivk block shift-handover --reason "<text>"
```

Only rounds since the owner's latest approval or acceptance count, and only rounds
whose run recorded check results: a round before the first verify run, and a round
recorded before rounds held what was failing, end the count. The stop stands while the
latest run still fails the same checks on the same spec. It ends by itself when a later
run passes or fails other checks, or the owner approves again, and the rounds without
progress are then counted afresh. The agent should stop and say why with
`ivk block <id> --reason "<text>"`. Changing a check to get past it is not a way
out: a run on another spec ends the count, but each round records the spec, and the
owner reads it. A stop for no progress is a signal about the loop, not a gate: `gate`,
`verify` and `archive` do not read it, and a change whose latest run passed goes on to
the archive whatever the rounds before.

`--json` prints the answer on stdout for both exit codes:

```json
{
  "change": "shift-handover",
  "answer": "continue",
  "reason": null,
  "round": 2,
  "max_rounds": 3,
  "next": { "command": "ivk verify shift-handover", "who": "implementer" }
}
```

`answer` is `continue` or `stop`; `reason` is `null` when continuing, and otherwise
`owner`, `budget`, `blocked`, `no-progress`, `archived` or `queued`; a stop for no progress adds a
seventh key, `no_progress`, as in `status --json`; `round` is the
round just recorded, or the rounds used when stopping; `max_rounds` is `null` without
a budget; `next` is as in `status --json`. For an archived change `round`,
`max_rounds` and `next` are `null`.

An unknown change, a change whose folder is a link, a `loop.yaml` that cannot be read, a `refused.yaml` of a queued change
that does not read as a refusal (a map with a text `queued_at` and `reason`) and wrong usage (no change, an unknown
option such as `--josn`) exit `2` and record nothing, so a harness or a stop hook with a typo
in its command does not keep the agent working.
