# Delta: close-in-one-pr

## MODIFIED Outcomes

### Outcome: A refused archive is reported, not lost
When the job cannot archive a queued change, the change stays open and queued, the job records the reason on the default branch, still pushes the other archives, fails and names the reason, and `ivk status <change>` shows that reason and the next step: the agent's fix, unless a standing block, a spent budget, a loop without progress or a gate that waits for the owner makes it the owner's, as the capability `loops` decides for any change.
