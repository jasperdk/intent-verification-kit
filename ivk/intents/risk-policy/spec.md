# Spec: risk-policy

## Criteria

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

### Criterion: validate requires the sections the policy lists
Serves: The required sections per class are a setting, A project without a risk map behaves as before
`openintend validate` SHALL report a section listed at an intent's class that is
missing as `missing-element` and one that is empty as `empty-element`, instead of
today's list for that class. The outcome rule SHALL hold as today whatever the list
names, and without a `risk:` map every intent SHALL get exactly today's issues.

#### Scenario: Without a map the issues are today's
- GIVEN intents of each shape at each class
- WHEN they are validated under the default policy and without one
- THEN the issues are the same
- CHECK: `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"`

#### Scenario: A listed section
- GIVEN a policy that lists `Security` at `high` and a `high` change whose intent lacks it, then has it empty, then filled
- WHEN `validate` runs
- THEN it reports `missing-element`, then `empty-element`, then nothing, and exits `1`, `1`, `0`
- CHECK: `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"`

#### Scenario: A shorter list and the outcome rule
- GIVEN a policy that does not name `standard`, and one that lists only `Intent` at `high`
- WHEN a `standard` intent without `Security` and a `high` intent with only `## Intent` are validated
- THEN the first has no issue and the second only `no-outcome`
- CHECK: `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"`

### Criterion: A project section is read, required, written and shown like the others
Serves: A project can add its own section
A section the policy names that is not built-in SHALL be read from an intent as a
section with no items (no `unknown-heading`), required at the classes that list it,
replaceable by a delta's `REPLACED`, written by `new` as an empty heading after
Ethical Considerations for a change at a class that requires it, shown by `show` with
its text and in the summaries `approve` prints. The guided dialogue SHALL NOT ask about
it, and SHALL name it as still empty.

#### Scenario: Read and required
- GIVEN a policy that adds `Privacy` at `standard`
- WHEN an intent with `## Privacy` is parsed and validated, with and without the policy
- THEN it is a section and valid under the policy, an unknown heading without it, and listed among the required elements at `standard` only
- CHECK: `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"`

#### Scenario: A delta
- GIVEN a canonical intent with `## Security` and a change whose delta replaces it
- WHEN `validate` runs with and without the section in the policy
- THEN the delta is valid with it and an error without it
- CHECK: `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"`

#### Scenario: new
- GIVEN a policy that requires `Security` at `standard`
- WHEN `new` starts a `standard` change and a `low` change, and the guided dialogue is answered
- THEN the `standard` intent has `## Security` after Ethical Considerations, the `low` one does not, and the dialogue names Security as still empty
- CHECK: `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"`
- CHECK: `npx vitest run tests/project-sections.test.ts -t "new, guided"`

#### Scenario: show and approve
- GIVEN a change whose intent has a filled `## Security`, under the policy and without it
- WHEN `show` runs, as text and JSON, on the change and on a canonical capability, and the approval summaries are built
- THEN the section and its text are shown under the policy and nothing changes without it
- CHECK: `npx vitest run tests/project-sections.test.ts -t "show: a project section"`
- CHECK: `npx vitest run tests/project-sections.test.ts -t "approve summary"`

### Criterion: The acceptance rule decides when a person is asked
Serves: When an acceptance is asked is a setting per class, No new step for a person unless the project asks for one, A project without a risk map behaves as before
`status`, `gate`, `accept` and `archive` SHALL follow `risk.<class>.acceptance` of the
effective risk: at `always` an acceptance is asked even when every row is checked; at
`never` it is not asked even when a row is unchecked, and `accept` refuses; at
`when-unchecked` it is asked when a row is unchecked or the last acceptance answered
`fix`. `approve` SHALL say which of the three applies. An archive's ledger line SHALL
carry the acceptance only where the rule may ask for one.

#### Scenario: always
- GIVEN a verified `standard` change, every row checked, under `acceptance: always`
- WHEN its gates, status and archive are read before and after an acceptance
- THEN the accept gate is closed and status names `openintend accept` until the acceptance, after which it archives with the acceptance on the ledger line
- CHECK: `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"`

#### Scenario: never
- GIVEN a verified `high` change with an unchecked row under `acceptance: never`
- WHEN its gates, the accept blocker, status and archive are read
- THEN nobody is asked, `accept` is refused and the change archives with `review: null`
- CHECK: `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"`

#### Scenario: when-unchecked at another class
- GIVEN verified `standard` changes, one with an unchecked row and one without, under `when-unchecked`
- WHEN their accept gates are read
- THEN the first asks and the second does not
- CHECK: `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"`

