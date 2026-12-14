# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: A summary shows a stored risk that moves
Serves: Only the layout changes
Besides text from the intent, the spec or the ledger, `approve` and `approve --all` SHALL show only these words of their own for a stored risk: the capability, its classes now and after, the reason a risk statement states, and that the change's risk raises it. Every other line of both prompts SHALL be as before.

#### Scenario: A change without statements and without a rise
- GIVEN a change that raises no stored risk and holds no risk statement
- WHEN its approval prompt and its `approve --all` prompt are built
- THEN neither has a stored-risk section, and each is as it was before this change
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a prompt without a move of a stored risk is as before"`
- BASELINE: the prompts of a change that moves no stored risk have no stored-risk section today

#### Scenario: A change with a statement
- GIVEN a change with a statement and its reason
- WHEN both prompts are built
- THEN each shows the statement's capability, classes and reason word for word
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"`
