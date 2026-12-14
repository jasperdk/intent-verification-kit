# Spec delta: guard-hardening

## ADDED Criteria

### Criterion: The records of an archived change are compared with the base
Serves: An approval is compared when its change is archived
For every change a pull request archives, the guard SHALL compare the `approvals`, the
`reviews` and the files under `reviews/` in its archive folder with those of the open
change on the base, SHALL report each difference, and SHALL count as an owner step's
finding only a list that grew with its earlier entries unchanged and a record file that
was added.

#### Scenario: An approval, an acceptance or a review added on the way
- GIVEN three pull requests that each archive a change: one adds its approval, one its acceptance, and one the review and approvals of a change in the earlier workflow
- WHEN the guard compares each with its base, without and with the label
- THEN without the label each fails and names the change's archived record, and with it each passes with the same findings as notices
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"`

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

### Criterion: A linked change folder is judged
Serves: A linked change folder hides nothing
The guard SHALL treat a change folder that is a symbolic link to a folder with a
`change.yaml` as an open change.

#### Scenario: An approval behind a link
- GIVEN a pull request that moves an open change elsewhere, links to it from `openintend/changes/` and adds an approval
- WHEN the guard compares it with its base, without and with the label
- THEN without the label it fails naming the added approval, and with it the finding is a notice
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"`

## ADDED Constraint Checks

### Constraint: Archiving approved work needs no label
- CHECK: `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"`
- BASELINE: these pull requests pass today because the guard compares nothing; the check keeps them passing once it does
