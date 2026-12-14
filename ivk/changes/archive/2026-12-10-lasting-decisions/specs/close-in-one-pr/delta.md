# Spec delta: close-in-one-pr

## MODIFIED Criteria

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
