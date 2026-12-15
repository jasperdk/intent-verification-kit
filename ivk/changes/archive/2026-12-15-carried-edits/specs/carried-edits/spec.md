# Spec: carried-edits

## Criteria

### Criterion: A change that only carries another archive's edit keeps its approval
Serves: A carried edit keeps the approval
When the files under a change's `intents/` differ from what its latest intent approval was given on only by the edits of archives on the default branch, each applied word for word, and the facts of its `change.yaml` are unchanged, the intent gate SHALL stay open, in a delta and in a complete intent alike, also for the edits of several archives in a row.

#### Scenario: A delta takes over the archive's rewording
- GIVEN an approved change whose delta modifies an outcome, and an archive on the default branch that rewords another part of that outcome
- WHEN the change's delta takes over the rewording word for word, beside its own words
- THEN its intent gate is open and names the approval it was given
- CHECK: `npx vitest run tests/carried-edits/gate.test.ts -t "a delta that takes over an archive's rewording keeps its approval"`

#### Scenario: A complete intent takes over the archive's rewording
- GIVEN an approved change with a complete intent of an existing capability, and an archive on the default branch that rewords a part the change did not touch
- WHEN the change's intent takes over the rewording word for word
- THEN its intent gate is open
- CHECK: `npx vitest run tests/carried-edits/gate.test.ts -t "a complete intent that takes over an archive's rewording keeps its approval"`

#### Scenario: Two archives one after the other
- GIVEN an approved change and two archives on the default branch, one on top of the other, that each reword a part of its outcome
- WHEN the change takes over both rewordings
- THEN its intent gate is open and names both archives
- CHECK: `npx vitest run tests/carried-edits/gate.test.ts -t "the edits of two archives in a row are carried"`

#### Scenario: The merge of the texts
- GIVEN an approved text, the canonical text it was written against and an archive's new canonical text
- WHEN the archive's edit has an unchanged word on each side in the approved text
- THEN the edit is applied beside the change's own words, and the edits applied are given
- CHECK: `npx vitest run tests/carried-edits/merge.test.ts -t "an edit with an unchanged word on each side is carried beside the change's own words"`

### Criterion: Any other difference closes the gate as today
Serves: Anything else asks again
The intent gate SHALL close as `stale` when the change's files differ in anything but carried edits: a word of the change's own, a fact of `change.yaml`, an edit carried in other words or other whitespace or only in part, or an edit that touches the change's own words.

#### Scenario: A word of the change's own beside a carried edit
- GIVEN a change that carries an archive's edit
- WHEN one more word of its own is added
- THEN its intent gate is closed as stale
- CHECK: `npx vitest run tests/carried-edits/gate.test.ts -t "a word of the change's own beside a carried edit closes the gate"`
- BASELINE: before this change every edit of an approved file closed the gate; the check keeps it so beside the new rule

#### Scenario: A fact of change.yaml
- GIVEN a change that carries an archive's edit
- WHEN its risk in `change.yaml` is changed too
- THEN its intent gate is closed as stale
- CHECK: `npx vitest run tests/carried-edits/gate.test.ts -t "a changed fact of change.yaml closes the gate beside a carried edit"`

#### Scenario: An edit that is not carried exactly
- GIVEN an archive's edit
- WHEN the change takes it over in other whitespace, or only in part
- THEN its intent gate is closed as stale
- CHECK: `npx vitest run tests/carried-edits/gate.test.ts -t "an edit carried in other whitespace or only in part closes the gate"`
- BASELINE: before this change every edit of an approved file closed the gate; the check keeps it so beside the new rule

#### Scenario: An edit next to the change's own words
- GIVEN an approved text whose own words stand directly beside the archive's edit
- WHEN the texts are merged
- THEN nothing is carried
- CHECK: `npx vitest run tests/carried-edits/merge.test.ts -t "an edit that touches the change's own words is not carried"`

### Criterion: The carried edits are named
Serves: The owner sees what was carried
`gate` and `status` SHALL name each carried edit with the archive it came from, `gate --json` SHALL list them, `approve` SHALL name them where it has nothing to ask, and the ledger line `ivk archive` writes for the change SHALL record each carried edit and its archive.

#### Scenario: status and gate
- GIVEN a change that carries an archive's edit
- WHEN `status` and `gate` are run, `gate` also with `--json`
- THEN each names the archive, the capability and the item, and status shows the words removed and added
- CHECK: `npx vitest run tests/carried-edits/shown.test.ts -t "status and gate name each carried edit and its archive"`

#### Scenario: approve
- GIVEN a change that carries an archive's edit
- WHEN the owner runs `approve` on it
- THEN nothing is asked or recorded, and the output names the carried edit and its archive
- CHECK: `npx vitest run tests/carried-edits/shown.test.ts -t "approve names the carried edits it does not ask about"`

#### Scenario: The archive line
- GIVEN a verified change that carries an archive's edit
- WHEN it is archived
- THEN its ledger line records the carried edit with the archive it came from, and a line without one has no such key
- CHECK: `npx vitest run tests/carried-edits/shown.test.ts -t "the archive line records the carried edits"`

## Constraint Checks

### Constraint: The tool decides, not the agent
- CHECK: `npx vitest run tests/carried-edits/gate.test.ts -t "an edit that no archive made is not carried, whatever the change says"`

### Constraint: Only the owner's own edits
- CHECK: `npx vitest run tests/carried-edits/gate.test.ts -t "an archive that is not on the default branch is not counted"`

### Constraint: The guard judges the same way
- CHECK: `npx vitest run tests/carried-edits/guard.test.ts -t "the guard lets a carried edit through and finds one only the pull request's own archive made"`
