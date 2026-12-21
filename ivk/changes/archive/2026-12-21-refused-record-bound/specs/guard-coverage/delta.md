# Spec delta: guard-coverage

## ADDED Criteria

### Criterion: A pull request leaves the refusal record alone
Serves: The job's refusal record is the job's
The guard SHALL report a finding, with or without the label `owner-step`, when a pull request adds, alters or removes a change's `refused.yaml`, matching the file name in any letter case or Unicode form.

#### Scenario: A record altered or removed
- GIVEN a change with a `refused.yaml` on the base branch, queued or not
- WHEN a pull request, with or without the label `owner-step`, alters or removes that record
- THEN the guard fails and names the record as the archive job's
- AND dropping the change folder as a whole is judged as before, with no finding for the record
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a pull request that alters or removes refused.yaml is a finding the label does not cover"`

#### Scenario: A record added
- GIVEN a change with no `refused.yaml` on the base branch, queued or not, or a change folder the pull request adds
- WHEN the pull request adds a `refused.yaml` to it
- THEN the guard fails and names the record as the archive job's
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "a pull request that adds refused.yaml is a finding"`

#### Scenario: A record under a look-alike name
- GIVEN a change with no `refused.yaml` on the base branch
- WHEN a pull request adds a file whose name is the record's in another letter case or Unicode form, or alters or removes one on the base branch
- THEN the guard fails and names the record as the archive job's
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "refused.yaml under a look-alike name is a finding"`

### Criterion: The archive carries the record unchanged
Serves: The job's own moves still pass
The guard SHALL report no finding for a `refused.yaml` that `ivk archive` moves with its change folder exactly as the base branch holds it, or that a re-queue leaves as it is, and SHALL report a finding when the archived record differs from the base branch's or the base branch held none.

#### Scenario: The archive moves the record
- GIVEN a change with a `refused.yaml` on the base branch
- WHEN a pull request archives the change with `ivk archive`
- THEN the guard reports no finding for the record
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "refused.yaml moved unchanged by archive passes"`
- BASELINE: the guard has no rule on the record before this change, so the move passes already; the check holds that the new rule keeps the job's own moves passing

#### Scenario: A re-queue leaves the record
- GIVEN a change with a `refused.yaml` on the base branch
- WHEN a pull request queues the change again
- THEN the guard reports no finding for the record
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "refused.yaml left by a re-queue passes"`
- BASELINE: the guard has no rule on the record before this change, so a re-queue passes already; the check holds that the new rule leaves a re-queue without a finding

#### Scenario: The archive alters the record
- GIVEN a change on the base branch, with or without a `refused.yaml`
- WHEN a pull request archives the change and the archived folder holds a record other than the base branch's, or none where the base branch held one
- THEN the guard fails and names the record as the archive job's
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "an archive that alters or adds refused.yaml is a finding"`

### Criterion: The documentation names the record
Serves: The job's refusal record is the job's
`docs/commands/guard.md`, `docs/ci.md` and `docs/file-formats.md` SHALL say that the guard fails a pull request that adds, alters or removes a change's `refused.yaml`; CLAUDE.md, where it lists what the guard fails, and the README, where it describes closing a change, SHALL name the record too.

#### Scenario: The pages name the record
- GIVEN the documentation pages, CLAUDE.md and the README
- WHEN a reader looks up what the guard fails
- THEN each of the three pages, CLAUDE.md and the README name the refusal record as the archive job's
- CHECK: `npx vitest run tests/docs.test.ts -t "the guard pages name refused.yaml as the archive job's"`
