# Delta: risk-zones

## ADDED Outcomes

### Outcome: A zone may name a path that does not exist yet
A zone that matches no file of the project is still the warning `force-high-no-match` of `ivk validate`, naming the pattern, and `validate` still exits `0`. Its next step is now the agent's, and it does not tell the agent to stop: the agent goes on with its work and names the zone in its report or pull request, so the owner sees it and corrects the pattern if it is a typo. The step tells the agent to change nothing in `force_high` and to add no file so that the zone matches. `docs/commands/validate.md` and `docs/workflow.md` show the new step. *My call:* no key or marker for "matches nothing yet": one an agent could write would silence a typo as well as a future path, and one only the owner may write adds a guard rule and an owner step for a warning that blocks nothing.

## ADDED Constraints

### Constraint: A typo stays in sight
The warning is not dropped, lowered to a notice or shown only once: every `ivk validate`, also with `--json`, reports it with the code, level and message it has today. What the guard and the hook decide about zones, and every exit code, are unchanged.

### Constraint: Only the zone warning moves
`intent-exempt-no-match`, `force-high-invalid` and every other issue of `ivk/config.yaml` keep the owner's step. *My call:* an exemption that matches nothing exempts nothing and is worth correcting, as the issue says; only a zone is meant to protect a path before it exists.
