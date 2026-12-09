# Guard hardening

## Intent

OpenIntend's rules hold where something checks them: a hook that sees an agent's tool calls, and a guard in CI that compares a pull request with its base branch. The guard is the layer every harness passes through, so it is the one that has to hold. Today it has four soft spots. The guard that judges a pull request is that pull request's own copy of the guard script, the CLI build and the workflow, so a pull request can change its own judge. The `owner-step` label turns every finding into a notice, not only the findings an owner step causes. The hook lets a call through when it cannot read its input, and the harness lets a call through when the hook fails for any reason other than a refusal. And the hook has two known gaps: its matcher does not cover every shell tool it has rules for, and it does not protect a `change.yaml` before its first approval, so a hand-written first `approvals:` entry passes locally.

Success is that a pull request is judged by code it cannot edit, that the owner's label waives only what an owner step produces, and that a hook which cannot do its job refuses instead of allowing. None of this asks the owner for a new step.

## Domain Context

- **Guard:** the check that compares a branch with its base and reports every way the branch breaks a process rule; today `scripts/ci-guard.mjs`, run by `.github/workflows/guard.yml`. The open change `process-hooks` moves it into the package.
- **Judge:** everything that decides the guard's answer for a pull request: the guard's own code and the CLI build it asks about gates.
- **Finding:** one rule a branch breaks, as the guard reports it. A finding fails the check.
- **Owner step:** `approve`, `accept`, `verdict` or `fidelity --review`, run by the owner at a terminal. It opens a pull request with the label `owner-step`.
- **Owner-step finding:** a finding an owner step causes by design: an added approval, acceptance or review, or a verdict line in the ledger.
- **Tool-call hook:** the hook a harness runs before an agent's shell command or file edit; today `scripts/claude-hook.mjs`, wired in `.claude/settings.json`.
- **Shell tool:** a harness tool that runs a command line, such as Bash or PowerShell.

## Outcomes

### Outcome: A pull request is judged by the base branch's judge
The guard's code and the CLI build that answer for a pull request come from the base branch, not from the pull request. A pull request that edits the guard, the gate code or the guard workflow is still judged by the versions on the base branch.

### Outcome: The owner's label waives only owner-step findings
With the label `owner-step`, findings that an owner step causes are reported as notices. Every other finding still fails the check, with or without the label, and the output says which findings the label covered.

### Outcome: A hook that cannot do its job refuses
When the tool-call hook cannot read or understand its input, or fails while deciding, the call is refused with a message that says so. The hook's failure is never the reason a call goes through.

### Outcome: The hook covers every shell tool it has rules for
Every shell tool the hook's rules handle is matched in the hook configuration, and a test fails when the two disagree. *My call:* the edit to `.claude/settings.json` is the owner's to make or approve, since it is permission configuration.

### Outcome: An unapproved change.yaml cannot be given an approval by hand
The hook refuses an edit or write that adds `approvals:` or `reviews:` content to a `change.yaml`, whether or not the change has an approval yet.

### Outcome: The README says what binds
`README.md` and `CLAUDE.md` describe the guard and the hook as they now behave, name the hook as an early warning and the guard as the check that binds, and say that the guard check has to be a required check on the hosting service for any of this to hold.

## Constraints

### Constraint: No new step for a person
Nothing is added that the owner has to run, approve or tick. Owner steps open the same pull request with the same label as before, and that pull request passes the guard as before.

### Constraint: No finding is lost
Every finding the guard reports today it still reports, and every call the hook refuses today it still refuses.

### Constraint: Never an agent-settable bypass
No option, environment variable, file or label that an agent can set turns a finding into a notice, or lets a refused call through.

### Constraint: One source for the rules
The changes are made where `process-hooks` puts the guard and the hook, so that the package and this repository keep running the same code.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Shipping and installing the hooks and the guard, reporting stale hooks and refusing an agent's edits to hook configuration: the open change `process-hooks` covers those. Raising the risk of a change by the paths it touches: that is the change `risk-zones`. Hooks for harnesses other than Claude Code. Branch protection and required checks on the hosting service, which are the owner's settings. Making it impossible for an agent with shell access to break a rule: the hook sees tool calls, not every file a program writes.

## Ethical Considerations

The people affected are the owner, who relies on a green guard to mean that what they approved is what is merged, and anyone who reads that green check as evidence. The harm this reduces is false assurance: a guard that passes because the pull request rewrote it, a label that hides more than the owner meant to waive, and a hook that silently stood aside. The opposite harm is a hook that refuses work the rules allow, which makes the owner work around their own tool. A hook that fails closed will sometimes refuse for no good reason, so its message has to say that the hook failed and not that a rule was broken, and the owner's way through that `process-hooks` adds has to cover it. The hooks bound an agent that cooperates with its harness; they are not a security boundary and must not be described as one.
