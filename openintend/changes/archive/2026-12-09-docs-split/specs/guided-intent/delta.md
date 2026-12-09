# Spec delta: guided-intent

## MODIFIED Criteria

### Criterion: The README describes it
Serves: The README says how
The page of `openintend new` (`docs/commands/new.md`), linked from `README.md`, SHALL describe the guided dialogue, when it runs, `--no-guide`, empty
answers, Ctrl+C and `instructions elicit`.

#### Scenario: README
- GIVEN `docs/commands/new.md`
- WHEN it is read
- THEN it names the guided dialogue, `--no-guide`, Ctrl+C, empty answers and `instructions elicit`
- CHECK: `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"`
