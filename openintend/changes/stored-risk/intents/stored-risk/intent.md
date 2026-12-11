# Stored risk

## Intent

A capability's stored risk should say how costly a mistake there is. Today it only goes up: a high-risk change raises everything it touches. One rename raised 11 capabilities, 38 of 46 are now `high`, and small changes get high-risk demands.

Success is that the owner can lower it, and a rename need not raise it.

## Domain Context

- **Stored risk:** the class kept with a capability, which every change that touches it is held to.
- **Risk statement:** an entry in `change.yaml` naming a capability, its stored risk now, the one it gets, and why.

## Outcomes

### Outcome: An approved change can state a lower risk
On archive, a capability named in a risk statement gets the stated risk: lower than now, or unchanged where the change would raise it. *My call:* I recommend this over exempting text-only changes: no check can tell a rewording from a new promise, so the agent's word would decide.

### Outcome: One approval can lower many
A change may hold only risk statements, and then asks for nothing but its approval.

### Outcome: The owner sees every move
`approve` shows each stored risk the change raises, and each risk statement in full.

### Outcome: Agents propose it
The agent's instructions say to propose a statement when a high-risk change only rewords a capability.

## Constraints

### Constraint: Only the owner's approval lowers a risk
Editing a risk statement closes the gate. The guard fails, even with the owner's label, when a stored risk is lower than the approved changes give.

### Constraint: The owner decides on the risk they saw
If a named stored risk moves after the approval, the gate closes until the owner approves again.

### Constraint: The change itself gets no easier
A change is held to the stored risks from before it.

### Constraint: No new routine step
Without a risk statement everything works as today. Recorded approvals stay valid.

## Out of Scope

Lowering any capability now: the owner picks them afterwards. Automatic lowering. The risk policy and zones.

## Ethical Considerations

When everything is `high`, people skim. The harm to avoid is a risk lowered to escape scrutiny.
