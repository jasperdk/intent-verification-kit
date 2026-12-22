# Delta: risk-policy

## MODIFIED Outcomes

### Outcome: The setting counts from the default branch
Gates follow the risk policy and `default_risk` on the default branch, and the guard judges a policy record against the base branch's policy, so a pull request's own config edit opens none of its gates. *My call:* the documentation's limits say that the gate reads the default branch as the checkout's git has it, so where that copy is out of date or was changed locally a local gate can open by a policy the default branch does not hold, and that the guard, which reads the base branch, is the check that binds.

### Outcome: Open changes follow a new setting
After a setting merges, a stronger rule closes the policy-opened gates of open changes, which then wait for a person; a weaker one opens gates still waiting. A person's records stay valid either way. *My call:* while changes the policy opened are open, the owner's pull request that makes the setting stronger, `default_risk` included, is no finding, and one that makes it weaker passes with the owner's label.

### Outcome: The record says a policy opened it
A policy-opened gate is recorded in `change.yaml` and in the archive's ledger line as opened by the policy, with the key, its value and the commit of the default branch it was read from. *My call:* `verify` writes it under its own key, never under `approvals:` or `reviews:`, so no entry there lacks a person. *My call:* a step has at most one record; `validate` and the guard report a record that repeats a step.
