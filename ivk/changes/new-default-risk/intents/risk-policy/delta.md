# Delta: risk-policy

## MODIFIED Outcomes

### Outcome: The setting counts from the default branch
Gates follow the risk policy and `default_risk` on the default branch, and the guard judges a policy record against the base branch's policy, so a pull request's own config edit opens none of its gates. *My call:* the documentation's limits say that the gate reads the default branch as the checkout's git has it, so where that copy is out of date or was changed locally a local gate can open by a policy the default branch does not hold, and that the guard, which reads the base branch, is the check that binds. `ivk new` without `--risk` writes the class from `default_risk` on the default branch, not from the checkout's own config, and still writes it as `risk:` in `change.yaml`, so the owner sees the class when approving the intent; `docs/commands/new.md` says which `default_risk` that is. *My call:* as the gates do, it reads the default branch as the checkout's git has it, and the checkout's `default_risk` only where there is no default branch. The required intent sections of the template `ivk new` writes still follow the checkout's risk policy; that is outside this change.
