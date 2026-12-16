# Spec: intent-format

## Criteria

### Criterion: Old-format files are parsed into elements and items
Serves: Six elements recognised, Itemised criteria and constraints, Code blocks ignored
The parser SHALL recognise the six old-format element headings regardless of case, trailing whitespace or line endings, SHALL return each criterion with its scenarios and each constraint as named items, and SHALL treat no heading inside a fenced code block as structure.

#### Scenario: Windows line endings and lower-case heading
- GIVEN a file with CRLF line endings and the heading `## intent `
- WHEN it is parsed
- THEN the Intent element is found with its text
- CHECK: `npx vitest run tests/intent/parse.test.ts -t "CRLF, case and trailing space are tolerated|title and six elements"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: A criterion with two scenarios
- GIVEN a criterion followed by two scenarios, and two constraints
- WHEN the file is parsed
- THEN the criterion is returned with both scenarios in order, and each constraint as an item
- CHECK: `npx vitest run tests/intent/parse.test.ts -t "criteria carry their scenarios|constraints are itemised"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: An example inside a fence
- GIVEN an element with a fenced block that holds a heading
- WHEN the file is parsed
- THEN the heading adds no element and no item, whatever fence characters, info string or indent the block uses
- CHECK: `npx vitest run tests/intent/parse.test.ts tests/intent/fence.test.ts -t "headings in code fences are ignored|a fence line with an info string does not close|a fence closes only with the same character|up to three spaces of indent"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: Empty or misplaced text
- GIVEN an empty file, or a criterion outside Success Criteria
- WHEN it is parsed
- THEN nothing throws and the criterion is not an item
- CHECK: `npx vitest run tests/intent/parse.test.ts -t "empty input|a criterion outside Success Criteria is not an item"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

### Criterion: A capability is checked at its own risk
Serves: Canonical capabilities keep their validation risk, Stored risk never falls
`validate` SHALL check a canonical capability at its stored risk, else at the project default, and `--risk` SHALL override both. For an existing capability, archive SHALL store the higher of the risk it had and the change's, unless an approved risk statement names it.

#### Scenario: A low-risk capability in a standard-default project
- GIVEN a canonical capability with two elements and a stored risk of `low`
- WHEN the project is validated with no options
- THEN that capability has no errors
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a canonical capability is validated at its stored risk"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: A capability without stored risk
- GIVEN a canonical capability with no stored risk
- WHEN the project is validated
- THEN it is checked at the project default
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a canonical capability without stored risk uses the project default|default risk comes from config.yaml"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: Stored risk that is not a risk class
- GIVEN a stored risk of `severe`
- WHEN the project is validated
- THEN it exits `2` and names the file
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "stored risk that is not a risk class exits 2"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: The risk option
- GIVEN a change or capability with a risk of its own
- WHEN it is validated with another risk given
- THEN the given risk is used, and one that is not a risk class exits `2`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "risk overrides|invalid --risk exits 2|risk comes from change.yaml"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: A low-risk edit to a standard capability
- GIVEN a capability stored at `standard`, or with no stored risk in a project whose default is higher
- WHEN a change at `low` that replaces or alters it is archived
- THEN the risk stored for it has not fallen
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/change/merged.test.ts -t "stored risk never falls|a replaced capability with no stored risk keeps at least the project default|storedRisk never falls"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A new capability keeps the change's risk
- GIVEN a project whose default is `standard`
- WHEN a change at `low` that adds a new capability is archived
- THEN the capability is stored at `low`
- CHECK: `npx vitest run tests/change/merged.test.ts -t "storedRisk never falls below the canonical risk"`
- BASELINE: a new capability has been stored at the change's risk since `governed-walkthrough`

#### Scenario: An approved statement lowers it
- GIVEN a capability stored at `high` and an approved change with a risk statement to `standard`
- WHEN the change is archived
- THEN the capability is stored at `standard`
- CHECK: `npx vitest run tests/stored-risk.test.ts -t "a statement lowers the stored risk"`

### Criterion: Deltas that do not fit are reported
Serves: Deltas that do not fit are reported, The merged intent is what is validated
`validate` SHALL report each way a delta cannot be applied as an error, and SHALL check the merged intent at the higher of the change's risk and the stored risk.

