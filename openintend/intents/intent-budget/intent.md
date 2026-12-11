# intent-budget

## Intent

The owner controls a change by reading its intent before approving it, so every extra word costs
them time, and nothing tells the agent writing it when there are too many. This capability tells
the agent while it drafts. It succeeds when the owner has less to read and nothing more to do.

## Domain Context

- **Reading:** the words a change itself adds or alters among those `approve` prints in full: each
  capability's purpose, outcomes, constraints and project sections. Text it inherits is not counted.
- **Draft:** a change whose intent nobody has approved yet.
- **Where 800 comes from:** over this repository's 53 intent-driven changes, measured on
  2026-12-10, the median reading was 573 words and three quarters had 759 or fewer. 800 words is
  about three and a half minutes and more than two terminal screens.

## Outcomes

### Outcome: A long draft is reported to the agent
`validate` gives one warning for a draft whose reading is over 800 words. It states the count, the
limit and how many of the words each capability adds.

### Outcome: The warning says how to shorten it
It tells the agent to say each thing once, to move how the change is built to `design.md`, or to
split the change. It also says to keep every decision the owner is making where `approve` shows it.

### Outcome: The agent knows the limit before it writes
`instructions intent` and `instructions delta` state the limit, what counts towards it, and that
the warning is to be acted on before the owner is asked.

## Constraints

### Constraint: It never blocks
The exit code of `validate`, every gate and what every other command accepts stay as they are.

### Constraint: Nothing is added for the owner
No owner step, question, file or setting is added, and `approve` and `status` print what they
print today. The warning names the agent's next step, never the owner's.

### Constraint: Only text the agent can still change is counted
An approved change and a canonical intent get no warning, however long they are.

## Out of Scope

A setting for the limit. Shortening what `approve` prints, which for a delta includes the unchanged
text of the capability. Judging how well an intent is written. The length of specs and designs.

## Ethical Considerations

A limit can be met by hiding things. An agent that moves a decision out of the owner's sight, or
cuts words the owner wrote, does more harm than a long text; a draft may stay over the limit.
