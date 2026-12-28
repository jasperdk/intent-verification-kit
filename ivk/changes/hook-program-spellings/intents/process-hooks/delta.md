# Delta: process-hooks

## ADDED Outcomes

### Outcome: A word is read in every quoting form the shell accepts
Every shell rule of the tool-call hook, in each harness and with or without the machine's entry, reads every word it judges (a program name, an option, a path, a redirection target) written in any quoting form sh, bash or zsh accept as the word the shell passes on, also inside a word and inside a nested shell. A command written that way is refused exactly when its plain form is. A word whose quoting the hook cannot read is refused as unreadable, never allowed.

### Outcome: The documentation names expansions as a limit
`docs/hooks.md` and the README say that a program or other word given by an expansion (a variable or a command substitution) is not read by the shell rules, and that the guard in CI binds there. This change does not refuse such commands, since everyday commands use them; closing that case is follow-up #768, with its own design.

### Outcome: The corpus covers every quoting form
The generated corpus of "No command the default branch refuses is allowed" gains every quoting form that sh, bash and zsh accept, on program names, options, paths and redirection targets. Judged by this change's shell rules, no command of it is allowed whose plain form is refused. The closing pull request gives the counts.

## ADDED Constraints

### Constraint: Everyday commands stay allowed
Every command of the named set of "Everyday commands keep passing" still passes in each harness, and so do a quoted argument the rules do not refuse, such as a search pattern, a sed or awk script, or an argument to printf or echo, and a command that passes today whose program is given by a variable or a command substitution. No command leaves the set through this change.
