# Spec delta: stored-risk

## ADDED Criteria

### Criterion: The change's own risk decides
Serves: A change is held to its own risk, The zones decide as before, Older intents mean no stored risk
The sections `validate` requires of a change's intent, whether an acceptance is asked and the risk `status` and `approve` show SHALL follow from the risk in the change's `change.yaml` alone. The guard's zone findings SHALL be as before.

#### Scenario: A low change on a capability that was high
- GIVEN a capability whose earlier changes were `high` and an open change at `low` with a delta on it
- WHEN the change is validated and its status is read
- THEN it is held to what `low` asks, no acceptance is asked, and no higher risk is shown
- CHECK: `npx vitest run tests/risk-per-change.test.ts -t "a change is held to its own risk, whatever the capability was"`

#### Scenario: A zone still needs a high change
- GIVEN a pull request that changes a file in a zone, worked on by a change at `standard`
- WHEN the guard judges it
- THEN the zone finding is reported as before
- CHECK: `npx vitest run tests/risk-per-change.test.ts -t "a zone path still needs a high change"`

### Criterion: Archive records the risk in the ledger only
Serves: Archive stores no risk
Archive SHALL write the change's risk on its ledger line and SHALL NOT write or alter a risk stored with a capability.

#### Scenario: A high change on a capability
- GIVEN a verified change at `high` that alters one capability and adds another
- WHEN it is archived
- THEN its ledger line says `high`, and neither capability has a risk written for it
- CHECK: `npx vitest run tests/risk-per-change.test.ts -t "archive writes the risk to the ledger and not to the capability"`

### Criterion: Earlier records are tolerated
Serves: What was stored is read and ignored
A risk stored with a capability and a risk statement in a `change.yaml` SHALL be read without error and SHALL change no decision. `validate` SHALL warn about a risk statement in a change that has no approval.

#### Scenario: A project written before this change
- GIVEN a capability with a stored risk of `high` and an archived change that held a risk statement
- WHEN the project is validated and the ledger is checked
- THEN neither reports an error for them
- CHECK: `npx vitest run tests/risk-per-change.test.ts -t "a stored risk and an archived risk statement are read and ignored"`

#### Scenario: A statement in a draft
- GIVEN a change without an approval that holds a risk statement
- WHEN the project is validated
- THEN one warning says the statement has no effect, and the exit code is unchanged
- CHECK: `npx vitest run tests/risk-per-change.test.ts -t "a risk statement in a draft is a warning"`

## REMOVED Criteria

### Criterion: A risk statement sets the archived risk
Its outcome is removed: no risk is stored.

### Criterion: A change of risk statements only
Its outcome is removed: no risk is stored.

### Criterion: The prompts show every move
Its outcome is removed: no stored risk moves.

### Criterion: Agents are told to propose a statement
Its outcome is removed: there is nothing to propose.

## MODIFIED Constraint Checks

### Constraint: No new routine step
- CHECK: `npx vitest run tests/risk-per-change.test.ts -t "an approval recorded before this change still holds"`

## REMOVED Constraint Checks

### Constraint: Only the owner's approval lowers a risk
The constraint is removed.

### Constraint: The owner decides on the risk they saw
The constraint is removed.

### Constraint: The change itself gets no easier
The constraint is removed.

## REMOVED Assumptions

### Assumption: The statement is a list in change.yaml
Risk statements decide nothing any more.

### Assumption: A capability named in a statement is touched
Risk statements decide nothing any more.

## ADDED Assumptions

### Assumption: An approved change keeps its hash
The intent says recorded approvals stay valid. A risk statement in an approved open change still counts towards the approval hash, so that approval holds, and it decides nothing else.
