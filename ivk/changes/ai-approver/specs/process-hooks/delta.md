# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The approver's command writes one record and opens its pull request
Serves: The approver answers with a command of its own
The approver's command SHALL, without a terminal, show what `approve` or `accept` shows, write one `approver:` record with the answer and reason given as arguments, and open a pull request that changes only that record, and SHALL refuse and write nothing where the default branch does not hand that step at the change's class to the approver.

#### Scenario: An answer without a terminal
- GIVEN a project that hands `standard` intents to the approver and a standard change that validates
- WHEN the approver's command runs with no terminal, a yes and a reason
- THEN it prints the intent summary, writes one record and opens a pull request whose only change is that record
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the command answers without a terminal"`

#### Scenario: A step not handed to the approver
- GIVEN the same project and a high-risk change, whose class keeps `person`
- WHEN the approver's command runs
- THEN it exits 1, says the step is a person's, and writes nothing
- CHECK: `npx vitest run tests/ai-approver.test.ts -t "ai-approver: the command refuses a step it is not given"`

### Criterion: The hook refuses the approver what it refuses any agent
Serves: The hook treats the approver as any agent
The tool-call hook SHALL refuse `approve`, `accept`, `verdict` and `override`, a hand edit that adds, changes or removes an `approver:` record, and an edit of `approvers` in `ivk/config.yaml`, SHALL let the approver's command through, SHALL name that command in a refusal where the step belongs to the approver, and SHALL refuse edits of the approved files of a change once an approver's yes is recorded.

#### Scenario: What the hook refuses and lets through
- GIVEN a project that hands `standard` intents to the approver
- WHEN an agent calls `ivk approve`, edits an `approver:` record by hand, edits `approvers`, runs the approver's command, and edits an intent file of a change the approver said yes to
- THEN the hook refuses all but the approver's command, and the refusal of `ivk approve` names the approver's command
- CHECK: `npx vitest run tests/hooks/rules.test.ts -t "ai-approver: the hook treats the approver as any agent"`
