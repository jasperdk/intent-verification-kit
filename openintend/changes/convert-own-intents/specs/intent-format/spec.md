# Spec: intent-format

## Criteria

### Criterion: Old-format files are parsed into elements and items
Serves: Six elements recognised, Itemised criteria and constraints, Code blocks ignored
The parser SHALL recognise the six old-format headings regardless of case, trailing whitespace or line endings, SHALL return each criterion with its scenarios and each constraint as named items, and SHALL treat no heading inside a fenced code block as structure.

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

### Criterion: Requirements follow the risk class
Serves: Requirements scale with risk, Criteria are testable
For an old-format intent `validate` SHALL require the elements of its risk class, and at `standard` and above a scenario with WHEN and THEN for every criterion.

#### Scenario: Two elements at low risk
- GIVEN a file with only Intent and Constraints
- WHEN it is validated at `low`
- THEN there are no errors
- CHECK: `npx vitest run tests/intent/validate.test.ts -t "low risk needs only Intent and Constraints|criterion without scenario is fine at low"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: The same file at standard risk
- GIVEN a file with only Intent and Constraints
- WHEN it is validated at `standard`
- THEN the missing elements are reported as errors
- CHECK: `npx vitest run tests/intent/validate.test.ts -t "required elements by risk"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: All six at high risk
- GIVEN an intent without Ethical Considerations
- WHEN it is validated at `high`
- THEN the missing element is an error, and a file with all six has none
- CHECK: `npx vitest run tests/intent/validate.test.ts -t "high risk requires Ethical Considerations|complete fixture is clean at high"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: A criterion without a scenario
- GIVEN a criterion with no scenario, or one without WHEN and THEN
- WHEN the file is validated at `standard`
- THEN an error names that criterion or scenario
- CHECK: `npx vitest run tests/intent/validate.test.ts -t "criterion without scenario at standard|scenario without WHEN and THEN|scenario keywords are case-insensitive"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

### Criterion: A capability is checked at its own risk
Serves: Canonical capabilities keep their validation risk, Stored risk never falls
`validate` SHALL check a canonical capability at its stored risk, else at the project default, and `--risk` SHALL override both. Archive SHALL store the higher of the risk a capability had and the change's.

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

### Criterion: Old-format deltas are read
Serves: Deltas describe item-level changes
The parser SHALL read a delta into added and modified criteria with their scenarios, added and modified constraints, removed items with a reason, and replaced prose elements.

#### Scenario: One criterion added, one modified
- GIVEN a delta that adds one criterion and modifies another
- WHEN it is parsed
- THEN both are returned under their operations with their scenarios
- CHECK: `npx vitest run tests/intent/delta.test.ts -t "one criterion added and one modified come back under their operations|every operation is parsed with its items|scenarios stay with the criterion"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: A removal
- GIVEN a delta that removes a constraint, with a line of reason
- WHEN it is parsed
- THEN the removal is returned with the name and the reason
- CHECK: `npx vitest run tests/intent/delta.test.ts -t "a removal keeps its name and reason"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

### Criterion: Old-format deltas are applied as text
Serves: A delta is applied to the canonical intent, Applying is text surgery, not regeneration
Applying a delta SHALL add new items after the existing ones, replace a modified item or prose element whole, delete a removed item, and leave every other byte of the canonical file as it was.

