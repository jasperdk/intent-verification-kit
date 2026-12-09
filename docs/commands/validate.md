# `openintend validate [path] [--risk <class>] [--json]`

Checks intents, specs and deltas against the rules above and the elements their risk
requires.

- Without `path`: every intent and spec under `openintend/intents/` and every open
  change, including each `delta.md` in a change's `intents/` or `specs/` folder. A
  `delta.md` anywhere else is ignored. `config.yaml` is checked too, every
  [key](../file-formats.md#config-keys) and the [zones](../workflow.md#zones-the-autonomy-boundary) under
  `force_high`, reported against `openintend/config.yaml`. A `default_risk` that is
  not a risk class stops the run there: only the config is reported, the summary ends
  `intent files not checked: fix default_risk first`, `--json` adds
  `"skipped": "default_risk"`, and `validate` exits `1`. The project's own
  [guidance](instructions.md#project-guidance) is checked too: each file in
  `openintend/templates/` and `openintend/instructions/` whose name the folder does
  not accept (`guidance-unknown-file`), and each `intent`, `delta` or `spec` template
  with a section or heading its parser cannot place (`template-unreadable`), reported
  against the file with `"risk": null`. Only a template's structure is checked, not
  its placeholder or empty content; `design` and `tasks` templates are accepted as
  written.
- With `path`: that file, or every `intent.md`, `spec.md`, change `delta.md` and change
  `change.yaml` under that folder.
- In a change, the intent and the spec are checked merged with the canonical files, at
  the change's effective risk. The spec is checked against the merged intent. Issues
  are reported against the change's file; issues of the merged file have no line and
  end `(in the merged intent)` or `(in the merged spec)`. A change that alters the
  intent but keeps the canonical spec has that spec checked against the changed
  intent, and its issues are reported against the change's intent file. A change that
  keeps the canonical intent (a spec-only change, or a capability named only under
  `capabilities:`) has that intent checked at the same risk; for a capability with no
  file in the change, the issues go against `change.yaml`, and only when `change.yaml`
  is validated: project-wide, or a folder or path that holds it.
- A canonical intent is checked at its stored risk, or the project default.
- A canonical intent with `Success Criteria` or `Validation` is old-format: it is
  checked by the old rules and gets the warning `old-format`. One with `Outcomes` or
  `Out of Scope`, or with a `spec.md` beside it, is checked by the new rules, and so is
  that `spec.md`. One with neither is checked by the old rules, without the warning.
- `--risk` checks everything at the given class instead. It is a diagnostic; it does
  not change what `verify` or `archive` require.

Output is one line per issue, `path:line level code message`, then a summary. Exit `1`
if there is any error; warnings do not fail. `--json` prints
`{ "files": [{ "path", "risk", "issues" }], "errors", "warnings" }`.

| Code | Level | Meaning |
|---|---|---|
| `missing-title` | error | No `# <Capability>` or `# Spec: <capability>` title |
| `missing-element` | error | A required element is absent |
| `empty-element` | error | A required element has no content |
| `duplicate-element` | error | An element heading appears twice |
| `duplicate-item` | error | Two items of one kind share a name |
| `unknown-heading` | warning | A `##` heading that is not one of the elements |
| `mislevelled-heading` | error | An item heading at the wrong level or place; in a delta, also any heading whose text would not be applied (an extra `#` title, or a heading outside every operation and item), any text under an operation that no item holds, and any text between the title and the first operation other than HTML comments |
| `scenario-in-intent` | error | A scenario heading or a `GIVEN`/`WHEN`/`THEN` line in an intent |
| `no-outcome`, `no-outcome-or-constraint` | error | The intent has no outcome (standard, high), or neither an outcome nor a constraint (low) |
| `criterion-without-serves` | error | A criterion without a `Serves:` line |
| `unknown-serves`, `unknown-constraint` | error | A `Serves:` name, or a Constraint Checks item, that the intent lacks |
| `outcome-not-served`, `constraint-not-covered` | error | An outcome no criterion serves (standard, high); a constraint neither served nor listed |
| `criterion-without-scenario`, `scenario-not-testable` | error | A criterion without a scenario; a scenario without `WHEN` or `THEN` |
| `scenario-without-check`, `constraint-without-check` | error | A scenario, or a Constraint Checks item, without a `CHECK:` line |
| `check-malformed`, `scenario-check-none` | error | A `CHECK:` line that is neither one command in backticks nor `none (reason)`; `none` in a scenario |
| `baseline-without-reason`, `baseline-repeated` | error | A `BASELINE:` line with no reason; a second one in one item (`flow: 2` changes only; in a `delta.md` the line is the delta's) |
| `baseline-misplaced` | error | A `BASELINE:` line outside a scenario and a constraint check entry |
| `baseline-on-regression` | error | A `BASELINE:` line on an item that is otherwise the same as in the canonical spec, and not the canonical item's own line |
| `criterion-not-normative` | warning | A criterion says neither `SHALL` nor `MUST` |
| `then-names-code` | warning | A scenario's `THEN` line names a source file or a code-shaped call instead of what can be observed |
| `spec-without-intent` | error | A spec, or a capability under `capabilities:`, with no intent in the change or under `openintend/intents`; a capability with no file in the change is reported against `change.yaml` |
| `delta-item-exists` | error | ADDED names an item the canonical file already has |
| `delta-item-missing` | error | MODIFIED or REMOVED names an item the canonical file lacks |
| `delta-removal-without-reason` | error | A REMOVED item has no reason |
| `delta-unknown-operation` | error | A `##` heading in a delta that is not an operation |
| `delta-replace-not-allowed` | error | REPLACED names an element that is not a prose element |
| `delta-empty` | error | A delta with no operations, or an operation with nothing in it |
| `delta-duplicate-operation` | error | An operation heading appears twice |
| `delta-for-new-capability` | error | A delta for a capability with no canonical file: use the complete file |
| `intent-and-delta` | error | A capability folder holds both a complete file and `delta.md` |
| `force-high-invalid` | error | `force_high` in `config.yaml` is not a list of path patterns, or an entry is not a valid pattern (empty, starts with `/`, holds a backslash, an empty segment or a `.` or `..` segment) |
| `force-high-no-match` | warning | A pattern under `force_high` matches no file of the project |
| `config-unknown-key` | warning | A key of `config.yaml` that is not a [known key](../file-formats.md#config-keys), at the top level or under `verify:` or `loop:`; names the nearest known key when one is within two edits |
| `config-invalid-value` | error | A value of a key in `config.yaml` that the command reading it refuses, with that command's message |
| `config-not-read` | warning | A key of `config.yaml` that is designed but not read by this version |
| `config-unknown-version` | warning | `version` in `config.yaml` is not `1` |
| `guidance-unknown-file` | error | A file in `openintend/templates/` that is not `intent.md`, `delta.md`, `spec.md`, `design.md` or `tasks.md`, or in `openintend/instructions/` that is not `<artefact>.md`; also anything there that is not a file |
| `template-unreadable` | error | A project template for `intent`, `delta` or `spec` with a section its parser does not know or a heading it cannot place; the message is the parser's |
| `reserved-capability-name` | error | A capability path, in a change (`intents/`, `specs/` or `capabilities:`, reported against `change.yaml`) or under `openintend/intents`, has a segment named `intent.md`, `delta.md`, `spec.md` or `capability.yaml` |
| `old-format` | warning | A canonical intent in the old format; the next change to it must supply a complete `intent.md` and `spec.md` |
| `delta-against-old-format` | error | A delta for a capability whose canonical intent is old-format |
| `old-format-needs-complete-files` | error | A change touches an old-format capability without a complete `intent.md` and `spec.md` |
| `wrong-format-for-flow` | error | An old-format intent in a `flow: 2` change; an intent-first intent, a spec or a spec delta in a change without `flow: 2`; a canonical spec beside an old-format intent |

Old-format intents and changes without `flow: 2` also get the codes listed under
[the earlier workflow](../earlier-workflow.md).
