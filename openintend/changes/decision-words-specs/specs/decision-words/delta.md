# Spec delta: decision-words

## MODIFIED Criteria

### Criterion: The second decision is recorded with accept
Serves: Each decision has one word
For an intent-first change the second decision SHALL be recorded with
`openintend accept <change>`. Its prompt, its refusals and the line it prints after
recording SHALL say accept or acceptance, never review.

#### Scenario: Accepting with an unchecked row
- GIVEN a verified high change with an unchecked row
- WHEN the person runs accept and answers accept-with-gaps with a picked reason
- THEN an acceptance is recorded, the accept gate opens and the line names the archive
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"`

#### Scenario: The refusals use the new word
- GIVEN changes that are below high risk, have every row checked, or were edited while the person was asked
- WHEN accept is run
- THEN each refusal says that no acceptance is asked or recorded, and names `openintend accept` where it names a command
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "below high effective risk|at high risk with every row checked|a verify run made while the person was asked|a decision typed as a word"`

### Criterion: Status, gate and the instructions name accept
Serves: Each decision has one word
`status` and `gate` SHALL call the second gate `accept`, its closed reason `no
acceptance` or `answered <answer>`, its line `Accept:` and the owner's step
`openintend accept <id>`; `status --json` SHALL key the gates `intent`, `accept`,
`archive`. The `instructions` texts SHALL name `openintend accept` and acceptances.

#### Scenario: A change waiting for the owner
- GIVEN a verified high change with an unchecked row
- WHEN status, status --json and gate accept are run
- THEN they say accept, never review, and the next step is the owner's `openintend accept c1`
- CHECK: `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"`

#### Scenario: The instructions
- GIVEN the instructions for spec, fidelity, loop, design and intent
- WHEN they are printed
- THEN none names `openintend review` and the fidelity and loop texts name accept
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"`

#### Scenario: Status walks a change through every answer
- GIVEN a high change with an unchecked row
- WHEN it is answered fix, then revise-intent, then accept-with-gaps
- THEN status names the implementer's and the owner's steps in the new words at each point
- CHECK: `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"`

### Criterion: The answers say what happens next
Serves: An answer says what happens next
The answers of an acceptance SHALL be `accept`, `accept-with-gaps`, `fix` and
`revise-intent`. The prompt SHALL show each with a line saying what it leads to, and
the README SHALL give each with its meaning and what happens next. A new acceptance
SHALL be recorded with the new answer.

#### Scenario: The prompt
- GIVEN a verified high change with an unchecked row
- WHEN accept asks for the answer
- THEN it offers accept-with-gaps, fix and revise-intent as numbered choices, each with what it leads to
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"`

#### Scenario: Each answer leads where it says
- GIVEN a verified high change
- WHEN it is answered fix, revise-intent or accept-with-gaps
- THEN fix asks for a newer verify run and then a person again, revise-intent closes the intent gate, and accept-with-gaps opens the accept gate
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run|revise-intent offers the outcomes and constraints"`
- CHECK: `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer|the four answers"`

#### Scenario: The README table
- GIVEN the README
- WHEN the section on accept is read
- THEN each of the four answers has a row with what happens next
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"`

## MODIFIED Constraint Checks

### Constraint: A person's act still needs a terminal
- CHECK: `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written|refuses input that is not a terminal"`

### Constraint: The earlier workflow is unchanged
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"`
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/commands/accept.test.ts tests/commands/review.test.ts -t "fidelity|accept-deviation without a reason|reopen closes the intent gate|old-flow change|earlier-workflow change"`

## REMOVED Assumptions

### Assumption: Test titles named by other specs stay
The change decision-words-specs moved the tests of `accept` to `tests/commands/accept.test.ts`, renamed their titles and the checks that name them in the same change, so no check is left selecting nothing.
