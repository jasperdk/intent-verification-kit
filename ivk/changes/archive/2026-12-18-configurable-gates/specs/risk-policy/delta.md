# Spec delta: risk-policy

## ADDED Criteria

### Criterion: The person steps are documented
Serves: The person steps are listed
The README and the page on `config.yaml` SHALL list the intent approval and the acceptance with the key that hands each to the policy, and the steps that always stay a person's.

#### Scenario: The documentation lists the steps
- GIVEN `README.md` and `docs/`
- WHEN they are read
- THEN both person steps are named with `risk.<class>.intent` and `risk.<class>.acceptance`, and every step of "Some steps are always a person's" is named as not configurable
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the person steps are documented"`

### Criterion: The intent rule opens the gate per class
Serves: The intent approval is a setting per class, The default is today
`risk.<class>.intent` SHALL accept `person` and `policy`; at `policy` the `intent` gate of a valid change of that class SHALL be open without an approval, and `status`, `gate`, `loop` and `archive` SHALL agree. Any other value SHALL be a `validate` error. Without the key every result SHALL be as before.

#### Scenario: Policy at standard, person at high
- GIVEN a project with `risk.standard.intent: policy` and two valid changes, one `standard` and one `high`
- WHEN `gate <change> intent` runs for each
- THEN it exits `0` for the `standard` one and `1` for the `high` one, naming `ivk approve`
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"`

#### Scenario: No intent rule
- GIVEN a project without `risk.<class>.intent`
- WHEN `status`, `gate`, `loop` and `archive` run on an unapproved change
- THEN their output and exit codes are those of the same project before this change
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"`

#### Scenario: An unknown value
- GIVEN `risk.low.intent: maybe`
- WHEN `validate` runs
- THEN it reports an error on that line
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: an unknown intent rule"`

### Criterion: A lights-off change needs nobody
Serves: Lights off is possible, Checks never switch off
In a lights-off project, `new`, `verify`, `loop` and `archive` SHALL take a change at each class to the archive without an interactive terminal, and a failing check SHALL still refuse the archive.

#### Scenario: From new to archive at every class
- GIVEN a lights-off project and three changes, one at `low`, one at `standard` and one at `high` with an unchecked row
- WHEN `new`, `verify` and `archive` run for each without a terminal
- THEN all three are archived and no command asked a question
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: lights off from new to archive"`

#### Scenario: A failing check still refuses
- GIVEN a lights-off project and a change whose check fails, or whose red run is missing
- WHEN `archive` runs
- THEN it refuses as it does with a person's approval
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: checks still decide"`

### Criterion: A policy-opened gate is recorded as such
Serves: The record says a policy opened it, A policy is never a person
`verify` SHALL record each policy-opened gate in `change.yaml` with the step, the key, its value and the default branch's commit, outside `approvals:` and `reviews:`, and the archive's ledger line SHALL carry the same. No such record SHALL hold `human` or a name.

#### Scenario: The records
- GIVEN a lights-off change verified and archived
- WHEN `change.yaml` and the ledger line are read
- THEN both name the policy, the key, the value and the commit, `approvals:` and `reviews:` are empty, and neither holds `human` or a name
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the record names the policy"`

### Criterion: Only the default branch's policy opens a gate
Serves: The setting counts from the default branch
Gates SHALL read the intent and acceptance rules from the default branch's `config.yaml`, and the guard SHALL report a policy record the base branch's policy does not give.

#### Scenario: A pull request hands its own step over
- GIVEN a branch that sets `risk.standard.intent: policy` while the default branch has `person`
- WHEN `gate <change> intent` runs on the branch, and the guard judges a policy record written there
- THEN the gate stays closed and the guard reports the record
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"`

### Criterion: A new setting moves open changes
Serves: Open changes follow a new setting
After the default branch's rule moves, a policy-opened gate SHALL close under a stronger rule and a gate waiting for a person SHALL open under a weaker one; a person's approval SHALL stay valid.

#### Scenario: Stronger, then weaker
- GIVEN an open change whose gate the policy opened and one a person approved
- WHEN the default branch's rule goes to `person`, and later back to `policy`
- THEN the first gate closes and opens again, and the approved one stays open
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: open changes follow the setting"`

### Criterion: Policy-opened changes are shown
Serves: What passed without a person stays visible
`status` SHALL name open changes with a policy-opened gate; `ledger` SHALL mark and count archives with one and give their verdict figures apart from those a person opened, in a section shown only when there is such an archive.

#### Scenario: Status and ledger
- GIVEN one change archived through a policy and one through a person
- WHEN `status` and `ledger` run
- THEN the open change a policy opened is named by `status`, and `ledger` marks the first archive, counts it and gives its verdict figures in their own section
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: policy changes are shown"`

### Criterion: The agent still blocks and marks its calls
Serves: Nobody to hand to, still blocked, An intent without a person
`instructions loop` SHALL say a block stands under any policy; `status` SHALL show a blocked change as waiting for a person; `instructions intent` SHALL tell the agent, at `policy`, to quote the request and mark each element it adds as *My call*.

#### Scenario: Blocked in a lights-off project
- GIVEN a lights-off project and a change blocked with `ivk block`
- WHEN `status` and `loop` run
- THEN the change is shown blocked and waiting for a person, and `loop` exits as for a block today
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a block stands"`

#### Scenario: The instructions
- GIVEN `instructions loop` and `instructions intent`
- WHEN they are printed
- THEN the first says a block stands under any policy, and the second names quoting the request and *My call*
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: instructions without a person"`

### Criterion: Some steps never go to the policy
Serves: Some steps are always a person's, A weaker policy needs the owner, The intent approval is a setting per class
The intent rule SHALL be read at the governing class: the highest of the change's risk, `default_risk`, the stored risk of every capability it touches and any zone raise. A change that weakens the risk policy or `force_high`, holds a risk statement or a risk below `default_risk` SHALL keep its `intent` gate closed until `ivk approve`, whatever the intent rule (how `gate` sees the weakening is the design's); `override` and `verdict` SHALL need a terminal as today; the hook SHALL refuse an edit that weakens the risk policy.

#### Scenario: A change that lowers a risk
- GIVEN a lights-off project and a change with a risk statement
- WHEN `gate <change> intent` runs
- THEN it exits `1` and names `ivk approve`
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: risk statements stay a person's"`

#### Scenario: A lower declared class
- GIVEN `risk.standard.intent: policy`, `risk.high.intent: person`, and a change with `risk: standard` that touches a capability stored at `high`, or a path in `force_high`
- WHEN `gate <change> intent` runs, and the guard judges a policy record for it
- THEN the gate exits `1` naming `ivk approve`, and the guard reports the record
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the governing class decides"`

#### Scenario: The hook
- GIVEN an edit that sets `risk.high.intent: policy` in `ivk/config.yaml`
- WHEN the hook judges it
- THEN it refuses and names the rule
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the hook refuses a weaker policy"`