#### Scenario: No map
- GIVEN verified changes at `standard` and `high` without a policy
- WHEN their accept gates are read
- THEN they are today's
- CHECK: `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"`

#### Scenario: What approve says
- GIVEN changes at `standard` and `high` under each rule
- WHEN `approve` builds its sentence about what is asked next
- THEN it matches the rule
- CHECK: `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"`

### Criterion: validate reports a policy it cannot use
Serves: The policy is checked, The three classes stay
`openintend validate` SHALL report, as the error `risk-policy-invalid` on the line of
the value in `openintend/config.yaml`, a `risk:` that is not a map, a class that is not
`low`, `standard` or `high`, an unknown field, an `acceptance` that is not one of the
three rules, and `sections` that is not a list of names or holds an entry that is not
one. `risk` SHALL be a known config key, so its contents are not `config-unknown-key`.

#### Scenario: Each bad value with its line
- GIVEN a config with a fourth class, an unknown rule, a string `sections`, an unknown field, entries that are not names and a class that is not a map
- WHEN the policy's issues are listed
- THEN each is a `risk-policy-invalid` error on its line, and the default is used for it
- CHECK: `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"`
- CHECK: `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"`

#### Scenario: Through validate
- GIVEN a project whose config has a fourth class and an unknown rule
- WHEN `validate` runs
- THEN it prints both errors with their lines, no unknown-key warning, and exits `1`; a good policy exits `0`
- CHECK: `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"`

### Criterion: A weaker policy is a finding only the owner's label waives
Serves: A weaker policy needs the owner, Never an agent-settable bypass
The guard SHALL report one finding when the policy in effect on the head is weaker than
on the base: a class that no longer requires a section it required, or an acceptance
rule lower than before, including by removing `risk:` or giving a value that cannot be
used. The finding SHALL name each class and field. A stronger policy, or a rewrite with
the same effect, SHALL NOT be a finding. Only the label `owner-step` SHALL turn it into
a notice.

#### Scenario: Weaker
- GIVEN a pull request that drops a section and lowers a rule, and one that removes a stronger map
- WHEN the guard compares base and head
- THEN each has one finding naming every weakened class and field
- CHECK: `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"`
- CHECK: `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"`
- CHECK: `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"`

#### Scenario: Not weaker
- GIVEN a pull request that adds a policy, one that rewrites it with the same effect, and one without a map on either side
- WHEN the guard compares base and head
- THEN none has a finding
- CHECK: `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"`

#### Scenario: The owner's label
- GIVEN a pull request that weakens the policy, with the owner's label
- WHEN the guard compares base and head
- THEN the finding is a notice and there is no violation
- CHECK: `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"`

### Criterion: Approved and canonical intents stay valid under a stricter policy
Serves: Existing records stay valid
A section the policy requires beyond today's rules SHALL be a warning, not an error, in
an intent whose change's `intent` gate is open and in a canonical intent; a section
today's rules require SHALL keep its level.

#### Scenario: Settled intents
- GIVEN a policy that adds `Security` at `high`, a canonical intent and a change intent without it
- WHEN `validate` runs before and after the change's intent is approved, and with a canonical intent that also lacks Out of Scope
- THEN the canonical intent and the approved one get a warning, the unapproved one an error, and the missing Out of Scope stays an error
- CHECK: `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"`

### Criterion: The documentation describes the policy
Serves: The README documents the policy
The documentation SHALL describe the `risk:` map with its fields, defaults and an
example, project sections, the `risk-policy-invalid` error, the guard finding and the
advice to raise the bar only where a mistake is costly; the README SHALL link to it.

#### Scenario: The pages
- GIVEN the README and the pages under `docs/`
- WHEN they are read
- THEN each names its part of the policy
- CHECK: `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"`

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

### Criterion: The request key limits every opener but a person
Serves: The policy can require an owner's request, A person needs no request
At `risk.<class>.request: required`, `gate`, `status`, `loop` and `archive` SHALL let an opener of the `intent` gate other than a person open it only for a change that names a request in `change.yaml`, SHALL leave a change that names none, or that holds a step that stays a person's, waiting for `ivk approve`, and SHALL open the gate on a person's approval either way; `validate` SHALL report a value other than `required`, a `request:` that is no issue number, and the key where `owners` names nobody, as errors.

#### Scenario: A change with a request
- GIVEN a project with owners, `risk.standard.intent: policy` and `risk.standard.request: required`, and a valid `standard` change whose `change.yaml` names `request: 12`
- WHEN `ivk gate <change> intent` runs
- THEN it exits 0 and says that the guard checks who marked the request
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change with a request opens by the policy"`

