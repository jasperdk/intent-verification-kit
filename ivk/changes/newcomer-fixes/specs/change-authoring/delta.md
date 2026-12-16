# Spec delta: change-authoring

## ADDED Criteria

### Criterion: New writes a rule-set template for a rule set
Serves: A rule set starts from a rule-set template
`ivk new <id> --capability rules` and `--capability rules/<context>` SHALL write an intent with only a title, `## Intent` and `## Constraints`; it SHALL fail `ivk validate` unfilled and pass once its intent and one constraint are written, with no `rule-set-section` error.

#### Scenario: The project rule set
- GIVEN a project with no rule set
- WHEN `ivk new rs --capability rules --no-guide` runs, then `validate` before and after the template is filled in
- THEN the intent has no section but `## Intent` and `## Constraints`, the first `validate` exits `1` without `rule-set-section`, and the second exits `0`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: project rule-set template"`

#### Scenario: A context's rule set
- GIVEN a project with a context `shifts`
- WHEN `ivk new rs --capability rules/shifts --no-guide` runs and the template is filled in
- THEN `validate` exits `0`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: context rule-set template"`

#### Scenario: The interview asks only what a rule set has
- GIVEN a terminal
- WHEN `ivk new rs --capability rules` runs
- THEN it asks for the intent and the rules, and for no Domain Context, outcome, Out of Scope or Ethical Considerations
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: rule-set interview"`

#### Scenario: The documentation names the command
- GIVEN the rules documentation and a project README written without a purpose
- WHEN they are read
- THEN each names `ivk new <id> --capability rules` as the way to start a rule set
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: rule-set start documented"`
