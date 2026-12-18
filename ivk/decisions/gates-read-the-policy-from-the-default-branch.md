# Decision: Gates read the policy from the default branch

Change: configurable-gates
Date: 2026-12-18
Applies to: project

## Chosen
the `intent` and `acceptance` rules a gate follows are read from `origin/HEAD`'s `ivk/config.yaml`, or from the project folders the guard names; the checkout's config only when neither exists.

## Reason
a pull request that edits `config.yaml` must not open its own gates, and the default branch is where only a merge, the owner's act, puts a setting.

## Rejected
reading the checkout's config and relying on the guard alone: the local gate would open before the guard ran and the agent would build on it.

## Checks
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"`
