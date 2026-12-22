# Spec delta: intent-first-workflow

## ADDED Criteria

### Criterion: Both lists or neither at high
Serves: A security promise names what it covers and what it does not
`validate` SHALL accept `## What Is Protected` and `## What Is Not Protected` in an intent or a merged delta at any risk, and at `high` SHALL report an intent that holds one without the other.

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

### Criterion: The high-risk templates hold both headings
Serves: The templates and the instructions ask for both
`new` at `high` SHALL write both headings with the comment in an `intent.md` and as `## REPLACED` headings in a `delta.md`, below `high` neither, and `instructions` SHALL describe the two elements and the rule.

#### Scenario: Templates by risk
- GIVEN a project with a canonical capability
- WHEN `new` runs at `high` and at `standard`, for a new capability and for the existing one, and `instructions intent` is printed
- THEN only the high-risk templates hold both headings, the delta's as `## REPLACED`, and the instructions name them
- CHECK: `npx vitest run tests/commands/new.test.ts -t "security-promise-lists: the high-risk template asks for both lists"`

### Criterion: The pages state the lists and their cost
Serves: The documentation says what the lists cost
`README.md` and `docs/intents-and-specs.md` SHALL describe the two elements, the rule, the issues and the questions `new` asks, and SHALL state both costs and that `validate` checks the lists' form, not their content.

#### Scenario: The pages say it
- GIVEN the documentation
- WHEN the README and that page are read
- THEN each names the two lists, the rule, the two costs and what `validate` does not check
- CHECK: `npx vitest run tests/docs.test.ts -t "security-promise-lists: the pages describe the lists"`

### Criterion: A delta adds the lists to a canonical intent
Serves: A delta adds or changes the lists
Applying a delta with `## REPLACED What Is Protected` and `## REPLACED What Is Not Protected` SHALL add both elements to a canonical intent that has neither and replace them where it has them, and `validate` SHALL judge the merged intent.

#### Scenario: Added by a delta
- GIVEN a canonical intent without the lists and a high-risk delta that replaces only What Is Protected
- WHEN `validate` runs, and again after the delta also replaces What Is Not Protected
- THEN the first run reports the missing list in the merged intent, and the second none
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: a delta adds the lists"`

### Criterion: Two optional elements are accepted
Serves: An intent holds outcomes, not scenarios
`validate` SHALL report no unknown heading for What Is Protected or What Is Not Protected in an intent-driven intent, and SHALL still report a scenario heading or a GIVEN, WHEN or THEN line as an error.

#### Scenario: The two headings are known
- GIVEN an intent-driven intent holding both lists and one scenario heading
- WHEN `validate` runs
- THEN it reports the scenario heading and nothing about the two lists
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: the two headings are known"`

## ADDED Constraint Checks

### Constraint: Cheap where it does not help
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: an intent without lists gets no new issue"`

### Constraint: Earlier intents stay valid
- CHECK: `npx vitest run tests/intent/security-promise-lists.test.ts -t "security-promise-lists: this repository's intents get no new issue"`

## ADDED Assumptions

### Assumption: A list line is one line
The intent says "list lines only". A list line is taken as one Markdown list item on one line (`-`, `*`, `+` or a number, indented or not, with text after the marker); a wrapped second line is reported as a line that is not a list item, because one asset per line is what makes a line checkable.

### Assumption: Spellings of an open ending
The intent names "etc.", "and so on" and "…". "etc" without its full stop and "..." for "…" are taken as the same endings, and closing punctuation after the ending does not hide it: an author who writes them means the same thing. "etc" right after "/", "\\", ".", "-", "_" or "~" is part of a path, such as "/etc", which is what a list line names, and does not end it open.

### Assumption: A project's own template is written as it is
The intent speaks of the template `new` writes. Where a project has its own intent or delta template, `new` writes that one unchanged at `high`, without the two headings, and the dialogue asks for the lists only where the template holds them: the project chose its template, and the rule still applies to whatever its authors write.

### Assumption: The instructions print the template of every class
`instructions intent` and `instructions delta` take no risk, so they print the template without the two headings, and their rules name the headings and say when `new` adds them.
