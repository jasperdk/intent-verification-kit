# Delta: risk-policy

## ADDED Outcomes

### Outcome: An approver can take a person step
`risk.<class>.intent` may be `approver`, and `risk.<class>.accept_by` (`person` or `approver`) says who answers an acceptance the acceptance rule asks for. The approver is an agent with its own GitHub identity (`owner-identities`). Its yes opens the gate for the files as they stand, bound by hash as a person's is. *My call:* the product starts no approver and does not say how it judges; the project runs it, and the product records and checks its answer.

### Outcome: The record names the approver
The answer is recorded under its own key `approver:` in `change.yaml`, with step, answer, login, digest, time and reason, and the archive's ledger line names the approver's login. It never names a person, `human` or the policy. `status` and `ledger` show and count approver-passed changes apart from the others. *My call:* at most one approver record per step, as for policy records (`policy-gate-gaps`).

### Outcome: An approver's answer counts from the default branch
The setting is read from the default branch, and a gate opens by an approver's record only once that record is on the default branch, also locally. *My call:* this replaces the interactive terminal: the answer reaches the default branch only through a pull request the guard proved the approver made.

### Outcome: A refusal goes to the owner with its reason
The approver can refuse, or answer `fix` to a result, with a reason. That step of that change is then a person's: `status`, `gate` and `loop` give the reason and the owner's command, and `loop` lets the agent stop. *My call:* the approver is not asked again for that step, so an agent cannot reword the intent until it gets a yes.

## ADDED Constraints

### Constraint: Off unless the owner turns it on
Without the setting nothing changes. Handing a step to the approver is a weaker policy (intent: `person` > `approver` > `policy`; `accept_by`: `person` > `approver`), so only the owner's label turns it on or widens it, and the hook refuses an agent's edit that does. It takes effect only where the default branch names owners and approvers; otherwise `validate` reports an error and the step stays a person's.

### Constraint: What the approver never decides
The approver never takes a step that stays a person's whatever the policy, nor does its yes cover a pull request that changes `ivk/config.yaml`, the hook configuration, the guard workflow, the archive job or a zone: the guard fails it and the change waits for `ivk approve`.