#### Scenario: Modifying something that is not there
- GIVEN a delta that modifies or removes an item the canonical intent does not have
- WHEN it is validated
- THEN an error names the item, reported against the delta with its line
- CHECK: `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing|delta issues are reported against the delta file"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: Each other way a delta does not fit
- GIVEN a delta that adds a name that exists, removes without a reason, uses an unknown operation, or replaces Outcomes or Constraints
- WHEN it is validated
- THEN each is an error of its own
- CHECK: `npx vitest run tests/intent/section-delta.test.ts -t "delta-item-exists|delta-removal-without-reason|delta-unknown-operation|delta-replace-not-allowed"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: Delta for a new capability
- GIVEN a delta for a capability with no canonical intent
- WHEN it is validated
- THEN an error says a new capability needs a complete intent
- CHECK: `npx vitest run tests/intent/section-delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability|a delta for a capability that does not exist is reported"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: Delta for an old-format capability
- GIVEN a delta for a capability whose canonical intent is in the old format
- WHEN it is validated
- THEN an error says the change must supply complete files
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a delta against an old-format canonical intent is refused"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: Both files in one folder
- GIVEN a capability folder that holds a complete intent and a delta
- WHEN it is validated
- THEN it is an error
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "intent.md and delta.md together are reported"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: A delta that removes the only outcome
- GIVEN a delta that removes the only outcome of a capability
- WHEN it is validated
- THEN the merged intent is reported as having no outcome
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only outcome is reported for the merged intent"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: The risk of the merged intent
- GIVEN a `low` change with a delta for a capability stored higher
- WHEN it is validated
- THEN the merged intent is checked at the stored risk
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"`

### Criterion: Structural mistakes are errors
Serves: Structural mistakes reported
In an intent-driven intent duplicate elements and item names, a missing title, an unfilled required element and mis-levelled `Outcome` or `Constraint` headings SHALL be errors, each with its line where it has one.

#### Scenario: An item heading at the wrong level
- GIVEN an outcome written as `#### Outcome: <name>`
- WHEN the file is validated
- THEN an error reports the mis-levelled heading with its line
- CHECK: `npx vitest run tests/intent/intent-file.test.ts -t "mislevelled-heading"`
- BASELINE: intent-driven intents have been checked this way since `intent-first`

#### Scenario: An unfilled template
- GIVEN a required element that holds only whitespace or a comment
- WHEN the file is validated
- THEN the element is reported as empty
- CHECK: `npx vitest run tests/intent/intent-file.test.ts -t "empty-element"`
- BASELINE: intent-driven intents have been checked this way since `intent-first`

#### Scenario: Duplicates and a missing title
- GIVEN a file with an element or an item name twice, or no title
- WHEN it is validated
- THEN each is an error
- CHECK: `npx vitest run tests/intent/intent-file.test.ts -t "duplicate-element|duplicate-item for outcomes and for constraints|missing-title"`
- BASELINE: intent-driven intents have been checked this way since `intent-first`

### Criterion: Results are readable by tools
Serves: Machine-readable results
`validate --json` SHALL print a stable document, and `validate` SHALL exit `0` without errors, `1` with errors and `2` on wrong usage or when there is no project or file.

#### Scenario: Run outside a project
- GIVEN a folder with no project in it or above it
- WHEN it is validated
- THEN the command says no project was found and exits `2`, without a stack trace
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "outside a project exits 2|unreadable config exits 2 without a stack trace|missing path exits 2"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: Warnings only
- GIVEN a project whose only findings are warnings
- WHEN it is validated
- THEN it exits `0`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "warnings alone exit 0|clean project exits 0"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: Errors
- GIVEN a project with an error in an intent
- WHEN it is validated
- THEN it exits `1` and the line names the file, the line, the level and the code
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "errors exit 1 and name the file|issue lines carry path, line, level and code"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: The JSON document
- GIVEN a project with several files
- WHEN it is validated as JSON
- THEN the shape is stable and the files are sorted
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "json shape is stable and files are sorted"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

### Criterion: The repository checks itself
Serves: Self-validation
`validate` in this repository SHALL exit `0`.

