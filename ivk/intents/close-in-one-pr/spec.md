# Spec: close-in-one-pr

## Criteria

### Criterion: The instructions say the closing pull request archives
Serves: The closing pull request holds the archive
`openintend instructions loop`, `README.md` and `CLAUDE.md` SHALL say that the closing
pull request of a `flow: 2` change ends with `openintend archive <change>`, SHALL name
the two exceptions (an acceptance is asked, the intent gate is closed), and SHALL say
that an implementer who leaves the archive out says which exception applies.

#### Scenario: The loop contract
- GIVEN a project
- WHEN an agent runs `openintend instructions loop`
- THEN it reads that the closing pull request ends with the archive, the exceptions, that the pull request names the one that applies, and how to undo an archive
- CHECK: `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions loop says the closing pull request ends with its archive"`

#### Scenario: README and CLAUDE.md
- GIVEN this repository
- WHEN a person reads `README.md` or `CLAUDE.md`
- THEN each says the closing pull request ends with its archive and names the exceptions and `--undo`
- CHECK: `npx vitest run tests/close-in-one-pr/docs.test.ts -t "README and CLAUDE.md say the closing pull request"`

### Criterion: An approval of a delta binds only its named items
Serves: An approval survives an unrelated archive
The intent gate of a change with a delta SHALL stay open when the canonical intent
changes but no named item of the delta does, whether the approval records its binding
or was recorded before bindings existed and its canonical base is in the git history.

#### Scenario: Another archive adds an unrelated constraint
- GIVEN an approved change whose delta modifies outcome O and adds outcome N
- WHEN the canonical intent gains a constraint B
- THEN `openintend gate <change> intent` exits 0
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"`

#### Scenario: Another archive made by the CLI, seen by the guard
- GIVEN two approved delta changes on one capability, one of them verified
- WHEN the verified one is archived with the CLI
- THEN the other's intent gate is open and the guard reports nothing
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive made by the CLI leaves the gate open"`

#### Scenario: A replaced section is no named item
- GIVEN an approved delta that replaces the Domain Context
- WHEN another archive rewrites the Domain Context
- THEN the gate stays open
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change to a section the delta replaces is an unrelated archive"`

#### Scenario: An approval recorded before bindings existed
- GIVEN an approval without a recorded binding, committed in git, and its canonical base committed
- WHEN an unrelated archive is committed
- THEN the gate is open, found from the history
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change survives an unrelated archive found in git history"`

#### Scenario: The approval records the binding
- GIVEN a change with a delta
- WHEN its intent is approved
- THEN the approval holds a hash for each named item, null for an added name
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval of a delta records the binding of its named items"`

### Criterion: A moved named item closes the gate and is named
Serves: A named item is still bound
When another archive alters or removes a named item, or adds an item under a name the
change adds, the intent gate SHALL close with the reason
`canonical changed: <capability>: <Kind> "<name>" altered|removed|added by another archive`,
and the guard SHALL report the closed gate: as a notice when the pull request's own
archive moved the item and no file of the change differs, and as a finding otherwise.

#### Scenario: Altered
- GIVEN an approved delta that modifies outcome O
- WHEN another archive rewords O
- THEN the gate closes naming `cap: Outcome "O" altered`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item altered by another archive closes the gate"`

#### Scenario: Removed
- GIVEN an approved delta that modifies outcome O
- WHEN another archive removes O
- THEN the gate closes naming `cap: Outcome "O" removed`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a named item removed by another archive closes the gate"`

#### Scenario: Added under the same name, matched case-insensitively
- GIVEN an approved delta that adds outcome N
- WHEN another archive adds an outcome named n
- THEN the gate closes naming `cap: Outcome "N" added`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an item added under a name the change adds closes the gate"`

#### Scenario: The guard reports it
- GIVEN a pull request in which a named item of an approved delta changes, once by the pull request's own archive and once by hand
- WHEN the guard compares it with its base
- THEN it reports the intent gate closed with the item in the reason, as a notice that passes for the archive and as a finding for the hand edit
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes|an edit of a canonical file outside the archive"`

#### Scenario: An old approval closes on a named item too
- GIVEN an approval without a recorded binding whose base is in git history
- WHEN a named item is altered
- THEN the gate closes and names it
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval recorded before this change still closes on a named item"`

### Criterion: An unmerged archive is taken back by one command
Serves: An unmerged archive can be taken back
`openintend archive <change> --undo` SHALL restore the change folder, the canonical
files and the ledger to what they were before the archive, when the archive's ledger
line is the last line and is not on the default branch, without a terminal.

#### Scenario: Committed on the branch
- GIVEN a branch that archived a change and committed it
- WHEN `archive --undo` runs
- THEN it exits 0 and the project is as before the archive, but for the run archive made
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`

#### Scenario: Not committed yet
- GIVEN an archive not yet committed
- WHEN `archive --undo` runs
- THEN the project is as before the archive
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an archive not yet committed can be taken back too"`

