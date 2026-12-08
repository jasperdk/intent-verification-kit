# Delta: loops

## REPLACED Intent

Coding-agent harnesses now keep an agent working until a condition holds: a shell loop
that feeds the same prompt again, a hook that refuses to let the agent stop, a goal the
harness keeps pursuing, a script that loops over subagents. What they lack is a
condition that can be trusted. A fixed string the agent prints, the agent's own
opinion, or a small model reading the transcript can each be satisfied without the
work being done.

Intent Verification Kit already holds what a loop needs: a goal a person fixed (the approved
intent, locked by hash), a stop condition a machine runs (`ivk verify` exits
`0`), and state in plain files. It does not say when an agent may stop, how long it
may keep going, or how it hands back when it is stuck. An agent told only "loop until
`verify` passes" has one way out, and under that pressure agents change the check
instead of the code.

This capability is the contract between Intent Verification Kit and whatever drives the loop. The
harness asks Intent Verification Kit whether the agent may stop; Intent Verification Kit answers from the state
of the change, counts the rounds against a budget the owner approved, gives the agent
a way to hand back to the owner, and records what the loop cost. Intent Verification Kit does not
start or run agents.

It succeeds when a person approves an intent, the agent loops until the checks pass or
it hands back, and the ledger shows what the loop cost beside whether the result met
the intent.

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
- **Exit:** the way a loop ends. There are four: the change is archived, the next step
  is the owner's, the budget is spent, or the agent reported that it is blocked.
- **Block:** the agent's recorded statement, with a reason, that it cannot go on
  without the owner. It is a statement, not a decision.
- **Lift:** the record that ends a block without a new approval.
- **Owner's record:** an approval or a review decision on the change. Rounds are
  counted since the latest one.
- **Recipe:** instructions in the README for wiring the contract into one harness.

## MODIFIED Outcomes

### Outcome: One command says whether the agent may stop
For a `flow: 2` change, a harness can ask Intent Verification Kit whether the agent may stop
working on it and gets the same kind of answer whatever the harness: stop, with the
reason and the owner's command when there is one, or continue, with the next step and
the round. The answer is an exit code a script can act on, and it follows from the
state of the change, never from anything the agent says.

### Outcome: status and loop agree
`ivk status` and the loop command read one decision about the next step, so
they never disagree about whether the next step is the owner's. `status` shows the
round, the budget, a standing block and a spent budget, and writes nothing.

### Outcome: The agent is told the contract
An agent can ask Intent Verification Kit for the rules of working in a loop, in the same words for
every harness: the goal is the approved intent, a check is not removed or weakened to
get a pass, how to ask whether it may stop, and when and how to hand back.

## MODIFIED Constraints

### Constraint: Blocks and budgets are not gates
A block or a spent budget is a signal about the loop, not a gate. `ivk gate`,
`ivk verify` and `ivk archive` behave as they do today and read neither.

## REPLACED Out of Scope

Intent Verification Kit starting, running or supervising an agent; a command that wraps an agent
command could use this contract later and is not part of it. A model that judges
whether the intent is met: the stop condition is `verify`. A second agent that reviews
the first, hidden checks, and a sandbox. Loops over one task of a change: the unit is
the change, because `verify` checks a change, and sessions that build single tasks in
parallel do not use the loop. Limits on time and cost, which a harness can measure and
Intent Verification Kit cannot. Detecting that rounds make no progress. Loops that open changes on
their own. Showing removed or weakened checks in the report, which is a change of its
own. Rewriting the old-format canonical intents.
