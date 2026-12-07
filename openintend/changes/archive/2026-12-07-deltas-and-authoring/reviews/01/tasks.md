# Tasks: deltas-and-authoring

This file is the whole approved task list. Progress is recorded in `progress.md`.
Every task is test-first. After each task the full suite passes and
`openintend validate` exits `0` here.

## 1. End lines in the parser

- `endLine` on elements, criteria, scenarios and constraints.
- Tests: ranges for the first, middle and last item of an element; an item followed
  by a fenced block containing headings; a file without a trailing newline; CRLF.

## 2. Parse and check deltas

- `parseDelta`, `checkDelta` in `src/intent/delta.ts`.
- Tests: one per issue code in the design; each operation parsed with its items;
  scenarios kept with their criterion; a removal's reason; operation headings in any
  case; headings inside fences ignored.

## 3. Apply deltas

- `applyDelta`.
- Tests: add, modify and remove a criterion and a constraint; replace each of the
  four prose elements; several operations in one delta; an addition to an element the
  canonical file lacks; every line outside the touched ranges is byte-identical;
  applying then parsing gives the expected item names in order; the result of the
  repository's own `governed-workflow` intent with a one-criterion delta validates.

## 4. Merged intents in validate and digest

- `src/change/merged.ts`; `validate` and the digest use it.
- Tests: `validate` finds `delta.md`; delta issues are reported against the delta
  file with line numbers; the merged intent is validated at the higher risk; a delta
  that removes the only constraint is reported; `intent.md` and `delta.md` together;
  a delta for a missing capability; editing `delta.md` makes the intent approval
  stale; `approve` lists the delta file; existing complete-file projects behave
  exactly as before.

## 5. Reports limited to changed items

- `changedRows`; `fidelity` uses it.
- Tests: each bullet under "Changed items" in the design; a new capability reports
  everything; a delta modifying one of ten criteria reports that criterion and its
  scenarios; a complete file differing in one constraint reports one row;
  whitespace-only differences report nothing; a removal-only change gives an empty
  report with `null` correctness and can be reviewed and archived; evidence entered
  earlier survives a re-run.

## 6. Archive with deltas

- Preflight and publish use merged intents.
- Tests: a delta adding a criterion archives to the merged text with earlier criteria
  byte-identical; a delta with an issue is refused with the project unchanged; stale
  base after archive approval is refused; stored risk never falls; one change with a
  delta for one capability and a complete file for another; the handover walkthrough
  test still passes.

## 7. `accept` needs every row met

- Tests: `recordReview` refuses `accept` with an `unmet` or `partial` row and names
  `accept-deviation`; `accept-deviation` with a reason is recorded; interactively the
  decision is asked again and a corrected answer is recorded; three such answers
  record nothing.
- Update tests and helpers that accepted with rows not met.

## 8. `new`

- `src/templates.ts`, `src/commands/new.ts`.
- Tests: the three scenarios of "A change can be started with one command"; refusals
  for an open ID, a ledger ID and an existing archive folder, each leaving the
  project byte-identical; invalid ID, risk and implementer exit `2`; duplicate and
  nested `--capability`; `validate` fails straight after `new`; filling the templates
  from fixtures makes it pass.

## 9. `status`

- `src/status.ts`, `src/commands/status.ts`.
- Tests: one per row of the next-step table, asserting the command and whose it is;
  the list form with none, one and two open changes; an archived ID; an unknown ID
  exits `2`; `--json` has `gates`, `review`, `report`, `progress`, `next.command`,
  `next.who`; an owner's step is never reported as the implementer's.

## 10. `instructions` and `show`

- Tests: every artefact prints its template; `delta` names every operation; unknown
  artefact exits `2`; `show` for a capability, for a change with a complete file, and
  for a change with a delta (markers `+`, `~`, `-`); a misplaced scenario appears
  under the criterion it sits in; name precedence; `--json` for both.

## 11. Documentation and example

- `examples/handover/README.md`: mention `status` as the way to see what is next, and
  that later changes to the handover capability would use `new` and a delta.
- Extend the walkthrough test: after the archive, start a second change with `new`,
  write a one-criterion delta, take it to archive with the test helpers, and assert
  the canonical intent gained exactly that criterion and the ledger has two events.

## 12. Close this change

- Build, suite, `validate`, installed-binary smoke test on Node 26; record the output
  in `fidelity.md`.
- **Agent:** `fidelity deltas-and-authoring`, fill every row, set the implementation
  reference. Record deviations and findings before the review, not after.
- **Owner:** `fidelity deltas-and-authoring --review`, then
  `approve deltas-and-authoring`.
- **Agent:** `archive deltas-and-authoring`.
