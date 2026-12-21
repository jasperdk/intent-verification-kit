# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The hook refuses the approver what it refuses any agent
Serves: The hook treats the approver as any agent
The tool-call hook SHALL refuse `approve`, `accept`, `verdict`, `override` and an approving review to every agent, SHALL refuse a hand edit that adds, changes or removes an `approver:` record and an edit of `approvers` in `ivk/config.yaml`, SHALL refuse edits of the approved files of a change once an approver's yes is recorded, and its refusals SHALL name no command an agent could run in the approver's place.

#### Scenario: What the hook refuses
- GIVEN a project that hands `standard` intents to the approver, and a change the approver's yes is recorded for
- WHEN an agent calls `ivk approve`, gives an approving review, edits an `approver:` record by hand, edits `approvers`, and edits an intent file of that change
- THEN the hook refuses each, naming the rule, and the refusal of `ivk approve` says the step is the approver's and that the agent waits or blocks
- CHECK: `npx vitest run tests/hooks/rules.test.ts -t "ai-approver: the hook treats the approver as any agent"`

### Criterion: The agent rules name the one exception
Serves: The hook treats the approver as any agent
The agent rules `ivk init` writes SHALL name an approver's review, recorded by the repository's workflow, as the one exception to the rule that no agent records an approval.

#### Scenario: The rules text
- GIVEN a project `ivk init` set up
- WHEN its agent rules are read
- THEN they state the exception and that a builder never gives that review
- CHECK: `npx vitest run tests/commands/init.test.ts -t "ai-approver: the agent rules name the approver's review as the one exception"`
