# Design: deltas-and-authoring

This file is the whole approved design for the change.

## Scope

In:

- Delta files: parse, apply, validate, digest, report, archive.
- Fidelity reports limited to changed items, for deltas and for complete files.
- `accept` refused while any row is not `met`.
- `new`, `status`, `instructions`, `show`.

Out, for later changes: a command to set a report row; `--json` for `fidelity`;
renaming items; moving items between capabilities; Amber and Green dials; `init` and
agent skills; hierarchy.

## Delta files

`openintend/changes/<id>/intents/<capability>/` holds either `intent.md` (complete)
or `delta.md`, never both.

```markdown
# Delta: <capability>

## ADDED Criteria

### Criterion: <name>
The system SHALL ...

#### Scenario: <name>
- GIVEN ... WHEN ... THEN ...

## MODIFIED Criteria

### Criterion: <existing name>
<the whole criterion as it should now read, with all its scenarios>

## REMOVED Criteria

### Criterion: <existing name>
<why it is removed>

## ADDED Constraints / ## MODIFIED Constraints / ## REMOVED Constraints

### Constraint: <name>
...

## REPLACED Validation

<the whole element as it should now read>
```

Rules:

- Names match case-insensitively, as duplicates already do.
- ADDED needs a name that does not exist. MODIFIED and REMOVED need one that does.
- A removal's body is its reason and must not be empty.
- `REPLACED` is for Intent, Domain Context, Validation and Ethical Considerations.
- An operation heading may appear once. An empty operation section is an error.
- A delta with no operations is an error.

## Parsing and applying

- `src/intent/parse.ts`: items and elements gain `endLine` (the last line that belongs
  to them), so a range of the canonical file can be replaced.
- `src/intent/delta.ts` (pure):
  - `parseDelta(markdown): Delta` — operations, plus headings it could not place.
  - `checkDelta(delta, canonical: IntentDoc): Issue[]` — the "does not fit" errors.
  - `applyDelta(canonicalText, delta): string` — line-range surgery in this order:
    removals and modifications from the bottom of the file upwards, then additions
    appended after the last item of their element, then replaced elements. If an
    element that receives an addition does not exist, the element is appended at the
    end of the file with its heading.
- Issue codes: `delta-item-exists`, `delta-item-missing`, `delta-removal-without-reason`,
  `delta-unknown-operation`, `delta-replace-not-allowed`, `delta-empty`,
  `delta-duplicate-operation`, `delta-for-new-capability`, `intent-and-delta`.

`src/change/merged.ts` gives every other module one way to ask "what will this
capability's intent be?":

```ts
mergedIntents(change): Array<{
  capability: string;
  source: 'intent' | 'delta';
  text: string;                 // complete file, or canonical with the delta applied
  issues: Issue[];              // delta issues; empty for complete files
  exists: boolean;              // has a canonical intent now
}>
```

## Where merged intents are used

| Module | Change |
|---|---|
| `validate` | For `delta.md`: report `checkDelta` issues against the delta file, then validate the merged text at the higher of change risk and stored risk. Discovery also finds `delta.md`. |
| digest | The intent digest covers every `intent.md` and `delta.md` (path and content). Capabilities are found by either file. |
| `approve` | Lists `delta.md` files among what the plan approval covers. |
| fidelity | Rows come from changed items of the merged intent (below). |
| archive | Preflight validates merged text and refuses on any delta issue; publish writes merged text. |

## Changed items

`changedRows(canonical: IntentDoc | null, merged: IntentDoc): Row[]`:

- No canonical intent: every row, as now.
- Otherwise a row for each criterion whose statement, or whose set of scenarios,
  differs; for each scenario that is new or whose text differs; for each constraint
  that is new or differs; and the ethical row if that element's text differs.
- A modified criterion always brings its scenario rows with it, changed or not,
  because a changed statement can change what its scenarios must show.
- Comparison ignores trailing whitespace and blank-line differences.
- Removed items have no row. A change that only removes items, or only replaces
  Intent, Domain Context or Validation, produces a report with no rows: completeness
  100, correctness and overall `null`. The reviewer still scores consistency and
  alignment.

## `accept` with rows not met

`recordReview` refuses `accept` when any row is not `met`, with a message naming
`accept-deviation`. In the interactive review the decision question treats that as an
invalid answer and asks again, counting towards the three attempts.

## Authoring commands

All four follow the existing pattern: a `run<Name>` function returning a
`CommandResult`, registered in `src/cli.ts`.

**`new <id> [--risk <class>] [--implementer <who>] [--capability <path>]...`**
Defaults: project default risk; implementer `human`. Refuses (exit `1`) an ID that is
open, is in the ledger, or has an archive folder; invalid IDs and invalid performers
are usage errors (exit `2`). Templates are in `src/templates.ts`. Required elements in
the intent template contain only an HTML comment with guidance, which `validate`
already treats as empty. The delta template has every operation as a commented
example and no live operation, so it fails as `delta-empty`.

**`status [change] [--json]`**
`src/status.ts` (pure, given what was read) decides the next step by the first rule
that applies:

| State | Next step | Whose |
|---|---|---|
| Intent or delta has validation errors | fix them (`openintend validate`) | implementer |
| Latest review is `reopen` and plan not re-approved | revise the intent, then `approve <id>` | implementer, then owner |
| Any plan step not current | `openintend approve <id>` | owner |
| No `fidelity.md`, or rows `not addressed` | implement, then `openintend fidelity <id>` and fill the report | implementer |
| Latest review is `correct` with unchanged implementation | correct it and update the reference | implementer |
| No accepting review of the current report | `openintend fidelity <id> --review` | owner |
| Fidelity gate closed | `openintend approve <id> fidelity` | owner |
| Archive gate closed | `openintend approve <id>` | owner |
| Everything current | `openintend archive <id>` | implementer |

An ID that is not open but is in the ledger prints "archived on <date>" and exits `0`.

**`instructions <artefact> [--json]`**
Text in `src/templates.ts` next to the templates, so the two cannot drift apart.

**`show <name> [--json]`**
A change takes precedence over a capability of the same name. Outline lines:
`Criterion: <name>`, indented `Scenario: <name>`, `Constraint: <name>`. For a change,
a marker column: `+` added, `~` modified, `-` removed, blank unchanged; removed items
are listed from the canonical intent.

## Closing this change

Its own three intent files are complete files, because deltas do not exist until it
is built. Its report will therefore be the first one limited to changed items: the
new capability in full, and only the changed criteria of the two replaced ones.
