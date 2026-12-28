# Delta: process-hooks

## ADDED Outcomes

### Outcome: An agent's approving review is refused
The tool-call hook refuses a shell command that gives a pull request an approving review or starts the script that records approvals by review, as it refuses adding the label `owner-step`, naming the rule. A review that only comments, such as a review verdict, passes.
