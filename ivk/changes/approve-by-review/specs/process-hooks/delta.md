# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The hook refuses an approving review
Serves: An agent's approving review is refused
The tool-call hook SHALL refuse a shell command that gives an approving review to a pull request, naming the rule, and SHALL let a command through that gives a review that only comments.

#### Scenario: An approving review and a comment review
- GIVEN an agent's shell commands that give a pull request an approving review, and one that gives it a review that only comments
- WHEN the hook checks them
- THEN the first are refused naming the rule and the second passes
- CHECK: `npx vitest run tests/hooks/rules.test.ts -t "an approving review is refused and a comment review passes"`