#### Scenario: The record archive keeps
- GIVEN a change archived over an existing canonical intent
- WHEN the archive folder is read
- THEN `before.yaml` holds the canonical files it replaced
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "archive keeps what it replaced in before.yaml"`

#### Scenario: Two archives, taken back in order
- GIVEN two archives on a branch
- WHEN the first is taken back while the second's line follows
- THEN it is refused; taking back the second then the first restores an empty ledger
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "only the last line of the ledger is taken back"`

#### Scenario: Nothing to take back, or wrong usage
- GIVEN an open change, or `--undo` with `--fresh`
- WHEN `archive --undo` runs
- THEN it exits 1 saying the change is not archived, or 2
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an open change is not archived|--undo with --fresh is wrong usage"`

### Criterion: A merged archive is refused
Serves: A merged archive is never taken back
When the change's archive line is in the default branch's ledger, or the default
branch cannot be read, `archive --undo` SHALL exit 1, say why and write nothing.

#### Scenario: The archive is on the default branch
- GIVEN an archive pushed to origin/main and fetched
- WHEN `archive --undo` runs
- THEN it exits 1 naming origin/main and that a merged archive is never taken back, and nothing changes
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back"`

#### Scenario: No default branch
- GIVEN a repository whose origin/HEAD is not set, or a project outside git
- WHEN `archive --undo` runs
- THEN it exits 1 saying the default branch cannot be read, and nothing changes
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "without a readable default branch nothing is taken back|outside git nothing is taken back"`

### Criterion: A branch that archived follows main with the CLI alone
Serves: A branch that archived can follow main
After `archive --undo`, a branch SHALL merge the default branch without a conflict,
verify and archive again, and the guard SHALL accept the result.

#### Scenario: Main archived an unrelated change meanwhile
- GIVEN a branch that archived c1 while main archived the unrelated c2 on the same capability
- WHEN the branch runs undo, merges origin/main, verifies and archives c1
- THEN the canonical intent holds both, the ledger is c2 then c1, the intent gate held, and `openintend guard origin/main` exits 0
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a branch that archived follows main with the CLI alone"`

### Criterion: The intent instructions keep outcomes checkable before the merge
Serves: An intent holds only what can be checked before the merge
`openintend instructions intent` and `openintend instructions elicit` SHALL say that an
outcome must be checkable in the closing pull request and that what only shows once
merged or in use belongs to the verdict or to a later change.

#### Scenario: Both instructions
- GIVEN a project
- WHEN an agent runs `instructions intent` and `instructions elicit`
- THEN both say it
- CHECK: `npx vitest run tests/close-in-one-pr/docs.test.ts -t "instructions intent and elicit say an outcome must be checkable"`

## Constraint Checks

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "an unmerged archive is taken back to exactly what was there before"`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"`

### Constraint: Recorded approvals keep their state
- CHECK: `npx vitest run tests/close-in-one-pr/self.test.ts`
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an approval current by its base is current|stays closed when its base is in no history"`
- CHECK: `npx vitest run tests/self.test.ts`

### Constraint: Records on the default branch only grow
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "a merged archive is never taken back|a canonical file that is as it is on the default branch"`

### Constraint: The rules for the agent stay
- CHECK: `npx vitest run tests/close-in-one-pr/undo.test.ts -t "the rules for the agent stay"`

### Constraint: A new capability is bound as today
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "a change with a complete intent is bound to the whole canonical intent as today"`
- CHECK: `npx vitest run tests/change/gates.test.ts -t "intent: canonical changed after editing the canonical intent"`

## Assumptions

### Assumption: A replaced section binds nothing
The Domain Context defines a named item as an outcome or a constraint, so a `REPLACED`
section of a delta is not bound; an archive that only changes that section is unrelated.

### Assumption: The default branch is the local origin/HEAD, not fetched
`--undo` reads the local `origin/HEAD` ref and fetches nothing, so it never touches the
network. The README tells the user to fetch first; a stale ref can only let undo pass where a
fresh one would refuse, and the guard still reports a removed ledger line against the base.

### Assumption: Only the last ledger line is taken back
"The ledger as it was before its archive" holds exactly only when no line follows; taking
back only the last line also keeps a hash chain between earlier lines intact.

### Assumption: The verify run archive made stays with the change
A run `archive` recorded is a real run of the checks, so undo keeps it and removes only
`published:`; the canonical files and the ledger are restored exactly.

### Assumption: An old approval's base is found in git history
An approval recorded before bindings existed carries only `base`, a sha256 of the canonical
intents. The commit whose canonical intents hash to it holds the text the owner read, so the
binding is computed from it; without that history the gate closes as before.
