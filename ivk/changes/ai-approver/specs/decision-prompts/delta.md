# Spec delta: decision-prompts

## ADDED Constraint Checks

### Constraint: An approver's answer is no person's decision
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: no command records an approver's answer"`
