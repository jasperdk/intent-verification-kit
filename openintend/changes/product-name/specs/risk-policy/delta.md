# Spec delta: risk-policy

## MODIFIED Criteria

### Criterion: The policy is read per class with today's rules as defaults
Serves: The required sections per class are a setting, When an acceptance is asked is a setting per class, A project without a risk map behaves as before
Intent Verification Kit SHALL read `risk:` in `openintend/config.yaml` as a map of the classes
`low`, `standard` and `high`, each with `sections` and `acceptance`. A class or a field
the map leaves out, and a value that cannot be used, SHALL keep today's rule:
`[Intent]` and `never` at `low`, `[Intent, Domain Context]` and `never` at `standard`,
all six sections and `when-unchecked` at `high`. Section names SHALL match
case-insensitively, a name equal to a built-in section SHALL be that section, and a
config that does not read SHALL give today's rules.

#### Scenario: No map
- GIVEN no `risk:` key, a `risk:` with no value, and a project config without the key
- WHEN the policy is read
- THEN it equals today's rules
- CHECK: `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"`

#### Scenario: A partial map
- GIVEN a map that sets `sections` at `high`, `acceptance` at `standard` and nothing at `low`
- WHEN the policy is read
- THEN those fields take the values given and every other field keeps today's rule
- CHECK: `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"`
- CHECK: `npx vitest run tests/risk-policy.test.ts -t "the project file"`

#### Scenario: Names
- GIVEN a `sections` list with built-in names in other cases and spacing, and one project name twice
- WHEN the policy is read
- THEN built-in names are spelled as the schema spells them and the project name is kept once
- CHECK: `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"`
