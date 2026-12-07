# Spec delta: decision-prompts

<!-- A draft, written before the intent is approved so that `validate` passes. The
rest of the spec delta (the renamed CHECK lines of decision-prompts, task-planning
and decision-words) is written after the approval, with the tests. -->

## ADDED Criteria

### Criterion: The tests of accept say accept
Serves: The tests use the words of the decision
The tests of `openintend accept` SHALL be in `tests/commands/accept.test.ts`, with titles that use accept, `accept-with-gaps`, `fix` and `revise-intent` for the second decision of an intent-first change. `tests/commands/review.test.ts` SHALL hold only tests of the old name `review`.

#### Scenario: Where the tests are
- GIVEN the test files of this repository
- WHEN the titles of the tests of the second decision are read
- THEN they are in `tests/commands/accept.test.ts` and use the new words, and `tests/commands/review.test.ts` holds only tests of the old name
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"`

## ADDED Constraint Checks

### Constraint: Every check still tests something
- CHECK: `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test"`
