# Design: loop-progress

## Approach

Each round `openintend loop` records also says what the latest verify run failed and
which spec it ran on, read from the run's `results:` (written since `check-evidence`).
When the last rounds since the owner's latest record all hold the same failing checks
on the same spec, and the latest run still fails exactly those checks there, the next
step becomes the owner's with its own stop reason, `no-progress`. How many rounds is
`loop.no_progress_rounds` in `config.yaml`, default `3`.

The stop is computed, never stored: it stands while the latest run still fails the
same checks on the same spec, and goes away by itself when a later run passes or fails
other checks, or when the owner approves again (rounds count from the owner's latest
record, as the budget does). The `stop` event `loop` records names `no-progress`, so
the ledger can count these stops.

## Modules

- `src/loop/progress.ts` (new), pure:
  - `failingOf(run)`: the distinct commands of a run's `results` whose status is not
    `passed`, in run order; `null` for a run without `results`.
  - `roundFacts(run)`: what a round records about the latest run: `{ failing, spec }`
    when the run has results, `{}` otherwise (no run, or a run recorded before check
    results existed).
  - `noProgress(change, events, latest, threshold)`: `{ rounds, from, to, checks }` or
    `null`. It takes the rounds after the owner's latest record, walks back from the
    last one and counts the rounds whose `failing` is non-empty and the same set as the
    latest run's on the latest run's `spec`. The first other round ends the count: one
    without a run, one recorded before rounds held `failing`, one with a passing run or
    another set or spec. `from` and `to` are the round numbers the count covers.
    `null` when the count is below the threshold, or the latest run is missing, has no
    results or failed nothing.
- `src/loop/record.ts`: a `round` may hold `failing` (a list of commands) and `spec`
  (a hash); both are checked when present. `StopReason` gains `no-progress`.
- `src/loop/state.ts`: `loopState` is unchanged; `loopAnswer` passes the new stop on.
- `src/project.ts`: `loopNoProgressRounds(root)` reads `loop.no_progress_rounds`, a
  whole number above zero, default `3`; anything else is a broken project file (exit
  `2`), named like `loop.max_rounds`.
- `src/status.ts`: `VerifiedInput.noProgress?`; `Next.stop` gains `no-progress`.
  `nextStepVerified` hands the change to the owner for no progress under the same
  rule as the budget (only with work left; the budget wins when both hold):
  `openintend approve <id>`, with a note naming the rounds, the checks and
  `openintend block <id> --reason "<text>"`.
- `src/commands/status.ts`: `verifiedInputOf` computes `noProgress`; `status` prints
  it on the `Loop:` line; `status --json` has `loop.no_progress`.
- `src/commands/loop.ts`: a round records `roundFacts`; the stop line for no progress
  names the checks, the rounds and the block command; `--json` adds `no_progress` on
  that stop only.
- `src/commands/approve.ts`: a loop stopped for no progress is a loop stopped: the
  approval is asked, the prompt says why the loop stopped and that approving again
  counts the rounds anew.
- `src/archive/verified.ts`, `src/ledger.ts`, `src/commands/ledger.ts`: the archive
  line gains `no_progress_stops`, the `stop` events with reason `no-progress`,
  written last; `ledger` shows `no-progress stops <n>`, or `-` on a line without the
  key; `ledger --json` rows have `noProgressStops`.
- `src/templates.ts` (`instructions loop`) and `README.md`: the rule, when it ends,
  and that changing a check is no way out.

`gate`, `verify` and `archive` do not call `noProgress`.

## Formats

A round in `loop.yaml`:

```yaml
  - n: 4
    at: 2026-12-04T10:00:00.000Z
    type: round
    run: 3
    failing:                 # the checks run 3 did not pass; [] when it passed
      - npx vitest run tests/handover.test.ts
    spec: 9f2c…              # the hash of the merged spec run 3 checked
```

`config.yaml`:

```yaml
loop:
  max_rounds: 20
  no_progress_rounds: 3
```

The archive line ends in `"no_progress_stops":1`.

## Decisions

- The setting is read from `config.yaml` when `loop` and `status` run, not copied
  into `change.yaml`: the intent calls it a project setting, and an approved file is
  not edited to change it.
- A change whose spec version changed between rounds is moving, by the record: the
  intent asks that a changed check be visible in the record, not that it be refused.
  The round's `spec` shows it, and the rule says it is no way out.
- `loop --json` keeps its six keys on every other answer and adds `no_progress` on a
  stop for no progress, so the canonical `loops` scenario on six keys still holds.
- A failed check is any status but `passed`: `failed`, `timed out` and `no tests`.
