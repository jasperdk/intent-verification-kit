# Intent Format

## Intent

An intent file is only useful as a governing artefact if people and tools agree on
what a complete one looks like. Without a checked format, a missing element or a
mistyped heading goes unnoticed until an agent has already filled the gap with a
guess. This capability defines how an intent file is read and provides
`openintend validate`, which reports what is missing or malformed for the change's
risk class. It succeeds when an author learns about a structural problem from the
tool, before any implementation starts.

## Domain Context

- **Element heading:** a second-level heading naming one of the six elements.
- **Item:** a criterion (`### Criterion: <name>`), a scenario
  (`#### Scenario: <name>`) or a constraint (`### Constraint: <name>`).
- **Risk class:** `low`, `standard` or `high`. Taken from the `--risk` option, else
  the risk in the enclosing change's `change.yaml` for a file in a change, else the
  risk stored in the capability's `capability.yaml` for a canonical file, else
  `default_risk` in `openintend/config.yaml`.
- **Delta file:** `delta.md` in a change, in place of `intent.md`, for a capability that
  already exists. It holds only what changes, under operation headings.
- **Operation:** `## ADDED Criteria`, `## MODIFIED Criteria`, `## REMOVED Criteria`,
  `## ADDED Constraints`, `## MODIFIED Constraints`, `## REMOVED Constraints`, or
  `## REPLACED <element>` for Intent, Domain Context, Validation and Ethical
  Considerations.
- **Merged intent:** the canonical intent with a delta applied.
- **Issue:** one finding, either an error or a warning, with a code, a message and a
  line number.
- **Project root:** the nearest folder containing `openintend/config.yaml`.

## Success Criteria

### Criterion: Six elements recognised
The parser SHALL recognise the six element headings regardless of case, trailing
whitespace or line endings.

#### Scenario: Windows line endings and lower-case heading
- GIVEN a file with CRLF line endings and the heading `## intent `
- WHEN it is parsed
- THEN the Intent element is found with its text

### Criterion: Itemised criteria and constraints
The parser SHALL return each `### Criterion:` with its `#### Scenario:` children and
each `### Constraint:` as separate named items.

#### Scenario: A criterion with two scenarios
- GIVEN a criterion followed by two scenarios
- WHEN the file is parsed
- THEN the criterion is returned with both scenarios, in order

### Criterion: Code blocks ignored
Headings inside fenced code blocks SHALL NOT be treated as structure.

#### Scenario: An example inside a fence
- GIVEN a Validation element containing a fenced block with the line `## Constraints`
- WHEN the file is parsed
- THEN no second Constraints element is recorded

### Criterion: Requirements scale with risk
`validate` SHALL require Intent and Constraints at `low`; additionally Domain Context,
Success Criteria and Validation at `standard`; and all six elements at `high`.

#### Scenario: Two elements at low risk
- GIVEN a file with only Intent and Constraints
- WHEN it is validated at `low`
- THEN there are no errors

#### Scenario: The same file at standard risk
- GIVEN a file with only Intent and Constraints
- WHEN it is validated at `standard`
- THEN the missing elements are reported as errors

### Criterion: Canonical capabilities keep their validation risk
`validate` SHALL check a canonical capability at the risk stored in its
`capability.yaml`, SHALL use the project default when none is stored, and SHALL let
`--risk` override both.

#### Scenario: A low-risk capability in a standard-default project
- GIVEN a canonical capability with only Intent and Constraints and a stored risk of `low`
- WHEN `openintend validate` is run with no options
- THEN that capability has no errors

#### Scenario: A capability without stored risk
- GIVEN a canonical capability with no `capability.yaml`
- WHEN `openintend validate` is run in a project whose default is `standard`
- THEN it is validated at `standard`

#### Scenario: Stored risk that is not a risk class
- GIVEN a `capability.yaml` whose risk is `severe`
- WHEN `openintend validate` is run
- THEN it exits `2` and names the file

### Criterion: Stored risk never falls
When a change replaces an existing capability, the risk stored for it SHALL be the
higher of the risk it already had, or the project default if none was stored, and
the change's risk.

#### Scenario: A low-risk edit to a standard capability
- GIVEN a canonical capability stored at `standard`
- WHEN a change at risk `low` replaces its intent
- THEN the capability is validated and stored at `standard`

### Criterion: Deltas describe item-level changes
The parser SHALL read a delta file into its operations: added and modified criteria
with their scenarios, added and modified constraints, removed items by name with a
reason, and replaced prose elements.

#### Scenario: One criterion added, one modified
- GIVEN a delta with `## ADDED Criteria` holding one criterion and `## MODIFIED
  Criteria` holding another
- WHEN it is parsed
- THEN both are returned under their operations with their scenarios

#### Scenario: A removal
- GIVEN `## REMOVED Constraints` with `### Constraint: Old rule` and a line of reason
- WHEN it is parsed
- THEN the removal is returned with the name and the reason

