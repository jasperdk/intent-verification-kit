# Delta: intent-budget

## REPLACED Intent

The owner controls a change by reading its intent before approving it. Every extra word costs
them time. An outcome that says how the work is built costs more: the owner is asked to approve
the agent's design, and the agent has nothing left to derive. Nothing tells the agent writing the
intent when either happens. This capability tells the agent while it drafts. It succeeds when the
owner has less to read, reads what must be true and not how it is built, and has nothing more to do.

## ADDED Outcomes

### Outcome: An outcome that says how is reported to the agent
`validate` warns for each outcome of a draft that names how it is built instead of what a person
or another system can observe: a source or test file, a code-shaped call, a command-line option
or an exit code. The warning names the outcome and what it found. In a delta, only the outcomes
it adds or modifies are read.

### Outcome: The warning says where the how belongs
It tells the agent to say what can be observed, in the domain's words, and to record its choice of
how as an assumption in the spec or in `design.md`. It also says that a choice the owner is making
stays in the intent.

### Outcome: The agent knows the rule before it writes
`instructions intent`, `instructions delta` and `instructions elicit` say that an outcome states
what is true once the work is done, not how it is built and not what differs from today. They say
that a choice the agent made itself is an assumption in the spec, never a line of the intent, and
that a choice too large to assume is asked of the person before they approve.

## REPLACED Out of Scope

A setting for the limit. Shortening what `approve` prints, which for a delta includes the unchanged
text of the capability. Judging how well an intent is written, beyond its length and whether an
outcome says how. The length of specs and designs. Constraints, which may name a technical limit.
Rewriting the canonical intents written before this: an outcome is held to the rule when a later
change rewrites it.
