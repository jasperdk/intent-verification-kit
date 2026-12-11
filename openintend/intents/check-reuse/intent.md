# Check reuse

## Intent

`openintend archive <change>` runs every check of a `flow: 2` change once more before it publishes, even when `openintend verify <change>` passed a minute earlier and nothing has changed since. For a change with many checks that doubles the wait, and it doubles the chance that a slow machine fails a check that is sound. On 2026-12-06 the change `loop-contract` passed `verify` with 18 of 18 checks and was then refused by `archive` three times on the same machine: other work was running, and tests hit their time limits in the second run of the same checks.

Success is that a passing run is evidence the owner and the agent pay for once. When nothing the checks could read has changed since a passing run, `archive` publishes on that run. When anything has changed, `archive` runs the checks as it does today. A person reading the record can always tell which of the two happened.

## Domain Context

- **Run:** one entry of a change's `verify.yaml`, written by `verify` or by `archive`, with the counts of its checks and whether it passed.
- **Checked state:** everything a check command could read when a run was made: the project's files as they were on disk, not only the change's intent and spec. A run records enough to tell later whether the checked state is still the same.
- **Reuse:** `archive` publishing on an earlier passing run instead of running the checks again.
- **Review:** the owner's decision on a `high` risk change, made on one run.

## Outcomes

### Outcome: Archive reuses a passing run of the same checked state
When the latest run of a `flow: 2` change passed and the checked state is the same as when it was made, `openintend archive <change>` runs no check and publishes on that run.

### Outcome: Archive runs the checks when the checked state differs
When the latest run failed, or any file of the checked state was added, removed or changed since the latest passing run, or the run does not record its checked state, `archive` runs the checks as it does today and publishes only if they pass.

### Outcome: The record says which run was published on
The output of `archive`, `verify.yaml` and the ledger line show the run the change was published on, and whether that run was made by `verify` or by `archive`.

### Outcome: The owner can ask for a fresh run
`archive` has an option that runs the checks again whatever the earlier runs say.

## Constraints

### Constraint: What is published is what was verified
A change is never published on a run made of a different intent, spec or checked state than the one on disk when it is published.

### Constraint: A review still binds to its run
At `high` risk, reuse changes nothing about which run the owner's review counts for. A run made after the review needs what it needs today.

### Constraint: Reuse never hides a failure
A failed run is never reused, and a passing run older than a failed one is not reused.

### Constraint: Existing records stay valid
Runs recorded before this change, which do not record their checked state, are read as before and are never reused. Archived changes and the ledger are read as before.

### Constraint: Changes without `flow: 2` are unaffected
The rule applies to `flow: 2` changes only.

## Out of Scope

Making a single run faster: starting several check commands at once, or running the tests of several checks in one test process. A check is any shell command, so Intent Verification Kit cannot combine two of them without changing what each one tests; fewer and broader commands are a choice made in a spec. Time limits inside a project's own tests. Reuse by `verify` itself, which always runs the checks. Reuse of a run across machines.

## Ethical Considerations

The people affected are owners who read an archive as proof that the checks passed on what was published. The harm to avoid is a weaker proof: an archive that rests on a run of files that have since changed. That is why reuse is tied to the whole checked state and not only to the intent and the spec, why a record without that state is never reused, and why the record says which run was used. The benefit is fewer refusals that mean nothing about the change, which today teach people to run `archive` again until it passes.
