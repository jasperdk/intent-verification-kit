# Delta: process-hooks

## ADDED Outcomes

### Outcome: The hook keeps the refusal record the job's
The tool-call hook refuses an agent's file edit or write to a change's `refused.yaml`, as it refuses one to a change's `loop.yaml`, and the refusal names the rule. The agent's own commands that move the record with its change folder (`ivk archive` and its `--undo`) still run. As for `loop.yaml`, a shell command that removes or writes the record is not refused by the hook; the guard catches it in the pull request. The rule names the file wherever the rules are written for agents: rule 4 of CLAUDE.md and the paragraph on what the hook refuses, the agent instructions `ivk init` writes where they say never to edit `loop.yaml`, `docs/hooks.md` and `docs/commands/hook.md`.
