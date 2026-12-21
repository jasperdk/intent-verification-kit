# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The hook refuses the approver what it refuses any agent
Serves: The hook treats the approver as any agent
The tool-call hook SHALL refuse `approve`, `accept`, `verdict`, `override` and an approving review to every agent, SHALL refuse a hand edit that adds, changes or removes an `approver:` record and an edit of `approvers` in `ivk/config.yaml`, and SHALL refuse edits of the approved files of a change once an approver's yes is recorded.

#### Scenario: What the hook refuses
- GIVEN a project that hands `standard` intents to the approver, and a change the approver's yes is recorded for
- WHEN an agent calls `ivk approve`, gives an approving review, edits an `approver:` record by hand, edits `approvers`, and edits an intent file of that change
- THEN the hook refuses each, naming the rule
- CHECK: `npx vitest run tests/hooks/rules.test.ts -t "ai-approver: the hook treats the approver as any agent"`
