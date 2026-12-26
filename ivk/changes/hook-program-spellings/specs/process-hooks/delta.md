# Spec delta: process-hooks

<!--
Draft only, written so that the change validates while its intent waits for approval.
The builder rewrites it from the approved intent.
-->

## ADDED Criteria

### Criterion: A quoted word is judged as the word
Serves: A word is read in every quoting form the shell accepts
Every shell rule of the tool-call hook SHALL read each word it judges (a program name, an option, a path, a redirection target) written in any quoting form sh, bash or zsh accept as the word the shell passes on, at the start of a command, inside a word and inside a nested shell, with and without the machine's entry. A word whose quoting it cannot read SHALL be refused as unreadable.

#### Scenario: Every quoting form of a refused command
- GIVEN each command the shell rules refuse in its plain form
- WHEN each word the rules judge is written in each quoting form the shells accept, and each harness's hook is asked, with and without the machine's entry
- THEN each is refused, as its plain form is
- CHECK: `npx vitest run tests/hooks/hook-program-spellings.test.ts -t "hook-program-spellings: every quoting form of a refused command"`

### Criterion: The pages name expansions as a limit
Serves: The documentation names expansions as a limit
`docs/hooks.md` and the README SHALL say that a word given by a variable or a command substitution is not read by the shell rules and that the guard in CI binds there.

#### Scenario: The limit is named
- GIVEN `docs/hooks.md` and the README
- WHEN their limits are read
- THEN both name a word given by an expansion as not read, and the guard as what binds
- CHECK: `npx vitest run tests/hooks/hook-program-spellings.test.ts -t "hook-program-spellings: the limit is named"`

### Criterion: The corpus holds every quoting form
Serves: The corpus covers every quoting form
The generated corpus of the shell rules SHALL hold every quoting form the shells accept, on program names, options, paths and redirection targets, and SHALL report how many commands it judged and refused.

#### Scenario: The corpus refuses what its plain forms refuse
- GIVEN the generated corpus with the quoting forms added
- WHEN each command is judged through each harness's hook
- THEN none is allowed whose plain form is refused, and the run reports the counts
- CHECK: `npx vitest run tests/hooks/hook-program-spellings.test.ts -t "hook-program-spellings: the corpus refuses what its plain forms refuse"`

### Criterion: Everyday commands and quoted arguments pass
Serves: Everyday commands stay allowed
Every command of the named everyday set, quoted arguments the rules do not refuse, and commands that pass today whose program is given by a variable or a command substitution SHALL pass in each harness.

#### Scenario: Everyday commands with quoted arguments
- GIVEN the named everyday set, and commands that quote a search pattern, a sed or awk script, or an argument to printf or echo, and commands that pass today whose program is given by a variable or a command substitution
- WHEN each harness's hook is asked about each, from the project folder and a subfolder
- THEN each passes
- CHECK: `npx vitest run tests/hooks/hook-program-spellings.test.ts -t "hook-program-spellings: everyday commands with quoted arguments"`
- BASELINE: these commands pass today; the scenario keeps the change from refusing them
