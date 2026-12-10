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

#### Scenario: An example inside a fence
- GIVEN an intent whose Domain Context holds a fenced block containing `### Criterion: Fake`
- WHEN it is parsed
- THEN no criterion named Fake is returned
- CHECK: `npx vitest run tests/intent/fence.test.ts`

### Criterion: Validation follows the file and its stored risk
Serves: Canonical capabilities keep their validation risk, Structural mistakes reported, "An old-format canonical intent is named, not judged"
`validate` SHALL take the risk of a canonical file from its `capability.yaml`, the project default or `--risk`, SHALL report structural mistakes in an intent-first intent as errors, and SHALL report a canonical intent in the old format with the warning `old-format` alone.

#### Scenario: A low-risk capability in a standard-default project
- GIVEN a canonical capability stored at `low` in a project whose default is `standard`
- WHEN `validate` runs without `--risk`
- THEN the capability is checked at `low`
- CHECK: `npx vitest run tests/commands/validate.test.ts`

#### Scenario: A duplicate outcome
- GIVEN an intent-first intent with two outcomes of the same name
- WHEN `validate` runs
- THEN it reports the second as an error
- CHECK: `npx vitest run tests/intent/intent-file.test.ts`

#### Scenario: An old-format canonical intent with a missing element
- GIVEN a canonical intent in the old format, stored at `high`, without Validation
- WHEN `validate` and `show` run
- THEN `validate` gives one warning for the file and exits `0`, and `show` outlines its criteria
- CHECK: `npx vitest run tests/earlier-workflow.test.ts -t "an old-format canonical intent gets one warning and is outlined"`

### Criterion: Deltas are applied and checked
Serves: A delta is applied to the canonical intent, Deltas that do not fit are reported, The merged intent is what is validated, Stored risk never falls
A delta SHALL be applied to the canonical file as text surgery, reported when it does not fit, and validated as the merged intent at the higher of the change's risk and the stored risk; archive SHALL store the higher of the two risks.

#### Scenario: Modify one outcome
- GIVEN a canonical intent with three outcomes and a delta that modifies the second
- WHEN the delta is applied
- THEN only the second outcome's lines differ from the canonical file
- CHECK: `npx vitest run tests/intent/section-delta.test.ts`

#### Scenario: A low-risk edit to a standard capability
- GIVEN a capability stored at `standard` and a `low` change that touches it
- WHEN the change is archived
- THEN the capability is still stored at `standard`
- CHECK: `npx vitest run tests/archive/verified.test.ts`

### Criterion: Results are readable by tools and the repository checks itself
Serves: Machine-readable results, Self-validation, One line on failure
`validate --json` SHALL print a stable document, `validate` SHALL exit `0`, `1` or `2` as the intent says and, when it cannot run, print one line saying what failed and one saying what to do next, and `validate` in this repository SHALL exit `0`.

#### Scenario: Run outside a project
- GIVEN a folder with no project
- WHEN `validate` runs
- THEN it prints what failed and what to do next, one line each, no stack trace, and exits `2`
- CHECK: `npx vitest run tests/own-intents.test.ts -t "failure: "`

#### Scenario: The repository checks itself
- GIVEN this repository
- WHEN `validate` runs
- THEN it exits `0`
- CHECK: `npx vitest run tests/self.test.ts`

## Constraint Checks

### Constraint: Pure core
- CHECK: `npx vitest run tests/own-intents.test.ts -t "pure core: no module of src/intent imports the file system"`

### Constraint: No Markdown library
- CHECK: `npx vitest run tests/own-intents.test.ts tests/invariants/dependencies.test.ts -t "pure core: no module of src/intent imports the file system|runtime dependencies are commander and yaml"`

### Constraint: Complete files remain valid
- CHECK: `npx vitest run tests/commands/validate.test.ts`

### Constraint: Applying is text surgery, not regeneration
- CHECK: `npx vitest run tests/intent/section-delta.test.ts`

## Assumptions

### Assumption: Draft until convert-own-intents is archived
This draft is cut from the draft spec of `convert-own-intents`. The build starts from the canonical spec that change archives, keeps every scenario that still holds and narrows each check.
