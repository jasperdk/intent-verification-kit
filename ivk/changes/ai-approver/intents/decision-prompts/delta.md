# Delta: decision-prompts

## MODIFIED Constraints

### Constraint: A person's act still needs a terminal
`approve`, `accept` and `verdict` refuse to run without an interactive terminal and write nothing when they refuse or when the person stops before the end, exactly as now. The only other ways a decision is recorded are reviews, as the capability `owner-identities` describes: an owner's approving review that names a change, which records an intent approval and nothing else, and a named approver's review of a step the policy hands it, which is never recorded as a person's.

### Constraint: Agents still never record a decision
`approve --all` and the combined close need an interactive terminal like every other decision prompt. The Claude Code hook and the CI guard refuse them as they refuse `approve` and `fidelity --review`. No new option records a decision without a person answering at a terminal, except an owner's approval by review and an approver's review of the capability `owner-identities`, which only its workflow records, after the merge, never a command an agent runs. Publishing happens only at the end of a run that recorded a person's decision; no command or option commits, pushes or opens a pull request on its own, so an agent cannot use the tool to publish anything.
