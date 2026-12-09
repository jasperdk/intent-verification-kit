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
| `no tests` | status `no tests`, or a failed selection whose report lists no test that ran and no load failure |
| `no failed test` | a failed selection whose report lists tests that ran, none failed, and no load failure, such as Vitest's unhandled errors or a coverage threshold |
| `not runnable` | exit code `126` or `127` |
| `load failure` | a selection whose report lists a file that failed to load (none of its tests ran, and it is marked failed or has a message); the first line of the message is kept |
| `no report` | a selection whose report cannot be read |

Any other `failed` check is red. A check that is not a test selection is judged by
its exit code alone.

## What the selection run keeps

`runSelection` (`src/verify/evidence.ts`) already reads the report it wrote to count
tests. It also keeps, on the `CheckResult`, the number of failed tests and the first
load failure. A file is a load failure only when none of its tests ran (no assertion
with status `passed` or `failed`) and the report marks it failed or gives a message.
A non-empty `message` alone is not enough: Jest's JSON report fills it with the
failure messages of the file's failed tests, so that rule would class every Jest
assertion failure as a load failure and never count it as red.

One exported helper in `src/verify/results.ts` reads a file entry for both `readOne`
and `runSelection`, so the two readers cannot disagree. For each file it returns two
things:

- `fileError`: today's rule, unchanged. It is the first line of `message` whenever
  `message` is non-empty, or `no test ran` when the file is marked failed with no
  assertions.
- `loadFailure`: the narrower rule above. It is true when `fileError` is set and none
  of the file's tests ran.

`readOne` sets `loadError` from `fileError`, so `answerSelection` (`broken`) and
`failedTests` fail on exactly the files they fail on today. That includes a file
whose tests ran but which still carries a message, such as a Vitest `afterAll` error
after passing tests, or a Jest file with failed tests. `--results`, and every passing
run, see no change.

Only the red run reads `loadFailure`. A file with `fileError` but no `loadFailure` is
judged by its tests in a red run. If one of them failed, the check is red. If none
failed, the reason is `no failed test`.
`testsInReport` keeps its contract.

## The record

On a red run, each check record of `results` that belongs to a new item and is not
red gains `not_red: <reason>`; a red check, and a check run only for a baseline, has
no key. A command shared by a new item and a baseline carries the key when it is not
red. Older red runs have no key and are read
as before (red when `failed`). `runFault` accepts the key only on a red run and only
with a value from the table. Passing runs never carry it.

The red run's output line per item names the reason, and for `not runnable` and
`load failure` adds the last lines of the output (`tail`), which is never recorded.
The fidelity `Red` column shows `error` for an item whose failing checks all have
`not_red` of `not runnable`, `load failure`, `no failed test` or `no report`.

## Touches

`src/verify/{red,evidence,results,run,record,report}.ts`, `README.md` (red runs,
`verify.yaml`), `examples/handover/` only if its red run shows a reason, and their
tests.
