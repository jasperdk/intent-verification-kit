# Delta: process-hooks

## ADDED Outcomes

### Outcome: An agent's approving review is refused
The tool-call hook refuses a shell command that gives a pull request an approving review, as it refuses adding the label `owner-step`, naming the rule. A review that only comments, such as a review verdict, passes. The guard still binds; the documentation says that where agents act through an owner's account, this is the kit's only check before an approval by review.
