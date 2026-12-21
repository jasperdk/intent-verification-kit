# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The hook refuses an approving review and the recording script
Serves: An agent's approving review is refused
The tool-call hook SHALL refuse a shell command that gives a pull request an approving review or starts the script that records approvals by review, naming the rule, and SHALL let through a command that gives a review that only comments.

#### Scenario: An approving review, the recording script and a comment review
- GIVEN an agent's shell commands that give a pull request an approving review, one that starts the recording script, and one that gives a review that only comments
- WHEN the hook checks them
- THEN the first two are refused naming the rule and the third passes
- CHECK: `npx vitest run tests/hooks/rules.test.ts -t "an approving review and the recording script are refused and a comment review passes"`
