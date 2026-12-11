# Guard coverage

## Intent

The guard in CI and the hook on the agent's machine protect the owner's decisions. Six small gaps in them are known. Together they make a green check mean less than it says. This change closes them.

## Domain Context

- **Guard:** compares a pull request with its base branch.
- **Hook:** refuses an agent's shell command before it runs.
- **Label:** `owner-step`, which only the owner adds.
- **Owner-only commands:** those that record the owner's decisions or override an approved file.
- **Protected path:** the `openintend/` folder, the high-risk zones and the installed hooks.
- **Package runner:** fetches a package and runs it, such as `npx`.

## Outcomes

### Outcome: Dropping an approved change is a visible decision
A pull request that deletes an open change holding the owner's approval gets a finding that names it. The label covers the finding, so the owner can still drop a change. Unapproved changes can be deleted freely.

### Outcome: No protected path has a double
The guard fails when a pull request adds a path that differs from a protected one only in capital letters or in how an accent is stored. Macs and Windows may take the two for one file. *My call (recommended):* protected paths only; elsewhere it is not the guard's business.

### Outcome: The ledger line matches the archive
When a pull request archives a change, the guard works out the facts its files give, such as risk, counts and acceptance, and fails when the ledger line says otherwise.

### Outcome: An archived loop record is complete
The guard fails when a pull request archives a change and an event in its loop record on the base branch is gone or altered.

### Outcome: A package address hides no command
The hook refuses an owner-only command when the runner is given a package's address instead of its name. *My call (recommended):* any address counts, also a renamed copy's. The cost: now and then another tool's command of the same name is refused.

### Outcome: A runner's wording hides no command
The hook refuses an owner-only command also when options stand before the runner's own word, or the command is passed as text.

## Constraints

### Constraint: Honest work passes as before
Archiving approved work unchanged gives no new finding, and an agent's own commands still run. Only dropping an approved change asks the owner for something new.

### Constraint: Nothing gets weaker
Today's findings and refusals remain. The label covers no new finding except the deletion.

## Out of Scope

What still gets through: a command hidden in a script, an alias or a variable; a loop event removed before it reached the base branch; a ledger fact only the agent's machine knows. Extra files in an archive folder stay unreported, since nothing reads them.

## Ethical Considerations

The owner trusts a green check. The harm to avoid is false comfort: the hook is an early warning, not a security boundary.
