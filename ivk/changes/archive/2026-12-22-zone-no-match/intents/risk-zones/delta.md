# Delta: risk-zones

## ADDED Outcomes

### Outcome: A zone may name a path that does not exist yet
A zone that matches no file of the project is still the warning `force-high-no-match` of `ivk validate`, naming the pattern, and `validate` still exits `0`. Its next step is now the agent's, and it does not tell the agent to stop: the agent goes on with its work and names the zone in its report or pull request, so the owner sees it and corrects the pattern if it is a typo. The step tells the agent to change nothing in `force_high` and to create no file only to make the zone match; a file its task needs at that path it creates as usual. `docs/commands/validate.md` and `docs/workflow.md` show the new step. *My call:* no key or marker for "matches nothing yet": one an agent could write would hide a typo as well as a future path, and one only the owner may write adds a guard rule and an owner step for a warning that blocks nothing.

### Outcome: A pull request that empties a zone is a finding
A zone can also stop matching because of a pull request's own work: the files it matched are removed or moved. The guard reports a finding for each zone that matches at least one file on the base and none on the head, naming the zone and the owner's label. Only the owner's `owner-step` label turns it into a notice, as for a shrunk zone. A covering change does not waive it. The validate warning's step says that a zone this pull request emptied is this finding. A zone only partly emptied, or whose files stay while their content moves, is no finding; `docs/commands/guard.md` lists that among its limits. *My call:* the guard, not the hint, because it holds whether or not the agent's report names the zone; it is decided by paths only, and it costs an owner step only when work really empties a zone.

## ADDED Constraints

### Constraint: A typo stays in sight
The warning is not dropped, lowered to a notice or shown only once: every `ivk validate`, also with `--json`, reports it with the code, level and message it has today. Every exit code, what the hook decides, and what the guard decides about zones other than the emptied zone above, are unchanged.

### Constraint: Only the zone warning moves
`intent-exempt-no-match`, `force-high-invalid` and every other issue of `ivk/config.yaml` keep the owner's step. *My call:* an exemption that matches nothing exempts nothing and is worth correcting, as the issue says; only a zone is meant to protect a path before it exists.
