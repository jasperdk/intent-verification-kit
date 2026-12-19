# Running a change as a loop

Your harness starts the agent. Intent Verification Kit tells the harness whether the agent
has more work to do. In one round, the agent reads `fidelity.md` (and
`progress.md` if present), does one piece of work, then runs these commands.

```sh
ivk verify <change>
ivk loop <change>
```

| Exit from `loop` | What the harness does |
|---|---|
| `0` | The agent may stop when the change is archived or queued for the archive job with nothing left (`stop (queued)`), when the next step is the owner's, when the round budget is spent with work left, or when a block stands, and at no other time. A loop whose latest run failed the same checks for `loop.no_progress_rounds` rounds is one where the next step is the owner's. |
| `1` | Continue. Give the agent the next step printed on stderr. |
| `2` | Surface the error. The CLI could not determine whether the agent may stop. |

A change's round budget is `loop.max_rounds` in its `change.yaml`. By default it is
3: of the 93 changes archived in this repository by 18 December 2026, 91 used two
rounds or fewer. Another number is set in three places: `loop.max_rounds` in the
project's `config.yaml` (which `ivk init` writes with `3`), `ivk new --max-rounds <n>`
for one change, or the change's `change.yaml` before the owner approves it. A budget
already in a `change.yaml` is kept as it is; a change without the key has no budget.

The owner approves `loop.max_rounds` with the intent. Rounds count from the
latest approval or acceptance. Approving again renews the budget. A passing
change can still proceed to archive when it reaches the budget. A loop whose latest
run fails the same checks round after round stops early for no progress (three rounds
unless `loop.no_progress_rounds` says otherwise), names the checks, and is handed to
the owner; it goes on by itself when a later run passes or fails other checks, or the
owner approves again. The budget wins when both hold, so with both defaults at 3 the
budget stop comes first: the fourth ask says `stop (budget: 3 of 3 rounds used)`, not
`stop (no progress)`, and does not name the failing checks (`status` still shows the
rounds without progress). The no-progress stop needs `loop.no_progress_rounds` below the
change's budget, for example `2` with the default budget, or a budget above 3.

The approved intent stays fixed by hash. If the agent cannot meet it, the
agent records why with `ivk block`. Weakening a check to make it pass
would hide the problem. `ivk instructions loop` prints the same rules
for every harness. The ledger records rounds, approvals, blocks, spec versions and
stops for no progress.

The handover walkthrough includes a failed check, a block, the owner's answer
and the passing run that follows. [Work through a loop by hand](../examples/handover/README.md).

## Recipes

How to wire the contract into a harness. A recipe is printed here only after it was
run on the handover example, and it names the version it was run on. Wiring a harness
is configuration you add; nothing in Intent Verification Kit is specific to one.

### An outer shell loop

A fresh agent each round, started by a script that asks `ivk loop` itself. The
agent's own account of how far it got is never read: the exit code decides.

Run on Claude Code 2.1.336 with bash 5.2: one round, in which the agent fixed the
code, verified and archived; the script then printed `shift-handover: stop (archived)`
and exited `0`.

```sh
#!/bin/sh
# Run a change as a loop: a fresh agent each round, until Intent Verification Kit says stop.
change=$1
while :; do
  answer=$(ivk loop "$change" 2>&1)
  code=$?
  echo "$answer"
  [ "$code" -eq 1 ] || exit "$code"   # 0: the agent may stop. 2: no answer; do not spin.
  claude -p "You are working on the Intent Verification Kit change \"$change\" in this folder.
$answer

$(ivk instructions loop)" \
    --allowedTools "Read" "Edit" "Write" "Bash(ivk:*)" "Bash(node:*)" < /dev/null
done
```

The line that starts the agent is the only part that names a harness; put another
command there for another one. The script stops on exit `2` as well as `0`, so a
mistyped change name or a broken project file ends the loop instead of spinning it.
The tools the agent is allowed are yours to choose: the example needs file edits,
`node` and `ivk`.

### A Claude Code Stop hook

One agent session that Claude Code does not let end while `ivk loop` says
continue. `ivk hooks install` writes the hook into `.claude/settings.json`
(see [Hooks](hooks.md)); it runs `ivk hook claude-code stop`, which runs the loop
itself and hands its line to the agent.

Run on Claude Code 2.1.336 with bash 5.2 (with the hook as a script, before it was
built in): the agent fixed the code, verified and tried to stop; the hook answered
with the next step, the agent archived the change, and the session then ended. The
archive line held `"rounds":1`.

Start the session with the change named in the environment:

```sh
IVK_CHANGE=shift-handover claude -p "Work on the Intent Verification Kit change \"shift-handover\" in this folder: make its checks pass. Run \"ivk status shift-handover\" to see where it stands." \
  --allowedTools "Read" "Edit" "Write" "Bash(ivk:*)" "Bash(node:*)" < /dev/null
```

Without `IVK_CHANGE` the hook does nothing, so other sessions in the project
end as usual. A Stop hook's exit code `2` is what tells Claude Code to keep the agent
working; that is why the hook turns the loop's `1` into `2`. When the loop cannot
answer (exit `2`), the hook lets the agent stop.

## Limits of the loop

- **The round count is a record.** An agent that never calls `ivk loop`, or a
  harness that is not wired, counts nothing, and an agent with shell access can edit
  `loop.yaml`. The budget bounds a loop that cooperates; a harness limit on turns,
  time or money is still needed.
- **The agent writes the checks it loops against.** A loop makes that known limit
  sharper: every round is another chance to change the check instead of the code.
  `spec_versions` and `blocks` in the ledger make it visible; for a change with
  `red: required` an edited check also loses its red, so it no longer verifies unless
  the edit is reverted or the item is declared a baseline with a reason.
  The verdict is still the measurement.
- **A judge that reads is weaker than a command that runs.** Wiring in which a model
  decides from what the agent shows it whether `ivk loop` exited `0` trusts the
  agent's account. Prefer a hook or an outer loop that runs the command itself.
- **A block can be lifted by the agent.** `ivk block <change> --lift` needs no
  terminal. A block is a signal to the owner, not a lock.