#### Scenario: The repository checks itself
- GIVEN this repository
- WHEN it is validated at its root
- THEN every intent file passes
- CHECK: `npx vitest run tests/self.test.ts -t "own repository validates"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

### Criterion: An old-format canonical intent is named, not judged
Serves: "An old-format canonical intent is named, not judged"
`validate` SHALL report a canonical intent in the old format with the warning `old-format` and nothing else, and `show` SHALL outline its criteria, scenarios and constraints.

#### Scenario: An old-format intent with an element missing
- GIVEN a canonical intent in the old format, stored at `high`, without Validation and Ethical Considerations
- WHEN the project is validated and the capability is shown
- THEN there is one warning and exit `0`, and its criterion, scenario and constraint are outlined
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "an old-format canonical intent gets one warning and is outlined"`

### Criterion: Deltas are applied as text
Serves: A delta is applied to the canonical intent, Applying is text surgery, not regeneration
Applying a delta SHALL add new items after the existing ones, replace a modified item or prose element whole, delete a removed item, and leave every other byte of the canonical file as it was.

#### Scenario: Add, modify and remove
- GIVEN a canonical intent and a delta that adds, modifies and removes outcomes and constraints
- WHEN it is applied
- THEN each is done, and untouched lines are byte for byte as before
- CHECK: `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical|removes an outcome|modifies an intent constraint"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: Replace a prose element
- GIVEN a delta that replaces a prose element
- WHEN it is applied
- THEN that element is the delta's text under its own heading and no other element changes
- CHECK: `npx vitest run tests/intent/section-delta.test.ts -t "replaces the prose section"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: Bytes that are kept
- GIVEN a canonical file with Windows line endings, no final newline, or a fenced block that holds headings
- WHEN a delta is applied
- THEN line endings, spacing and the text outside the changed items are as they were
- CHECK: `npx vitest run tests/intent/section-delta.test.ts -t "CRLF canonical with an LF delta|a canonical without a final newline|an item followed by a fenced block"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

#### Scenario: A delta that does not fit
- GIVEN a delta with an operation that does not fit the canonical file
- WHEN it is applied
- THEN the canonical text is left unchanged
- CHECK: `npx vitest run tests/intent/section-delta.test.ts -t "a delta that does not fit leaves the canonical text unchanged"`
- BASELINE: deltas of intent-driven changes have worked this way since `intent-first`

### Criterion: An empty or placeholder item is an error in a change
Serves: An item with no text or a placeholder name is refused
`ivk validate` SHALL report an error with its line for an outcome or constraint of an open change's intent, delta or rule set whose text is empty once comments are removed or whose name is wholly in angle brackets, SHALL report the same in a canonical file as a warning, and `ivk status` SHALL not name the owner's approval while the error stands.

#### Scenario: A template outcome left unfilled
- GIVEN an intent whose Intent and Domain Context are written and whose `### Outcome: <name>` holds only its comment
- WHEN `validate` and `status` run
- THEN `validate` exits `1` with an error on that line, and `status` does not name `ivk approve`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: placeholder outcome"`

#### Scenario: A named constraint with no text
- GIVEN an intent, a delta and a rule set, each with a `### Constraint: No new dependency` and no text under it
- WHEN `validate` runs
- THEN each is an error with its line
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: empty constraint"`

#### Scenario: A canonical file is warned, not failed
- GIVEN a canonical intent with an outcome that has no text
- WHEN `validate` runs
- THEN it reports a warning for that line and exits `0`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: canonical empty item warns"`

## Constraint Checks

### Constraint: Pure core
- CHECK: `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: No Markdown library
- CHECK: `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module|runtime dependencies are commander and yaml"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: Complete files remain valid
- CHECK: `npx vitest run tests/commands/validate.test.ts tests/archive/archive.test.ts -t "a complete intent may replace an old-format canonical intent|one change with a delta for one capability and a complete file for another"`
- BASELINE: a change has been able to hold complete files since `intent-first`

### Constraint: One line on failure
- CHECK: `npx vitest run tests/own-intents.test.ts -t "failure: "`
- BASELINE: the second line has been there since `fix-hints`; this change only adds the test that shows both

## Assumptions

### Assumption: Existing tests, declared as baselines
Every item describes behaviour the code already has, so every one is a baseline. The statements no test showed are checked by `tests/own-intents.test.ts`, which this change adds; no product code changes.

### Assumption: A canonical intent in neither format
A canonical intent with no element that only one of the formats has, such as one with Intent and Constraints alone, is judged as an intent-driven one. Only Success Criteria or Validation make a file old-format.
