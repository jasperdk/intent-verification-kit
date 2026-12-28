# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The hook refuses an approving review and the recording script
Serves: An agent's approving review is refused
The tool-call hook SHALL refuse a shell command that gives a pull request an approving review with `gh`, defines or imports a `gh` alias, or starts the script that records approvals by review, naming the rule, and SHALL let through a command that gives a review that only comments and everyday `gh` use.

#### Scenario: An approving review, the recording script and a comment review
- GIVEN an agent's shell commands that give a pull request an approving review with `gh` (also through GraphQL with the event as a variable), that define or import a `gh` alias, one that starts the recording script, and ones that give a review that only comments or list and delete aliases
- WHEN the hook checks them
- THEN the approving reviews, the alias definitions and the script start are refused naming the rule, and the others pass
- CHECK: `npx vitest run tests/hooks/rules.test.ts -t "an approving review and the recording script are refused and a comment review passes"`
