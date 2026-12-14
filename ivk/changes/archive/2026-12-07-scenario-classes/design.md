# Design: scenario-classes

Every scenario and every constraint check of a `flow: 2` change gets a class: `new`,
`baseline` or `regression`. The classes are derived from the merged spec and the
canonical spec, except a baseline, which the agent declares in the spec with a
reason. They are shown in `fidelity.md`, `show`, `status` and the ledger, and change
no gate.

## The item and its class

An *item* is a scenario (identified by its criterion's name and its own name) or one
`### Constraint:` entry under `## Constraint Checks` (identified by its name). Names
compare without regard to case or runs of whitespace, as elsewhere.

For each item of the merged spec, in this order:

1. **regression**: the canonical spec has an item with the same identity and its
   text is the same, `BASELINE` lines left out on both sides. "The same" is
   `sameText` (`src/fidelity/report.ts`): blank lines and trailing whitespace do not
   count. The text of a scenario holds its `CHECK` lines, so a changed check is a
   changed item. A capability whose canonical intent is in the old format has no
   canonical spec to compare with.
2. **baseline**: the item holds a `- BASELINE: <reason>` line.
3. **new**: everything else.

A regression that holds a `BASELINE` line stays a regression. When that line is the
same as in the canonical item it was published by an earlier archive and means
nothing more; when it is not, `validate` reports it (below).

## The `BASELINE` line

```markdown
#### Scenario: An empty list
- GIVEN no tasks
- WHEN the note is written
- THEN it says "nothing open"
- CHECK: `npx vitest run tests/note.test.ts -t "nothing open"`
- BASELINE: the note has said this since 0.3; this change only adds a heading
```

Matched like `CHECK`: a list item, `baseline:` in any case, outside a fence. It
belongs in a scenario or in a constraint check entry, beside the `CHECK` lines.

`archive` publishes the merged spec as it is: the `BASELINE` lines stay in the
canonical spec, as a record of why the item was taken in. For the next change the
item is a regression either way.

## Validation

`validate` (and so `verify` and `archive`, which validate first) reports, as errors,
on the spec file of a `flow: 2` change:

| Code | When |
|---|---|
| `baseline-without-reason` | a `BASELINE:` line with nothing after the colon |
| `baseline-misplaced` | a `BASELINE:` line outside a scenario or a constraint check entry |
| `baseline-repeated` | a second `BASELINE:` line in one item |
| `baseline-on-regression` | a `BASELINE:` line in an item that is otherwise unchanged from the canonical spec, and that is not the canonical item's own `BASELINE` line |

Each carries the line of the `BASELINE` line. In a complete `spec.md` that is the
file's line. In a `delta.md` it is the line in the delta: the item is found among
the delta's `ADDED` and `MODIFIED` items and the `BASELINE` line inside it. Where the
item cannot be found in the delta the issue has no line and says
"(in the merged spec)", as other merged issues do.

Canonical specs and changes without `flow: 2` are not checked for baselines.

## Modules

- `src/intent/spec-file.ts`: `parseSpec` reads `BASELINE` lines into
  `SpecScenario.baselines` and `ConstraintCheck.baselines` (`{ line, reason }[]`) and
  the misplaced ones into `SpecFile.strayBaselines`. Nothing else changes.
- `src/change/classes.ts` (new). The interface later changes build on:
  - `type ItemClass = 'new' | 'baseline' | 'regression'`
  - `interface ClassedItem { capability; kind: 'scenario' | 'constraint'; criterion: string | null; name; class: ItemClass; reason: string | null; commands: string[]; line }`
    (`line` is in the merged spec; `commands` are the item's `CHECK` commands)
  - `classifyCapability(m: MergedCapability): ClassedItem[]` and
    `classifyItems(merged: MergedCapability[]): ClassedItem[]`, in file order:
    every scenario, then every constraint check entry.
  - `baselineIssues(spec, canonical): Array<Issue & { item }>`, the table above on a
    parsed spec, lines in that spec.
- `src/commands/validate.ts`: adds the baseline issues to the report of a `flow: 2`
  change's `spec.md` or `delta.md`, with the delta's lines for a delta.
- `src/verify/report.ts`: `VRow` gains `class: ItemClass | ''` (set on scenario and
  constraint rows; a constraint without a constraint check entry has none) and
  `reason`; `renderFidelity` adds a `Class` column and a `## Baselines` section;
  `Counts` gains `baselines`, the number of baseline items.
- `src/ledger.ts`: `ArchiveEvent3.baselines?: number`, written after `assumptions`;
  `LedgerRow.baselines: number | null` (`null` when the key is absent).
  `ledger` prints `baselines <n>` or `baselines -`.
- `src/commands/show.ts`: for a `flow: 2` change each scenario and constraint of the
  outline carries `class` (and `reason` for a baseline); the text form adds
  `[new]`, `[regression]` or `[baseline: <reason>]`.
- `src/commands/status.ts`: `status --json` of a `flow: 2` change gains `classes`, one
  entry per item; the text form gains a line `Classes: <n> new, <n> baseline, <n> regression`.
- `src/commands/accept.ts`: the "Changed by this change" line adds the baselines.

## Out of scope

Anything that uses the class to accept or refuse (#213). Stripping `BASELINE` lines
at archive.
