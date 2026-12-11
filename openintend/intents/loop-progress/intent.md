# Loop progress

## Intent

`ivk loop` tells a harness whether an agent may stop working on a change. It counts rounds against a budget the owner approved, and it compares nothing: a round records only the number of the latest verify run. An agent whose checks fail in the same way round after round is told to continue until the budget is spent, which is twenty rounds by default. Studies of agent runs describe this as a common way to fail: the agent keeps executing without getting closer, and some models do not take a way out even when one is offered. Teams that run agents at scale hand the work to a person after two or three failed rounds instead.

Success is that Intent Verification Kit sees when a loop is not moving, hands the change back to the owner early, and says which checks kept failing. The agent's own way out, `ivk block`, stays; this adds the case where the agent does not take it.

## Domain Context

- **Loop, round, budget, block:** as the capability `loops` defines them. A round is one time the harness asks whether the agent may stop and is told to continue.
- **Run:** one recorded execution of a change's checks in its `verify.yaml`.
- **Failing checks:** the check commands that did not pass in a run. The change `check-evidence` records them for each run, and this capability reads them from there.
- **No progress:** the latest run at each of the last few rounds failed the same checks on the same version of the spec.
- **Owner's record:** an approval or an acceptance decision on the change. Rounds are counted since the latest one.

## Outcomes

### Outcome: A loop that makes no progress hands back to the owner
When a loop has made no progress for a set number of rounds, the next step is the owner's: `openintend loop` answers stop, says that the loop made no progress, names the checks that keep failing, and names `openintend block <id> --reason` as the agent's way to say why. The number of rounds is a project setting in `config.yaml` beside `loop.max_rounds`. *My call:* the default is three rounds, and a round at which no verify run exists yet does not count.

### Outcome: The stop ends when the runs change or the owner approves again
A stop for no progress stands while the latest run still fails the same checks. It ends when a later run passes or fails a different set of checks, or when the owner approves again, and the rounds without progress are then counted afresh.

### Outcome: A round records what was failing
Each round recorded in `loop.yaml` holds what is needed to compare it with the round before: which checks the latest run failed and which version of the spec it ran on. A reader of the file can see whether the loop was moving, and an agent that changes the checks to get out of a stop leaves that in the record.

### Outcome: The owner sees a loop that stopped for no progress
`openintend status` shows a stop for no progress with the checks that kept failing and the rounds it covers, and `status --json` and `loop --json` carry the same. The ledger line of an archived change says how many times its loop stopped for no progress, and `openintend ledger` shows that number.

### Outcome: The agent is told the rule
`openintend instructions loop` and the README describe the stop for no progress, when it ends, and that changing a check to get past it is not a way out.

## Constraints

### Constraint: The four exits stay
A loop still ends in the ways the capability `loops` names. A stop for no progress is the exit "the next step is the owner's" with a reason of its own in the record, and `status` and `loop` still agree on the next step.

### Constraint: No progress is not a gate
A stop for no progress is a signal about the loop, like a block or a spent budget. `openintend gate`, `openintend verify` and `openintend archive` behave as they do today and do not read it, and a change whose latest run passed goes on to the archive whatever the rounds before looked like.

### Constraint: No progress is judged from recorded runs only
Whether a loop made progress follows from the verify runs recorded for the change and from nothing the agent says. Files that changed, time that passed and what the agent reports do not count as progress.

### Constraint: The budget still holds
The round budget and the rule that only the owner grants more rounds are unchanged. A loop that keeps changing which checks fail is still stopped by the budget.

### Constraint: Earlier records stay readable
A `loop.yaml` written before rounds recorded what was failing is read as before, and its rounds are never counted as rounds without progress. A ledger line written before the count existed shows it as unknown, not as zero.

### Constraint: No new step for a person in a loop that moves
A loop whose failing checks change from round to round, or that passes, asks the owner nothing it does not ask today.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Judging progress by anything other than recorded runs, such as the size of a diff or the agent's notes. Stopping an agent inside a round; Intent Verification Kit answers when it is asked and does not run agents. Budgets in tokens, money or time. Changing how a block is recorded or lifted. Recording which checks a run failed, which the change `check-evidence` does.

## Ethical Considerations

The people affected are agents' users, who pay for every round, and owners, who are handed a change either too late or too early. The harm this reduces is wasted rounds and the pressure they put on an agent: with the checks failing and no exit in sight, the cheapest move is to change the check. The harm to avoid is stopping a loop that was about to succeed, which costs the owner an interruption. That is why the stop ends by itself when the runs change, why the threshold is a setting, and why the ledger counts these stops, so that a threshold set too low shows up in the record.
