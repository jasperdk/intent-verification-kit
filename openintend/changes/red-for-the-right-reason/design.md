# Design: red-for-the-right-reason

Not approved; the intent wins where the two differ. Built on top of `red-before-green`
(#213), which must be on `main` first: this change only narrows its "what counts as
red".

## Approach

One pure function decides whether a failed check of a new item is red:
`redReason(result)` in `src/verify/red.ts` (the file `red-before-green` adds). It reads
the `CheckResult` `verify` already has and returns `null` (red) or a reason. Every
reader of red (the red run's `ok`, its output, `redStatus`, the fidelity `Red` column)
goes through it. Passing runs never call it.

## The reasons

| Reason | When |
|---|---|
| `passed` | status `passed` |
| `timed out` | status `timed out` |
| `no tests` | status `no tests`, or a selection whose report lists no failed test and no load failure |
| `not runnable` | exit code `126` or `127` |
| `load failure` | a selection whose report lists a file that failed to load; the first line of its message is kept |
| `no report` | a selection whose report cannot be read |

Any other `failed` check is red. A check that is not a test selection is judged by
its exit code alone.

## What the selection run keeps

`runSelection` (`src/verify/evidence.ts`) already reads the report it wrote to count
tests. It also keeps, on the `CheckResult`, the number of failed tests and the first
load failure, read with the same per-file logic `readOne` (`src/verify/results.ts`)
uses for `loadError`. That logic moves into one exported helper both use, so the two
readers cannot disagree. `testsInReport` keeps its contract.

## The record

On a red run, each check record of `results` that is not red gains
`not_red: <reason>`; a red check has no key. Older red runs have no key and are read
as before (red when `failed`). `runFault` accepts the key only on a red run and only
with a value from the table. Passing runs never carry it.

The red run's output line per item names the reason, and for `not runnable` and
`load failure` adds the last lines of the output (`tail`), which is never recorded.
The fidelity `Red` column shows `error` for an item whose failing checks all have
`not_red` of `not runnable`, `load failure` or `no report`.

## Touches

`src/verify/{red,evidence,results,run,record,report}.ts`, `README.md` (red runs,
`verify.yaml`), `examples/handover/` only if its red run shows a reason, and their
tests.
