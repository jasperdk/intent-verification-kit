# Delta: risk-policy

## MODIFIED Outcomes

### Outcome: The setting counts from the default branch
Gates follow the risk policy and `default_risk` on the default branch, and the guard judges a policy record against the base branch's policy, so a pull request's own config edit opens none of its gates. *My call:* the documentation's limits say that the gate reads the default branch as the checkout's git has it, so where that copy is out of date or was changed locally a local gate can open by a policy the default branch does not hold, and that the guard, which reads the base branch, is the check that binds. The class of a change that `ivk new` creates without `--risk` follows the default branch's `default_risk` too: the checkout's own config sets the class of no change.
