# Spec delta: intent-format

## ADDED Criteria

### Criterion: An empty or placeholder item is an error in a change
Serves: An item with no text or a placeholder name is refused
`ivk validate` SHALL report an error with its line for an outcome or constraint of an open change's intent, delta or rule set whose text is empty once comments are removed or whose name is wholly in angle brackets, SHALL report the same in a canonical file as a warning, and `ivk status` SHALL not name the owner's approval while the error stands.

#### Scenario: A template outcome left unfilled
- GIVEN an intent whose Intent and Domain Context are written and whose `### Outcome: <name>` holds only its comment
- WHEN `validate` and `status` run
- THEN `validate` exits `1` with an error on that line, and `status` does not name `ivk approve`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: placeholder outcome"`

#### Scenario: A named constraint with no text
- GIVEN an intent, a delta and a rule set, each with a `### Constraint: No new dependency` and no text under it
- WHEN `validate` runs
- THEN each is an error with its line
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: empty constraint"`

#### Scenario: A canonical file is warned, not failed
- GIVEN a canonical intent with an outcome that has no text
- WHEN `validate` runs
- THEN it reports a warning for that line and exits `0`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: canonical empty item warns"`
