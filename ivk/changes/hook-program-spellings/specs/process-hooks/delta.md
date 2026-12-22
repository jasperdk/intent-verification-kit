# Spec delta: process-hooks

<!--
Draft only, written so that the change validates while its intent waits for approval.
The builder rewrites it from the approved intent.
-->

## ADDED Criteria

### Criterion: A quoted program name is judged as the program
Serves: A program name is read in every quoting form the shell accepts
Every shell rule of the tool-call hook SHALL place a program name written in any quoting form sh, bash or zsh accept as the program the shell runs, at the start of a command, inside a word and inside a nested shell, with and without the machine's entry. A word whose program it cannot work out SHALL be refused as unreadable.

#### Scenario: Every quoting form of a refused command
- GIVEN each command the shell rules refuse in its plain form
- WHEN its program name is written in each quoting form the shells accept, and each harness's hook is asked, with and without the machine's entry
- THEN each is refused, as its plain form is
- CHECK: `npx vitest run tests/hooks/hook-program-spellings.test.ts -t "hook-program-spellings: every quoting form of a refused command"`

### Criterion: The corpus holds every quoting form
Serves: The corpus covers every quoting form
The generated corpus of the shell rules SHALL hold every quoting form the shells accept, on program names, arguments and paths, and SHALL report how many commands it judged and refused.

#### Scenario: The corpus refuses what its plain forms refuse
- GIVEN the generated corpus with the quoting forms added
- WHEN each command is judged through each harness's hook
- THEN none is allowed whose plain form is refused, and the run reports the counts
- CHECK: `npx vitest run tests/hooks/hook-program-spellings.test.ts -t "hook-program-spellings: the corpus refuses what its plain forms refuse"`

### Criterion: Everyday commands and quoted arguments pass
Serves: Everyday commands stay allowed
Every command of the named everyday set, and quoted arguments that are no program name, SHALL pass in each harness.

#### Scenario: Everyday commands with quoted arguments
- GIVEN the named everyday set, and commands that quote a search pattern, a sed or awk script, or an argument to printf or echo
- WHEN each harness's hook is asked about each, from the project folder and a subfolder
- THEN each passes
- CHECK: `npx vitest run tests/hooks/hook-program-spellings.test.ts -t "hook-program-spellings: everyday commands with quoted arguments"`
- BASELINE: these commands pass today; the scenario keeps the change from refusing them
