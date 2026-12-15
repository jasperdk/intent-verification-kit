# Design: item-states

Drafted on 2026-12-15 from the owner's request. The owner answered the open questions the
same day; their answers are marked *Owner's choice*. The builder adds the modules and
formats below. The approved intent wins where the two differ.

## What exists today

| Thing | Id today | State today | Superseding today |
|---|---|---|---|
| Capability (intent) | folder name, stable | none: present or not | none |
| Outcome, constraint | name, case-insensitive | none | `MODIFIED` rewrites in place; rename = `REMOVED` + `ADDED` |
| Criterion (requirement) | name | none | as above; `Serves:` matches outcomes by name |
| Decision record (`decision-records`, archived) | name in its scope | current / superseded / removed | `Supersedes: <name>` on the new decision, named under `decisions.supersede` / `decisions.remove` in `change.yaml`; `approve` prints a line per name; `archive` marks the record `Superseded by: …` |

Approvals bind `change.yaml` and `intents/` by hash, plus a base hash of the canonical
intents. The gate already closes with `canonical changed: … altered|removed|added`.

## Owner's choices (2026-12-15)

1. A drastic change is a change to what an item promises. A rewording, a rename, or a
   moved or renamed test is not one. It must be decidable.
2. Requirements are the criteria of a spec.
3. Four states: `proposed` (derived, not stored), `active`, `superseded`, `removed`.
   No `deprecated`.
4. Ids live in a side file: `<capability>#O3`, `#C2`, `#R5`; decisions `D<n>`.
5. Contexts, rule sets and scenarios get no ids now.
6. Build on `decision-records` (now archived) and reuse its current/superseded.

## How "drastic" is decided

No tool can tell from text whether new words keep a promise. The rule therefore splits
the decision between the tool and the owner:

1. **The tool removes what never counts.** It compares the item's *promise*: its body
   without the heading name, normalised whitespace, without `CHECK:`, `BASELINE:` and
   `REPLAY:` lines, and with the edits of other archives that the change carries word for
   word (the comparison `carried-edits` already makes). If the promise is equal, the edit
   is a revision and nobody is asked. This covers renames, re-wrapping, and moved or
   renamed tests.
2. **The owner decides intent items.** A change supersedes or removes an outcome or a
   constraint only by naming its id in `change.yaml`, as `decision-records` does for
   decisions:

   ```yaml
   items:
     supersede:
       - intent-format#O8
     remove:
       - intent-format#C3
   ```

   The new item in the delta says `Supersedes: O8`. Every other changed item whose
   promise differs is shown at `approve` as a revision, old text beside new. Approving
   the change approves that classification. `validate` and `archive` refuse a
   `Supersedes:` that is not named (`item-unnamed`), a named id that is not active
   (`item-not-active`), and a named id that no item supersedes (`item-named-unused`):
   the same three codes as decisions use, under `item-`.
3. **Criteria follow what they serve.** The tool forces a supersede when a criterion's
   `Serves:` names another item than before, or when the item it serves is superseded.
   Otherwise the spec delta may declare `Supersedes: R5`; the agent decides, and
   the fidelity report lists every criterion that was revised or superseded. Specs
   are not approved, so naming them in `change.yaml` would only add re-approvals.

*My call:* point 2 makes "drastic" decidable by the owner's approval of a named list,
not by a text rule. A text rule that called every non-trivial rewording drastic would
go against the owner's choice 1. One that called no rewording drastic would let a
changed promise through.

## Where ids and states live

`ivk/intents/<capability>/items.yaml`, written only by `archive`, one entry per item ever
published:

```yaml
- id: O3
  kind: outcome
  name: Six elements recognised
  state: active          # active | superseded | removed
  since: <change id>
  ended_by: <change id>  # superseded and removed only
  successor: O9          # superseded only
  text_in: ivk/changes/archive/<date>-<change>/...   # where its last text is kept
```

