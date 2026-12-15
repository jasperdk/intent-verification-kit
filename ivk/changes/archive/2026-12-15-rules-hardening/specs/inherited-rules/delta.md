# Spec delta: inherited-rules

## ADDED Criteria

### Criterion: A changed rule set is checked against the canonical intents
Serves: A changed rule set is checked against what it will govern
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` SHALL report, on the change's rule-set intent, each canonical intent the change does not hold itself (complete or as a delta), also of a capability the change names only by its spec, `capabilities:`, `place:` or a risk statement, that has a constraint with the name of a rule of that rule set, as the change leaves it and in scope for the capability, and other text; verify SHALL run no check and archive SHALL publish nothing.

#### Scenario: A new project rule that differs from a canonical constraint
- GIVEN a canonical capability with the constraint "No new runtime dependency", and a change that adds the project rule set with a rule of that name and other text and does not touch the capability
- WHEN `ivk validate`, `ivk verify <change>` and `ivk archive <change>` run
- THEN each reports the constraint as differing from the rule, names the capability and the rule set, and exits 1, and the archive publishes nothing
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that differs from an untouched canonical constraint is refused"`

#### Scenario: A capability the change touches only by its spec
- GIVEN a canonical capability with the constraint "No new runtime dependency", and a change that adds the project rule set with a rule of that name and other text and holds only a spec delta of that capability
- WHEN `ivk validate`, `ivk verify <change>` and `ivk archive <change>` run
- THEN each reports the constraint as differing from the rule, names the capability, and exits 1, and the archive publishes nothing
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a capability the change touches only by its spec is checked against the new rule"`

#### Scenario: A context's rule reaches only its context
- GIVEN canonical capabilities in the contexts `billing` and `shipping`, each with the constraint "Amounts in cents" in its own text, and a change that adds that rule with other text to `rules/billing`
- WHEN `ivk validate` runs
- THEN it reports the billing capability and not the shipping one
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "an added context rule is checked against its own context's intents only"`

#### Scenario: A rule that repeats a canonical constraint
- GIVEN a canonical capability with a constraint, and a change that adds a project rule with the same name and the same text
- WHEN `ivk validate` and `ivk verify <change>` run
- THEN neither reports it
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that repeats an untouched canonical constraint is no issue"`
- BASELINE: before this change a new rule was compared with no canonical intent, so a repeat was valid; the check keeps it valid once it is

### Criterion: A rule name is checked against every other rule set
Serves: A rule name is used once across rule sets in the change that adds it
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` SHALL report a rule whose name, in any case, a rule of another rule set uses, as the change leaves those rule sets: the project rule set's names against every context's, and a context's against the project's and every other context's.

#### Scenario: A project rule under a context rule's name
- GIVEN a context's rule set with the rule "Amounts in cents", and a change that adds the project rule set with a rule "amounts in cents"
- WHEN `ivk validate`, `ivk verify <change>` and `ivk archive <change>` run
- THEN each reports the name as used twice on the change's rule-set intent and exits 1, and the archive publishes nothing
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new project rule under a context rule's name is refused"`

#### Scenario: Two context rules under one name, one applying everywhere
- GIVEN the rule set `rules/platform` with the rule "Amounts in cents" that holds `Applies to: every context`, and a change that adds the rule "amounts in cents" to `rules/billing`
- WHEN `ivk validate` and `ivk verify <change>` run
- THEN each reports the name as used twice on the change's rule-set intent and exits 1
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new context rule under another context rule's name is refused"`
- BASELINE: a context's rule name is already checked against every other rule set; the check keeps it so for a rule that applies to every context
