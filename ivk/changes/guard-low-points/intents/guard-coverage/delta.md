# Delta: guard-coverage

## ADDED Outcomes

### Outcome: A renamed program is read by its place
When a runner is given a package's address, the hook reads the first word after the program as the command, whatever the program is called.

### Outcome: A bare folder is an address
A package given as `.` or `..` counts as an address, as `./` and `../` already do.

### Outcome: The guard's git starts nothing else
On the pull request's checkout, the guard's git applies no filter or other program from the machine's git configuration, so git is the only program the guard starts there.
