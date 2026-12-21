# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The hook refuses edits to the refusal record
Serves: The hook keeps the refusal record the job's
The tool-call hook SHALL refuse an agent's file edit or write to a change's `refused.yaml`, naming the rule, and SHALL let `ivk archive` and `ivk archive --undo` run.

#### Scenario: An agent edits the record
- GIVEN a change with a `refused.yaml`
- WHEN an agent's file edit or write targets that file
- THEN the hook refuses the call and names the rule
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"`
