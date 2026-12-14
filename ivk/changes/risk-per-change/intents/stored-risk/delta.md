# Delta: stored-risk

## REPLACED Intent

A risk class should say how costly a mistake in this change is. Today a capability also stores
the highest risk any change ever touched it with, and every later change is held to that. On
2026-12-14, 43 of 51 capabilities were stored `high`, so nearly every change gets high-risk
demands whatever it does, and the classes no longer tell changes apart. Two things already answer
the question: the owner approves each change's risk with its intent, and the zones hold costly
code to `high` whatever a change says.

Success: a change is held to its own risk and the zones, and to nothing an earlier change did.

## REPLACED Domain Context

- **A change's risk:** the class in its `change.yaml`, which the owner's approval covers.
- **Zone:** a path the owner listed where every change must be `high` (`risk-zones`).
- **Stored risk:** the class a capability kept from earlier changes, before this change.
- **Risk statement:** an entry in `change.yaml` that set a stored risk, before this change.

## ADDED Outcomes

### Outcome: A change is held to its own risk
What an intent must contain, and whether an acceptance is asked, follow from the change's own
risk. The capabilities it touches, and what earlier changes of them were, do not raise it.

### Outcome: Archive stores no risk
Archiving a change records its risk in the ledger, as today, and no longer on the capability.

### Outcome: What was stored is read and ignored
A stored risk and a risk statement written before this change break nothing and decide nothing.
`validate` tells the agent that a risk statement in a draft has no effect.

## REMOVED Outcomes

### Outcome: An approved change can state a lower risk
There is no stored risk left to lower.

### Outcome: One approval can lower many
There is no stored risk left to lower.

### Outcome: The owner sees every move
No stored risk moves. `approve` still shows the change's risk.

### Outcome: Agents propose it
There is nothing to propose: a change that rewords a capability raises nothing.

## REMOVED Constraints

### Constraint: Only the owner's approval lowers a risk
No stored risk exists. The owner's approval still covers the change's risk.

### Constraint: The owner decides on the risk they saw
No stored risk can move after an approval, so no gate closes for it.

### Constraint: The change itself gets no easier
A change is held to its own risk only.

## MODIFIED Constraints

### Constraint: No new routine step
Nobody is asked anything new. Recorded approvals, archived changes and ledger lines stay valid.

## ADDED Constraints

### Constraint: The zones decide as before
A pull request that touches a zone still needs a `high` change with an approved intent.

### Constraint: Older intents mean no stored risk
Where another canonical intent or spec speaks of a stored risk, an effective risk above the
change's own, or a risk statement, there is none to apply, and this intent replaces it.

## REPLACED Out of Scope

Changing the zones, the risk policy or the default risk. Choosing a change's risk for the owner
from what it touches. Removing the stored risks and risk statements already written.

## REPLACED Ethical Considerations

When everything is `high`, people skim. The harm to avoid now: a change drafted at a low risk to
escape scrutiny of something costly. The owner sees and approves the risk of every change, and
the zones are the owner's list of where that is not enough.
