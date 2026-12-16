# Spec delta: lasting-decisions

## ADDED Criteria

### Criterion: An unchecked scenario is bound to its own words
Serves: An unchecked scenario is bound to its own words, Narrowing ends no acceptance
What an acceptance was made on SHALL hold, for an unchecked scenario, the scenario's own
text and the statement of each criterion it is under, and not the other scenarios of
those criteria, where those criteria are not named by the change. The change's own files
and its named items SHALL end the acceptance as today. An acceptance recorded on the whole text of the criterion SHALL be
compared on that text, as today.
Validation lets no scenario go without a command, so no verified change has an unchecked
scenario today; the checks take the scenario's row as unchecked and compare what an
acceptance was made on with what it would be made on now, as the `accept` gate does.

#### Scenario: A sibling scenario is edited
- GIVEN an accepted change at `high` risk with one unchecked scenario under a canonical criterion the change does not name, which has another, checked scenario
- WHEN another archive edits the other scenario's text
- THEN nothing the acceptance was made on has changed, so it stands
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario is edited"`

#### Scenario: A sibling scenario the change names is edited
- GIVEN the same kind of accepted change, once with the other scenario in the change's own spec delta and once under a criterion the change modifies
- WHEN the other scenario's text is edited
- THEN the acceptance ends in both, and the reason names the own files or the named criterion
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling scenario the change names is edited"`

#### Scenario: The unchecked scenario or its criterion is edited
- GIVEN the same accepted change
- WHEN the unchecked scenario's text is edited, and in a second project the criterion's statement is edited
- THEN the acceptance ends in both, and the reason names the unchecked row
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "the unchecked scenario or its criterion is edited"`
- BASELINE: an edit of the unchecked row's own text, or a new unchecked row, ended the acceptance before this change; the check keeps it so under the narrower binding

#### Scenario: A sibling becomes unchecked
- GIVEN the same accepted change
- WHEN the other scenario loses its check
- THEN the acceptance ends, and the reason names the new unchecked row
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "a sibling becomes unchecked"`
- BASELINE: an edit of the unchecked row's own text, or a new unchecked row, ended the acceptance before this change; the check keeps it so under the narrower binding

#### Scenario: An acceptance recorded before the narrowing
- GIVEN an acceptance whose record binds the unchecked scenario to the whole criterion, as recorded before this change
- WHEN nothing changed, and in a second project another archive edits a sibling scenario
- THEN the acceptance stands in the first, and ends in the second as it does today
- CHECK: `npx vitest run tests/lasting-decisions/scenario-binding.test.ts -t "an acceptance recorded before the narrowing"`
- BASELINE: every acceptance recorded before this change binds the whole criterion and is compared on it; the check keeps that comparison
