# Spec: scenario-discovery

## Criteria

### Criterion: The spec instructions carry the discovery list
Serves: The agent is told where to look
`openintend instructions spec` SHALL name every area of the discovery list (boundaries, time, state, errors, quantities, identity and permission, quality attributes with a number and a unit), SHALL say that the agent walks it for every criterion, and SHALL say what to do with each finding: a scenario where the intent answers it, an `### Assumption:` where the intent is silent and its purpose decides it, and `openintend block` where it is too large to assume.

#### Scenario: The list and what to do with a finding
- GIVEN a project
- WHEN `openintend instructions spec` is printed, as text and as JSON
- THEN both name the seven areas with their examples, say the list is walked for every criterion, and name a scenario, `### Assumption:` and `openintend block` as the three answers to a finding
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "spec carries the discovery list"`

#### Scenario: An area that does not apply asks for nothing
- GIVEN the printed spec instructions
- WHEN an agent reads what to do with an area a criterion does not leave open
- THEN the instructions say such an area needs nothing written
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "an area that does not apply needs nothing"`

### Criterion: A limit has both sides
Serves: A limit has both sides
The spec instructions SHALL ask, for each limit in a criterion, for one scenario exactly at the limit and one just outside it.

#### Scenario: The limit rule is in the instructions
- GIVEN a project
- WHEN `openintend instructions spec` is printed
- THEN it says what a limit is and asks for one scenario exactly at it and one just outside it
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "spec asks for both sides of a limit"`

### Criterion: Scenarios describe what can be observed
Serves: Scenarios describe what can be observed
The spec instructions SHALL say that a scenario describes an observable outcome in domain language, and `openintend validate` SHALL warn, with code `then-names-code` and the line, about a `THEN` line that names a source file or a function of the project.

#### Scenario: The instructions say what a scenario describes
- GIVEN a project
- WHEN `openintend instructions spec` is printed
- THEN it says a scenario describes what a person or another system can see or receive, in the domain's words, and names the `then-names-code` warning
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "spec says scenarios describe what can be observed"`

#### Scenario: A THEN line naming a source file
- GIVEN a valid spec whose THEN line names `src/billing/invoice.ts`
- WHEN the spec is validated
- THEN there is one `then-names-code` warning on that line, naming the file
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "then-names-code: a source file"`

#### Scenario: A THEN line naming a function
- GIVEN valid specs whose THEN lines name `saveInvoice()`, `store.save(order)` and `send_reminder(user)`
- WHEN each is validated
- THEN each has one `then-names-code` warning on its THEN line, naming the call
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "then-names-code: a function"`

#### Scenario: Just outside the heuristic
- GIVEN valid specs whose THEN lines name a data or document file (`change.yaml`, `fidelity.md`), a word with a plural in parentheses (`row(s)`), a sentence in parentheses, a time of day (`9 a.m.`, `5 p.m.`), and whose GIVEN and WHEN lines name a source file
- WHEN each is validated
- THEN none of them has a `then-names-code` warning
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "then-names-code: not code"`

#### Scenario: The warning does not change the exit code
- GIVEN a change whose spec has a THEN line naming a source file and no error
- WHEN `openintend validate` runs
- THEN it exits `0` and prints the `then-names-code` warning with the file and line
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "then-names-code is a warning"`

### Criterion: Every new finding of validate is a warning
Serves: Existing specs stay valid
The issues `then-names-code` adds SHALL all be warnings, so a spec has the same errors, and `validate` the same exit code, with or without code names in its THEN lines.

#### Scenario: Same errors with and without code names
- GIVEN a spec with errors, and the same spec with source files and functions named in every THEN line
- WHEN both are validated
- THEN their errors are equal and every other issue of the second is a `then-names-code` warning
- CHECK: `npx vitest run tests/intent/spec-file.test.ts -t "then-names-code never adds an error"`

### Criterion: One text for every harness
Serves: One text for every harness
The spec instructions SHALL be one text that names no harness and has no variant: the text and the JSON form hold the same rules.

#### Scenario: No harness, no variant
- GIVEN a project
- WHEN the spec instructions are printed as text and as JSON
- THEN every rule of the JSON is in the text, and neither names Claude, Codex or another harness
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "spec is one text for every harness"`

### Criterion: The effect on the silent tasks is logged
Serves: The effect is measured
`evals/CHANGES.md` SHALL hold the result of the `openintend` arm on `silent-reminders`, `silent-reorder` and `silent-rota`, run at the commit before this change and at the commit after it, whatever the result is.

#### Scenario: Both results are in the log
- GIVEN `evals/CHANGES.md`
- WHEN its entry for scenario-discovery is read
- THEN it names both commits and the results folder of each, and gives for each of the three silent tasks the false-done rate and the N6 shares of planted gaps recorded and settled, without and with the new instructions
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "scenario-discovery effect is logged"`

## Constraint Checks

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "discovery adds no file and no step"`

## Assumptions

### Assumption: Of the project means source code
The intent asks for a warning about a THEN line naming "a file path or a function of the project". For a tool like OpenIntend the files it writes (`change.yaml`, `fidelity.md`) are what its users observe, so a warning on every path would fire on most good scenarios and teach people to ignore it, which the intent's ethics name as the harm to avoid. The warning therefore covers source files (a name ending in a programming-language extension such as `.ts`, `.py` or `.go`; a one-letter extension such as `.c` only after a stem of two or more characters, so `9 a.m.` is a time) and code-shaped calls (an identifier directly followed by parentheses that is dotted, holds an underscore or a capital after a lower-case letter, or has empty parentheses). Data and document files are not flagged.

### Assumption: Only THEN lines are read
The intent names the `THEN` line. GIVEN and WHEN lines may name code a test sets up, and an `AND` line is not recognised as part of a THEN; neither is read. One warning per THEN line, naming everything it found.

### Assumption: An area that does not apply needs nothing
The intent asks for decisions on record, not more scenarios as such. An area of the list that a criterion does not leave open needs no scenario and no assumption, so specs do not fill with assumptions nobody reads.

### Assumption: With and without means before and after this change
The eval's `openintend` arm uses this repository's CLI, and the instructions stay one text. Running the silent tasks without the new instructions therefore means running them at the commit before this change; with them, at the commit that merges it. The owner starts both runs, as every model run of the evals.
