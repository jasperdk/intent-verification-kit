# Design: loop-queued

## One decision for status and loop

`ivk status` and `ivk loop` take the next step of a queued change from one function,
moved out of `src/commands/status.ts` (`queueStateOf`, `queuedNext`) so that
`src/commands/loop.ts` calls the same one. `loop` passes the queue facts it reads into
it; neither command keeps a second copy of the rule.

## Order: the queue is read inside the step, never after the stops

Today `statusOf` applies `queuedNext` to the result of `nextStepVerified`, so a current
refusal replaces whatever step came out, including the owner's step for a standing block
or a spent budget. That order must not survive: `queuedNext` must not be read before the
block and budget checks.

The build moves the queue into the step computation:

1. `stepOf` decides as today. A standing block and a closed intent gate come out as the
   owner's step before any run is looked at, queued or not.
2. Where `stepOf` would give `ivk archive <change>` for a queued change, it gives instead:
   - with a refusal for the current queuing commit, the implementer's fix (the text
     `status` prints today);
   - without one, the archive job's step, marked as finished (`stop: 'queued'`, the
     `nothing: the archive job archives …` command).
3. `nextStepVerified` then applies the budget and no-progress rules to that step as to
   any other: the fix is work left, so a spent budget gives the owner's `ivk approve`;
   the finished step is not work left, so the budget never stops a passing queued change.
4. `loopAnswer` maps `stop: 'queued'` to the answer stop with reason `queued`; `runLoop`
   writes no event for it, as for `archived`.

The queue facts (queued, and the refusal that names the current queuing commit) enter
`VerifiedInput` in `verifiedInputOf`, so every caller of `nextStepVerified` sees them.
That makes the refused change the one exception to the canonical rule that a passing
current run is never stopped for the budget (the spec delta modifies that criterion),
and the doc comment of `nextStepVerified` says so. `approve` decides from
`nextStepVerified(verifiedInputOf(change))` (`loopStopped`, the stop lines of the
prompt), so it accepts approving again for that budget stop without a change to
`src/commands/approve.ts`; only `tests/commands/approve.test.ts` gains a test. If the
build finds `approve.ts` must change after all, that file is a `force_high` zone; the
change is `high` already.

`queued` is a reason of the loop answer and of `--json` only. It does not join the stop
reasons `loop.yaml` accepts (`STOP_REASONS` in `src/loop/record.ts` is unchanged), and
the ledger's counts do not move.

## A refusal record that does not read

`readRefusal` in `src/archive/queue.ts` returns null for a `refused.yaml` that does not
read; the job relies on that and keeps it. `verifiedInputOf` reads the record through a
strict reader beside it that throws a `UsageError` naming the file when `refused.yaml`
exists but is not a map with string `queued_at` and `reason`. So `loop` and `status <change>`
exit `2` for it, before anything is appended, and a broken record is never read as
"no refusal", which would answer `stop (queued)`.

## Files

`src/status.ts`, `src/archive/queue.ts` (the strict reader), `src/loop/state.ts`, `src/commands/loop.ts`, `src/commands/status.ts`,
`src/commands/instructions.ts` (the loop contract), `docs/commands/loop.md`,
`docs/commands/status.md` where it shows the queued line, the README's loop notes, and
`tests/commands/loop.test.ts`, `tests/commands/instructions.test.ts`, `tests/commands/approve.test.ts`. None is in a
`force_high` zone.
