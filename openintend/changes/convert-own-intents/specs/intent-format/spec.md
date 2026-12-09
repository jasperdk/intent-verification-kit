# Spec: intent-format

## Criteria

### Criterion: Old-format files are parsed into elements and items
Serves: Six elements recognised, Itemised criteria and constraints, Code blocks ignored
The parser SHALL recognise the six old-format element headings regardless of case, trailing whitespace or line endings, SHALL return each criterion with its scenarios and each constraint as named items, and SHALL treat no heading inside a fenced code block as structure.

#### Scenario: Windows line endings and lower-case heading
- GIVEN an intent file with CRLF line endings and the heading `## success criteria`
- WHEN it is parsed
- THEN the Success Criteria element is found
- CHECK: `npx vitest run tests/intent/parse.test.ts`
- BASELINE: the old-format parser has read these files since the first archived change

#### Scenario: An example inside a fence
- GIVEN an intent whose Domain Context holds a fenced block containing `### Criterion: Fake`
- WHEN it is parsed
- THEN no criterion named Fake is returned
- CHECK: `npx vitest run tests/intent/fence.test.ts`
- BASELINE: fences have been skipped since the parser was written

### Criterion: Validation follows the risk class
Serves: Requirements scale with risk, Canonical capabilities keep their validation risk, Criteria are testable, Structural mistakes reported
`validate` SHALL require the old-format elements for the file's risk class, take the risk of a canonical file from its `capability.yaml`, the project default or `--risk`, require a scenario with WHEN and THEN for every criterion at `standard` and above, and report structural mistakes as errors.

#### Scenario: Two elements at low risk
- GIVEN an old-format intent with only Intent and Constraints, validated at `low`
- WHEN `validate` runs
- THEN it reports no errors, and the same file at `standard` is reported missing three elements
- CHECK: `npx vitest run tests/intent/validate.test.ts`
- BASELINE: the risk table for the old format is unchanged since it was written

#### Scenario: A low-risk capability in a standard-default project
- GIVEN a canonical capability stored at `low` in a project whose default is `standard`
- WHEN `validate` runs without `--risk`
- THEN the capability is checked at `low`
- CHECK: `npx vitest run tests/commands/validate.test.ts`
- BASELINE: stored risk has been read since capability risk was introduced

### Criterion: Old-format deltas are read, applied and checked
Serves: Deltas describe item-level changes, A delta is applied to the canonical intent, Deltas that do not fit are reported, The merged intent is what is validated, Stored risk never falls
An old-format delta SHALL be read into its operations, applied to the canonical file as text surgery, reported when it does not fit, and validated as the merged intent at the higher of the change's risk and the stored risk; archive SHALL store the higher of the two risks.

#### Scenario: Modify one criterion
- GIVEN a canonical intent with three criteria and a delta that modifies the second
- WHEN the delta is applied
- THEN only the second criterion's lines differ from the canonical file
- CHECK: `npx vitest run tests/intent/delta.test.ts tests/intent/delta-apply.test.ts`
- BASELINE: deltas have been applied this way since deltas-and-authoring

#### Scenario: A low-risk edit to a standard capability
- GIVEN a capability stored at `standard` and a `low` change that replaces it
- WHEN the change is archived
- THEN the capability is still stored at `standard`
- CHECK: `npx vitest run tests/archive/archive.test.ts`
- BASELINE: stored risk has never fallen since capability risk was introduced

### Criterion: Results are readable by tools and the repository checks itself
Serves: Machine-readable results, Self-validation, One line on failure
`validate --json` SHALL print a stable document, `validate` SHALL exit `0`, `1` or `2` as the intent says and print one line on failure, and `validate` in this repository SHALL exit `0`.

#### Scenario: Run outside a project
- GIVEN a folder with no project
- WHEN `validate` runs
- THEN it prints one line, no stack trace, and exits `2`
- CHECK: `npx vitest run tests/commands/validate.test.ts`
- BASELINE: the exit codes are unchanged since validate was written

#### Scenario: The repository checks itself
- GIVEN this repository
- WHEN `validate` runs
- THEN it exits `0`
- CHECK: `npx vitest run tests/self.test.ts`
- BASELINE: the repository has validated itself since the first archived change

## Constraint Checks

### Constraint: Pure core
- CHECK: none (a property of the code's structure: the parser and validator take text, not paths; reviewed, not tested)

### Constraint: No Markdown library
- CHECK: none (the runtime dependencies are checked under the root capability's Minimal dependencies)

### Constraint: Complete files remain valid
- CHECK: `npx vitest run tests/commands/validate.test.ts`
- BASELINE: complete files in changes have validated since deltas were added

### Constraint: Applying is text surgery, not regeneration
- CHECK: `npx vitest run tests/intent/delta-apply.test.ts`
- BASELINE: deltas have been applied by line ranges since deltas-and-authoring

### Constraint: The old format only
- CHECK: none (says where this capability ends; the intent-first format is checked by intent-first-workflow)

## Assumptions

### Assumption: File-level checks in the draft
This draft points each scenario at the test file that covers it. The build narrows each check to the tests of that scenario with `-t`, and adds one scenario per remaining scenario of the old canonical intent.
