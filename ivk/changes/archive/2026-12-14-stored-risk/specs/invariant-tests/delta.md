# Spec delta: invariant-tests

## MODIFIED Criteria

### Criterion: The ledger only grows and stored risk never falls
Serves: Nothing unverified is published
Across generated sequences that open and archive more than one change on the same
capability, the ledger text after each step SHALL start with the ledger text before
it, SHALL gain exactly one line per successful archive and none otherwise, and each
capability's stored risk SHALL never be lower than it was unless the archived change
held an approved risk statement for it, which sets it to the stated risk.

#### Scenario: Two changes on one capability at generated risks
- GIVEN a capability archived at a generated risk and a second change on it at another generated risk
- WHEN the second change is archived
- THEN the ledger has gained exactly one line after the first, and the stored risk is the higher of the two
- CHECK: `npx vitest run tests/invariants/ledger-risk.test.ts`

#### Scenario: Steps that are not an archive
- GIVEN any generated step other than a successful archive
- WHEN the ledger is read after it
- THEN it is unchanged
- CHECK: `npx vitest run tests/invariants/ledger-risk.test.ts`

#### Scenario: A second change with a generated risk statement
- GIVEN a capability archived at a generated risk and a second change on it with an approved statement to a generated lower or equal risk
- WHEN the second change is archived
- THEN the stored risk is the stated one, and without the statement it would have been the higher of the two
- CHECK: `npx vitest run tests/invariants/ledger-risk.test.ts`

## MODIFIED Constraint Checks

### Constraint: Tests only
- CHECK: `npx vitest run tests/invariant-tests-scope.test.ts -t "nothing outside the tests uses the invariant tests"`
- BASELINE: nothing under src/, bin/ or scripts/ has used the invariant tests since generated-invariant-tests wrote them
