# Design: check-evidence

## Approach

`verify <change>` (and `archive`, which runs the same code) keeps what each check did
and writes it into the run it records, under `results:`. A check that OpenIntend can
read as a test selection (`placeCheck`, the reader `verify --results` already uses) is
run with Vitest's `json` reporter added, writing to a file in a temporary folder
outside the project. The number of tests that ran is read from that file. A selection
that exits `0` having run no test gets the status `no tests` and fails the run.

The fidelity report gains rows for removed items, a table of check results, and a
list of dropped checks and of checks that ran fewer tests than in the run before. The
archive line on the ledger gains `removed`. `verify --json` and `status --json` carry
the same evidence.

## Modules

- `src/verify/run.ts`: `CheckStatus` gains `no tests`; `CheckResult.tests?: number | null`.
- `src/verify/evidence.ts` (new):
  - `runChangeChecks(commands, cwd, timeoutMs, runner)`: as `runChecks`, but a test
    selection is run as `<command> --reporter=default --reporter=json
    "--outputFile.json=<tmp>/report.json"`. The result keeps the command as written.
    `tests` is the number of tests in the report whose status is `passed` or `failed`
    (skipped, pending and todo did not run); `null` when there is no readable report,
    and for every check that is not a selection. A selection that passed with
    `tests: 0` becomes `no tests`, its tail ending in the reason.
  - `toRecord(result)`: the record of one check, without its output.
  - `removedItems(merged)`: every criterion, scenario and constraint check of a
    canonical spec that the merged spec no longer holds, with the commands it had.
  - `droppedChecks(runs)` and `fewerTests(runs)`: compare the latest run with the
    earlier runs that recorded results.
- `src/verify/record.ts`: `VerifyRun.results?: CheckRecord[]`. Runs without it are
  read as before and have no check results.
- `src/verify/verify.ts`: `verifyChange` uses `runChangeChecks`, records `results`,
  and returns `removed`, `dropped` and `fewer` with the verification.
- `src/verify/report.ts`: `no tests` ranks between `passed` and `failed`;
  `renderFidelity` writes the removed rows (status `removed`), a `Removed:` line, a
  `## Checks` table and a `## Dropped checks` section. `buildRows` is unchanged, so
  `reviewRows`, the accept gate and `countChanged` do not see removed items.
- `src/archive/verified.ts`, `src/ledger.ts`, `src/commands/ledger.ts`: the archive
  line gets `removed` (written last, so every earlier line keeps its bytes);
  `ledger` shows `removed <n>` or `removed -` on a line written before it existed.
- `src/commands/verify.ts`, `src/commands/status.ts`: `--json` adds `removed`,
  `dropped` and `fewer_tests`; the run carries `results` (`null` for a run recorded
  before check results existed).

## Formats

A run in `verify.yaml`:

```yaml
runs:
  - n: 3
    # … the keys runs had before …
    ok: false
    results:
      - command: npx vitest run tests/a.test.ts -t "renamed"
        status: no tests        # passed | failed | timed out | no tests
        exit_code: 0            # null when the command was stopped or never started
        duration_ms: 4210
        tests: 0                # null when not known: never 0 for "not known"
```

The ledger archive line: `…, "run": 3, "run_by": "verify", "removed": 2`. Absent on
earlier lines, which `ledger` shows as `-`.

## Decisions

- Counting needs no new dependency and no change to the user's Vitest config: the
  command-line reporter options override the config for that one run. The report is
  written outside the project so it does not change the checked state.
- A selection whose report cannot be read is judged by its exit code, with `tests:
  null`. Failing it would change what is accepted beyond the no-tests rule.
- A command that mentions vitest but cannot be read as a selection is an ordinary
  check in `verify <change>`, as before (only `verify --results` refuses those).
- A removed item is shown, never counted as unchecked: it opens no acceptance.
- "The run before", for fewer tests, is the latest earlier run that recorded results
  and ran the same command with a known count.

## Out of scope

Project-wide `verify` (with or without `--results`) is unchanged. Test runners other
than Vitest are not counted.
