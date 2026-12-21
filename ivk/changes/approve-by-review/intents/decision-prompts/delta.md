# Delta: decision-prompts

## MODIFIED Constraints

### Constraint: A person's act still needs a terminal
`approve`, `accept` and `verdict` refuse to run without an interactive terminal and
write nothing when they refuse or when the person stops before the end, exactly as
now. The one other way a decision is recorded is an owner's approving review of a
pull request that shows an intent, as the capability `owner-identities` describes;
it records an intent approval and nothing else.

### Constraint: Agents still never record a decision
`approve --all` and the combined close need an interactive terminal like every other
decision prompt. The Claude Code hook and the CI guard refuse them as they refuse
`approve` and `fidelity --review`. No new option records a decision without a person
answering at a terminal; the approval by review of the capability `owner-identities`
is written only by the repository's workflow after a named owner's review, never by a
command an agent runs. Publishing happens only at the end of a run that recorded a
person's decision; no command or option commits, pushes or opens a pull request on
its own, so an agent cannot use the tool to publish anything.
