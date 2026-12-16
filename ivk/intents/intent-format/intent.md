# intent-format

## Intent

An intent file is only useful as a governing artefact if people and tools agree on
what a complete one looks like. Without a checked format, a missing element or a
mistyped heading goes unnoticed until an agent has already filled the gap with a
guess. This capability says how `validate` answers for intent files and their deltas,
at which risk, and how a delta is applied. It also says what is left of the old
format, the one with Success Criteria and Validation. It succeeds when an author
learns about a structural problem from the tool, before any implementation starts.

Nothing is written in the old format any more. A project may still hold canonical
intents in it, and the archive does, so it can be read and outlined, and it is
replaced by an intent-driven intent the next time a change touches the capability.

## Domain Context

- **Old format:** an intent file whose elements are Intent, Domain Context, Success
  Criteria, Validation, Constraints and Ethical Considerations.
- **Element heading:** a second-level heading naming one of those six elements.
- **Old item:** a criterion (`### Criterion: <name>`), a scenario
  (`#### Scenario: <name>`) or a constraint (`### Constraint: <name>`) of an old-format
  file.
- **Risk class:** `low`, `standard` or `high`. Taken from the `--risk` option, else
  the risk in the enclosing change's `change.yaml` for a file in a change, else the
  risk stored in the capability's `capability.yaml` for a canonical file, else
  `default_risk` in `openintend/config.yaml`.
- **Delta file:** `delta.md` in a change, in place of `intent.md`, for a capability that
  already exists. It holds only what changes, under operation headings.
- **Operation:** `## ADDED`, `## MODIFIED` or `## REMOVED` followed by Outcomes or
  Constraints, or `## REPLACED <element>` for an element without items.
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

### Outcome: Canonical capabilities keep their validation risk
`validate` checks a canonical capability at the risk stored in its `capability.yaml`,
uses the project default when none is stored, and lets `--risk` override both.

### Outcome: Stored risk never falls
For an existing capability, archive stores the higher of its risk (or the project default
if none was stored) and the change's, unless an approved risk statement says otherwise
(`stored-risk`).

### Outcome: A delta is applied to the canonical intent
Applying a delta adds new items after the existing ones, replaces a
modified item whole, deletes a removed item, replaces a prose element whole, and
leaves every other byte of the canonical file unchanged.

### Outcome: Deltas that do not fit are reported
`validate` reports as errors: adding an item whose name already exists, modifying or
removing an item that does not exist, a removal without a reason, an unknown
operation, `## REPLACED` for Outcomes or Constraints, a delta for a capability that
does not exist or whose canonical intent is in the old format, and a capability folder
holding both `intent.md` and `delta.md`.

### Outcome: The merged intent is what is validated
For a delta file, `validate` also applies it and checks the merged intent at the
higher of the change's risk and the capability's stored risk.

### Outcome: Structural mistakes reported
In an intent-driven intent, duplicate elements, duplicate item names, a missing title,
an unfilled required element and mis-levelled `Outcome` or `Constraint` headings are
reported as errors.

### Outcome: An old-format canonical intent is named, not judged
`validate` reports a canonical intent in the old format with one warning that says the
next change to it supplies a complete intent and spec, and with nothing else. `show`
outlines its criteria, scenarios and constraints.
*My call:* its elements are no longer checked against a risk class. Nobody may edit
such a file, so an error in it could only be answered by replacing it, which is what
the warning already says.

### Outcome: Machine-readable results
`validate --json` prints a stable JSON document, and `validate` exits `0` when there
are no errors, `1` when there are errors and `2` on a usage error or when no project
or file is found.

### Outcome: Self-validation
`validate` run in this repository exits `0`.

### Outcome: An item with no text or a placeholder name is refused
`validate` reports an error, with its line, for an outcome or a constraint in an open change (an intent, a delta or a rule set) whose text is empty once comments are removed, or whose name is still a template placeholder: a name written wholly in angle brackets, such as `<name>`. `status` then names fixing it, not the owner's approval, so an empty item never reaches the owner. *My call:* a canonical file with such an item gets a warning, not an error, so that complete files stay valid; and the `new` interview still skips an empty answer, as `guided-intent` says.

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

### Constraint: One line on failure
When `validate` cannot run it prints one line saying what failed and one saying what to
do next, and no stack trace.
*My call:* this was a line of the old Validation element; it states behaviour, so it
becomes a constraint rather than a scenario of the spec.

## Out of Scope

What an intent-driven intent must contain at each risk class, the spec, `Serves:` and
checks: they belong to `intent-first-workflow`. Writing an intent or a delta in the old
format: nothing does, and a change that holds one is refused. Converting a project's
old-format intents automatically: a change does it, supplying complete files.

## Ethical Considerations

None specific to this capability. It reads local files chosen by the user, sends
nothing anywhere and makes no decision about people. Its one indirect risk is false
assurance: passing `validate` means a file is structurally complete, not that its
intent is good, and the command's output must not suggest otherwise.
