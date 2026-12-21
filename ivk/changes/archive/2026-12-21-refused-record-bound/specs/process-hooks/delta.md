# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The hook refuses edits to the refusal record
Serves: The hook keeps the refusal record the job's
The tool-call hook SHALL refuse an agent's file edit or write to a change's `refused.yaml`, naming the rule, and SHALL let `ivk archive` and `ivk archive --undo` run.

#### Scenario: An agent edits the record
- GIVEN a change with a `refused.yaml`, or one without, or a change folder not there yet
- WHEN an agent's file edit or write targets that file, under its name in any letter case
- THEN the hook refuses the call and names the rule
- AND `ivk archive` and `ivk archive --undo` still run
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"`

### Criterion: The written rules name the record
Serves: The hook keeps the refusal record the job's
CLAUDE.md, the agent instructions `ivk init` writes, `docs/hooks.md` and `docs/commands/hook.md` SHALL name `refused.yaml` wherever they name `loop.yaml` as a record the agent never edits.

#### Scenario: The rule the hook cites names the record
- GIVEN CLAUDE.md, the agent instructions `ivk init` writes and the hook pages
- WHEN an agent reads the rule a refusal names
- THEN the rule names the refusal record beside the loop record
- CHECK: `npx vitest run tests/docs.test.ts -t "the hook rules name refused.yaml beside loop.yaml"`
