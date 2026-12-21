# Delta: decision-prompts

## MODIFIED Constraints

### Constraint: Agents still never record a decision
`approve --all` and the combined close need an interactive terminal like every decision prompt; the hook and the guard refuse them to agents. No option records a decision without a person at a terminal, except an owner's or an approver's review (`owner-identities`), written only by the repository's workflow after the merge, never by a command an agent runs. No command commits, pushes or opens a pull request except at the end of a run that recorded a person's decision.
