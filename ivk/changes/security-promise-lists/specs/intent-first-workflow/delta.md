# Spec delta: intent-first-workflow

## ADDED Criteria

### Criterion: Both lists or neither at high
Serves: A security promise names what it covers and what it does not
`validate` SHALL accept `## What Is Protected` and `## What Is Not Protected` after Constraints in an intent or a merged delta at any risk, and at `high` SHALL report an intent that holds one without the other.

#### Scenario: One list alone at high
- GIVEN an open change at `high` whose intent holds What Is Protected and no What Is Not Protected
- WHEN `validate` runs
- THEN it reports an error naming the missing list, and the same intent at `standard` gets none
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: one list alone at high is an error"`

### Criterion: An open or empty list is an error in a change, a warning when canonical
Serves: A missing or open list is reported before the owner reads it
`validate` SHALL report, with its line, an empty list, a line in a list that is not a list item, and an item that ends open, as an error in an open change and as a warning in a canonical intent, and `status` SHALL name fixing it.

#### Scenario: Prose, empty and open items
- GIVEN high-risk intents with an empty list, a prose line in a list and an item ending in "etc."
- WHEN `validate` and `status` run, in a change and on a canonical copy
- THEN each is an error with its line in the change, a warning when canonical, and `status` names the fix
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: open lists are reported"`

### Criterion: The high-risk template holds both headings
Serves: The template and the instructions ask for both
`new` at `high` SHALL write both headings with the comment, below `high` neither, and `instructions` SHALL describe the two elements and the rule.

#### Scenario: Template by risk
- GIVEN a project
- WHEN `new` runs at `high` and at `standard`, and `instructions intent` is printed
- THEN only the high-risk template holds both headings, and the instructions name them
- CHECK: `npx vitest run tests/commands/new.test.ts -t "security-promise-lists: the high-risk template asks for both lists"`

### Criterion: The pages state the lists and their cost
Serves: The documentation says what the lists cost
`README.md` and `docs/intents-and-specs.md` SHALL describe the two elements, the rule, the issues and the questions `new` asks, and SHALL state both costs.

#### Scenario: The pages say it
- GIVEN the documentation
- WHEN the README and that page are read
- THEN each names the two lists, the rule and the two costs
- CHECK: `npx vitest run tests/docs.test.ts -t "security-promise-lists: the pages describe the lists"`

## ADDED Constraint Checks

### Constraint: Cheap where it does not help
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: an intent without lists gets no new issue"`

### Constraint: Earlier intents stay valid
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: this repository's intents get no new issue"`
