# Fidelity: carried-edits

Verified: run 11 at 2026-12-14T20:42:26.803Z, 14 of 14 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| carried-edits | outcome | A carried edit keeps the approval | A change that only carries another archive's edit keeps its approval | passed | yes |  |  |
| carried-edits | outcome | Anything else asks again | Any other difference closes the gate as today | passed | yes |  |  |
| carried-edits | outcome | The owner sees what was carried | The carried edits are named | passed | yes |  |  |
| carried-edits | criterion | A change that only carries another archive's edit keeps its approval | A delta takes over the archive's rewording, A complete intent takes over the archive's rewording, Two archives one after the other, The merge of the texts | passed | yes |  |  |
| carried-edits | scenario | A delta takes over the archive's rewording | `npx vitest run tests/carried-edits/gate.test.ts -t "a delta that takes over an archive's rewording keeps its approval"` | passed | yes | new | run 8, replayed |
| carried-edits | scenario | A complete intent takes over the archive's rewording | `npx vitest run tests/carried-edits/gate.test.ts -t "a complete intent that takes over an archive's rewording keeps its approval"` | passed | yes | new | run 8, replayed |
| carried-edits | scenario | Two archives one after the other | `npx vitest run tests/carried-edits/gate.test.ts -t "the edits of two archives in a row are carried"` | passed | yes | new | run 8, replayed |
| carried-edits | scenario | The merge of the texts | `npx vitest run tests/carried-edits/merge.test.ts -t "an edit with an unchanged word on each side is carried beside the change's own words"` | passed | yes | new | run 8, replayed |
| carried-edits | criterion | Any other difference closes the gate as today | A word of the change's own beside a carried edit, A fact of change.yaml, An edit that is not carried exactly, An edit next to the change's own words | passed | yes |  |  |
| carried-edits | scenario | A word of the change's own beside a carried edit | `npx vitest run tests/carried-edits/gate.test.ts -t "a word of the change's own beside a carried edit closes the gate"` | passed | yes | baseline | baseline |
| carried-edits | scenario | A fact of change.yaml | `npx vitest run tests/carried-edits/gate.test.ts -t "a changed fact of change.yaml closes the gate beside a carried edit"` | passed | yes | new | run 8, replayed |
| carried-edits | scenario | An edit that is not carried exactly | `npx vitest run tests/carried-edits/gate.test.ts -t "an edit carried in other whitespace or only in part closes the gate"` | passed | yes | baseline | baseline |
| carried-edits | scenario | An edit next to the change's own words | `npx vitest run tests/carried-edits/merge.test.ts -t "an edit that touches the change's own words is not carried"` | passed | yes | new | run 8, replayed |
| carried-edits | criterion | The carried edits are named | status and gate, approve, The archive line | passed | yes |  |  |
| carried-edits | scenario | status and gate | `npx vitest run tests/carried-edits/shown.test.ts -t "status and gate name each carried edit and its archive"` | passed | yes | new | run 8, replayed |
| carried-edits | scenario | approve | `npx vitest run tests/carried-edits/shown.test.ts -t "approve names the carried edits it does not ask about"` | passed | yes | new | run 8, replayed |
| carried-edits | scenario | The archive line | `npx vitest run tests/carried-edits/shown.test.ts -t "the archive line records the carried edits"` | passed | yes | new | run 8, replayed |
| carried-edits | constraint | The tool decides, not the agent | `npx vitest run tests/carried-edits/gate.test.ts -t "an edit that no archive made is not carried, whatever the change says"` | passed | yes | new | run 8, replayed |
| carried-edits | constraint | Only the owner's own edits | `npx vitest run tests/carried-edits/gate.test.ts -t "an archive that is not on the default branch is not counted"` | passed | yes | new | run 8, replayed |
| carried-edits | constraint | The guard judges the same way | `npx vitest run tests/carried-edits/guard.test.ts -t "the guard lets a carried edit through and finds one only the pull request's own archive made"` | passed | yes | new | run 8, replayed |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- carried-edits / scenario / A word of the change's own beside a carried edit: before this change every edit of an approved file closed the gate; the check keeps it so beside the new rule
- carried-edits / scenario / An edit that is not carried exactly: before this change every edit of an approved file closed the gate; the check keeps it so beside the new rule

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/carried-edits/gate.test.ts -t "a delta that takes over an archive's rewording keeps its approval"` | passed | 0 | 1735 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "a complete intent that takes over an archive's rewording keeps its approval"` | passed | 0 | 1693 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "the edits of two archives in a row are carried"` | passed | 0 | 2349 ms | 1 |
| `npx vitest run tests/carried-edits/merge.test.ts -t "an edit with an unchanged word on each side is carried beside the change's own words"` | passed | 0 | 894 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "a word of the change's own beside a carried edit closes the gate"` | passed | 0 | 2043 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "a changed fact of change.yaml closes the gate beside a carried edit"` | passed | 0 | 1837 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "an edit carried in other whitespace or only in part closes the gate"` | passed | 0 | 2409 ms | 1 |
| `npx vitest run tests/carried-edits/merge.test.ts -t "an edit that touches the change's own words is not carried"` | passed | 0 | 817 ms | 1 |
| `npx vitest run tests/carried-edits/shown.test.ts -t "status and gate name each carried edit and its archive"` | passed | 0 | 2236 ms | 1 |
| `npx vitest run tests/carried-edits/shown.test.ts -t "approve names the carried edits it does not ask about"` | passed | 0 | 1971 ms | 1 |
| `npx vitest run tests/carried-edits/shown.test.ts -t "the archive line records the carried edits"` | passed | 0 | 2394 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "an edit that no archive made is not carried, whatever the change says"` | passed | 0 | 2093 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "an archive that is not on the default branch is not counted"` | passed | 0 | 1770 ms | 1 |
| `npx vitest run tests/carried-edits/guard.test.ts -t "the guard lets a carried edit through and finds one only the pull request's own archive made"` | passed | 0 | 4847 ms | 1 |

## Dropped checks

None.

## Failures

None.
