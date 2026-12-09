# Fidelity: record-hardening

Verified: run 7 at 2026-12-09T12:22:50.222Z, 21 of 21 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| record-hardening | outcome | A verify record that is not whole is refused | A run that disagrees with itself is refused, A run with a missing or mistyped field is refused | passed | yes |  |
| record-hardening | outcome | An interrupted write leaves the old record | Records are written atomically | passed | yes |  |
| record-hardening | outcome | The checks of a change can be listed without running them | verify --list prints the check list | passed | yes |  |
| record-hardening | outcome | Help text describes the commands as they are | Help names the steps the code knows | passed | yes |  |
| record-hardening | criterion | A run that disagrees with itself is refused | ok is true while a check failed, Every command that reads the record exits 2 | passed | yes |  |
| record-hardening | scenario | ok is true while a check failed | `npx vitest run tests/verify/record.test.ts -t "a run whose ok disagrees with its counts is refused"` | passed | yes | new |
| record-hardening | scenario | Every command that reads the record exits 2 | `npx vitest run tests/verify/strict-commands.test.ts` | passed | yes | new |
| record-hardening | criterion | A run with a missing or mistyped field is refused | A field is missing or has the wrong type, Results that disagree with the counts, published names no run | passed | yes |  |
| record-hardening | scenario | A field is missing or has the wrong type | `npx vitest run tests/verify/record.test.ts -t "a run with a missing or mistyped field is refused"` | passed | yes | new |
| record-hardening | scenario | Results that disagree with the counts | `npx vitest run tests/verify/record.test.ts -t "results must be whole and agree with the counts"` | passed | yes | new |
| record-hardening | scenario | published names no run | `npx vitest run tests/verify/record.test.ts -t "published must name a recorded run"` | passed | yes | new |
| record-hardening | criterion | Records are written atomically | A write that fails half way, A process killed while writing, Every record writer writes atomically | passed | yes |  |
| record-hardening | scenario | A write that fails half way | `npx vitest run tests/atomic.test.ts -t "a write that fails half way leaves every record as it was"` | passed | yes | new |
| record-hardening | scenario | A process killed while writing | `npx vitest run tests/atomic.test.ts -t "a process killed while writing leaves either the old record or the new one"` | passed | yes | new |
| record-hardening | scenario | Every record writer writes atomically | `npx vitest run tests/atomic.test.ts -t "every record writer in src writes through writeAtomic\|writeAtomic replaces the whole file"` | passed | yes | new |
| record-hardening | criterion | verify --list prints the check list | A check shared by two items, JSON, Nothing changes, No checks, the earlier workflow, wrong usage | passed | yes |  |
| record-hardening | scenario | A check shared by two items | `npx vitest run tests/verify/list.test.ts -t "verify --list prints each distinct check"` | passed | yes | new |
| record-hardening | scenario | JSON | `npx vitest run tests/verify/list.test.ts -t "verify --list --json gives the check list as JSON"` | passed | yes | new |
| record-hardening | scenario | Nothing changes | `npx vitest run tests/verify/list.test.ts -t "verify --list writes no file, records no run and leaves the loop untouched"` | passed | yes | new |
| record-hardening | scenario | No checks, the earlier workflow, wrong usage | `npx vitest run tests/verify/list.test.ts -t "a change without checks, a change without flow 2, and wrong usage"` | passed | yes | new |
| record-hardening | criterion | Help names the steps the code knows | gate and approve, archive and the package | passed | yes |  |
| record-hardening | scenario | gate and approve | `npx vitest run tests/help.test.ts -t "gate help names the steps\|approve help"` | passed | yes | new |
| record-hardening | scenario | archive and the package | `npx vitest run tests/help.test.ts -t "archive help names what opens it\|the package description"` | passed | yes | new |
| record-hardening | constraint | Valid records stay valid | `npx vitest run tests/verify/record.test.ts -t "strict reading accepts every verify.yaml OpenIntend wrote"`, `npx vitest run tests/loop`, `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`, `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed"` | passed | yes | new |
| record-hardening | constraint | Decisions and exit codes are unchanged | `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/loop.test.ts tests/commands/block.test.ts`, `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts` | passed | yes | new |
| record-hardening | constraint | Listing has no effect | verify --list prints the check list | passed | yes |  |
| record-hardening | constraint | No new runtime dependency | `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node"` | passed | yes | new |
| record-hardening | assumption | What agreeing with itself means |  |  | yes |  |
| record-hardening | assumption | What strict reading leaves alone |  |  | yes |  |
| record-hardening | assumption | Which writes are atomic |  |  | yes |  |
| record-hardening | assumption | --list reads no run |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verify/record.test.ts -t "a run whose ok disagrees with its counts is refused"` | passed | 0 | 1236 ms | 1 |
| `npx vitest run tests/verify/strict-commands.test.ts` | passed | 0 | 3290 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "a run with a missing or mistyped field is refused"` | passed | 0 | 1036 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "results must be whole and agree with the counts"` | passed | 0 | 1085 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "published must name a recorded run"` | passed | 0 | 1133 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "a write that fails half way leaves every record as it was"` | passed | 0 | 1163 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "a process killed while writing leaves either the old record or the new one"` | passed | 0 | 1529 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "every record writer in src writes through writeAtomic\|writeAtomic replaces the whole file"` | passed | 0 | 1299 ms | 2 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list prints each distinct check"` | passed | 0 | 1111 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list --json gives the check list as JSON"` | passed | 0 | 982 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list writes no file, records no run and leaves the loop untouched"` | passed | 0 | 1529 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "a change without checks, a change without flow 2, and wrong usage"` | passed | 0 | 1105 ms | 1 |
| `npx vitest run tests/help.test.ts -t "gate help names the steps\|approve help"` | passed | 0 | 1260 ms | 2 |
| `npx vitest run tests/help.test.ts -t "archive help names what opens it\|the package description"` | passed | 0 | 1273 ms | 2 |
| `npx vitest run tests/verify/record.test.ts -t "strict reading accepts every verify.yaml OpenIntend wrote"` | passed | 0 | 998 ms | 1 |
| `npx vitest run tests/loop` | passed | 0 | 1486 ms | 69 |
| `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"` | passed | 0 | 1051 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed"` | passed | 0 | 1072 ms | 1 |
| `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/loop.test.ts tests/commands/block.test.ts` | passed | 0 | 3328 ms | 76 |
| `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts` | passed | 0 | 3319 ms | 55 |
| `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node"` | passed | 0 | 1201 ms | 1 |

## Dropped checks

None.

## Failures

None.
