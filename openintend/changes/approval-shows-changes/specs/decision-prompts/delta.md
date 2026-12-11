# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: The prompt shows the differences of an existing capability
Serves: An approval shows what it changes, Nothing that changes is left out
For a capability with a canonical intent in the present format, `approve <change>` SHALL compare
the resulting intent with the canonical one and SHALL show each new outcome and
constraint whole, and of each changed item and each changed section every sentence that
differs, whole, marked as before or after, with the unchanged sentence before it. When
an item or section cannot be compared sentence by sentence, its whole text before and
after SHALL be shown.

#### Scenario: One sentence of an item changes
- GIVEN a delta that restates an outcome of five sentences and alters the fourth
- WHEN the approval prompt is shown
- THEN it holds the third sentence, the fourth as it was and as it will be, and none of the other three
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "one sentence of an item changes"`

#### Scenario: A section changes
- GIVEN a delta that replaces Intent beyond its first paragraph, Domain Context, Out of Scope and Ethical Considerations
- WHEN the approval prompt is shown
- THEN every sentence that differs in each of them is shown as it was and as it will be
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "a section changes"`

#### Scenario: No changed word is missing
- GIVEN every archived and open change of this repository that alters an existing capability, and generated edits of an intent
- WHEN the summary of each is made
- THEN each word the change adds, alters or removes is in the summary
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "no changed word is missing"`

#### Scenario: Only the layout of an item differs
- GIVEN a delta that restates one item with other line breaks and one with another comment
- WHEN the approval prompt is shown
- THEN it names both items and says that only their layout or a comment differs
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "only the layout of an item differs"`

#### Scenario: The documentation shows it as it is
- GIVEN the example of a changed capability on the documentation page of `approve`
- WHEN the same change is asked about
- THEN the page holds the prompt line for line
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "the documentation shows the prompt of a changed capability"`

### Criterion: A removed item is shown with its text and reason
Serves: What is removed can be read, Nothing that changes is left out
`approve <change>` SHALL show each outcome and constraint the change removes with its canonical
text and, when the change is a delta, the reason the delta gives.

#### Scenario: Removed by a delta and by a complete intent
- GIVEN one change that removes a constraint in a delta and one whose complete intent leaves an outcome out
- WHEN each approval prompt is shown
- THEN both show the removed text, and the first also shows the reason
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "a removed item is shown"`

### Criterion: The unchanged text is counted and located
Serves: What stays is counted
For each existing capability `approve <change>` SHALL state how many outcomes, constraints and
sections are unchanged and the paths that hold their full text, and within a changed item
or section how many sentences are not shown.

#### Scenario: Counts and paths
- GIVEN a canonical intent of six outcomes and a delta that restates two of them and alters one of those
- WHEN the approval prompt is shown
- THEN it says five outcomes are unchanged, and names the delta and the canonical intent
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "unchanged text is counted"`

## MODIFIED Criteria

### Criterion: The approval summary is set out in numbered sections
Serves: The approval summary reads as sections, Only the layout changes
For each capability `approve` SHALL show the headings of the parts it shows, such as `Purpose`, `Outcomes` and `Constraints`, on lines of their own, each followed by its text indented beneath it; each outcome and constraint shown SHALL be numbered from 1 within its section, with its name and its `[new]`, `[changed]` or `[removed]` mark on the numbered line and its text on the lines after it; items SHALL be separated by a blank line; the `Full text:` paths SHALL follow the sections. `approve --all` SHALL show the purpose under its heading and the names of the outcomes and constraints numbered under theirs. Joining the wrapped lines of every statement or sentence shown SHALL give the text of the file, word for word, in the same order.

#### Scenario: A new capability
- GIVEN a change whose intent is a new capability with two outcomes and one constraint
- WHEN the approval prompt is shown
- THEN it holds the three headings, the items numbered 1 and 2 under Outcomes and 1 under Constraints, each name on its own line followed by its statement, a blank line between items and the path last
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"`

#### Scenario: A delta to a canonical intent
- GIVEN a change that holds a delta adding, modifying and removing items of a canonical intent
- WHEN the approval prompt is shown
- THEN the `[new]`, `[changed]` and `[removed]` marks stand on the numbered lines
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "marks stand on the numbered lines"`

#### Scenario: Nothing but layout is added
- GIVEN every outcome and constraint statement of this repository's canonical intents, and a long statement in an approval prompt
- WHEN each is wrapped at 40, 60 and 80 columns and the indentation and line breaks are removed
- THEN the words are those of the statement, in the same order
- CHECK: `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes|readable-approve: a new capability is shown in numbered sections"`

#### Scenario: Approve all
- GIVEN two changes waiting for approval
- WHEN `approve --all` shows them
- THEN each shows its purpose under a heading and its outcome and constraint names numbered
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"`

## ADDED Constraint Checks

### Constraint: The approval covers the same files as before
- CHECK: `npx vitest run tests/approval-changes.test.ts -t "an edit to text that is not shown"`

## ADDED Assumptions

### Assumption: A comment is named, not shown
The prompt has never shown the text of an HTML comment, and a comment is not a promise. The
intent says a difference in one is named, so the prompt says in which item or section a
comment differs, also when its words differ too, and leaves the comment to the file.
