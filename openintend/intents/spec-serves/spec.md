# Spec: spec-serves

## Criteria

### Criterion: A Serves line is read against the intent's names
Serves: A criterion can serve a comma name, A comma name can be served together with other names
`servedNames(line, names)` SHALL split the text of a `Serves:` line at its commas and,
from the left, join each run of consecutive parts that together are a name of the
intent into that one name; a part that starts no such run SHALL be a name on its own.
Where runs of different lengths match, the longest SHALL win. A name in double quotes
SHALL stay one name, as before, and SHALL NOT be joined with its neighbours.

#### Scenario: A comma name alone
- GIVEN an intent with the outcome "A loop ends in one of four ways, and each is recorded"
- WHEN the line "A loop ends in one of four ways, and each is recorded" is read
- THEN it yields that one name
- CHECK: `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"`

#### Scenario: A comma name between other names
- GIVEN an intent with the outcomes "First", "A reason is picked, not composed" and "Last"
- WHEN the line "First, A reason is picked, not composed, Last" is read
- THEN it yields "First", "A reason is picked, not composed" and "Last", in that order
- CHECK: `npx vitest run tests/intent/serves.test.ts -t "between other names"`

#### Scenario: Case and whitespace
- GIVEN an intent with the outcome "A reason is picked, not composed"
- WHEN the line "a reason is picked ,not  composed" is read
- THEN it yields the intent's name
- CHECK: `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"`

#### Scenario: The longest name wins
- GIVEN an intent with the outcomes "A", "B" and "A, B"
- WHEN the lines "A, B" and "B, A" are read
- THEN the first yields "A, B" and the second yields "B" and "A"
- CHECK: `npx vitest run tests/intent/serves.test.ts -t "longest name wins"`

#### Scenario: No comma names
- GIVEN an intent none of whose names has a comma
- WHEN any line is read
- THEN it yields the same names as splitting at every comma did before
- CHECK: `npx vitest run tests/intent/serves.test.ts -t "no comma names"`

#### Scenario: A quoted name
- GIVEN an intent with the outcomes "A reason is picked, not composed" and "No ratings"
- WHEN the line `"A reason is picked, not composed", No ratings` is read
- THEN it yields both names, as the quotes have always meant
- CHECK: `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"`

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

### Criterion: An unknown part is still reported
Serves: A name the intent lacks is still reported
A part of a `Serves:` line that starts no run matching an intent name SHALL be reported
as `unknown-serves`, naming the part as written between its commas, trimmed.

#### Scenario: A misspelt comma name
- GIVEN an intent with the outcome "A reason is picked, not composed"
- WHEN a criterion serves "A reason is picked, not chosen"
- THEN unknown-serves is reported for "A reason is picked" and for "not chosen", and outcome-not-served for the outcome
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"`

### Criterion: Coverage, the report and show agree with validate
Serves: Every command reads a Serves line the same way
Change coverage, the fidelity report's "served by" and the outline that `show` prints
SHALL take a criterion's served names from `servedNames` against the same intent's
names that `validate` uses.

#### Scenario: Coverage
- GIVEN a `flow: 2` change whose intent adds an outcome with a comma and whose spec has a criterion serving it
- WHEN the uncovered items are asked for
- THEN the outcome is not listed
- CHECK: `npx vitest run tests/change/coverage.test.ts -t "comma name"`

#### Scenario: The fidelity report
- GIVEN the same change with passing checks
- WHEN the fidelity report is built
- THEN the outcome's row lists the criterion that serves it
- CHECK: `npx vitest run tests/verify/report.test.ts -t "comma name"`

#### Scenario: show
- GIVEN the same change
- WHEN `openintend show` outlines it
- THEN the criterion's line shows the comma name once, as the intent writes it
- CHECK: `npx vitest run tests/outline.test.ts -t "comma name"`

## Constraint Checks

### Constraint: Specs that are valid today read the same
- CHECK: `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts`
- CHECK: `npx vitest run tests/self.test.ts -t "own repository validates"`

### Constraint: The project's conventions
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`
- CHECK: none (that the parser and validator stay pure and that the documentation (README.md or the page under docs/ that covers it) describes the rule is read in review)

## Assumptions

### Assumption: The longest name wins
The intent does not say what happens when both a comma name and its parts are names of
the same intent. Taking the longest match keeps the comma name servable as written,
and the parts can still be served on their own by naming them in another order or on
separate criteria. Such an intent is unlikely; reporting it as ambiguous would add an
issue code for a case no intent in this repository has.

### Assumption: The matching lives outside the parser
`parseSpec` does not see the intent, so it keeps the text of the `Serves:` line and
the names are resolved by whoever holds the intent. The parser stays pure.
