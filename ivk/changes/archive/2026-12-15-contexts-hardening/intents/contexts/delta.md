# Delta: contexts

## ADDED Outcomes

### Outcome: A capability has one canonical place
The guard reports any canonical copy of a capability outside its recorded place, in the flat layout or in a context, also in a pull request that archives a change to that capability.

### Outcome: The layout folders are named exactly
The guard reports a file under `ivk/` whose path differs from `ivk/contexts/` or `ivk/intents/` only in case, also in a project that has neither folder on the base branch.

### Outcome: Undo keeps the default branch's records in a context
`ivk archive --undo` refuses to take back a canonical file that is as it is on the default branch for a capability in a context, as it does for one in the flat layout.

### Outcome: Archive refuses an invalid context file
`ivk archive` refuses a change whose context file `ivk validate` reports as an error, such as one under a name that is not a context name, and publishes nothing.
