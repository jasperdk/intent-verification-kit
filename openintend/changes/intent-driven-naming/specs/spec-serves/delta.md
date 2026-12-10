# Spec delta: spec-serves

## MODIFIED Criteria

### Criterion: Validate accepts a served comma name
Serves: A criterion can serve a comma name, Comma names stay valid
`validateSpec` SHALL read each criterion's `Serves:` line with `servedNames` and report
neither `unknown-serves` nor `outcome-not-served` for an outcome or constraint with a
comma that the line names. An intent with a comma name SHALL get no new issue.

#### Scenario: The loop-contract outcome as first approved
- GIVEN an intent at risk standard with the outcome "A loop ends in one of four ways, and each is recorded" and a spec whose one criterion serves it by that name
- WHEN the spec is validated
- THEN no error is reported
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"`

#### Scenario: A comma constraint served by a criterion
- GIVEN an intent with the constraint "Gates, verify and archive are unchanged" and a criterion that serves it
- WHEN the spec is validated
- THEN neither unknown-serves nor constraint-not-covered is reported
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"`

#### Scenario: A comma name in the intent itself
- GIVEN an intent in the intent-driven format at each risk class with an outcome and a constraint whose names have commas
- WHEN the intent is validated
- THEN it reports no issue it would not report for the same names without commas
- CHECK: `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"`
