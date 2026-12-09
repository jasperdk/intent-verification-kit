# Design: record-hardening

## Approach

Four small, independent pieces, one per outcome.

**Strict `verify.yaml`.** `readRuns` (`src/verify/record.ts`) checks every run the way
`readEvents` checks `loop.yaml`: a `runFault` per run returns the first thing wrong,
named by the run (`run 2: ok is true but 1 of 2 checks failed`), and `readRuns` throws
it as a `UsageError`, so every command that reads the file exits `2` as it already did
for a file that does not parse. A run agrees with itself when `passed + failed =
checks` and `ok = checks > 0 && failed = 0`, which is how `verifyChange` writes it;
`results:`, when present, must hold `checks` whole entries of which `failed` did not
pass. `published:` must name a recorded run. Unknown keys are left alone. Every
`verify.yaml` in this repository, before and after `check-evidence`, is read by a test.

**Atomic writes.** A new `src/atomic.ts` exports `writeAtomic(file, text)`: write to
`.<name>.<pid>.<random>.tmp` beside the file, `fsync`, close, `rename` over the file;
on any failure the temporary file is removed and the error passes on. It uses only
`node:fs`, `node:path` and `node:crypto`. The four record writers use it:
`appendRun` and `recordPublished` (`verify.yaml`), `appendEvent` (`loop.yaml`),
`saveChange` (`change.yaml`) and `appendLine` (the ledger, which now writes its old
bytes unchanged plus the new line instead of appending in place).

**`verify <change> --list`.** `src/verify/list.ts` builds the check list from the
merged specs (`checkList`) in the order `verify` runs the commands, each with the
scenarios (and their criterion) and constraint checks it serves, and renders it
(`renderCheckList`). `runVerify` returns it before any validation, run or write. JSON:
`{ change, checks: [{ command, items: [{ capability, kind, item, criterion? }] }] }`.
`--list` without a change, or with `--results`, is a usage error (exit `2`); on a
change without `flow: 2` it refuses as `verify` does (exit `1`).

**Help text.** `src/cli.ts` builds the step lists of `gate` and `approve` from
`FLOW2_STEPS` and `STEPS`, names what opens `archive` in each workflow, and shows the
package description as the program description. `tests/help.test.ts` reads the built
binary's help and compares the steps it names with the constants.

## Out of scope

Unknown keys in `config.yaml` (#251), a resumable `archive`, guarding `verify.yaml` in
the hook or the CI guard, and a full export of the merged spec.
