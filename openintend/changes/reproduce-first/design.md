# Design: reproduce-first

Not approved; the intent wins where the two differ. Refs #217 (tracking: #211). Risk
`high`: `src/change/gates.ts` is in a `force_high` zone, and the stored risk of
`red-before-green` is `high` already.

## What is already there

`red-before-green` (#213) refuses a bound change while any *new* item is not seen red,
and `red-for-the-right-reason` (#215) keeps a crash from counting. So a correcting
change with a new check already has to show it failing. The gap is a correcting change
with **no** new item to show red: with only baselines, regressions or
`CHECK: none` items, `RedStatus.missing` is empty and it verifies and archives.
This change closes that gap with the red runs that exist. It adds no run, no option,
no key in `change.yaml`, no field in `verify.yaml` and no field on the ledger line.

## Approach

`RedStatus` (`src/verify/red.ts`) gains `reproduction`, decided in `redStatus` from the
items it already classes:

| Value | When |
|---|---|
| `not asked` | the change has no `corrects`, or is not bound |
| `seen` | at least one item is `red` |
| `pending` | no item is `red` and `missing` is not empty: the existing refusal and red step apply, unchanged |
| `only removes` | the intent adds or modifies no outcome or constraint (`changedItems` in `src/change/coverage.ts`, exported), `removedItems` is not empty and every item is a regression |
| `missing` | anything else |

The first row that fits wins. Only `missing` refuses, so a change gets either the
existing message or the new one, never both:

- `verify`: `<id>: corrects <ids> but has no check that failed before the correction: …`
  on stderr, exit `1`, the run recorded as it is. `only removes` prints one line on stdout.
- `gate archive`: `no reproduction: corrects <ids>`.
- `archive`: the same refusal as `verify`, beside the red refusals in `check`.
- `status` and `loop` (one next step, `src/status.ts`): with no spec yet, the spec step's
  note starts with the reproduction; with a covering spec and `missing`, the step is to
  write that scenario in the spec, then `openintend verify <id> --red`.
- `--json` of `verify` and `status`: the value, under `reproduction`.

## Decisions

- **Per item, not per delta operation.** #217 suggests allowing a removal when the spec
  delta has `REMOVED` items and no modified ones. Dropping one scenario of a criterion
  is written as a `MODIFIED` criterion, so the rule reads the items that are left.
- **One reproduction per change**, also when it names several changes in `corrects`.
- **The ledger line stays.** It already has `corrects`, `red` and `removed`: a
  correction with `red` 0 is one that only removed.
- **A fault no command can show** has no way through except `openintend block`, which
  hands it to the owner.

## Touches

`src/verify/red.ts`, `src/change/{coverage,gates}.ts`, `src/archive/verified.ts`,
`src/commands/{verify,status}.ts`, `src/status.ts`, `src/templates.ts`, `README.md`,
`docs/workflow.md`, `docs/commands/{new,verify,archive,gate,status}.md`, and tests.
Existing tests that archive a bound correcting change without a new item need one; the
invariant tests' model (`tests/invariants/support/model.ts`) predicts `corrects` and
may need the rule. `examples/handover/` already reproduces first (its red run shows
1 of 1) and should need no change.

`replay-red` (#214) edits `red.ts`, `gates.ts` and `verify.ts` too; neither depends on
the other, and whichever is second merges `main`.
