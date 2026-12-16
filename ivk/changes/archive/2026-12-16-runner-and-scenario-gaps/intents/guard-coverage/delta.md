# Delta: guard-coverage

<!--
The leftovers of #395 that concern the hook (#410, #414). Checked against main on
15 December 2026: a version after the package name, an address with a branch, another
repository or a git URL, options before the runner's own word and a command passed as
text are all refused now. Two narrower wordings of a runner's line still let an
owner-only command through. The constraint "Every process rule holds under every name"
of product-name already promises the refusal.
-->

## ADDED Outcomes

### Outcome: A runner's line is read to its end
The hook refuses an owner-only command however the runner's line separates the package from the command, also when the program's name is one of the runner's own words. *My call (recommended):* the cost is the one the owner accepted for addresses: another tool's command of the same name may be refused.

## REPLACED Out of Scope

What still gets through: a command hidden in a script, an alias or a variable; a loop event removed before it reached the base branch; a ledger fact only the agent's machine knows; extra files in an archive folder. *My call (recommended):* a copy of the package published to the registry under a name of its own, given by that name rather than an address: any name can be one, and the terminal the owner-only commands need and the guard in CI still stand.
