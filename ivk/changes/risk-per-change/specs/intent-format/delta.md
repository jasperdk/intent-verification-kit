# Spec delta: intent-format

## MODIFIED Criteria

### Criterion: A capability is checked at its own risk
Serves: Canonical capabilities keep their validation risk
`validate` SHALL check a canonical capability at `low`, whatever risk is stored with it, and `--risk` SHALL override that.

#### Scenario: A canonical capability with two elements
- GIVEN a canonical capability with two elements, in a project whose default risk is `standard`
- WHEN the project is validated with no options
- THEN that capability has no errors, whether or not a risk is stored with it
- CHECK: `npx vitest run tests/risk-per-change.test.ts -t "a canonical capability is validated at low"`

#### Scenario: The risk option
- GIVEN a change or capability with a risk of its own
- WHEN it is validated with another risk given
- THEN the given risk is used, and one that is not a risk class exits `2`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "risk overrides|invalid --risk exits 2|risk comes from change.yaml"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`
