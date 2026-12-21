# Spec delta: guard-coverage

## ADDED Criteria

### Criterion: A pull request leaves the refusal record alone
Serves: The job's refusal record is the job's, The job's own moves still pass
The guard SHALL report a finding, with or without the label `owner-step`, when a pull request adds, alters or removes a change's `refused.yaml` other than by `ivk archive` moving it with its change folder, and SHALL report none for that move or for a re-queue that leaves the record as it is.

#### Scenario: A record added, altered or removed
- GIVEN a queued change on the base branch, with or without a `refused.yaml`
- WHEN a pull request labelled `owner-step` adds, alters or removes that change's `refused.yaml`
- THEN the guard fails and names the record as the archive job's
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a pull request that touches refused.yaml is a finding the label does not cover"`

#### Scenario: The archive moves the record
- GIVEN a change with a `refused.yaml` on the base branch
- WHEN a pull request archives the change with `ivk archive`, or queues it again
- THEN the guard reports no finding for the record
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "refused.yaml moved by archive or left by a re-queue passes"`
