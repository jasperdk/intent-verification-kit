# Spec delta: decision-prompts

## ADDED Criteria

### Criterion: The approval summary is set out in numbered sections
Serves: The approval summary reads as sections, Only the layout changes
For each capability `approve` SHALL show the headings `Purpose`, `Outcomes` and `Constraints` on lines of their own, each followed by its text indented beneath it; each outcome and constraint SHALL be numbered from 1 within its section, with its name and its `[new]` or `[changed]` mark on the numbered line and its whole statement on the lines after it; items SHALL be separated by a blank line; the `Removed:` line and the `Full text:` path SHALL follow the sections. `approve --all` SHALL show the purpose under its heading and the names of the outcomes and constraints numbered under theirs. Joining the wrapped lines of every statement SHALL give the statement as it was shown before this change, word for word, in the same order.

#### Scenario: A new capability
- GIVEN a change whose intent is a new capability with two outcomes and one constraint
- WHEN the approval prompt is shown
- THEN it holds the three headings, the items numbered 1 and 2 under Outcomes and 1 under Constraints, each name on its own line followed by its statement, a blank line between items and the path last
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"`

#### Scenario: A delta to a canonical intent
- GIVEN a change that holds a delta adding, modifying and removing items of a canonical intent
- WHEN the approval prompt is shown
- THEN the `[new]` and `[changed]` marks stand on the numbered lines and the `Removed:` line names the removed items
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: marks and removed items are kept"`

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

### Criterion: Prompt text is wrapped to a bounded width
Serves: Long text is wrapped to the terminal, Only the layout changes
The text `approve`, `approve --all`, `accept` and `verdict` take from the files SHALL be wrapped at spaces so that no line is wider than the width: the terminal's columns, at most 80 and at least 40, or 80 when standard output is not a terminal. A word longer than the width SHALL stand on a line of its own, unbroken, and a code span in backticks that fits on one line SHALL not be split. `README.md` SHALL show the prompts in this layout.

#### Scenario: Widths
- GIVEN a statement of 300 characters
- WHEN it is wrapped for a terminal of 120, 60 and 20 columns, and for output that is not a terminal
- THEN no line is wider than 80, 60, 40 and 80 columns, and the words are those of the statement in order
- CHECK: `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths|readable-approve: a terminal reports its width"`

#### Scenario: Long words and code spans
- GIVEN a statement holding a path longer than the width and a code span with spaces
- WHEN it is wrapped
- THEN the path stands unbroken on its own line and the code span is on one line
- CHECK: `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"`

#### Scenario: Every decision prompt wraps
- GIVEN an intent, an unchecked row, an assumption and an archived outcome each with a statement longer than 80 characters
- WHEN `approve`, `accept` and `verdict` show them without a terminal on standard output, and on terminals of other widths
- THEN no line of the prompt above the name and the choices is wider than the width, except a line holding one word
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"`

#### Scenario: The README shows the prompts as they are
- GIVEN the `approve` and `approve --all` examples in `README.md`
- WHEN the same change is asked about by `approve` and `approve --all`
- THEN the README holds the prompts they show, line for line
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"`

### Criterion: A resize is not an edit
Serves: A resize does not void a decision, an edit still does
Every decision prompt (`approve`, `approve --all`, `accept`, `verdict`) that binds its decision by comparing what it showed with what it would show now SHALL make that comparison at the width it showed it, and one that binds it by hashes of the files SHALL not include the width in them. A change in the terminal's width between showing the prompt and recording the decision SHALL not refuse it, and an edit to a shown file SHALL still refuse it.

#### Scenario: The terminal is resized while the person answers
- GIVEN an `approve` prompt, an `approve --all` run over two changes, an `accept` prompt and a `verdict` prompt, each shown at 100 columns
- WHEN the terminal reports 50 columns before the decision is recorded
- THEN each decision is recorded
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"`

#### Scenario: An edit is still refused
- GIVEN an `approve` prompt, an `approve --all` run, an `accept` prompt and a `verdict` prompt being answered
- WHEN a file shown in it (the intent, the spec or `fidelity.md`, or the ledger entry or archived intent) is edited before the decision is recorded
- THEN nothing is recorded and the command exits `1`
- CHECK: `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved|while the person was asked: refused|readable-approve: an edit is still refused"`

## MODIFIED Assumptions

### Assumption: Statements are shown in full
"Complete enough to decide on" is read as every outcome and constraint with its whole statement, wrapped to the width of the prompt, and the first paragraph of the Intent element as the purpose. Domain Context, Out of Scope and Ethical Considerations are reached through the path.
