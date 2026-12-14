# Spec delta: guard-hardening

## MODIFIED Criteria

### Criterion: The records of an archived change are compared with the base
Serves: An approval is compared when its change is archived
For every change a pull request archives, the guard SHALL compare the `approvals`, the
`reviews` and the files under `reviews/` in its archive folder with those of the open
change on the base, SHALL report each difference, and SHALL count as an owner step's
finding only a list that grew with its earlier entries unchanged and a record file that
was added.

#### Scenario: An approval or an acceptance added on the way
- GIVEN two pull requests that each archive a change: one adds its approval, one its acceptance
- WHEN the guard compares each with its base, without and with the label
- THEN without the label each fails and names the change's archived record, and with it each passes with the same findings as notices
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"`
- BASELINE: the guard has judged both this way since `archived-approvals`; a change of the earlier workflow is archived no more, and `approved-archive` says an archive of one is always a finding

#### Scenario: A record altered or removed on the way
- GIVEN pull requests that archive a change and alter its approval, replace it with one for another intent, remove it, alter its acceptance, or alter or remove a record file
- WHEN the guard compares each with its base, without and with the label
- THEN each fails both times
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"`

#### Scenario: An approval added after an undone archive
- GIVEN a branch that archived a change, undid the archive, added an approval and archived again
- WHEN `openintend guard` runs on the branch, without and with the label
- THEN it fails naming the added approval, and passes with the label
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"`

#### Scenario: A change the base does not have
- GIVEN a pull request that opens, approves and archives a change, and one that renames an open change, approves it and archives it under the new name
- WHEN the guard compares each with its base, without and with the label
- THEN each fails both times
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"`
- BASELINE: an archive of a change the base does not have open is already reported as changed outside an archive, which the label does not cover; the check keeps it so
