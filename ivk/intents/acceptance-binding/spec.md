# Spec: acceptance-binding

## Criteria

### Criterion: An acceptance holds its accepted state
Serves: An acceptance records the state it was made on
Every acceptance `openintend accept` records SHALL hold, under `reviews:` in
`change.yaml`, `state:`, the checked state of the files when it was recorded, and
`reviews/<nn>/files.txt` SHALL list the path and content hash of each of those files.

#### Scenario: The accepted state is recorded
- GIVEN a verified `high` change with an unchecked row
- WHEN an acceptance is recorded
- THEN its `state` is the checked state of the files and `reviews/01/files.txt` lists each file with its hash
- CHECK: `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance records the accepted state and the hash of each file"`

#### Scenario: A later acceptance keeps its own list
- GIVEN an accepted change whose files then change
- WHEN a second acceptance is recorded
- THEN it holds another state and its own list in `reviews/02/`
- CHECK: `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance of an earlier answer keeps its own list"`

### Criterion: Accept says whether the files are the verified ones
Serves: Accept says whether the files are the verified ones
Before it asks, `openintend accept` SHALL print a `Files:` line saying whether the files
are those the verify run it shows was made on, and the acceptance SHALL record the
answer as `files:` `verified`, `changed` or `unknown`, without refusing.

#### Scenario: The verified files
- GIVEN a verified change whose files have not changed
- WHEN the owner runs `openintend accept`
- THEN it prints `Files: the same as verify run 1 was made on` and records `files: verified`
- CHECK: `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files are those the verify run was made on and records it"`

#### Scenario: Files changed since the run
- GIVEN a verified change in which a file changed after the run
- WHEN the owner runs `openintend accept`
- THEN it prints that the files changed since the run, exits 0 and records `files: changed`
- CHECK: `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files changed since the verify run, does not refuse, and records it"`

#### Scenario: A run without a state
- GIVEN a verify run that recorded no state
- WHEN the owner runs `openintend accept`
- THEN it says whether they changed cannot be told and records `files: unknown`
- CHECK: `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says when the verify run recorded no state"`

### Criterion: Archive says whether the accepted files are published
Serves: Archive says whether the accepted files are the published ones
When `archive` publishes a change with an acceptance, its output SHALL add the line
`Acceptance <n>: the files are those it was made on` or one saying files changed after
it, and `--json` SHALL carry `acceptance: { n, state, changed, files }`.

#### Scenario: Unchanged
- GIVEN an accepted change whose files did not change
- WHEN `openintend archive` runs
- THEN its output says the files are those the acceptance was made on
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says the files are those the acceptance was made on"`

#### Scenario: Unchanged, as JSON
- GIVEN an accepted change whose files did not change
- WHEN `openintend archive --json` runs
- THEN `acceptance` is `{ n: 1, state: same, changed: 0, files: [] }`
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json says the files are those the acceptance was made on"`

#### Scenario: Changed
- GIVEN an accepted change in which files were added, changed and removed afterwards
- WHEN `openintend archive` runs
- THEN it archives the change and says how many files changed after the acceptance
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says files changed after the acceptance, and archives the change"`

#### Scenario: Changed, as JSON
- GIVEN the same change
- WHEN `openintend archive --json` runs
- THEN `acceptance.files` names each file as added, changed or removed
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json names the files changed after the acceptance"`

### Criterion: The fidelity report names the changed files
Serves: The changed files are named where that can be known
When files changed after the acceptance, `archive` SHALL write a section
`## Changed after acceptance` into the change's `fidelity.md` listing each changed file
as `added`, `changed` or `removed`; where the acceptance's list is missing or does not
match its state, it SHALL say that files changed and cannot be named.

#### Scenario: Named
- GIVEN an accepted change with an added, a changed and a removed file
- WHEN it is archived
- THEN the archived `fidelity.md` lists the three files with their change
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "the fidelity report names each file added, changed or removed after the acceptance"`

#### Scenario: Cannot be named
- GIVEN an accepted change whose `files.txt` is gone, and changed files
- WHEN it is archived
- THEN the report says files changed and cannot be named, never that nothing changed
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "where the files cannot be named the report says files changed and that they cannot be named"`

#### Scenario: A list that does not match
- GIVEN an acceptance whose `files.txt` does not hash to its state
- WHEN the change is archived after a file changed
- THEN no file is named
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "a list that does not match the accepted state cannot name the files"`

### Criterion: The ledger counts and shows the changed files
Serves: The ledger counts what changed after an acceptance
The archive line of a change with an acceptance SHALL hold `changed_after` and
`changed_files` in its `review`; `openintend ledger` SHALL show them as
`after acceptance <...>`, and `openintend verdict` SHALL show them in its summary.

#### Scenario: Counted
- GIVEN an accepted change with three files changed after the acceptance
- WHEN it is archived
- THEN the ledger line says `changed_after: true, changed_files: 3`, and `ledger` shows `after acceptance 3 changed`
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line counts the files changed after the acceptance and ledger shows it"`

