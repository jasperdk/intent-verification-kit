# Delta: guard-hardening

## REPLACED Intent

Intent Verification Kit's rules hold where something checks them: a hook that sees an agent's tool calls, and a guard in CI that compares a pull request with its base branch. The guard is the layer every harness passes through, so it is the one that has to hold. Today it has four soft spots. The guard that judges a pull request is that pull request's own copy of the guard script, the CLI build and the workflow, so a pull request can change its own judge. The `owner-step` label turns every finding into a notice, not only the findings an owner step causes. The hook lets a call through when it cannot read its input, and the harness lets a call through when the hook fails for any reason other than a refusal. And the hook has two known gaps: its matcher does not cover every shell tool it has rules for, and it does not protect a `change.yaml` before its first approval, so a hand-written first `approvals:` entry passes locally.

Success is that a pull request is judged by code it cannot edit, that the owner's label waives only what an owner step produces, and that a hook which cannot do its job refuses instead of allowing. None of this asks the owner for a new step.
