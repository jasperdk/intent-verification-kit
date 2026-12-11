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

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`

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