#### Scenario: Nothing changed
- GIVEN an accepted change with no file changed
- WHEN it is archived
- THEN the line says `changed_after: false, changed_files: 0` and `ledger` shows `after acceptance unchanged`
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line of an unchanged acceptance says no file changed"`

#### Scenario: The verdict summary
- GIVEN that archived change
- WHEN the owner runs `openintend verdict`
- THEN the summary says `After the acceptance: 3 file(s) changed.`
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "verdict shows the count in its summary"`

### Criterion: Status shows the accepted files before the archive
Serves: Status shows it before the archive
For a change at `high` effective risk whose latest acceptance accepted, `status` SHALL
print the acceptance line, naming changed files, and `status --json` SHALL carry
`accepted_files`.

#### Scenario: Unchanged
- GIVEN an accepted change
- WHEN `openintend status` runs
- THEN it says the files are those the acceptance was made on, and `accepted_files.state` is `same`
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "status says the files now are the accepted ones"`

#### Scenario: Changed
- GIVEN an accepted change in which a file changed
- WHEN `openintend status` runs
- THEN it names the file, and `accepted_files.files` lists it
- CHECK: `npx vitest run tests/acceptance-binding/show.test.ts -t "status says files changed after the acceptance, and which"`

### Criterion: The README states what an acceptance covers
Serves: The README states what an acceptance covers
`README.md` SHALL document the accepted state, the `Files:` line, where a change after
an acceptance is shown, and a limit that says such a change is recorded and shown, not
refused.

#### Scenario: Accepted state and the Files line
- GIVEN this repository
- WHEN a person reads `README.md`
- THEN it documents the accepted state, `files.txt` and the `Files:` line
- CHECK: `npx vitest run tests/acceptance-binding/docs.test.ts -t "README documents the accepted state and what accept says about the verified files"`

#### Scenario: Where it is shown
- GIVEN this repository
- WHEN a person reads `README.md`
- THEN it names every place a change after an acceptance is shown
- CHECK: `npx vitest run tests/acceptance-binding/docs.test.ts -t "README says where a change after an acceptance is shown"`

#### Scenario: The limit
- GIVEN this repository
- WHEN a person reads the limits in `README.md`
- THEN the limit says a change after an acceptance is recorded and shown, not refused, and what the line does not say
- CHECK: `npx vitest run tests/acceptance-binding/docs.test.ts -t "README limit says a change after an acceptance is recorded and shown, not refused"`

## Constraint Checks

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/acceptance-binding/constraints.test.ts -t "files changed after an acceptance leave the accept gate open and ask nobody again"`

### Constraint: Accept and archive decide as before
- CHECK: `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change whose files changed after its acceptance is archived with exit 0 when its checks pass"`
- CHECK: `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files changed since the verify run, does not refuse, and records it"`
- CHECK: `npx vitest run tests/commands/accept.test.ts`
- CHECK: `npx vitest run tests/commands/gate.test.ts`

### Constraint: An unchanged project behaves as before
- CHECK: `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an unchanged project prints what it printed, apart from the line that says the files are the accepted ones"`

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an acceptance recorded before this change opens the gate and is shown as having no accepted state"`
- CHECK: `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a ledger line written before the count existed shows it as unknown, not as zero|ledger shows an unknown count as"`

### Constraint: The record holds no file content
- CHECK: `npx vitest run tests/acceptance-binding/record.test.ts -t "the record holds hashes and paths, never the content of a file"`

### Constraint: Changes that ask no acceptance are unaffected
- CHECK: `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change below high risk is archived exactly as before|a high change in which every row is checked asks no acceptance and is archived as before"`
- CHECK: `npx vitest run tests/archive/verified.test.ts`

### Constraint: Nobody is named
- CHECK: `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the new fields of the ledger hold counts and name nobody"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the runtime dependencies stay commander and yaml"`

## Assumptions

### Assumption: The acceptance compared is the one that opened the gate
"The latest acceptance that answered `accept` or `accept-with-gaps`" is, at `archive`,
the acceptance that opened the `accept` gate, at `high` effective risk only: the one the
ledger line's `review` already describes. `status` uses the latest acceptance when it
accepted, at `high` effective risk.

### Assumption: The list of files is committed with the acceptance
Naming the changed files needs the hash of each accepted file, so each acceptance keeps
that list in `reviews/<nn>/files.txt`, about 100 bytes per file of the project.
