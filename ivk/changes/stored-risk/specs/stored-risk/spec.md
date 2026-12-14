# Spec: stored-risk

## Criteria

### Criterion: A risk statement sets the archived risk
Serves: An approved change can state a lower risk
On archive, a capability named in a risk statement SHALL be stored at the statement's `to`. Every other capability SHALL be stored as today.

#### Scenario: Lowered
- GIVEN a capability stored at `high` and an approved change with a statement from `high` to `standard`
- WHEN the change is verified and archived
- THEN the capability is stored at `standard`
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a statement lowers the stored risk"`

#### Scenario: Kept where the change would raise it
- GIVEN a capability stored at `standard` and a high-risk change on it with a statement from `standard` to `standard`
- WHEN the change is archived
- THEN the capability stays at `standard`, and a capability the change touches without a statement rises to `high`
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a statement keeps a risk the change would raise"`

#### Scenario: A statement that would raise
- GIVEN a statement whose `to` is above its `from`
- WHEN the project is validated
- THEN it reports an error on the change
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a statement may not raise"`

#### Scenario: A malformed statement
- GIVEN statements with a missing key, a class that is not one, an empty reason, or a capability named twice
- WHEN the project is validated
- THEN each is an error on the change, and no command throws
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "malformed statements are reported"`

#### Scenario: A statement another archive overtook
- GIVEN an open change whose statement names a capability another archive since raised, or one that no longer has a canonical intent
- WHEN the project is validated
- THEN each is a warning, and `validate` exits `0`
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a statement another archive overtook is a warning"`

#### Scenario: Archived without a canonical intent
- GIVEN a change whose statement names a capability with no canonical intent
- WHEN it is archived
- THEN the archive is refused and names the capability
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "archive refuses a statement for a capability that does not exist"`

### Criterion: A change of risk statements only
Serves: One approval can lower many
A change that holds only risk statements SHALL validate, be approved, verify the checks of the capabilities it names and be archived. It SHALL NOT be reported as empty.

#### Scenario: Three capabilities lowered at once
- GIVEN a change with no intent or spec files and statements for three capabilities
- WHEN it is validated, approved, verified and archived
- THEN each step succeeds, the checks of the three capabilities ran, and the three are stored at their stated risk
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a change of statements only is validated, verified and archived"`

#### Scenario: Asked as today
- GIVEN a change of statements only, one capability of which has an unchecked row
- WHEN its status is read after a passing verify run
- THEN an acceptance is asked, as it would be for any change at that effective risk
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a change of statements only asks for an acceptance only as today"`

### Criterion: The prompts show every move
Serves: The owner sees every move
`approve` and `approve --all` SHALL show each risk statement with its capability, its two classes and its reason, and each existing capability whose stored risk the change raises.

#### Scenario: A lowering and a rise
- GIVEN a high-risk change with a statement lowering one capability and a delta on a capability stored at `standard`
- WHEN the approval prompt and the `approve --all` prompt are built
- THEN both show the lowering with its reason and the rise to `high`
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "the prompts show every move of a stored risk"`

### Criterion: Agents are told to propose a statement
Serves: Agents propose it
`ivk instructions intent` and `ivk instructions delta` SHALL say to propose a risk statement when a high-risk change only rewords a capability stored lower.

#### Scenario: The instructions
- GIVEN the instructions for an intent and for a delta
- WHEN they are printed
- THEN each names the risk statement and when to propose one
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "the instructions propose a statement"`

## Constraint Checks

### Constraint: Only the owner's approval lowers a risk
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "editing a statement closes the intent gate"`
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "a stored risk lower than the approved statements give is a finding the label does not cover"`

### Constraint: The owner decides on the risk they saw
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a stored risk that moved after the approval closes the gate"`
- CHECK: `npx vitest run tests/guard/approved-archive.test.ts -t "an archive that moves a stored risk an open statement names closes its gate and passes"`

### Constraint: The change itself gets no easier
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "the change is held to the stored risk from before it"`

### Constraint: No new routine step
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "without statements the approval hash and the archive are as before"`
- BASELINE: a change without risk statements is approved and archived today exactly as this test expects

## Assumptions

### Assumption: The statement is a list in change.yaml
The intent says a risk statement is an entry in `change.yaml`. A list of `capability`, `from`, `to` and `reason` keeps each statement whole and in order, as the owner reads it.

### Assumption: A capability named in a statement is touched
"The change itself gets no easier" and "verified as usual" both need it: its checks run, and its stored risk as it is now, without this change's risk, counts towards the effective risk.
