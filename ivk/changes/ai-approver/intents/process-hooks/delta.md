# Delta: process-hooks

## ADDED Outcomes

### Outcome: The approver answers with a command of its own
A command shows the approver what `approve` or `accept` shows a person, takes the answer and reason as arguments, writes the record and opens a pull request with only it. It needs no terminal, and refuses a step not handed to the approver. *My call:* `approve`, `accept`, `verdict` and `override` keep their terminal and stay a person's.

### Outcome: The hook treats the approver as any agent
The tool-call hook does not tell agents apart. It refuses `approve`, `accept`, `verdict` and `override` to all, and hand edits of `approver:` records and of `approvers`; it lets the approver's command through and names it in a refusal where the step is the approver's. An approver's yes protects approved files as a person's does. *My call:* letting the command through is safe because its record opens nothing until the guard proved its author and it is on the default branch.
