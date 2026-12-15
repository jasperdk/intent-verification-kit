# Design: item-states

Drafted on 2026-12-15 from the owner's request, before approval. The builder adds the
modules and formats below. The approved intent wins where the two differ.

## What exists today

| Thing | Id today | State today | Superseding today |
|---|---|---|---|
| Capability (intent) | folder name, stable | none: present or not | none |
| Outcome, constraint | name, case-insensitive | none | `MODIFIED` rewrites in place; rename = `REMOVED` + `ADDED` |
| Criterion (requirement) | name | none | as above; `Serves:` matches outcomes by name |
| Decision record (`decision-records`, PR #490) | file name | current / superseded | archive marks the old record and names its successor; removing or superseding is named in approved files |

Approvals bind `change.yaml` and `intents/` by hash, plus a base hash of the canonical
intents. The gate already closes with `canonical changed: … altered|removed|added`.

## Approach

### Where ids and states live

*My call:* in a file beside the canonical files, `ivk/intents/<capability>/items.yaml`,
written only by `archive`, one entry per item ever published:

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

Ids are local to a capability (`O`, `C`, `R` plus a counter). Written in full,
an id is `<capability>#O3`. Decision records use `D<n>` in their scope (`project` or the
context) and keep their state in their own record, as `decision-records` defines it.

The reason for a separate file: putting ids into the headings of `intent.md` and
`spec.md` would change every canonical file once. That would close the intent gate of
every open change (`canonical changed`), which the constraint "Introducing ids decides
nothing again" forbids. The base hash must leave `items.yaml` out.

### How a delta names a supersede

A new operation in an intent or spec delta, for example:

```markdown
## SUPERSEDED Outcomes

### Outcome: Merged intent is validated at the higher risk
Supersedes: O8
<new text>
```

The old item leaves the merged file. The new item gets a new id at archive. `MODIFIED`
may carry `Id: <id>` to rename an item and keep its id.

### The drastic-change rule

At `validate` (spec delta), `verify` and `archive`: for each active item the change
modifies, collect the `CHECK:` lines that showed it before (for an outcome or a
constraint, those of the criteria that serve it). If one of them is gone from the merged
spec, or its text differs, the change must hold a `SUPERSEDED` entry for the item. If it
does not, the command refuses with a code (`undeclared-supersede`) and names the check.

Because the spec is written after the intent is approved, the rule can fire only after
approval. Declaring the supersede of an outcome then edits an approved file and the
owner approves again. This is intended: the owner sees the promise change.

### Gates, guard and hooks

- Another archive that supersedes an item this change names closes its gate with
  `canonical changed: <capability>: Outcome "<name>" superseded by <id>`, like `removed`.
- `carried-edits` is unchanged. An edit that supersedes is never carried.
- `items.yaml` and the decision records' state join the protected canonical paths in
  `src/guard/` and `src/hooks/rules.ts`.

### Modules

`src/intent/` (parse `Supersedes:`, `Id:`, the new operation; drastic rule, pure),
`src/archive/verified.ts` (assign ids, write `items.yaml`), `src/change/gates.ts` (new
reason), `src/commands/show.ts`, `status.ts`, `approve` summary, `src/guard/`,
`src/hooks/`, docs (`intents-and-specs.md`, `file-formats.md`, `workflow.md`, command
pages, README).

## Order with other changes

- `decision-records` should be archived first. This change then gives its records ids
  and uses its `current`/`superseded` as `active`/`superseded`.
- `carried-edits` is archived and needs no change. Its tests must still pass.

## Open for the owner

See the pull request: the *My call* lines in the intent and the questions listed there.