Ids are local to a capability (`O`, `C`, `R` plus a counter that never goes back).
Decision records keep their files and their format unchanged, `Superseded by:` mark
included. Their ids go in a side file per scope, `ivk/decisions/items.yaml` for the
project and `ivk/contexts/<context>/decisions/items.yaml` for a context, with the same
entry shape (`kind: decision`, `D<n>` counted in that scope). The state in that file
follows the record: `active` where `decision-records` says current, `superseded` or
`removed` where archive marked it. The record stays the source of its own state.

Why a side file: putting ids into the headings of `intent.md` and `spec.md` would change
every canonical file once. That would close the intent gate of every open change
(`canonical changed`), which the constraint "Introducing ids decides nothing again"
forbids. The base hash must leave `items.yaml` out. For decision records the side
file also keeps the constraint "Decisions keep their records": no record under
`ivk/decisions/**` is rewritten to give it an id.

`Serves:` and delta operations accept an id (`Serves: O3`) as well as a name. A
`MODIFIED` item may carry `Id: O3` to rename the item and keep its id.

## Gates, guard and hooks

- Another archive that supersedes an item this change names closes its gate with
  `canonical changed: <capability>: Outcome "<name>" superseded by <id>`, like `removed`.
- `carried-edits` is unchanged. Carried words are left out of the promise comparison,
  and an edit that supersedes something is never carried.
- Every `items.yaml` (beside canonical intents, under `ivk/decisions/` and under a
  context's `decisions/`) joins the protected canonical paths in `src/guard/` and
  `src/hooks/rules.ts`. `items:` in `change.yaml` is an approved fact, like `decisions:`.

## Modules

`src/intent/` (parse `Supersedes:`, `Id:`, ids in `Serves:`; the promise comparison,
pure), `src/change/` (the `items:` key), `src/archive/verified.ts` (assign ids, write
`items.yaml` for intents and for decisions), `src/change/gates.ts` (new reason), `src/commands/show.ts`,
`status.ts`, the `approve` summary, `src/fidelity/` (the criteria list), `src/guard/`,
`src/hooks/`, and the docs (`intents-and-specs.md`, `file-formats.md`, `workflow.md`,
`decisions.md`, command pages, README).

## As built

Where the build differs from the approach above, and why:

- **No `## SUPERSEDED` operation.** A supersede is a `MODIFIED` item with a
  `Supersedes: <id>` line, and a rename a `MODIFIED` item with an `Id: <id>` line: both
  find the canonical item by its id (`src/items/delta.ts`) and leave the delta's
  application as it was. Neither line is published.
- **`items.yaml` only once it is needed.** Without one, a capability's ids follow the order
  of its items (`deriveEntries`). `archive` writes the file when that order would give an
  item another id, or the capability has one already (`ItemPlan.write`). Writing a file for
  every capability at once would be a canonical write that no archive of the base branch
  makes, which the guard (built from the base branch) refuses; this way the archive of
  `item-states` itself writes none.
- **The last text is in the entry** (`text:`), not a path to an archive folder: one file
  says everything about an ended item, and later archives never change an ended entry.
- **Decision ids have no file.** The canonical spec of `decision-records` says an archive
  writes nothing under `ivk/decisions/` but records ("Two archives write no shared file"), and
  a scope's `items.yaml` would be such a file. So a record's `D<n>` follows the order in which
  the ledger published the records of its scope, then their paths; its state is its record's
  own mark. The ledger only grows and a record is never deleted, so an id never moves, and no
  record changes. This differs from the approved intent's "kept in a file beside the
  canonical files" for decisions; the pull request names it for the owner.
- **Where the rule lives.** `src/items/plan.ts` (`planItems`) works out, per capability,
  what is proposed, revised (with whether the promise changed), superseded (declared or
  forced for a criterion) and removed, and the entries afterwards. `src/items/change.ts`
  turns that into the refusals (`item-unnamed`, `item-not-active`, `item-named-unused`),
  the approve summary lines, the `Items:` line of `status` and the `## Criteria` section of
  the fidelity report.