### Criterion: A delta is applied to the canonical intent
Applying a delta SHALL add new items after the existing ones, replace a modified item
whole, delete a removed item, replace a prose element whole, and leave every other
byte of the canonical file unchanged.

#### Scenario: Modify one criterion
- GIVEN a canonical intent with three criteria and a delta that modifies the second
- WHEN the delta is applied
- THEN the second criterion and its scenarios are the delta's text and the first and
  third are unchanged

#### Scenario: Replace a prose element
- GIVEN a delta with `## REPLACED Validation`
- WHEN it is applied
- THEN the Validation element is the delta's text and no other element changes

### Criterion: Deltas that do not fit are reported
`validate` SHALL report as errors: adding an item whose name already exists,
modifying or removing an item that does not exist, a removal without a reason, an
unknown operation, `## REPLACED` for Success Criteria or Constraints, a delta for a
capability that does not exist, and a capability folder holding both `intent.md` and
`delta.md`.

#### Scenario: Modifying something that is not there
- GIVEN a delta that modifies a criterion the canonical intent does not have
- WHEN `openintend validate` is run
- THEN an error names the criterion and the delta file

#### Scenario: Delta for a new capability
- GIVEN a `delta.md` for a capability with no canonical intent
- WHEN `openintend validate` is run
- THEN an error says a new capability needs a complete `intent.md`

### Criterion: The merged intent is what is validated
For a delta file, `validate` SHALL also apply it and check the merged intent at the
higher of the change's risk and the capability's stored risk.

#### Scenario: A delta that removes the only constraint
- GIVEN a delta that removes the only constraint of a capability
- WHEN `openintend validate` is run
- THEN the merged intent is reported as having no constraint items

### Criterion: Criteria are testable
At `standard` and above, every criterion SHALL have at least one scenario containing
WHEN and THEN.

#### Scenario: A criterion without a scenario
- GIVEN a criterion with no scenario
- WHEN the file is validated at `standard`
- THEN an error names that criterion

### Criterion: Structural mistakes reported
Duplicate elements, duplicate item names, a missing title, an unfilled required
element and mis-levelled `Criterion`, `Scenario` or `Constraint` headings SHALL be
reported as errors.

#### Scenario: A scenario with three hashes
- GIVEN a scenario written as `### Scenario: <name>`
- WHEN the file is validated
- THEN an error reports the mis-levelled heading with its line number

#### Scenario: An unfilled template
- GIVEN a required element containing only an HTML comment
- WHEN the file is validated
- THEN the element is reported as empty

### Criterion: Machine-readable results
`validate --json` SHALL print a stable JSON document, and `validate` SHALL exit `0`
when there are no errors, `1` when there are errors and `2` on a usage error or when
no project or file is found.

#### Scenario: Run outside a project
- GIVEN a folder with no `openintend/config.yaml` in it or above it
- WHEN `openintend validate` is run
- THEN one line on stderr explains that no project was found and the exit code is `2`

#### Scenario: Warnings only
- GIVEN a project whose only findings are warnings
- WHEN `openintend validate` is run
- THEN the exit code is `0`

### Criterion: Self-validation
`openintend validate` run in the OpenIntend repository SHALL exit `0`.

#### Scenario: The repository checks itself
- GIVEN the OpenIntend repository
- WHEN `openintend validate` is run at its root
- THEN every intent file passes

## Validation

- Unit tests for the parser and the validator, one per issue code.
- Command tests in temporary folders for file discovery, risk resolution, both output
  forms and all three exit codes.
- Edge cases: empty file; CRLF; headings inside ``` and ~~~ fences; archived changes
  are skipped; a path that does not exist; an invalid `--risk` value.
- On failure the command prints a single line and no stack trace.

## Constraints

### Constraint: Pure core
The parser and the validator are pure functions with no file access. Only the command
layer touches the file system.

### Constraint: No Markdown library
Parsing is done in the project's own code. No dependency is added for it.

### Constraint: Complete files remain valid
A change may still hold a complete `intent.md` for a capability, new or existing.
Nothing recorded before deltas existed needs to be rewritten.

### Constraint: Applying is text surgery, not regeneration
A delta is applied by replacing line ranges of the canonical file. The file is never
re-rendered from a parsed form, so wording, spacing and comments outside the changed
items survive.

### Constraint: The old format only
This capability describes the intent format with Success Criteria and Validation. It
is used by changes without `flow: 2` and by canonical intents that have not been
converted. The format with Outcomes and Out of Scope, and the spec file, belong to the
intent-first workflow capability.

## Ethical Considerations

None specific to this capability. It reads local files chosen by the user, sends
nothing anywhere and makes no decision about people. Its one indirect risk is false
assurance: passing `validate` means a file is structurally complete, not that its
intent is good, and the command's output must not suggest otherwise.
