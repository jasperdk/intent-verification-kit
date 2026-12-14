# Fidelity: carried-edits

Verified: run 1 at 2026-12-14T20:29:21.606Z, 2 of 14 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| carried-edits | outcome | A carried edit keeps the approval | A change that only carries another archive's edit keeps its approval | failed | yes |  |  |
| carried-edits | outcome | Anything else asks again | Any other difference closes the gate as today | failed | yes |  |  |
| carried-edits | outcome | The owner sees what was carried | The carried edits are named | failed | yes |  |  |
| carried-edits | criterion | A change that only carries another archive's edit keeps its approval | A delta takes over the archive's rewording, A complete intent takes over the archive's rewording, Two archives one after the other, The merge of the texts | failed | yes |  |  |
| carried-edits | scenario | A delta takes over the archive's rewording | `npx vitest run tests/carried-edits/gate.test.ts -t "a delta that takes over an archive's rewording keeps its approval"` | failed | yes | new | no red |
| carried-edits | scenario | A complete intent takes over the archive's rewording | `npx vitest run tests/carried-edits/gate.test.ts -t "a complete intent that takes over an archive's rewording keeps its approval"` | failed | yes | new | no red |
| carried-edits | scenario | Two archives one after the other | `npx vitest run tests/carried-edits/gate.test.ts -t "the edits of two archives in a row are carried"` | failed | yes | new | no red |
| carried-edits | scenario | The merge of the texts | `npx vitest run tests/carried-edits/merge.test.ts -t "an edit with an unchanged word on each side is carried beside the change's own words"` | failed | yes | new | no red |
| carried-edits | criterion | Any other difference closes the gate as today | A word of the change's own beside a carried edit, A fact of change.yaml, An edit that is not carried exactly, An edit next to the change's own words | failed | yes |  |  |
| carried-edits | scenario | A word of the change's own beside a carried edit | `npx vitest run tests/carried-edits/gate.test.ts -t "a word of the change's own beside a carried edit closes the gate"` | passed | yes | baseline | baseline |
| carried-edits | scenario | A fact of change.yaml | `npx vitest run tests/carried-edits/gate.test.ts -t "a changed fact of change.yaml closes the gate beside a carried edit"` | failed | yes | new | no red |
| carried-edits | scenario | An edit that is not carried exactly | `npx vitest run tests/carried-edits/gate.test.ts -t "an edit carried in other whitespace or only in part closes the gate"` | passed | yes | baseline | baseline |
| carried-edits | scenario | An edit next to the change's own words | `npx vitest run tests/carried-edits/merge.test.ts -t "an edit that touches the change's own words is not carried"` | failed | yes | new | no red |
| carried-edits | criterion | The carried edits are named | status and gate, approve, The archive line | failed | yes |  |  |
| carried-edits | scenario | status and gate | `npx vitest run tests/carried-edits/shown.test.ts -t "status and gate name each carried edit and its archive"` | failed | yes | new | no red |
| carried-edits | scenario | approve | `npx vitest run tests/carried-edits/shown.test.ts -t "approve names the carried edits it does not ask about"` | failed | yes | new | no red |
| carried-edits | scenario | The archive line | `npx vitest run tests/carried-edits/shown.test.ts -t "the archive line records the carried edits"` | failed | yes | new | no red |
| carried-edits | constraint | The tool decides, not the agent | `npx vitest run tests/carried-edits/gate.test.ts -t "an edit that no archive made is not carried, whatever the change says"` | failed | yes | new | no red |
| carried-edits | constraint | Only the owner's own edits | `npx vitest run tests/carried-edits/gate.test.ts -t "an archive that is not on the default branch is not counted"` | failed | yes | new | no red |
| carried-edits | constraint | The guard judges the same way | `npx vitest run tests/carried-edits/guard.test.ts -t "the guard lets a carried edit through and finds one only the pull request's own archive made"` | failed | yes | new | no red |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- carried-edits / scenario / A word of the change's own beside a carried edit: before this change every edit of an approved file closed the gate; the check keeps it so beside the new rule
- carried-edits / scenario / An edit that is not carried exactly: before this change every edit of an approved file closed the gate; the check keeps it so beside the new rule

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/carried-edits/gate.test.ts -t "a delta that takes over an archive's rewording keeps its approval"` | failed | 1 | 2832 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "a complete intent that takes over an archive's rewording keeps its approval"` | failed | 1 | 2691 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "the edits of two archives in a row are carried"` | failed | 1 | 2709 ms | 1 |
| `npx vitest run tests/carried-edits/merge.test.ts -t "an edit with an unchanged word on each side is carried beside the change's own words"` | failed | 1 | 1161 ms | 0 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "a word of the change's own beside a carried edit closes the gate"` | passed | 0 | 1899 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "a changed fact of change.yaml closes the gate beside a carried edit"` | failed | 1 | 2003 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "an edit carried in other whitespace or only in part closes the gate"` | passed | 0 | 2210 ms | 1 |
| `npx vitest run tests/carried-edits/merge.test.ts -t "an edit that touches the change's own words is not carried"` | failed | 1 | 1099 ms | 0 |
| `npx vitest run tests/carried-edits/shown.test.ts -t "status and gate name each carried edit and its archive"` | failed | 1 | 1936 ms | 1 |
| `npx vitest run tests/carried-edits/shown.test.ts -t "approve names the carried edits it does not ask about"` | failed | 1 | 3730 ms | 1 |
| `npx vitest run tests/carried-edits/shown.test.ts -t "the archive line records the carried edits"` | failed | 1 | 2292 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "an edit that no archive made is not carried, whatever the change says"` | failed | 1 | 1737 ms | 1 |
| `npx vitest run tests/carried-edits/gate.test.ts -t "an archive that is not on the default branch is not counted"` | failed | 1 | 1793 ms | 1 |
| `npx vitest run tests/carried-edits/guard.test.ts -t "the guard lets a carried edit through and finds one only the pull request's own archive made"` | failed | 1 | 4793 ms | 1 |

## Dropped checks

None.

## Failures

### `npx vitest run tests/carried-edits/gate.test.ts -t "a delta that takes over an archive's rewording keeps its approval"`: failed (exit 1)

```

 FAIL  tests/carried-edits/gate.test.ts > a delta that takes over an archive's rewording keeps its approval
