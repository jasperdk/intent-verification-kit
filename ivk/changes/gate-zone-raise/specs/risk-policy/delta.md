# Spec delta: risk-policy

## MODIFIED Criteria

### Criterion: Some steps never go to the policy
Serves: Some steps are always a person's, A weaker policy needs the owner, The intent approval is a setting per class
The intent rule SHALL be read at the governing class: the highest of the change's risk, `default_risk` and the stored risk of every capability it touches. A change that weakens the risk policy or `force_high`, holds a risk statement or a risk below `default_risk` SHALL keep its `intent` gate closed until `ivk approve`, whatever the intent rule (how `gate` sees the weakening is the design's); `override` and `verdict` SHALL need a terminal as today; the hook SHALL refuse an edit that weakens the risk policy. A zone raise SHALL be the guard's: it SHALL report a pull request that touches a `force_high` zone without a covering change of risk `high`, and where the policy opens the gate of a change whose own `risk` is below `high` in a project with zones, whatever its governing class, `gate` SHALL say that a zone path needs a change of risk `high`.

#### Scenario: A change that lowers a risk
- GIVEN a lights-off project and a change with a risk statement
- WHEN `gate <change> intent` runs
- THEN it exits `1` and names `ivk approve`
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"`

#### Scenario: A lower declared class
- GIVEN `risk.standard.intent: policy`, `risk.high.intent: person`, and a change with `risk: standard` that touches a capability stored at `high`
- WHEN `gate <change> intent` runs, and the guard judges a policy record for it
- THEN the gate exits `1` naming `ivk approve`, and the guard reports the record
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"`
- BASELINE: the stored-capability case has passed since configurable-gates; this change only takes the zone case out of this scenario

#### Scenario: A zone raise is the guard's
- GIVEN a zone `src/**` under `force_high`, and either `risk.standard.intent: policy` with a change of `risk: standard`, or a lights-off project with a change of `risk: standard` that touches a capability stored at `high`
- WHEN `gate <change> intent` runs, and the guard judges a pull request that adds a file under `src/` with only that change
- THEN in both cases the gate exits `0`, opened by the policy, and says that a zone path needs a change of risk `high`; the guard reports the file and its zone
- CHECK: `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: a zone raise is the guard's"`

#### Scenario: No zones, no zone line
- GIVEN `risk.standard.intent: policy` and no `force_high`, or, in a project with zones, a change of `risk: high` opened by the policy (lights off) or by a person's approval
- WHEN `gate <change> intent` runs
- THEN it exits `0` and says nothing about zones
- CHECK: `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: no zone line for a high change or without zones"`
- BASELINE: `gate` says nothing about zones today; this scenario keeps the new line to the cases it is for

#### Scenario: The hook
- GIVEN an edit that sets `risk.high.intent: policy` in `ivk/config.yaml`
- WHEN the hook judges it
- THEN it refuses and names the rule
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the hook refuses a weaker policy"`

### Criterion: Only the default branch's policy opens a gate
Serves: The setting counts from the default branch, The default is today
Gates SHALL read the intent and acceptance rules and `default_risk` from the default branch's `config.yaml`, also in a project without an intent rule and for a change that declares no `risk`, and the guard SHALL report a policy record the base branch's policy does not give. The documentation's limits SHALL say that the gate reads the default branch as the checkout's git has it, and that the guard is the check that binds.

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

#### Scenario: A branch's own acceptance rule
- GIVEN a project without an intent rule, a `high` change with an unchecked row, and a branch whose `config.yaml` sets `risk.high.acceptance: never` while the default branch keeps `when-unchecked`
- WHEN `gate <change> accept` runs on the branch
- THEN it answers from the default branch's rule: closed, `no acceptance`
- CHECK: `npx vitest run tests/gate-zone-raise.test.ts -t "gate-zone-raise: the acceptance rule comes from the default branch"`
- BASELINE: gates have read the acceptance rule from the default branch since configurable-gates; this change only says so in the intent
