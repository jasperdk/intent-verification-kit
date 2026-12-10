# Delta: loop-progress

## REPLACED Intent

`ivk loop` tells a harness whether an agent may stop working on a change. It counts rounds against a budget the owner approved, and it compares nothing: a round records only the number of the latest verify run. An agent whose checks fail in the same way round after round is told to continue until the budget is spent, which is twenty rounds by default. Studies of agent runs describe this as a common way to fail: the agent keeps executing without getting closer, and some models do not take a way out even when one is offered. Teams that run agents at scale hand the work to a person after two or three failed rounds instead.

Success is that Intent Verification Kit sees when a loop is not moving, hands the change back to the owner early, and says which checks kept failing. The agent's own way out, `ivk block`, stays; this adds the case where the agent does not take it.

## REPLACED Out of Scope

Judging progress by anything other than recorded runs, such as the size of a diff or the agent's notes. Stopping an agent inside a round; Intent Verification Kit answers when it is asked and does not run agents. Budgets in tokens, money or time. Changing how a block is recorded or lifted. Recording which checks a run failed, which the change `check-evidence` does.
