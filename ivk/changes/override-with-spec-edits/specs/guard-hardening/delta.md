# Spec delta: guard-hardening

## ADDED Criteria

### Criterion: An override shares its pull request with the spec edit
Serves: An override can bring the spec edit it calls for, The label covers nothing more
With the label `owner-step`, the guard SHALL report the intent gate an override of one approved file closes as a notice also when the same pull request changes that change's files under `specs/`, its `design.md` or its `tasks.md`, only when the gate is closed for the same reason with those files as on the base branch, and SHALL still fail every other finding.

#### Scenario: Override and spec edit together
- GIVEN an intent-driven change with an open intent gate and a spec criterion serving an outcome
- WHEN a pull request labelled `owner-step` removes that outcome from one approved intent file and removes the criterion from the spec
- THEN the guard passes and reports the closed gate as a notice the label covers
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "an override with a spec edit beside it is an owner step"`

#### Scenario: A second approved file beside the override
- GIVEN the same change
- WHEN a pull request labelled `owner-step` changes two approved files of it and its spec
- THEN the guard fails with the closed gate as a finding
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "two approved files beside a spec edit are no owner step"`

#### Scenario: A spec edit that closes the gate itself
- GIVEN the same change
- WHEN a pull request labelled `owner-step` overrides one approved file and its spec edit changes the capabilities the change touches or its effective risk
- THEN the guard fails with the closed gate as a finding
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a companion edit that closes the gate on its own is no owner step"`

#### Scenario: A file beyond the companions
- GIVEN the same change
- WHEN a pull request labelled `owner-step` overrides one approved file and also changes the change's `progress.md`
- THEN the guard fails with the closed gate as a finding
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a file beyond the companions beside an override is no owner step"`

## ADDED Constraint Checks

### Constraint: Intent and spec still agree both ways
- CHECK: `npx vitest run tests/intent/serves.test.ts -t "a spec serving a removed outcome and an unserved outcome stay errors"`
