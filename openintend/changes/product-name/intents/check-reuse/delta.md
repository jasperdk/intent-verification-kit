# Delta: check-reuse

## REPLACED Intent

`ivk archive <change>` runs every check of a `flow: 2` change once more before it publishes, even when `ivk verify <change>` passed a minute earlier and nothing has changed since. For a change with many checks that doubles the wait, and it doubles the chance that a slow machine fails a check that is sound. On 2026-12-06 the change `loop-contract` passed `verify` with 18 of 18 checks and was then refused by `archive` three times on the same machine: other work was running, and tests hit their time limits in the second run of the same checks.

Success is that a passing run is evidence the owner and the agent pay for once. When nothing the checks could read has changed since a passing run, `archive` publishes on that run. When anything has changed, `archive` runs the checks as it does today. A person reading the record can always tell which of the two happened.

## MODIFIED Outcomes

### Outcome: Archive reuses a passing run of the same checked state
When the latest run of a `flow: 2` change passed and the checked state is the same as when it was made, `ivk archive <change>` runs no check and publishes on that run.

## REPLACED Out of Scope

Making a single run faster: starting several check commands at once, or running the tests of several checks in one test process. A check is any shell command, so Intent Verification Kit cannot combine two of them without changing what each one tests; fewer and broader commands are a choice made in a spec. Time limits inside a project's own tests. Reuse by `verify` itself, which always runs the checks. Reuse of a run across machines.