#### Scenario: A change without a request
- GIVEN the same project and a valid `standard` change with no `request:`
- WHEN `ivk gate <change> intent` runs, and then a person approves it
- THEN the gate first exits 1 and names `ivk approve`, and opens after the approval
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a change without a request waits for a person"`

#### Scenario: A step that stays a person's
- GIVEN the same project and a `standard` change with `request: 12` that also holds a risk statement
- WHEN `ivk gate <change> intent` runs
- THEN it exits 1 and names `ivk approve`
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a person's step still waits with a request"`

#### Scenario: A request key that cannot work
- GIVEN a project with `risk.standard.request: always`, `risk.low.request: required` and no `owners`, and a change with `request: twelve`
- WHEN `ivk validate` runs
- THEN it exits 1 and reports all three, each with its line
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: validate reports a request key that cannot work"`

### Criterion: The guard counts a request by its kind, its label and its history
Serves: A request is an issue an owner marked, gate holds the form, the guard holds who
For every pull request that adds or changes a file in the folder of a change whose class requires a request, and the one that queues or archives it, the guard SHALL judge the request named on the pull request's head and SHALL report a finding, naming what is missing and `ivk approve`, unless GitHub says it is an issue of the base repository, its title starts with the change's id and a colon, its latest labelling with the label then named `ivk-request` was by a named owner on the base branch and the label is still on, no label was renamed to or from that name since, nobody outside the owners changed its title or text since that labelling, and its current state is not closed as not planned; it SHALL not ask about pull requests that touch no file of such a change.

#### Scenario: An issue an owner marked
- GIVEN an issue an agent filed whose title starts with the change's id and a colon, to which a named owner then added the label `ivk-request`
- WHEN the guard judges a pull request that changes the change's spec
- THEN it reports no finding for the request
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an issue an owner marked counts"`

#### Scenario: An item that is not an issue of the base repository
- GIVEN, in turn, a request number that is a pull request an owner opened and labelled, and one GitHub answers only by redirecting to another repository
- WHEN the guard judges a pull request that changes the change's spec
- THEN each time it fails with a finding that says the item is no issue of the base repository
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an item that is no issue of the base repository is no request"`

#### Scenario: A request that does not count
- GIVEN, in turn, an issue labelled by a login outside the owners, one whose label an owner added and then removed, one whose title or text another login changed after the label, and one closed as not planned
- WHEN the guard judges a pull request that queues the change
- THEN each time it fails with a finding that names what is missing
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request that does not count is a finding"`

#### Scenario: A title that does not name the change
- GIVEN, in turn, an owner's marked request whose title starts with another change's id, one whose title starts with an id of which the change's id is only a part, and one that names the change's id only in its text
- WHEN the guard judges a pull request that changes the change's spec
- THEN each time it fails with a finding that says the title does not name the change
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only a title that starts with the id names the change"`

#### Scenario: A label that is not the owner's latest
- GIVEN, in turn, a request an owner labelled that another login then unlabelled and labelled again, one whose label was named otherwise when an owner added it and was renamed to `ivk-request` later, and one whose `ivk-request` label was renamed to another name after an owner added it
- WHEN the guard judges a pull request that changes the change's spec
- THEN each time it fails with a finding that says the owner's labelling does not stand
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: only the owner's latest labelling under that name counts"`

#### Scenario: Closed as not planned, then reopened
- GIVEN an owner's marked request that was closed as not planned and is open again
- WHEN the guard judges a pull request that changes the change's spec
- THEN it reports no finding for the request
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a reopened request counts by its current state"`

#### Scenario: A swapped request and a pull request beside the change
- GIVEN a change whose request counts on the base branch
- WHEN one pull request changes its `request:` to an issue that does not count, and another changes only code outside the change's folder
- THEN the guard fails the first, judging the request on its head, and asks nothing about a request for the second
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the guard judges the head's request on the change's pull requests only"`

### Criterion: A request serves one change
Serves: One request, one change
`gate` and the guard SHALL refuse a change whose request another change, open or archived, on the base branch or the pull request's branch, already names, and `validate` SHALL report two changes that name one request as an error.

#### Scenario: A request named twice
- GIVEN an archived change that named `request: 12`
- WHEN a second change names `request: 12`, and `ivk gate` runs, a pull request adds it, and `validate` runs on a project that holds both
- THEN `gate` exits 1 naming the first change, the guard fails naming it, and `validate` exits 1
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: a request named twice"`

