# Spec delta: inherited-rules

## ADDED Criteria

### Criterion: A changed rule set is checked against the canonical intents
Serves: A changed rule set is checked against what it will govern
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` SHALL report, on the change's rule-set intent, each canonical capability the change does not touch that has a constraint with the name of a rule of that rule set, as the change leaves it and in scope for the capability, and other text; verify SHALL run no check and archive SHALL publish nothing.

#### Scenario: A new project rule that differs from a canonical constraint
- GIVEN a canonical capability with the constraint "No new runtime dependency", and a change that adds the project rule set with a rule of that name and other text and does not touch the capability
- WHEN `ivk validate`, `ivk verify <change>` and `ivk archive <change>` run
- THEN each reports the constraint as differing from the rule, names the capability and the rule set, and exits 1, and the archive publishes nothing
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that differs from an untouched canonical constraint is refused"`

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

### Criterion: A project rule name is checked against the context rule sets
Serves: A rule name is used once across rule sets in the change that adds it
When a change creates or alters the project rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` SHALL report a rule whose name, in any case, a rule of a context's rule set uses, as the change leaves those rule sets.

#### Scenario: A project rule under a context rule's name
- GIVEN a context's rule set with the rule "Amounts in cents", and a change that adds the project rule set with a rule "amounts in cents"
- WHEN `ivk validate`, `ivk verify <change>` and `ivk archive <change>` run
- THEN each reports the name as used twice on the change's rule-set intent and exits 1, and the archive publishes nothing
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new project rule under a context rule's name is refused"`
