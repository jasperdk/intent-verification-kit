# Fidelity: acceptance-binding

Verified: run 4 at 2026-12-10T07:50:11.475Z, 32 of 32 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| acceptance-binding | outcome | An acceptance records the state it was made on | An acceptance holds its accepted state | passed | yes |  |  |
| acceptance-binding | outcome | Accept says whether the files are the verified ones | Accept says whether the files are the verified ones | passed | yes |  |  |
| acceptance-binding | outcome | Archive says whether the accepted files are the published ones | Archive says whether the accepted files are published | passed | yes |  |  |
| acceptance-binding | outcome | The changed files are named where that can be known | The fidelity report names the changed files | passed | yes |  |  |
| acceptance-binding | outcome | The ledger counts what changed after an acceptance | The ledger counts and shows the changed files | passed | yes |  |  |
| acceptance-binding | outcome | Status shows it before the archive | Status shows the accepted files before the archive | passed | yes |  |  |
| acceptance-binding | outcome | The README states what an acceptance covers | The README states what an acceptance covers | passed | yes |  |  |
| acceptance-binding | criterion | An acceptance holds its accepted state | The accepted state is recorded, A later acceptance keeps its own list | passed | yes |  |  |
| acceptance-binding | scenario | The accepted state is recorded | `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance records the accepted state and the hash of each file"` | passed | yes | new | - |
| acceptance-binding | scenario | A later acceptance keeps its own list | `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance of an earlier answer keeps its own list"` | passed | yes | new | - |
| acceptance-binding | criterion | Accept says whether the files are the verified ones | The verified files, Files changed since the run, A run without a state | passed | yes |  |  |
| acceptance-binding | scenario | The verified files | `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files are those the verify run was made on and records it"` | passed | yes | new | - |
| acceptance-binding | scenario | Files changed since the run | `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files changed since the verify run, does not refuse, and records it"` | passed | yes | new | - |
| acceptance-binding | scenario | A run without a state | `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says when the verify run recorded no state"` | passed | yes | new | - |
| acceptance-binding | criterion | Archive says whether the accepted files are published | Unchanged, Unchanged, as JSON, Changed, Changed, as JSON | passed | yes |  |  |
| acceptance-binding | scenario | Unchanged | `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says the files are those the acceptance was made on"` | passed | yes | new | - |
| acceptance-binding | scenario | Unchanged, as JSON | `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json says the files are those the acceptance was made on"` | passed | yes | new | - |
| acceptance-binding | scenario | Changed | `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says files changed after the acceptance, and archives the change"` | passed | yes | new | - |
| acceptance-binding | scenario | Changed, as JSON | `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json names the files changed after the acceptance"` | passed | yes | new | - |
| acceptance-binding | criterion | The fidelity report names the changed files | Named, Cannot be named, A list that does not match | passed | yes |  |  |
| acceptance-binding | scenario | Named | `npx vitest run tests/acceptance-binding/show.test.ts -t "the fidelity report names each file added, changed or removed after the acceptance"` | passed | yes | new | - |
| acceptance-binding | scenario | Cannot be named | `npx vitest run tests/acceptance-binding/show.test.ts -t "where the files cannot be named the report says files changed and that they cannot be named"` | passed | yes | new | - |
| acceptance-binding | scenario | A list that does not match | `npx vitest run tests/acceptance-binding/show.test.ts -t "a list that does not match the accepted state cannot name the files"` | passed | yes | new | - |
| acceptance-binding | criterion | The ledger counts and shows the changed files | Counted, Nothing changed, The verdict summary | passed | yes |  |  |
| acceptance-binding | scenario | Counted | `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line counts the files changed after the acceptance and ledger shows it"` | passed | yes | new | - |
| acceptance-binding | scenario | Nothing changed | `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line of an unchanged acceptance says no file changed"` | passed | yes | new | - |
| acceptance-binding | scenario | The verdict summary | `npx vitest run tests/acceptance-binding/show.test.ts -t "verdict shows the count in its summary"` | passed | yes | new | - |
| acceptance-binding | criterion | Status shows the accepted files before the archive | Unchanged, Changed | passed | yes |  |  |
| acceptance-binding | scenario | Unchanged | `npx vitest run tests/acceptance-binding/show.test.ts -t "status says the files now are the accepted ones"` | passed | yes | new | - |
| acceptance-binding | scenario | Changed | `npx vitest run tests/acceptance-binding/show.test.ts -t "status says files changed after the acceptance, and which"` | passed | yes | new | - |
| acceptance-binding | criterion | The README states what an acceptance covers | Accepted state and the Files line, Where it is shown, The limit | passed | yes |  |  |
| acceptance-binding | scenario | Accepted state and the Files line | `npx vitest run tests/acceptance-binding/docs.test.ts -t "README documents the accepted state and what accept says about the verified files"` | passed | yes | new | - |
| acceptance-binding | scenario | Where it is shown | `npx vitest run tests/acceptance-binding/docs.test.ts -t "README says where a change after an acceptance is shown"` | passed | yes | new | - |
| acceptance-binding | scenario | The limit | `npx vitest run tests/acceptance-binding/docs.test.ts -t "README limit says a change after an acceptance is recorded and shown, not refused"` | passed | yes | new | - |
| acceptance-binding | constraint | No new step for a person | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "files changed after an acceptance leave the accept gate open and ask nobody again"` | passed | yes | new | - |
| acceptance-binding | constraint | Accept and archive decide as before | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change whose files changed after its acceptance is archived with exit 0 when its checks pass"`, `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files changed since the verify run, does not refuse, and records it"`, `npx vitest run tests/commands/accept.test.ts`, `npx vitest run tests/commands/gate.test.ts` | passed | yes | new | - |
| acceptance-binding | constraint | An unchanged project behaves as before | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an unchanged project prints what it printed, apart from the line that says the files are the accepted ones"` | passed | yes | new | - |
| acceptance-binding | constraint | Existing records stay valid | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an acceptance recorded before this change opens the gate and is shown as having no accepted state"`, `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a ledger line written before the count existed shows it as unknown, not as zero\|ledger shows an unknown count as"` | passed | yes | new | - |
| acceptance-binding | constraint | The record holds no file content | `npx vitest run tests/acceptance-binding/record.test.ts -t "the record holds hashes and paths, never the content of a file"` | passed | yes | new | - |
| acceptance-binding | constraint | Changes that ask no acceptance are unaffected | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change below high risk is archived exactly as before\|a high change in which every row is checked asks no acceptance and is archived as before"`, `npx vitest run tests/archive/verified.test.ts` | passed | yes | new | - |
| acceptance-binding | constraint | Nobody is named | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the new fields of the ledger hold counts and name nobody"` | passed | yes | new | - |
| acceptance-binding | constraint | No new runtime dependency | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the runtime dependencies stay commander and yaml"` | passed | yes | new | - |
| acceptance-binding | assumption | The acceptance compared is the one that opened the gate |  |  | yes |  |  |
| acceptance-binding | assumption | The list of files is committed with the acceptance |  |  | yes |  |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance records the accepted state and the hash of each file"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance of an earlier answer keeps its own list"` | passed | 0 | 695 ms | 1 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files are those the verify run was made on and records it"` | passed | 0 | 728 ms | 1 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files changed since the verify run, does not refuse, and records it"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says when the verify run recorded no state"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says the files are those the acceptance was made on"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json says the files are those the acceptance was made on"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says files changed after the acceptance, and archives the change"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json names the files changed after the acceptance"` | passed | 0 | 719 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "the fidelity report names each file added, changed or removed after the acceptance"` | passed | 0 | 723 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "where the files cannot be named the report says files changed and that they cannot be named"` | passed | 0 | 724 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "a list that does not match the accepted state cannot name the files"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line counts the files changed after the acceptance and ledger shows it"` | passed | 0 | 719 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line of an unchanged acceptance says no file changed"` | passed | 0 | 758 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "verdict shows the count in its summary"` | passed | 0 | 878 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "status says the files now are the accepted ones"` | passed | 0 | 818 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "status says files changed after the acceptance, and which"` | passed | 0 | 844 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts -t "README documents the accepted state and what accept says about the verified files"` | passed | 0 | 1000 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts -t "README says where a change after an acceptance is shown"` | passed | 0 | 1859 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts -t "README limit says a change after an acceptance is recorded and shown, not refused"` | passed | 0 | 1002 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "files changed after an acceptance leave the accept gate open and ask nobody again"` | passed | 0 | 1140 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change whose files changed after its acceptance is archived with exit 0 when its checks pass"` | passed | 0 | 1139 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts` | passed | 0 | 2962 ms | 32 |
| `npx vitest run tests/commands/gate.test.ts` | passed | 0 | 1610 ms | 16 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an unchanged project prints what it printed, apart from the line that says the files are the accepted ones"` | passed | 0 | 1053 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an acceptance recorded before this change opens the gate and is shown as having no accepted state"` | passed | 0 | 981 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a ledger line written before the count existed shows it as unknown, not as zero\|ledger shows an unknown count as"` | passed | 0 | 910 ms | 2 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "the record holds hashes and paths, never the content of a file"` | passed | 0 | 825 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change below high risk is archived exactly as before\|a high change in which every row is checked asks no acceptance and is archived as before"` | passed | 0 | 948 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts` | passed | 0 | 1772 ms | 43 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the new fields of the ledger hold counts and name nobody"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the runtime dependencies stay commander and yaml"` | passed | 0 | 752 ms | 1 |

## Dropped checks

None.

## Failures

None.
