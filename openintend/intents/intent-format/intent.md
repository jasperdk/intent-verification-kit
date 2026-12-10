# intent-format

## Intent

An intent file is only useful as a governing artefact if people and tools agree on
what a complete one looks like. Without a checked format, a missing element or a
mistyped heading goes unnoticed until an agent has already filled the gap with a
guess. This capability defines how an intent file in the old format, the one with
Success Criteria and Validation, is read, how a delta to it is applied, and what
`validate` reports for it at each risk class. It succeeds when an author learns about
a structural problem from the tool, before any implementation starts.

The old format is no longer written for new work: changes with `flow: 2` use the
intent-driven format. It is still read for changes without `flow: 2`, for old-format
canonical intents in other projects, and for the records of past archives.

## Domain Context

- **Old format:** an intent file whose elements are Intent, Domain Context, Success
  Criteria, Validation, Constraints and Ethical Considerations.
- **Element heading:** a second-level heading naming one of those six elements.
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

## Outcomes

### Outcome: Six elements recognised
The parser recognises the six element headings of the old format regardless of case,
trailing whitespace or line endings.

### Outcome: Itemised criteria and constraints
The parser returns each `### Criterion:` with its `#### Scenario:` children and each
`### Constraint:` as separate named items.

### Outcome: Code blocks ignored
Headings inside fenced code blocks are not treated as structure.

### Outcome: Requirements scale with risk
For an old-format intent, `validate` requires Intent and Constraints at `low`;
additionally Domain Context, Success Criteria and Validation at `standard`; and all
six elements at `high`.

### Outcome: Canonical capabilities keep their validation risk
`validate` checks a canonical capability at the risk stored in its `capability.yaml`,
uses the project default when none is stored, and lets `--risk` override both.

### Outcome: Stored risk never falls
When a change replaces an existing capability, the risk stored for it is the higher
of the risk it already had (or the project default if none was stored) and the
change's risk.

### Outcome: Deltas describe item-level changes
The parser reads an old-format delta file into its operations: added and modified
criteria with their scenarios, added and modified constraints, removed items by name
with a reason, and replaced prose elements.

### Outcome: A delta is applied to the canonical intent
Applying an old-format delta adds new items after the existing ones, replaces a
modified item whole, deletes a removed item, replaces a prose element whole, and
leaves every other byte of the canonical file unchanged.

### Outcome: Deltas that do not fit are reported
`validate` reports as errors: adding an item whose name already exists, modifying or
removing an item that does not exist, a removal without a reason, an unknown
operation, `## REPLACED` for Success Criteria or Constraints, a delta for a capability
that does not exist, and a capability folder holding both `intent.md` and `delta.md`.

### Outcome: The merged intent is what is validated
For a delta file, `validate` also applies it and checks the merged intent at the
higher of the change's risk and the capability's stored risk.

### Outcome: Criteria are testable
In an old-format intent at `standard` and above, every criterion has at least one
scenario containing WHEN and THEN.

### Outcome: Structural mistakes reported
Duplicate elements, duplicate item names, a missing title, an unfilled required
element and mis-levelled `Criterion`, `Scenario` or `Constraint` headings are reported
as errors.

### Outcome: Machine-readable results
`validate --json` prints a stable JSON document, and `validate` exits `0` when there
are no errors, `1` when there are errors and `2` on a usage error or when no project
or file is found.

### Outcome: Self-validation
`validate` run in this repository exits `0`.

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
This capability describes the intent format with Success Criteria and Validation. The
format with Outcomes and Out of Scope, and the spec file, belong to the
`intent-first-workflow` capability.

### Constraint: One line on failure
When `validate` cannot run it prints one line saying what failed and one saying what to
do next, and no stack trace.
*My call:* this was a line of the old Validation element; it states behaviour, so it
becomes a constraint rather than a scenario of the spec.

## Out of Scope

The intent-driven format (Outcomes, Out of Scope, the spec, `Serves:` and checks) and
its validation: they belong to `intent-first-workflow`. Writing new intents in the old
format: `new` writes only the intent-driven format. Removing the old format, which
belongs to the change that removes the earlier workflow; old-format files stay
readable after it. Converting a project's old-format intents automatically: a change
does it, supplying complete files.

## Ethical Considerations

None specific to this capability. It reads local files chosen by the user, sends
nothing anywhere and makes no decision about people. Its one indirect risk is false
assurance: passing `validate` means a file is structurally complete, not that its
intent is good, and the command's output must not suggest otherwise.
