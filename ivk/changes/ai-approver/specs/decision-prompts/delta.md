# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: No command records an approver's answer
Serves: Agents still never record a decision, A person's act still needs a terminal
No command or option SHALL write an `approver:` record: an approver's answer SHALL be recorded only by the repository's workflow after the merge, never by a command an agent runs.

#### Scenario: The commands and an approver's answer
- GIVEN a project that hands a step to the approver, and an open change that waits for that step
- WHEN `approve`, `accept` and `verdict` run for the change, with and without an interactive terminal
- THEN none writes an `approver:` record, and without a terminal none records a decision
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: no command records an approver's answer"`
