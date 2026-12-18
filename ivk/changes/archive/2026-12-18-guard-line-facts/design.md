# Design: guard-line-facts

## Approach

Rules K and N already rebuild each archived change on a bench, a temporary project made from the base branch, and run `archive`'s read-only `check()` there. Today they use only part of what `check()` finds. Rule K takes the gates, and rule N takes the facts, even when `check()` refused and so made no publish plan. This change makes the guard use all of it:

1. **The refusals are findings (rule K, `approved-archive`).** `check()` keeps its refusals in one list. It now also marks which of them are gates and which depend on the agent's machine. A new export, `benchRefusals(change, date, queued)`, returns the rest. `notApproved` and `notQueuable` report each one as a finding that the label does not cover. For a queued change it uses `archive --queue`'s rules: the checks that are no test selection are added, and the gates stay with `closedGates(change, true)`, so an acceptance the job waits for is still no finding.
2. **No facts without a plan (rule N, `guard-coverage`).** `factsOnBench` returns `{ reason }` when `check()` made no plan, naming what `archive` would refuse. `lineFindings` then gives the one "cannot be worked out again" finding and compares nothing. Facts are therefore compared only when they are all known, and the existing comparison already runs both ways.
3. **Earlier archives of the pull request are on the bench ledger (rule N).** After an archived change is judged, `notApproved` appends the pull request's own line for it to the bench's `ivk/ledger.jsonl`. A later change in the same pull request that corrects it then resolves as it did on the agent's machine. Decision record numbers follow the same order. That line's own facts are judged by rule N in its turn, so trusting it here adds nothing an altered line could use.
4. **A queued archive's bench gets the base ledger (`notQueuable`).** This is the same copy step `notApproved` has.

A base ledger that cannot be read already makes `check()` throw. The guard reports that as "cannot be judged", naming the ledger line. A missing ledger reads as empty. Both now have tests.

## Which refusals are left out

These are left to the agent's machine, because the bench cannot know them:

- `destinationRefusals`: the archive folder on disk, and the date.
- `replayOwed`: it needs git and the working tree. The bench has neither, so it returns nothing there anyway.
- Running the checks: `check()` runs none, and neither does the guard.

The gate refusals (`intent:`, `accept:`, `accept not checked`) are left out of `benchRefusals` because `closedGates` reports them already, with the owner's next step.

## Files

- `src/archive/verified.ts`: `Checked` gets `gates` and `machine` (the refusals of those two kinds), and `benchRefusals` is added. `factsOnBench` returns `{ reason }` when there is no plan.
- `src/guard/approved.ts`: `notApproved` reports the refusals and appends lines to the bench ledger. `notQueuable` copies the ledger and reports the refusals.
- `docs/commands/guard.md`: rules K and N, the bench steps, and a queued archive.
- Tests: `tests/guard/archive-line.test.ts` (rule N, the base ledger, queued correction), the new `tests/guard/archive-refusals.test.ts` (rule K) and `tests/guard/docs.test.ts`.

## Out of scope

- `ledger --check` reading line facts. It follows the chain only.
- The archive job's own guard run. It goes through the same `notApproved`, so it gets this change once its tool is pinned past the merge.
