# Spec delta: decision-prompts

## ADDED Constraint Checks

### Constraint: Agents still never record a decision
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: no command records an approver's answer"`
