# Spec delta: risk-policy

## MODIFIED Criteria

### Criterion: A policy-opened gate is recorded as such
Serves: The record says a policy opened it, A policy is never a person
`verify` SHALL record each policy-opened gate in `change.yaml` with the step, the key, its value and the default branch's commit, outside `approvals:` and `reviews:`, and the archive's ledger line SHALL carry the same. No such record SHALL hold `human` or a name. A step SHALL have at most one record: `validate` and the guard SHALL report a `policy:` list that names a step twice.

#### Scenario: The records
- GIVEN a lights-off change verified and archived
- WHEN `change.yaml` and the ledger line are read
- THEN both name the policy, the key, the value and the commit, `approvals:` and `reviews:` are empty, and neither holds `human` or a name
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"`

#### Scenario: A step recorded twice
- GIVEN a change whose `policy:` holds two records of the same step, once identical and once with another key
- WHEN `validate` runs, and the guard judges a pull request that adds the list
- THEN `validate` reports `policy-record-invalid` naming the repeated step, and the guard reports the record, with the owner's label too
- CHECK: `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a step has one policy record"`

### Criterion: Only the default branch's policy opens a gate
Serves: The setting counts from the default branch
Gates SHALL read the intent and acceptance rules and `default_risk` from the default branch's `config.yaml`, also for a change that declares no `risk`, and the guard SHALL report a policy record the base branch's policy does not give. The documentation's limits SHALL say that the gate reads the default branch as the checkout's git has it, and that the guard is the check that binds.

#### Scenario: A pull request hands its own step over
- GIVEN a branch that sets `risk.standard.intent: policy` while the default branch has `person`
- WHEN `gate <change> intent` runs on the branch, and the guard judges a policy record written there
- THEN the gate stays closed and the guard reports the record
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"`

#### Scenario: A branch's default risk
- GIVEN a default branch with `risk.standard.intent: policy` and `default_risk: standard`, and a standard change
- WHEN a branch raises `default_risk` to `high` in its own `config.yaml`, and another lowers it below the default branch's
- THEN the gate follows the default branch's `default_risk`: it stays open by policy on the first branch, and stays closed on the second
- CHECK: `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: default_risk counts from the default branch"`

#### Scenario: A change that declares no risk
- GIVEN a default branch whose policy is looser at `high` than at `standard`, and a change whose `change.yaml` declares no `risk`
- WHEN a branch raises `default_risk` to `high` in its own `config.yaml` and writes a policy record, and a branch with a zone path and a person's approval of that change does the same
- THEN the intent gate stays closed, the acceptance is still asked, the guard reports the record with the owner's label too, and the zone path is reported as uncovered
- CHECK: `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: an undeclared risk follows the default branch"`

#### Scenario: A capability without a stored risk
- GIVEN a default branch whose policy is looser at `high` than at `standard`, and a change that declares `risk: standard` and touches a canonical capability with no stored risk
- WHEN a branch raises `default_risk` to `high` in its own `config.yaml` and writes a policy record
- THEN the intent gate stays closed, the acceptance is still asked, and the guard reports the record
- CHECK: `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a capability's unstored risk follows the default branch"`

#### Scenario: A zone and a change the policy opened
- GIVEN a base branch with zones, `risk.standard.intent: policy` and `risk.high.intent: policy`, and an open change that declares no `risk`, opened by policy
- WHEN the guard judges a pull request that changes a zone path and the change's folder, with `default_risk` as on the base and raised to `high`
- THEN in both the zone path is reported as covered by no change at high risk
- CHECK: `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise lets no change the policy opened cover a zone"`

#### Scenario: The limit is documented
- GIVEN `README.md` and `docs/workflow.md`
- WHEN their limits are read
- THEN they say that `gate` reads the default branch as the checkout's git has it, that a stale or locally changed copy can open a gate the default branch does not, and that the guard is the check that binds
- CHECK: `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: the local default branch is a documented limit"`

### Criterion: A new setting moves open changes
Serves: Open changes follow a new setting
After the default branch's rule moves, a policy-opened gate SHALL close under a stronger rule and a gate waiting for a person SHALL open under a weaker one; a person's approval SHALL stay valid. While a change the policy opened is open, the guard SHALL find nothing in a pull request that makes the setting stronger, `default_risk` included, and SHALL turn a weaker one into a notice only with the owner's label. A `default_risk` raise to a class whose rules are looser for a step SHALL count as weaker.

#### Scenario: Stronger, then weaker
- GIVEN an open change whose gate the policy opened and one a person approved
- WHEN the default branch's rule goes to `person`, and later back to `policy`
- THEN the first gate closes and opens again, and the approved one stays open
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"`

#### Scenario: The owner's pull request moves the setting
- GIVEN a base branch with `risk.standard.intent: policy` and an open standard change the policy opened
- WHEN the guard judges a pull request that raises `default_risk` to `high`, one that sets `risk.standard.intent: person`, and one that lowers `default_risk` below the base's
- THEN the two stronger ones have no finding without the label, the change's gate closes once the raise is the base, and the weaker one fails without the label and passes with it
- CHECK: `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a stronger setting is no finding"`

#### Scenario: A raise to a looser class
- GIVEN a base branch whose policy is looser at `high` than at `standard`
- WHEN the guard judges a pull request that raises `default_risk` to `high`
- THEN it reports a weaker default without the label, and passes with it
- CHECK: `npx vitest run tests/policy-gate-gaps.test.ts -t "policy-gate-gaps: a raise to a looser class is a weaker default"`
