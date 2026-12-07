# Spec: decision-words

## Criteria

### Criterion: The second decision is recorded with accept
Serves: Each decision has one word
For an intent-first change the second decision SHALL be recorded with
`openintend accept <change>`. Its prompt, its refusals and the line it prints after
recording SHALL say accept or acceptance, never review.

#### Scenario: Accepting with an unchecked row
- GIVEN a verified high change with an unchecked row
- WHEN the person runs accept and answers accept-with-gaps with a picked reason
- THEN an acceptance is recorded, the accept gate opens and the line names the archive
- CHECK: `npx vitest run tests/commands/review.test.ts -t "accept-deviation opens the review gate, keeps a snapshot"`

#### Scenario: The refusals use the new word
- GIVEN changes that are below high risk, have every row checked, or were edited while the person was asked
- WHEN accept is run
- THEN each refusal says that no acceptance is asked or recorded, and names `openintend accept` where it names a command
- CHECK: `npx vitest run tests/commands/review.test.ts -t "below high effective risk|at high risk with every row checked|a verify run made while the person was asked|a decision typed as a word"`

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
- CHECK: `npx vitest run tests/commands/status.test.ts -t "walked through the review, a correction and a reopen to archive"`

### Criterion: The documents use the three words
Serves: Each decision has one word
`README.md`, `CLAUDE.md` and the walkthrough SHALL use approve, accept and verdict for
an intent-first change; `openintend review` SHALL appear only where the old name of
`accept` is explained, and the README SHALL describe `openintend accept <change>`.

#### Scenario: The documents
- GIVEN the README, CLAUDE.md and the walkthrough of the handover example
- WHEN they are read
- THEN every line with `openintend review` also names accept, no line speaks of a review gate or review decision, and the README has a section for `openintend accept <change>`
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: Each command's help says when and what
Serves: The word says when and what
The one-line help of `approve` SHALL say it is about the intent before any work is
built, that of `accept` the verified result before it is archived, and that of
`verdict` the archived result in use. `review` SHALL not be in the list of commands.
The README SHALL name the three decisions in order with the same words.

#### Scenario: The list of commands
- GIVEN the CLI
- WHEN `openintend --help` is printed
- THEN approve, accept and verdict say when and what, and review is not listed
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"`
- CHECK: `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"`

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
- CHECK: `npx vitest run tests/commands/review.test.ts -t "the decision is three numbered choices, each saying what it leads to"`

#### Scenario: Each answer leads where it says
- GIVEN a verified high change
- WHEN it is answered fix, revise-intent or accept-with-gaps
- THEN fix asks for a newer verify run and then a person again, revise-intent closes the intent gate, and accept-with-gaps opens the accept gate
- CHECK: `npx vitest run tests/commands/review.test.ts -t "correct, then refused until a newer run|reopen offers the outcomes and constraints"`
- CHECK: `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer|the four answers"`

#### Scenario: The README table
- GIVEN the README
- WHEN the section on accept is read
- THEN each of the four answers has a row with what happens next
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"`

### Criterion: The old command names the new one
Serves: The old word leads to the new one
`openintend review <change>` on an intent-first change SHALL print one line naming
`openintend accept <change>`, ask nothing, record nothing and exit `2`.
`gate <change> review` SHALL exit `2` naming `accept`.

#### Scenario: review on an intent-first change
- GIVEN a verified high change waiting for an acceptance
- WHEN `openintend review c1` is run, with or without input
- THEN it prints one line naming `openintend accept c1`, writes nothing and exits 2
- CHECK: `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-first change|the old word through the CLI"`

### Criterion: Earlier acceptances are read as before
Serves: Decisions already recorded still count
An acceptance recorded with `accept-deviation`, `correct` or `reopen` SHALL be read as
`accept-with-gaps`, `fix` or `revise-intent`, open and close the same gates and lead to
the same next steps, and SHALL never be rewritten. An archive line with
`accept-deviation` is read as before.

#### Scenario: The three earlier words
- GIVEN high changes whose latest acceptance was recorded as accept-deviation, correct or reopen
- WHEN their gates and status are read and the first is archived
- THEN accept-deviation opens the accept gate and archives, correct asks for a fix and then a person, and reopen closes the intent gate until a new approval
- CHECK: `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation|an earlier correct|an earlier reopen"`

#### Scenario: Records stay as written
- GIVEN an acceptance recorded as correct
- WHEN a new acceptance is recorded after it
- THEN change.yaml still holds correct and the new one is in the new word
- CHECK: `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten|no word, old or new"`
- CHECK: `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts`

### Criterion: The guards refuse accept
Serves: The guards know the new word
The Claude Code hook SHALL refuse `openintend accept` under rule 1, by every route it
refuses `openintend review`, and still refuse `openintend review`. The CI guard SHALL
report an acceptance recorded in a pull request as it reports a review, naming
`openintend accept`. The guard table SHALL hold for the new name.

#### Scenario: The hook
- GIVEN a shell command that runs accept by any route the hook covers
- WHEN the hook checks it
- THEN it is refused under rule 1, and so is review
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused|the old name of accept is refused|the hook blocks accept, review and verdict"`

#### Scenario: The CI guard
- GIVEN a pull request that records an acceptance on a flow 2 change
- WHEN the CI guard compares it with its base
- THEN it reports the changed reviews: and the snapshot, naming openintend accept
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"`

#### Scenario: The guard table
- GIVEN the guard scenarios with accept in G2
- WHEN they are performed
- THEN each layer does what evals/GUARDS.md says
- CHECK: `npx vitest run tests/evals/guards.test.ts`
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"`

## Constraint Checks

### Constraint: Only the words change
- CHECK: `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts`
- CHECK: `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts`

### Constraint: A person's act still needs a terminal
- CHECK: `npx vitest run tests/commands/review.test.ts -t "without a terminal: exit 2, nothing written|refuses input that is not a terminal"`

### Constraint: The earlier workflow is unchanged
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"`
- CHECK: `npx vitest run tests/fidelity/review.test.ts tests/commands/review.test.ts -t "fidelity|accept-deviation without a reason|reopen closes the intent gate|old-flow change|earlier-workflow change"`

### Constraint: The project's conventions
- CHECK: `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"`
- CHECK: `npx vitest run tests/invariants/command-exits.test.ts`

## Assumptions

### Assumption: The record keeps its keys
`change.yaml` keeps the key `reviews:` and the folder `reviews/<NN>/`, and the archive
line keeps its key `review`. The earlier workflow writes the same `reviews:` key with
its own words, which must not change, and records are never rewritten; the words
inside a new record are the new answers. The README says so where it describes them.

### Assumption: Old records are shown in the new words
Where `status` or `gate` shows an acceptance recorded with an earlier word, it shows
the answer it means (`correct` as `fix`), so a reader sees one set of words; the file
keeps the word it was written with.

### Assumption: The old gate step and command exit 2
`gate <change> review` and `openintend review <change>` on an intent-first change are
wrong usage now, so they exit `2` with a line naming accept, rather than answering for
accept: a script that still says review learns the new word instead of passing
silently.

### Assumption: Test titles named by other specs stay
The tests of `accept` stay in `tests/commands/review.test.ts` with their earlier titles,
because the canonical spec of `decision-prompts` and `task-planning` runs them by file
and title; renamed, those checks would match no test and pass without testing. Their
assertions use the new words.
