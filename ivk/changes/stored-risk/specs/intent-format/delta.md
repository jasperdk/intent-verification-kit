# Spec delta: intent-format

## MODIFIED Criteria

### Criterion: A capability is checked at its own risk
Serves: Canonical capabilities keep their validation risk, Stored risk never falls
`validate` SHALL check a canonical capability at its stored risk, else at the project default, and `--risk` SHALL override both. For an existing capability, archive SHALL store the higher of the risk it had and the change's, unless an approved risk statement names it.

#### Scenario: A low-risk capability in a standard-default project
- GIVEN a canonical capability with two elements and a stored risk of `low`
- WHEN the project is validated with no options
- THEN that capability has no errors
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: A capability without stored risk
- GIVEN a canonical capability with no stored risk
- WHEN the project is validated
- THEN it is checked at the project default
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default|default risk comes from config.yaml"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: Stored risk that is not a risk class
- GIVEN a stored risk of `severe`
- WHEN the project is validated
- THEN it exits `2` and names the file
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: The risk option
- GIVEN a change or capability with a risk of its own
- WHEN it is validated with another risk given
- THEN the given risk is used, and one that is not a risk class exits `2`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "risk overrides|invalid --risk exits 2|risk comes from change.yaml"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: A low-risk edit to a standard capability
- GIVEN a capability stored at `standard`, or with no stored risk in a project whose default is higher
- WHEN a change at `low` that replaces or alters it is archived
- THEN the risk stored for it has not fallen
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls|a replaced capability with no stored risk keeps at least the project default|storedRisk never falls"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A new capability keeps the change's risk
- GIVEN a project whose default is `standard`
- WHEN a change at `low` that adds a new capability is archived
- THEN the capability is stored at `low`
- CHECK: `npx vitest run tests/change/merged.test.ts -t "storedRisk never falls below the canonical risk"`
- BASELINE: a new capability has been stored at the change's risk since `governed-walkthrough`

#### Scenario: An approved statement lowers it
- GIVEN a capability stored at `high` and an approved change with a risk statement to `standard`
- WHEN the change is archived
- THEN the capability is stored at `standard`
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a statement lowers the stored risk"`
