# Spec delta: decision-words

## MODIFIED Criteria

### Criterion: The second decision is recorded with accept
Serves: Each decision has one word
For an intent-driven change the second decision SHALL be recorded with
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

### Criterion: The documents use the three words
Serves: Each decision has one word
`README.md`, the pages under `docs/`, `CLAUDE.md` and the walkthrough SHALL use approve,
accept and verdict for an intent-driven change; `openintend review` SHALL appear only
where the old name of `accept` is explained, and the documentation SHALL describe
`openintend accept <change>` on its own page.

#### Scenario: The documents
- GIVEN the README, the pages under `docs/`, CLAUDE.md and the walkthrough of the handover example
- WHEN they are read
- THEN every line with `openintend review` also names accept, no line speaks of a review gate or review decision, and `docs/commands/accept.md` is the page of `openintend accept <change>`
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: The old command names the new one
Serves: The old word leads to the new one
`openintend review <change>` on an intent-driven change SHALL print one line naming
`openintend accept <change>`, ask nothing, record nothing and exit `2`.
`gate <change> review` SHALL exit `2` naming `accept`.

#### Scenario: review on an intent-driven change
- GIVEN a verified high change waiting for an acceptance
- WHEN `openintend review c1` is run, with or without input
- THEN it prints one line naming `openintend accept c1`, writes nothing and exits 2
- CHECK: `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-driven change|the old word through the CLI"`

## MODIFIED Assumptions

### Assumption: The old gate step and command exit 2
`gate <change> review` and `openintend review <change>` on an intent-driven change are
wrong usage now, so they exit `2` with a line naming accept, rather than answering for
accept: a script that still says review learns the new word instead of passing
silently.
