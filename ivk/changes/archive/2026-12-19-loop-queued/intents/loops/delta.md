# Delta: loops

## REPLACED Domain Context

- **Loop:** an agent working on one `flow: 2` change, started again by a harness until
  Intent Verification Kit says it may stop. A change has one loop.
- **Harness:** the program that runs the agent and decides whether it gets another
  turn: a shell loop, a Claude Code Stop hook, a `/goal` in Claude Code or Codex, a
  scripted workflow.
- **Round:** one time the harness asks Intent Verification Kit whether the agent may stop and is
  told to continue. What the agent does inside a round is its own business.
- **Budget:** the number of rounds a loop gets, set in the change and approved by the
  owner with the intent. A change without a budget has none.
- **Exit:** the way a loop ends. There are four: the change is finished (archived, or
  queued for the archive job with nothing left before it), the next step is the
  owner's, the budget is spent, or the agent reported that it is blocked.
- **Queued:** a change whose closing pull request ran `ivk archive <change> --queue`;
  the archive job archives it after the merge, or refuses it and records why.
- **Block:** the agent's recorded statement, with a reason, that it cannot go on
  without the owner. It is a statement, not a decision.
- **Lift:** the record that ends a block without a new approval.
- **Owner's record:** an approval or a review decision on the change. Rounds are
  counted since the latest one.
- **Recipe:** instructions in the README for wiring the contract into one harness.

## MODIFIED Outcomes

### Outcome: A loop ends in one of four ways and each is recorded
The agent may stop when the change is finished, when the next step is the owner's,
when the budget is spent with work left, or when a block stands, and at no other time.
A change is finished when it is archived, and also when its closing pull request has
queued it for the archive job and nothing is left for anyone before the job archives it.
Each round and each stop is recorded in a file of the change that only the CLI writes,
and a harness that asks again and again while it waits for the owner does not fill
that file. A finished change is recorded by the ledger or by its queue record, so
asking the loop about it writes nothing.

### Outcome: status and loop agree
`ivk status` and the loop command read one decision about the next step, so they never
disagree about it: neither about whose step it is nor about what it is. `status` shows
the round, the budget, a standing block and a spent budget, and writes nothing.

## ADDED Outcomes

### Outcome: A queued change stops the loop, a refused one names the fix
After `ivk archive <change> --queue`, while `ivk status <change>` says that nothing is
left because the archive job archives the change after the merge, `ivk loop <change>`
answers stop, says the same, counts no round and writes nothing, so the closing pull
request stays as the agent committed it. When the archive job refused the queued change
and the next step is the implementer's, the loop answers continue with the step `status`
names: correct what the refusal names in a new pull request, verify, and queue again.
Neither a queue nor a refusal outranks the owner: a standing block, a gate that waits for
the owner, and a budget spent or no progress made with the fix still to do hand the
change to the owner in `status` and the loop alike, and the loop stops, as for any
change. A queued change with nothing left is not stopped for its budget, since its
checks pass. It never names `ivk archive <change>` for a queued change.

## MODIFIED Constraints

### Constraint: A passing loop asks the owner nothing new
A change whose latest verify run passed on the files as they are goes on to the review
or the archive whatever the round count. A loop that goes well asks the owner for
nothing the intent-driven workflow does not already ask. The one exception is a queued
change the archive job refused: its run may still pass, but the fix is work left, so a
spent budget hands it to the owner, who grants rounds by approving again.