#### Scenario: A new change under an archived change's id
- GIVEN an archived change `c1` that named `request: 12`, and a new change written under the same id `c1` that names `request: 12` again
- WHEN `ivk gate` runs, a pull request adds it, and `validate` runs
- THEN the archived change counts as another change: `gate` exits 1, the guard fails naming the archive, and `validate` exits 1
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an archived change of the same id holds its request"`

### Criterion: An owner's later edit is a notice
Serves: A later edit of the request
The guard SHALL report an owner's edit of a request made after the label was last added, by GitHub's times, as a notice, and SHALL count the request as before.

#### Scenario: The owner edits the request
- GIVEN an owner's marked request whose text the owner edited after adding the label
- WHEN the guard judges a pull request that changes the change's spec
- THEN it passes and reports the edit as a notice
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: an owner's later edit is a notice"`

### Criterion: The instructions ask to quote the request
Serves: The intent quotes its request
Where the change's class requires a request, `ivk instructions` for the intent SHALL tell the agent to quote the request and mark each element it added as *My call*.

#### Scenario: The intent instructions
- GIVEN a project whose `standard` class requires a request
- WHEN the intent instructions are printed for a `standard` change
- THEN they say to quote the request and to mark added elements as *My call*
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the instructions ask to quote the request"`

### Criterion: The record names the request
Serves: The record names the request
A gate opened where a request is required SHALL be recorded under `policy:` with the request beside the key, the value and the commit, and the archive's ledger line, `status` and `ledger` SHALL name the request, and no record SHALL say a person or an owner asked.

#### Scenario: From gate to ledger
- GIVEN a change opened by the policy with `request: 12` where a request is required
- WHEN it is verified and archived
- THEN its policy record, its ledger line and the output of `status` and `ledger` name request 12, and no record names a person
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the record names the request"`

### Criterion: Dropping the request is a weaker policy
Serves: Dropping the request is a weaker policy
The guard SHALL report taking `request: required` off a class, or removing it with the `risk:` map, as a weaker policy unless the owner's label covers it, SHALL not report adding it, and the hook SHALL refuse an edit of `ivk/config.yaml` that takes it off; after it is added, a policy-opened gate of an open change of that class with no request SHALL wait for a person.

#### Scenario: Adding and dropping
- GIVEN a project at `risk.standard.intent: policy` with an open `standard` change that names no request
- WHEN a pull request adds `risk.standard.request: required`, and another takes it off again
- THEN the first is no finding and the change's gate waits for a person once it is merged, and the second is a finding without the owner's label
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: dropping the request is a weaker policy"`

#### Scenario: The hook refuses dropping it
- GIVEN a project whose `standard` class requires a request
- WHEN an agent's edit of `ivk/config.yaml` takes the key off
- THEN the hook refuses it, naming the weaker policy
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: the hook refuses dropping the request"`

### Criterion: The documentation describes the request key
Serves: The documentation says what a request proves
`README.md` and `docs/` SHALL describe the request key, what makes a request count, the findings, and the limits: that a request binds the change's name and not its intent, that an edit after the guard's last run is seen by the next pull request on the change, and what a project whose owner and agents share one account gets.

#### Scenario: The pages
- GIVEN `README.md` and the pages under `docs/`
- WHEN they are read
- THEN they name the key, the request's conditions, the findings and the three limits
- CHECK: `npx vitest run tests/docs.test.ts -t "risk-policy-origin: the request key is documented"`

### Criterion: A new change takes the class of the default branch
Serves: The setting counts from the default branch
`ivk new` without `--risk` SHALL write the change's class from `default_risk` on the default branch, as the checkout's git has it, and from the checkout's own `default_risk` only where there is no default branch; it SHALL still write the class as `risk:` in `change.yaml`, a class given with `--risk` SHALL be written as typed, and the command's page SHALL say which `default_risk` is meant.

#### Scenario: A checkout with another default
- GIVEN a default branch with `default_risk: standard`, and a checkout whose own config raises it to `high`, or lowers it to `low`, edited or committed
- WHEN `new <id>` runs there without `--risk`, also in a project that is a folder of its repository
- THEN the change is created with the class of the default branch
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: new writes the class of the default branch"`

#### Scenario: The owner still sees the class
- GIVEN a default branch with `default_risk: high` and a checkout that says `standard`
- WHEN `new <id>` runs without `--risk`
- THEN `change.yaml` declares `risk: "high"`, so the class is in the file the owner approves
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the class is still written into change.yaml"`

