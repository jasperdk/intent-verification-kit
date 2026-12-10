# Spec delta: decision-words

## MODIFIED Criteria

### Criterion: The documents use the three words
Serves: Each decision has one word
`README.md`, the pages under `docs/`, `CLAUDE.md` and the walkthrough SHALL use approve,
accept and verdict for an intent-first change; `openintend review` SHALL appear only
where the old name of `accept` is explained, and the documentation SHALL describe
`openintend accept <change>` on its own page.

#### Scenario: The documents
- GIVEN the README, the pages under `docs/`, CLAUDE.md and the walkthrough of the handover example
- WHEN they are read
- THEN every line with `openintend review` also names accept, no line speaks of a review gate or review decision, and `docs/commands/accept.md` is the page of `openintend accept <change>`
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: The answers say what happens next
Serves: An answer says what happens next
The answers of an acceptance SHALL be `accept`, `accept-with-gaps`, `fix` and
`revise-intent`. The prompt SHALL show each with a line saying what it leads to, and
the page of `openintend accept` SHALL give each with its meaning and what happens next. A new acceptance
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
- GIVEN `docs/commands/accept.md`, linked from the README
- WHEN the page is read
- THEN each of the four answers has a row with what happens next
- CHECK: `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"`
