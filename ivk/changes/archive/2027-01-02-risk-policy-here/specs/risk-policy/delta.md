# Spec delta: risk-policy

## ADDED Criteria

### Criterion: This repository's own policy is checked and documented
Serves: The check follows this repository's setting, The setting and its check reach the default branch together, What this repository hands to the policy
The check of this repository's policy SHALL pass exactly when its `ivk/config.yaml` gives
`policy` as the intent rule at `standard` and `high`, `person` at `low`, no request at any
class and the default acceptance rule at every class. `README.md` and `docs/` SHALL say
which classes this repository hands to the policy, that `high` is among them, and what
stays the owner's, and SHALL no longer say that the intent gate here waits for a person
at every class. The check and the setting SHALL reach `main` in one merge, on the pull
request the owner opens and pushes, so that the check passes on every commit of `main`.

#### Scenario: The setting
- GIVEN this repository's `ivk/config.yaml`
- WHEN its risk policy is read
- THEN the intent rule is `policy` at `standard` and `high` and `person` at `low`, no class requires a request, and every class keeps the default acceptance rule
- CHECK: `npx vitest run tests/self.test.ts -t "risk-policy-here: this repository hands the intent gate to the policy at standard and high"`

#### Scenario: Another setting fails it
- GIVEN a copy of this repository's config with `person` at `standard`, and one with `policy` at `low`
- WHEN the check of this repository's setting judges each
- THEN it fails both
- CHECK: `npx vitest run tests/self.test.ts -t "risk-policy-here: the check fails a setting the constraint does not state"`

#### Scenario: The documentation
- GIVEN `README.md` and the pages under `docs/`
- WHEN they describe this repository's own setting
- THEN they name `standard` and `high` as handed to the policy, say that `high` is handed over against the advice to switch it off last, name what stays the owner's, and none says the intent gate here waits for a person at every class
- CHECK: `npx vitest run tests/self.test.ts -t "risk-policy-here: the documentation says what this repository hands over"`

## ADDED Constraint Checks

### Constraint: The default is today
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"`
- BASELINE: without an intent rule everything is as before already; this change only moves the sentence about this repository's own setting to its own constraint

### Constraint: What stays a person's here
- CHECK: `npx vitest run tests/self.test.ts -t "risk-policy-here: what stays a person's here"`
- BASELINE: the hook, the guard and the steps that stay a person's already hold today; this change keeps them as the policy hands the intent gate over

## REMOVED Constraint Checks

### Constraint: Off here until agents have their own identity
The constraint is removed: "What this repository hands to the policy" restates this repository's setting.