#### Scenario: A class given by hand
- GIVEN a default branch and a checkout that name different defaults
- WHEN `new <id> --risk <class>` runs for each class
- THEN the change is created with the class typed
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: --risk is written as typed"`
- BASELINE: `--risk` already decides the class; the check keeps the default branch's value from replacing a class a person typed

#### Scenario: No default branch
- GIVEN a project outside git, and a repository without a remote, each with its own `default_risk`
- WHEN `new <id>` runs without `--risk`
- THEN the change is created with the checkout's `default_risk`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: without a default branch the checkout decides"`
- BASELINE: without a default branch the checkout's config is already what `new` reads; the check keeps that fallback

#### Scenario: A copy of the default branch that is behind
- GIVEN a remote whose default branch raised `default_risk` to `high` after the checkout last fetched, and a checkout that says `low`
- WHEN `new <id>` runs without `--risk` before a fetch, and again after one
- THEN the first change has the class the checkout's copy of the default branch names, and the second has `high`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the default branch is read as the checkout has it"`

#### Scenario: A default branch that names no class
- GIVEN a default branch whose config leaves `default_risk` out, and one that holds no config, and a checkout that says `high`
- WHEN `new <id>` runs without `--risk`
- THEN the change is created at `standard`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: a default branch that names no class reads standard"`

#### Scenario: A class on the default branch that cannot be read
- GIVEN a default branch whose `default_risk` is no class, and a checkout that says `high`
- WHEN `new <id>` runs without `--risk`, and then with `--risk high`
- THEN the first exits 2, names `default_risk` on the default branch and `--risk`, and creates nothing; the second creates the change at `high`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: an unreadable class on the default branch refuses"`

#### Scenario: The page of the command
- GIVEN the documentation of `new` and of `config.yaml`
- WHEN a reader looks up where the default class comes from
- THEN the page of `new` names `default_risk` on the default branch as the checkout's git has it, and the checkout's where there is no default branch, and the table of config keys says the same of `ivk new`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the page says which default_risk"`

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

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`

### Constraint: Without the request key, nothing changes
- CHECK: `npx vitest run tests/risk-policy-origin.test.ts -t "risk-policy-origin: without the request key nothing changes"`
- BASELINE: without the key this is what the gate, verify, the instructions, the guard and the workflow do today

### Constraint: The default is today
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: no intent rule is today"`
- BASELINE: without an intent rule everything is as before already; this change only moves the sentence about this repository's own setting to its own constraint

### Constraint: What stays a person's here
- CHECK: `npx vitest run tests/self.test.ts -t "risk-policy-here: what stays a person's here"`
- BASELINE: the hook, the guard and the steps that stay a person's already hold today; this change keeps them as the policy hands the intent gate over

## Assumptions

### Assumption: The README's part is in docs/
The intent asks that `README.md` describe the `risk:` map. Since `docs-split` the README
is the short overview and the configuration is documented in `docs/`; the design's
coordination table says the `risk:` docs go wherever the config docs live. The full
description is in `docs/workflow.md` ("The risk policy"), with the key in
`docs/file-formats.md`, the error in `docs/commands/validate.md` and the finding in
`docs/commands/guard.md`; the README says the policy exists and links to it.

### Assumption: An unusable value is weaker if it lowers the bar
The guard compares the policies in effect. A value the head cannot use counts as
today's rule for that field, so making a stronger value invalid is a weakening and is
reported, as removing it would be.

### Assumption: The ledger records an acceptance where the rule may ask for one
Today a ledger line carries the acceptance only at `high`. With the policy it carries
it wherever the class's rule is not `never`, so an acceptance asked at `standard` under
`always` is on the record, and one left from an earlier policy at a class now `never`
is not.

### Assumption: A default branch without the setting reads standard
The intent names the checkout's `default_risk` only where there is no default branch. Where the default branch exists and its config leaves `default_risk` out, or it holds no `config.yaml`, `new` writes `standard`, the value an omitted `default_risk` has everywhere and the one the gates read from the same source. Falling back on the checkout there would let a branch's own config set the class again, which the outcome rules out.

### Assumption: An unreadable class on the default branch stops new
Where the default branch's `default_risk` is no class (or its config is no YAML), `new` without `--risk` exits 2 and creates nothing, as it does for a broken project file, and names `--risk` as the way on. The intent is silent on this; taking the checkout's value instead would be a fallback the intent allows only where there is no default branch, and guessing `standard` would hide a broken setting from the owner.

### Assumption: The template's sections are read at the class written
The intent leaves the required sections of the template with the checkout's risk policy. They are read from that policy at the class `new` writes, which is now the default branch's where `--risk` is not given.
