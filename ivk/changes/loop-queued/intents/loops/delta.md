# Delta: loops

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
names: correct what the refusal names in a new pull request, verify, and queue again. A
refusal never outranks the owner: while a block stands, the budget is spent, the loop
made no progress or a gate waits for the owner, `status` and the loop give that owner's
step and the loop stops, as for any change. It never names `ivk archive <change>` for a
queued change.
