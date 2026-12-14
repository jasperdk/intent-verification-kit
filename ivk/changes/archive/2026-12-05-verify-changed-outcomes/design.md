# Design: verify-changed-outcomes

## Approach

One pure module answers one question: which outcomes and constraints does this change add or modify that its own spec does not cover? `verify`, `archive` and `status` ask it and act on the answer.

## Modules

- `src/change/coverage.ts` (new)
  - `uncoveredItems(change, merged?)`: reads the merged capabilities, the change's intent delta and its spec delta. Returns `{ capability, kind, name }` per uncovered item.
  - `coverageRefusals(change, merged?)`: one refusal line per item, saying where the spec belongs (`spec.md` for a capability without a canonical new-format intent, `delta.md` otherwise).
  - `describeUncovered(item)`: `<capability>: <kind> "<name>"`, used by `status`.
- `src/verify/verify.ts`: `verifyChange` collects the existing "has an intent but no spec" lines and the coverage refusals, and refuses with all of them before validation, hashing or any command.
- `src/archive/verified.ts`: the preflight `check` adds the coverage refusals to its list, so archive refuses with "nothing written".
- `src/status.ts`: `VerifiedInput` gains `uncovered: string[]`. Rule 4 of the next-step table applies when there is no spec or an item is uncovered, and its command becomes `write the spec for what the change alters, then openintend verify <id>`.
- `src/commands/status.ts` fills `uncovered`.

## What counts

- Changed: all items of a complete `intent.md` in the change; `ADDED` and `MODIFIED` items of an intent delta. `REMOVED` items and `REPLACED` elements are not changed items.
- Own spec: all criteria and constraint checks of a complete `spec.md` in the change; of a spec delta, those under `ADDED` and `MODIFIED`, read from the merged spec so a criterion's `Serves:` line is parsed once.
- Names compare trimmed and without case, as elsewhere.

## Behaviour that changes for existing users

- `status` no longer names `openintend verify <id>` for a change without a spec; it names writing the spec first.
- A `low` change whose spec has no criterion for an outcome was accepted by `verify`; it is now refused.
- The refusal for a capability without a spec gains one line per item.

## Out of scope

Judging the quality of a covering criterion; removed items; capabilities already archived with an intent and a spec that disagree.
