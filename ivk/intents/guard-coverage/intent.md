# Guard coverage

## Intent

The guard in CI and the hook on the agent's machine protect the owner's decisions. Six small gaps in them make a green check mean less than it says. The guard also fails on every pull request from a fork.

## Domain Context

- **Guard:** compares a pull request with its base branch.
- **Hook:** refuses an agent's shell command before it runs.
- **Label:** `owner-step`, which only the owner adds.
- **Fork:** a copy of the project under someone else's account.
- **Owner-only commands:** those that record the owner's decisions or override an approved file.
- **Protected path:** the `openintend/` folder, the high-risk zones and the installed hooks.
- **Package runner:** fetches a package and runs it, such as `npx`.

## Outcomes

### Outcome: A pull request from a fork is judged
The guard judges a pull request from a fork like any other. Today GitHub's checkout step refuses a fork's files before the guard starts, unless told otherwise. Other projects get this by updating the tool and running `ivk hooks install`.

### Outcome: Dropping an approved change is a visible decision
A pull request that deletes an open change holding the owner's approval gets a finding that names it. The label covers it, so dropping one stays possible. Deleting an unapproved change stays free.

### Outcome: No protected path has a double
The guard fails when a pull request adds a path that differs from a protected one only in capital letters or how an accent is stored: Macs and Windows may take the two for one. *My call (recommended):* protected paths only.

### Outcome: The ledger line matches the archive
When a pull request archives a change, the guard works out the facts from its files and from the base branch, ledger included, such as risk, counts, acceptance, decisions, moves and contexts, and fails when the ledger line differs. Every fact is compared in both directions: a fact the line holds that the archive does not give is a finding, and so is a fact the archive gives that the line lacks. A change that corrects an archived one passes when its line holds what its archive gives, whether the corrected change was archived on the base branch or earlier in the same pull request. When the facts cannot be worked out, the guard fails and says why; it never compares only the facts it could work out. A base ledger that cannot be read is such a case; a project with no ledger yet has no archived change. *My call (recommended):* the guard works the facts out as `archive` does, from the base ledger followed by the lines of the archives before it in the same pull request, and says it cannot when `archive` would stop. The other direction, working the facts out whatever stopped `archive`, would compare the line with facts `archive` never writes.

### Outcome: An archived loop record is complete
The guard fails when a pull request archives a change and an event in its loop record on the base branch is gone or altered.

### Outcome: A package address hides no command
The hook refuses an owner-only command when the runner is given a package's address instead of its name. *My call (recommended):* any address counts, also a renamed copy's. The cost: another tool's command of the same name may be refused.

### Outcome: A runner's wording hides no command
The hook refuses an owner-only command also when options stand before the runner's own word, or the command is passed as text.

### Outcome: A renamed program is read by its place
When a runner is given a package's address, the hook reads the first word after the program as the command, whatever the program is called.

### Outcome: A bare folder is an address
A package given as `.` or `..` counts as an address, as `./` and `../` already do.

### Outcome: The guard's git starts nothing else
On the pull request's checkout, the guard's git applies no filter or other program from the machine's git configuration, so git is the only program the guard starts there.

### Outcome: A runner's line is read to its end
The hook refuses an owner-only command however the runner's line separates the package from the command, also when the program's name is one of the runner's own words. *My call (recommended):* the cost is the one the owner accepted for addresses: another tool's command of the same name may be refused.

### Outcome: A queued archive is judged with the base ledger
When a pull request queues an archive, the guard judges the change with the base branch's ledger too, as it judges an archive made in the pull request, so a queued correction is judged as `archive` judges it.

## Constraints

### Constraint: A stranger's code is read, never run
The guard's program comes from the project's own branch. Nothing from the pull request is installed, built or started. The job can read the repository, not change it, and gets none of the project's secrets. So a stranger's files are safe to fetch: they are only text to compare.

### Constraint: Honest work passes as before
Archiving approved work unchanged gives no new finding. An agent's own commands still run. Only dropping an approved change asks the owner for more.

### Constraint: Nothing gets weaker
Today's findings and refusals remain. The label covers no new finding except the deletion.

## Out of Scope

What still gets through: a command hidden in a script, an alias or a variable; a loop event removed before it reached the base branch; a ledger fact only the agent's machine knows; extra files in an archive folder. *My call (recommended):* a copy of the package published to the registry under a name of its own, given by that name rather than an address: any name can be one, and the terminal the owner-only commands need and the guard in CI still stand.

## Ethical Considerations

The owner trusts a green check. The harm to avoid is false comfort: the hook is an early warning, not a security boundary.