#### Scenario: Modify one criterion
- GIVEN a canonical intent with three criteria and a delta that modifies the second
- WHEN the delta is applied
- THEN the second is the delta's text and the first and third are byte for byte unchanged
- CHECK: `npx vitest run tests/intent/delta-apply.test.ts -t "modifies the second criterion and leaves the others byte-identical"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: Add and remove
- GIVEN a delta that adds one item and removes another
- WHEN it is applied
- THEN the new item follows the existing ones and the removed one leaves no gap
- CHECK: `npx vitest run tests/intent/delta-apply.test.ts -t "adds a criterion after the last one|removes a criterion without leaving|adds, modifies and removes a constraint|several operations in one delta"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: Replace a prose element
- GIVEN a delta that replaces a prose element
- WHEN it is applied
- THEN that element is the delta's text under its own heading and no other element changes
- CHECK: `npx vitest run tests/intent/delta-apply.test.ts -t "and keeps its heading"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: Bytes that are kept
- GIVEN a canonical file with Windows line endings, no final newline, or a fenced block that holds headings
- WHEN a delta is applied
- THEN line endings, spacing and the text outside the changed items are as they were
- CHECK: `npx vitest run tests/intent/delta-apply.test.ts -t "CRLF canonical with an LF delta|replacing the last line of a file without a final newline|an item followed by a fenced block|removing the last two items"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: A delta that does not fit
- GIVEN a delta with an operation that does not fit the canonical intent
- WHEN it is applied
- THEN the canonical text is left unchanged
- CHECK: `npx vitest run tests/intent/delta-apply.test.ts -t "a delta that does not fit leaves the canonical text unchanged"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

### Criterion: Deltas that do not fit are reported
Serves: Deltas that do not fit are reported, The merged intent is what is validated
`validate` SHALL report each way a delta cannot be applied as an error, and SHALL check the merged intent at the higher of the change's risk and the stored risk.

#### Scenario: Modifying something that is not there
- GIVEN a delta that modifies or removes an item the canonical intent does not have
- WHEN it is validated
- THEN an error names the item, reported against the delta with its line
- CHECK: `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "delta-item-missing|delta issues are reported against the delta file"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: Each other way a delta does not fit
- GIVEN a delta that adds a name that exists, removes without a reason, uses an unknown operation, or replaces Success Criteria or Constraints
- WHEN it is validated
- THEN each is an error of its own
- CHECK: `npx vitest run tests/intent/delta.test.ts -t "delta-item-exists|delta-removal-without-reason|delta-unknown-operation|delta-replace-not-allowed"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: Delta for a new capability
- GIVEN a delta for a capability with no canonical intent
- WHEN it is validated
- THEN an error says a new capability needs a complete intent
- CHECK: `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "delta-for-new-capability|a delta for a capability that does not exist is reported"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: Both files in one folder
- GIVEN a capability folder that holds a complete intent and a delta
- WHEN it is validated
- THEN it is an error
- CHECK: `npx vitest run tests/intent/delta.test.ts tests/commands/validate.test.ts -t "intent-and-delta: a capability folder|intent.md and delta.md together are reported"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: A delta that removes the only constraint
- GIVEN a delta that removes the only constraint of a capability
- WHEN it is validated
- THEN the merged intent is reported as having no constraint items
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "a delta that removes the only constraint is reported for the merged intent"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

#### Scenario: The risk of the merged intent
- GIVEN a `low` change with a delta for a capability stored higher
- WHEN it is validated
- THEN the merged intent is checked at the stored risk
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "the merged intent is validated at the higher of change and stored risk"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

### Criterion: Structural mistakes are errors
Serves: Structural mistakes reported
Duplicate elements and item names, a missing title, an unfilled required element and mis-levelled item headings SHALL be errors, each with its line.

#### Scenario: A scenario with three hashes
- GIVEN a scenario written as `### Scenario: <name>`
- WHEN the file is validated
- THEN an error reports the mis-levelled heading with its line
- CHECK: `npx vitest run tests/intent/validate.test.ts -t "three-hash scenario is an error, not silence"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: An unfilled template
- GIVEN a required element that holds only whitespace or a comment
- WHEN the file is validated
- THEN the element is reported as empty
- CHECK: `npx vitest run tests/intent/validate.test.ts -t "whitespace-only element is empty|comment-only element is empty"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

#### Scenario: Duplicates and a missing title
- GIVEN a file with an element or an item name twice, or no title
- WHEN it is validated
- THEN each is an error
- CHECK: `npx vitest run tests/intent/validate.test.ts -t "duplicate element|duplicate constraint names, ignoring case|duplicate criterion names|missing title"`
- BASELINE: the old format has been read this way since `intent-format-and-validate`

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

## Constraint Checks

### Constraint: Pure core
- CHECK: `npx vitest run tests/own-intents.test.ts -t "pure core: the old-format module"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: No Markdown library
- CHECK: `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: the old-format module|runtime dependencies are commander and yaml"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: Complete files remain valid
- CHECK: `npx vitest run tests/commands/validate.test.ts tests/change/merged.test.ts tests/archive/archive.test.ts -t "without flow: 2 validates exactly as before|a complete file is merged as it is|one change with a delta for one capability and a complete file for another"`
- BASELINE: deltas have worked this way since `deltas-and-authoring`

### Constraint: The old format only
- CHECK: `npx vitest run tests/commands/validate.test.ts tests/intent/intent-file.test.ts -t "old flow: a new-format intent or a spec is the wrong format|an old-format intent in the change is the wrong format|true for the old-format fixture"`
- BASELINE: the two formats have been told apart this way since `intent-first`

### Constraint: One line on failure
- CHECK: `npx vitest run tests/own-intents.test.ts -t "failure: "`
- BASELINE: the second line has been there since `fix-hints`; this change only adds the test that shows both

## Assumptions

### Assumption: Existing tests, declared as baselines
Every item describes behaviour the code already has, so every one is a baseline. The statements no test showed are checked by `tests/own-intents.test.ts`, which this change adds; no product code changes.