AssertionError: expected 'h intent: closed (stale)\nNext (owner…' to contain 'h intent: open (approved by test:revi…'

- Expected
+ Received

- h intent: open (approved by test:reviewer
+ h intent: closed (stale)
+ Next (owner): ivk approve h. An agent stops here and says so.

 ❯ tests/carried-edits/gate.test.ts:50:20
     48|   writeH(root, H_LINE1, M_LINE2);
     49|   const r = gate(root);
     50|   expect(r.stdout).toContain('h intent: open (approved by test:reviewe…
       |                    ^
     51|   expect(r.exitCode).toBe(0);
     52| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/gate.test.ts -t "a complete intent that takes over an archive's rewording keeps its approval"`: failed (exit 1)

```

 FAIL  tests/carried-edits/gate.test.ts > a complete intent that takes over an archive's rewording keeps its approval
AssertionError: expected 'k intent: closed (stale)\nNext (owner…' to contain 'k intent: open (approved by test:revi…'

- Expected
+ Received

- k intent: open (approved by test:reviewer
+ k intent: closed (stale)
+ Next (owner): ivk approve k. An agent stops here and says so.

 ❯ tests/carried-edits/gate.test.ts:61:20
     59|   write(root, { 'ivk/changes/k/intents/cap/intent.md': own(M_LINE2) });
     60|   const r = gate(root, 'k');
     61|   expect(r.stdout).toContain('k intent: open (approved by test:reviewe…
       |                    ^
     62|   expect(r.exitCode).toBe(0);
     63| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/gate.test.ts -t "the edits of two archives in a row are carried"`: failed (exit 1)

```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/carried-edits/gate.test.ts > the edits of two archives in a row are carried
AssertionError: expected 1 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 1

 ❯ tests/carried-edits/gate.test.ts:72:22
     70|   writeH(root, H_LINE1, M2_LINE2);
     71|   const r = gate(root);
     72|   expect(r.exitCode).toBe(0);
       |                      ^
     73|   const carried = gateJson(root).carried as Array<{ from: string }>;
     74|   expect(new Set(carried.map((c) => c.from))).toEqual(new Set(['m', 'm…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/merge.test.ts -t "an edit with an unchanged word on each side is carried beside the change's own words"`: failed (exit 1)

```

 Test Files  1 failed (1)
      Tests  no tests
   Start at  21:29:30
   Duration  261ms (worker 96%, environment 4%)

JSON report written to /var/folders/_h/x5y4s0_x2sngfy2vbg10kf2h0000gn/T/ivk-report-hacxZ2/report.json

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/carried-edits/merge.test.ts [ tests/carried-edits/merge.test.ts ]
Error: Cannot find module '../../src/change/merge3.js' imported from /Users/jasperai/.ao/data/worktrees/openintend/openintend-177/tests/carried-edits/merge.test.ts
 ❯ tests/carried-edits/merge.test.ts:2:1
      1| import { expect, test } from 'vitest';
      2| import { carryEdits } from '../../src/change/merge3.js';
       | ^
      3|
      4| const BASE = 'Something is true.\nIt holds on every day of the week.\n…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/gate.test.ts -t "a changed fact of change.yaml closes the gate beside a carried edit"`: failed (exit 1)

```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/carried-edits/gate.test.ts > a changed fact of change.yaml closes the gate beside a carried edit
AssertionError: expected 1 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 1

 ❯ tests/carried-edits/gate.test.ts:88:31
     86|   const root = afterMainArchive();
     87|   writeH(root, H_LINE1, M_LINE2);
     88|   expect(gate(root).exitCode).toBe(0);
       |                               ^
     89|   const yaml = readYaml(root);
     90|   expect(yaml).toMatch(/^risk: "?high"?$/m);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/merge.test.ts -t "an edit that touches the change's own words is not carried"`: failed (exit 1)

```

 Test Files  1 failed (1)
      Tests  no tests
   Start at  21:29:38
   Duration  247ms (worker 96%, environment 4%)

JSON report written to /var/folders/_h/x5y4s0_x2sngfy2vbg10kf2h0000gn/T/ivk-report-OiNSuM/report.json

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/carried-edits/merge.test.ts [ tests/carried-edits/merge.test.ts ]
Error: Cannot find module '../../src/change/merge3.js' imported from /Users/jasperai/.ao/data/worktrees/openintend/openintend-177/tests/carried-edits/merge.test.ts
 ❯ tests/carried-edits/merge.test.ts:2:1
      1| import { expect, test } from 'vitest';
      2| import { carryEdits } from '../../src/change/merge3.js';
       | ^
      3|
      4| const BASE = 'Something is true.\nIt holds on every day of the week.\n…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/shown.test.ts -t "status and gate name each carried edit and its archive"`: failed (exit 1)

```
+ Received:
"h (risk high, flow 2)
  intent: closed (stale)
  accept: closed (intent closed)
  archive: closed (stale)
Run: none
Accept: not asked: every row is checked
Classes: 1 new, 0 baseline, 2 regression
Loop: round 0
Next (owner): ivk approve h"

 ❯ tests/carried-edits/shown.test.ts:24:25
     22|   const status = runStatus({ cwd: root, change: 'h' });
     23|   expect(status.exitCode).toBe(0);
     24|   expect(status.stdout).toMatch(/intent: open \(approved by test:revie…
       |                         ^
     25|   expect(status.stdout).toContain(`carried from m: cap: ${ITEM}: "ever…
     26|   expect(status.stdout).toContain(`carried from m: cap: ${ITEM}: "week…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/shown.test.ts -t "approve names the carried edits it does not ask about"`: failed (exit 1)

```
+ For a pull request on GitHub instead:
+   git switch -c owner-step/h-intent origin/main
+   git add -- ivk/changes/h/change.yaml
+   git commit -m 'change: approve h' -m 'The owner'\''s approval of the intent of `h`.
+
+ Recorded by `ivk approve h` from a person'\''s answers at an interactive terminal, and published by it. This pull request holds only the files that step wrote. Merging it is the owner'\''s.' -- ivk/changes/h/change.yaml
+   git push -u origin owner-step/h-intent
+   gh pr create --base main --head owner-step/h-intent --title 'change: approve h' --body 'The owner'\''s approval of the intent of `h`.
+
+ Recorded by `ivk approve h` from a person'\''s answers at an interactive terminal, and published by it. This pull request holds only the files that step wrote. Merging it is the owner'\''s.' --label owner-step

 ❯ tests/carried-edits/shown.test.ts:46:20
     44|   const r = await runApprove({ cwd: root, change: 'h', terminal, defau…
     45|   expect(r.exitCode).toBe(0);
     46|   expect(r.stdout).toContain('h: nothing to approve');
       |                    ^
     47|   expect(r.stdout).toContain(`carried from m: cap: ${ITEM}: "every" → …
     48|   expect(terminal.output()).toBe('');

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/shown.test.ts -t "the archive line records the carried edits"`: failed (exit 1)

```
   Duration  1.35s (tests 80%, transform 10%, import 9%)

JSON report written to /var/folders/_h/x5y4s0_x2sngfy2vbg10kf2h0000gn/T/ivk-report-jXNbqf/report.json

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/carried-edits/shown.test.ts > the archive line records the carried edits
Error: No acceptance recorded: h: the intent gate is closed (stale): run "ivk approve h" first
Next (owner): ivk approve h. An agent stops here and says so.
 ❯ recordDecision src/change/gates.ts:348:22
    346|   }
    347|   const blocker = reviewBlocker(change, hashes, runs);
    348|   if (blocker) throw new Refusal(`No acceptance recorded: ${blocker.re…
       |                      ^
    349|   const run = latestRun(runs)!;
    350|   if (input.decision === 'accept' && reviewRows(change).some((row) => …
 ❯ decideAs tests/helpers/workflow.ts:12:10
 ❯ tests/carried-edits/shown.test.ts:58:5

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/gate.test.ts -t "an edit that no archive made is not carried, whatever the change says"`: failed (exit 1)

```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/carried-edits/gate.test.ts > an edit that no archive made is not carried, whatever the change says
AssertionError: expected 1 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 1

 ❯ tests/carried-edits/gate.test.ts:120:31
    118|   onMain(root, () => archived(root, 'm'));
    119|   git(root, 'merge', '-q', '--no-edit', 'origin/main');
    120|   expect(gate(root).exitCode).toBe(0);
       |                               ^
    121| });
    122|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/gate.test.ts -t "an archive that is not on the default branch is not counted"`: failed (exit 1)

```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/carried-edits/gate.test.ts > an archive that is not on the default branch is not counted
AssertionError: expected 1 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 1

 ❯ tests/carried-edits/gate.test.ts:138:31
    136|   git(root, 'push', '-q', 'origin', 'work:main');
    137|   git(root, 'fetch', '-q', 'origin');
    138|   expect(gate(root).exitCode).toBe(0);
       |                               ^
    139| });
    140|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

### `npx vitest run tests/carried-edits/guard.test.ts -t "the guard lets a carried edit through and finds one only the pull request's own archive made"`: failed (exit 1)

```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/carried-edits/guard.test.ts > the guard lets a carried edit through and finds one only the pull request's own archive made
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/carried-edits/guard.test.ts:63:26
     61|   commitAll(claimed, 'archive m2 and carry it');
     62|   const claim = guard(claimed);
     63|   expect(claim.exitCode).toBe(1);
       |                          ^
     64|   expect(claim.stdout).toContain('error: h:');
     65|   expect(claim.stdout).toContain('m2');

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```
