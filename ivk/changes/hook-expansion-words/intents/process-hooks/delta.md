# Delta: process-hooks

## ADDED Outcomes

### Outcome: A word given by an expansion is judged as the word the shell passes on
Where the command line itself gives the value of an expansion (a variable the same line sets to a literal value, or a loop over literal words), every shell rule of the tool-call hook, in each harness and with or without the machine's entry, judges each word it reads (a program name, an option, a path, a redirection target) as the word the shell passes on, also inside a nested shell. Such a command is refused exactly when its plain form is. By the owner's decision, the value comes from the command line only, never from the hook's own environment, which need not be the shell's.

### Outcome: A word that cannot be judged is refused only where the answer depends on it
A word whose value the hook cannot tell (a command substitution, a variable the line does not set, an expansion form it does not read) is refused as a word it cannot judge wherever some value of it would make the command one the rules refuse: where a program's name stands, and in a word the rules read of a command they judge. It is never allowed there. Where no value changes the rules' answer, as in an argument of a program the rules do not judge, the command passes.

### Outcome: The refusal says how to write the command
A refusal for a word that cannot be judged names the word, says that its value cannot be told from the command, and says to write the value out in the command instead. It does not read as a broken rule.

### Outcome: The corpus covers expansions
The generated corpus of "No command the default branch refuses is allowed" gains each form of expansion sh, bash and zsh accept, in each place the rules read a word. Judged by this change's shell rules, no command of it is allowed whose plain form is refused. The closing pull request gives the counts.

### Outcome: The documentation says what expansions cost
`docs/hooks.md` and the README say which commands with expansions pass, which are refused and how to write them instead, and no longer name a word given by an expansion as unread. They keep naming what stays unseen: what a program the command starts does, where the guard in CI binds.

## ADDED Constraints

### Constraint: Everyday expansions keep passing
A named set of everyday commands that use expansions passes in each harness, from the project folder and a subfolder, with intact hooks: an expansion in an argument of a program the rules do not judge (a message, a search pattern, a value printed); a commit or pull request message given by a command substitution that holds a here-document; a variable set on the same line to a literal value, in any place; and a loop over literal words. Every command of "Everyday commands keep passing" still passes. A command leaves either set only through a change the owner approves.

### Constraint: Nothing the starting commit refuses passes
No command that the shell rules of the commit this change starts from refuse is allowed by this change's.

### Constraint: Expansions are judged within the one budget
Judging expansions shares the budget of "Every hook call answers within one budget": a call that would exceed it is refused as out of time, never allowed.
