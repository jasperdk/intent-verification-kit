# Delta: scenario-classes

## REPLACED Intent

A spec holds scenarios and constraint checks, and `ivk verify` treats them all alike: each has a command, and the command has to exit `0`. The fidelity report says of an item only whether it is `Changed`. That hides a difference the owner and the agent both need. A scenario for behaviour that is new should have been able to fail before the code existed. A scenario that describes what the code already does can never fail, and a passing check on it shows nothing about the change. A scenario untouched since the last archive only has to keep passing. Today a reader of "passed" cannot tell which of the three they are looking at, and an agent that points a new scenario at an old test is not asked to say so.

Success is that every scenario and constraint check of a change carries one of three classes, that the agent has to state a reason when it claims the behaviour already exists, and that the owner sees the classes and the reasons where they already read the result. The classes change nothing about what `verify` and `archive` accept; they are the ground a later rule about failing runs can stand on, and they let a capability that is archived for the first time adopt the tests it already has.

## MODIFIED Outcomes

### Outcome: Every item of a change has a class
For each scenario and each constraint check of the merged spec of a `flow: 2` change, Intent Verification Kit can say whether it is new, a baseline or a regression, and it is exactly one of them.

### Outcome: A baseline is declared in the spec with a reason
The agent marks an item as a baseline in the spec itself, beside its checks, and gives the reason the behaviour already exists. A baseline without a reason, and a baseline claimed for an item that is unchanged from the canonical spec, are reported by `ivk validate` as errors with the line they are on.

### Outcome: The owner sees the class where they read the result
The fidelity report shows the class of every scenario and constraint row and the reason of every baseline. `ivk show` and `ivk status --json` carry the class too.

### Outcome: The ledger counts the baselines of a change
The archive line of a change says how many of the items it added or modified were baselines, and `ivk ledger` shows that number.
