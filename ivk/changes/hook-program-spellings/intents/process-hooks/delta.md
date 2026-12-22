# Delta: process-hooks

## ADDED Outcomes

### Outcome: A program name is read in every quoting form the shell accepts
Every shell rule of the tool-call hook, in each harness and with or without the machine's entry, places a program name that is written in any quoting form sh, bash or zsh accept for a word as the program the shell runs, also inside a word and inside a nested shell. A command written that way is refused exactly when its plain form is. Where the hook cannot work out which program a word names, the command is refused as unreadable, never allowed.

### Outcome: The corpus covers every quoting form
The generated corpus of "No command the default branch refuses is allowed" gains every quoting form that sh, bash and zsh accept, used on program names as well as on arguments and paths. Judged by this change's shell rules, no command of it is allowed whose plain form is refused. The closing pull request gives the counts.

## ADDED Constraints

### Constraint: Everyday commands stay allowed
Every command of the named set of "Everyday commands keep passing" still passes in each harness, and so does a quoted argument that is no program name, such as a quoted search pattern, a sed or awk script, or an argument to printf or echo. No command leaves the set through this change.
