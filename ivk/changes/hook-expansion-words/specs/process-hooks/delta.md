# Spec delta: process-hooks

<!--
Draft only, written so that the change validates while its intent waits for the owner's
answers and approval. The builder rewrites it from the approved intent.
-->

## ADDED Criteria

### Criterion: A word with a value the line gives is judged with that value
Serves: A word given by an expansion is judged as the word the shell passes on
Every shell rule of the tool-call hook SHALL judge each word it reads whose expansion the command line gives a value for (a variable the line sets to a literal value, a loop over literal words) as the word the shell passes on, also inside a nested shell, with and without the machine's entry.

#### Scenario: Every refused command with its words given by the line
- GIVEN each command the shell rules refuse in its plain form
- WHEN each word the rules read is given by an expansion whose value the same line gives, and each harness's hook is asked, with and without the machine's entry
- THEN each is refused, as its plain form is
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: every refused command with its words given by the line"`

### Criterion: A word that cannot be judged is refused where the answer depends on it
Serves: A word that cannot be judged is refused only where the answer depends on it
A word whose value the hook cannot tell SHALL be refused as a word it cannot judge where a program's name stands and in a word the rules read of a command they judge, and SHALL pass where no value changes the rules' answer.

#### Scenario: An unknown word where the answer depends on it
- GIVEN each place the rules read a word
- WHEN the word there is given by an expansion whose value the line does not give, and each harness's hook is asked
- THEN the command is refused as one the hook cannot judge
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: an unknown word where the answer depends on it"`

#### Scenario: An unknown word where no value changes the answer
- GIVEN a program the rules do not judge
- WHEN one of its arguments is given by an expansion whose value the line does not give
- THEN the command passes
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: an unknown word where no value changes the answer"`
- BASELINE: these commands pass today; the scenario keeps the change from refusing them

### Criterion: The refusal names the word and the way to write it
Serves: The refusal says how to write the command
A refusal for a word that cannot be judged SHALL name the word, say that its value cannot be told from the command, and say to write the value out in the command.

#### Scenario: The refusal for a word that cannot be judged
- GIVEN a command refused for a word the hook cannot judge
- WHEN the refusal is read in each harness
- THEN it names the word, says its value cannot be told, and says to write the value out
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: the refusal for a word that cannot be judged"`

### Criterion: The corpus holds every form of expansion
Serves: The corpus covers expansions
The generated corpus of the shell rules SHALL hold each form of expansion the shells accept in each place the rules read a word, and SHALL report how many commands it judged and refused.

#### Scenario: The corpus refuses what its plain forms refuse
- GIVEN the generated corpus with the forms of expansion added
- WHEN each command is judged through each harness's hook
- THEN none is allowed whose plain form is refused, and the run reports the counts
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: the corpus refuses what its plain forms refuse"`

### Criterion: The pages say what expansions cost
Serves: The documentation says what expansions cost
`docs/hooks.md` and the README SHALL say which commands with expansions pass, which are refused and how to write them instead, and SHALL not name a word given by an expansion as unread.

#### Scenario: The pages on expansions
- GIVEN `docs/hooks.md` and the README
- WHEN their text on the shell rules and their limits is read
- THEN both say which commands with expansions pass and which are refused, and how to write a refused one
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: the pages on expansions"`

### Criterion: The everyday sets pass
Serves: Everyday expansions keep passing
Every command of the named set of everyday commands that use expansions, and every command of the named everyday set, SHALL pass in each harness, from the project folder and a subfolder.

#### Scenario: Everyday commands with expansions
- GIVEN the named set of everyday commands that use expansions and the named everyday set
- WHEN each harness's hook is asked about each, from the project folder and a subfolder
- THEN each passes
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: everyday commands with expansions"`
- BASELINE: these commands pass today; the scenario keeps the change from refusing them

### Criterion: No refusal of the starting commit is lost
Serves: Nothing the starting commit refuses passes
No command that the shell rules of the commit the change starts from refuse SHALL be allowed by this change's shell rules.

#### Scenario: The starting commit's refusals
- GIVEN the corpus and every command in the hook tests, judged by the shell rules of the commit the change starts from
- WHEN this change's shell rules judge the same commands
- THEN none the first refuses is allowed by the second
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: the starting commit's refusals"`
- BASELINE: the starting commit refuses these commands already; the scenario keeps the change from allowing them

### Criterion: Expansions are judged within the budget
Serves: Expansions are judged within the one budget
Judging expansions SHALL share the one budget of a hook call, and a call that would exceed it SHALL be refused as out of time.

#### Scenario: Generated expansions within the budget
- GIVEN generated commands made of expansions, up to the largest input the hook reads
- WHEN each harness's hook is asked about each
- THEN each is answered within the budget, and one that would exceed it is refused as out of time
- CHECK: `npx vitest run tests/hooks/hook-expansion-words.test.ts -t "hook-expansion-words: generated expansions within the budget"`
