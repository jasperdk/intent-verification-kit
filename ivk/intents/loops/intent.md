# loops

## Intent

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

## Domain Context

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

## Outcomes

### Outcome: One command says whether the agent may stop
For a `flow: 2` change, a harness can ask Intent Verification Kit whether the agent may stop
working on it and gets the same kind of answer whatever the harness: stop, with the
reason and the owner's command when there is one, or continue, with the next step and
the round. The answer is an exit code a script can act on, and it follows from the
state of the change, never from anything the agent says.

### Outcome: A loop ends in one of four ways and each is recorded
The agent may stop when the change is finished, when the next step is the owner's,
when the budget is spent with work left, or when a block stands, and at no other time.
A change is finished when it is archived, and also when its closing pull request has
queued it for the archive job and nothing is left for anyone before the job archives it.
Each round and each stop is recorded in a file of the change that only the CLI writes,
and a harness that asks again and again while it waits for the owner does not fill
that file. A finished change is recorded by the ledger or by its queue record, so
asking the loop about it writes nothing.

### Outcome: The owner sets how many rounds a loop gets
The number of rounds is part of what the owner reads and approves with the intent.
When the budget is spent with work left, the next step is the owner's, and the owner
grants more rounds with the approval they already know: approving again, with or
without changing the budget or the intent first.

### Outcome: An agent that is stuck can hand back to the owner
An agent that finds a check and the intent in conflict, two parts of the intent that
cannot both hold, or a question too large to settle as an assumption can record a
block with its reason and stop. While the block stands the next step is the owner's.
The block ends when the owner approves again or when it is lifted, and both are
recorded.

### Outcome: status and loop agree
`ivk status` and the loop command read one decision about the next step, so they never
disagree about it: neither about whose step it is nor about what it is. `status` shows
the round, the budget, a standing block and a spent budget, and writes nothing.

### Outcome: The ledger shows what the loop cost
The ledger line of an archived change says how many rounds the loop took, how many
times the owner approved, how many blocks were recorded and how many versions of the
spec the checks ran on, so that a verdict can be set beside the cost.

### Outcome: The agent is told the contract
An agent can ask Intent Verification Kit for the rules of working in a loop, in the same words for
every harness: the goal is the approved intent, a check is not removed or weakened to
get a pass, how to ask whether it may stop, and when and how to hand back.

### Outcome: Recipes that were run
The documentation page on loops, which the README links to, shows how to wire the
contract into harnesses, and every recipe printed there was run on the handover
example with the harness version it names. A recipe that was not run, or did not
work, is not printed. That page also states the limits of the contract plainly, and
the README's limits link to them.

### Outcome: A loop gets three rounds unless someone sets another number
A new change gets a budget of 3 rounds when neither the project's `config.yaml` nor
`ivk new --max-rounds` gives one. Of the 93 changes archived here by 18 December 2026,
91 used two rounds or fewer. A project that `ivk init` creates holds the setting in its
`config.yaml` as `loop.max_rounds: 3`, with a comment saying what it sets, so a person
finds the default where the project's other settings are.

### Outcome: The budget is shown with where it is set
Where the owner reads the budget, in the approve prompt, the text names the change's
own number and that it is `loop.max_rounds` in the change's `change.yaml`. The help of
`--max-rounds` and the documentation give 3 as the default and name the three places
to set another number: the project's `config.yaml`, `ivk new --max-rounds`, and the
change's `change.yaml` before the owner approves it. No text gives 20 as the default.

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

## Constraints

### Constraint: No harness code in the product
Nothing under `src/` is specific to a harness. Wiring a harness is a recipe in the
documentation and configuration the owner adds.

### Constraint: Existing approvals hold
A change without a budget hashes as it does today, so approvals recorded before this
capability stay valid. A change without `flow: 2` is untouched, and the loop commands
refuse it as wrong usage.

### Constraint: A passing loop asks the owner nothing new
A change whose latest verify run passed on the files as they are goes on to the review
or the archive whatever the round count. A loop that goes well asks the owner for
nothing the intent-driven workflow does not already ask. The one exception is a queued
change the archive job refused: its run may still pass, but the fix is work left, so a
spent budget hands it to the owner, who grants rounds by approving again.

### Constraint: An agent cannot give itself rounds
The budget is covered by the approval: changing it closes the `intent` gate, and only
the owner approves. More rounds come from the owner's approval and from nowhere else.

### Constraint: A loop never ends only by passing
The budget exit and the blocked exit exist alongside the passing one, so that changing
a check is never the only way for an agent to stop.

### Constraint: Blocks and budgets are not gates
A block or a spent budget is a signal about the loop, not a gate. `openintend gate`,
`openintend verify` and `openintend archive` behave as they do today and read neither.

### Constraint: Earlier ledger lines stay readable
Ledger lines written before this capability are read as before; what they do not
record is shown as unknown, not as zero.

### Constraint: The project's conventions
Commands return a result and exit `0`, `1` or `2`; parsers never throw; a broken
project file is exit `2` and never an answer of stop or continue; plain files, no
network, and no new runtime dependency.

### Constraint: Budgets already set stay as they are
A change whose `change.yaml` already holds `loop.max_rounds` keeps that number, and its
approval stays valid: nothing rewrites an approved file. A project whose `config.yaml`
sets `loop.max_rounds` keeps its number. A change without the key still has no budget
and is never stopped for one. More rounds still come only from the owner approving
again.

## Out of Scope

Intent Verification Kit starting, running or supervising an agent; a command that wraps an agent
command could use this contract later and is not part of it. A model that judges
whether the intent is met: the stop condition is `verify`. A second agent that reviews
the first, hidden checks, and a sandbox. Loops over one task of a change: the unit is
the change, because `verify` checks a change, and sessions that build single tasks in
parallel do not use the loop. Limits on time and cost, which a harness can measure and
Intent Verification Kit cannot. Detecting that rounds make no progress. Loops that open changes on
their own. Showing removed or weakened checks in the report, which is a change of its
own. Rewriting the old-format canonical intents.

## Ethical Considerations

The people affected are owners who leave an agent working unattended and the people
who later rely on what it built. A loop raises the pressure on the agent to make the
checks pass, and the agent writes the checks it loops against: the contract makes
that visible, through the number of spec versions and blocks, and gives the agent an
honest way out, but it does not prevent it. The verdict stays the measurement of
whether the intent was met.

The round count is a record, not a lock. An agent that never asks, or a harness that
is not wired, counts nothing, and an agent with shell access can edit the file the
rounds are kept in; a block can be lifted by the agent. An owner who reads the budget
as a guarantee would trust the loop more than it deserves, so the README must say that
the budget bounds a cooperating loop and that a harness limit on turns, time or money
is still needed. Wiring that lets a judge read what the agent shows it is weaker than
a hook or an outer loop that runs the command itself, and the README must say that
too.

No person is named in what the loop records. This should exist because agents are
already run in loops against weaker conditions; a condition a machine runs, a bound
the owner sets and an exit to a person are safer than what those loops have now.
