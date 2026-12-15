# Fidelity: codex-adapter

Verified: run 18 at 2026-12-15T03:25:50.358Z, 44 of 44 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| codex-adapter | outcome | The tool-call hook refuses what the rules refuse | A Codex shell command gets the Claude Code answer, A patch is judged file by file by what it leaves | passed | yes |  |  |
| codex-adapter | outcome | A patch is judged by what it leaves | A patch is judged file by file by what it leaves, A patch the hook cannot read is refused as a failing hook | passed | yes |  |  |
| codex-adapter | outcome | The stop hook keeps a loop going | The stop hook answers with the loop | passed | yes |  |  |
| codex-adapter | outcome | Install and status cover Codex | Install merges the Codex hooks and status lists them, The Codex hook files are protected | passed | yes |  |  |
| codex-adapter | outcome | The person is told about trust | The person is told about trust | passed | yes |  |  |
| codex-adapter | outcome | The spec skill reaches Codex | The spec skill is where Codex reads skills | passed | yes |  |  |
| codex-adapter | outcome | Tried once against Codex itself | One real Codex session is on record | passed | yes |  |  |
| codex-adapter | outcome | The documentation names the limits | The documentation names Codex and its limits | passed | yes |  |  |
| codex-adapter | criterion | A Codex shell command gets the Claude Code answer | Owner commands and hook tampering, Through the built binary, A tool the rules do not cover, Recorded input of a real session | passed | yes |  |  |
| codex-adapter | scenario | Owner commands and hook tampering | `npx vitest run tests/codex-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Through the built binary | `npx vitest run tests/codex-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed | yes | new | run 2 |
| codex-adapter | scenario | A tool the rules do not cover | `npx vitest run tests/codex-adapter/hook.test.ts -t "a tool the rules do not cover passes"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Recorded input of a real session | `npx vitest run tests/codex-adapter/hook.test.ts -t "the recorded session input gets the answers it got"` | passed | yes | new | run 2 |
| codex-adapter | criterion | A patch is judged file by file by what it leaves | Protected files, One protected file among several, A move, Approvals written by a hunk, Operations of one patch build on each other, A hunk at the end of the file, The wrapper around a patch, Carriage returns, The text a patch leaves, Paths relative to the session, A patch through a shell here-document | passed | yes |  |  |
| codex-adapter | scenario | Protected files | `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch gets the answer Claude Code gives for the same file and text"` | passed | yes | new | run 2 |
| codex-adapter | scenario | One protected file among several | `npx vitest run tests/codex-adapter/hook.test.ts -t "one protected file refuses the whole patch"` | passed | yes | new | run 2 |
| codex-adapter | scenario | A move | `npx vitest run tests/codex-adapter/hook.test.ts -t "a move is judged at both paths"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Approvals written by a hunk | `npx vitest run tests/codex-adapter/hook.test.ts -t "the text a hunk leaves in change.yaml decides"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Operations of one patch build on each other | `npx vitest run tests/codex-adapter/hook.test.ts -t "the operations of one patch are judged in order"` | passed | yes | new | run 7 |
| codex-adapter | scenario | A hunk at the end of the file | `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk marked End of File that fits the end only without whitespace is refused"`, `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk marked End of File is placed exactly at the end or not at all"` | passed | yes | new | run 13 |
| codex-adapter | scenario | The wrapper around a patch | `npx vitest run tests/codex-adapter/patch.test.ts -t "a cd before the patch is refused, not followed"`, `npx vitest run tests/codex-adapter/patch.test.ts -t "only the plain here-document may stand around the patch"` | passed | yes | new | run 13 |
| codex-adapter | scenario | Carriage returns | `npx vitest run tests/codex-adapter/hook.test.ts -t "a carriage return leaves the text unknown and refuses where it is needed"`, `npx vitest run tests/codex-adapter/patch.test.ts -t "a carriage return in the file or the patch is not placed"` | passed | yes | new | run 17 |
| codex-adapter | scenario | The text a patch leaves | `npx vitest run tests/codex-adapter/patch.test.ts -t "each file gets the text the patch leaves"` | passed | yes | new | run 17 |
| codex-adapter | scenario | Paths relative to the session | `npx vitest run tests/codex-adapter/hook.test.ts -t "patch paths are resolved against the session's folder"` | passed | yes | new | run 2 |
| codex-adapter | scenario | A patch through a shell here-document | `npx vitest run tests/codex-adapter/patch.test.ts -t "text around the patch is ignored"` | passed | yes | new | run 2 |
| codex-adapter | criterion | A patch the hook cannot read is refused as a failing hook | Not a patch, A hunk placed only by ignoring whitespace, The lines that shape a patch are read exactly, A hunk that does not fit | passed | yes |  |  |
| codex-adapter | scenario | Not a patch | `npx vitest run tests/codex-adapter/patch.test.ts -t "a text that is not a patch is refused as a hook failure"` | passed | yes | new | run 2 |
| codex-adapter | scenario | A hunk placed only by ignoring whitespace | `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk placed only by ignoring whitespace is refused where the text is needed"` | passed | yes | new | run 13 |
| codex-adapter | scenario | The lines that shape a patch are read exactly | `npx vitest run tests/codex-adapter/patch.test.ts -t "the lines that shape a patch are read exactly"` | passed | yes | new | run 17 |
| codex-adapter | scenario | A hunk that does not fit | `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk that does not fit is refused only where the text is needed"` | passed | yes | new | run 2 |
| codex-adapter | criterion | The hook fails closed on what it sees | Unreadable input, A failure while deciding, The same failure text as Claude Code | passed | yes |  |  |
| codex-adapter | scenario | Unreadable input | `npx vitest run tests/codex-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed | yes | new | run 2 |
| codex-adapter | scenario | A failure while deciding | `npx vitest run tests/codex-adapter/hook.test.ts -t "a failure while deciding refuses the call"` | passed | yes | new | run 2 |
| codex-adapter | scenario | The same failure text as Claude Code | `npx vitest run tests/codex-adapter/hook.test.ts -t "a hook failure reads the same in both adapters"` | passed | yes | new | run 2 |
| codex-adapter | criterion | The stop hook answers with the loop | Continue, Stop, and no change named, Started in a subfolder | passed | yes |  |  |
| codex-adapter | scenario | Continue | `npx vitest run tests/codex-adapter/cli.test.ts -t "stop keeps the agent working while the loop says continue"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Stop, and no change named | `npx vitest run tests/codex-adapter/cli.test.ts -t "stop lets the agent stop and prints nothing on stdout"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Started in a subfolder | `npx vitest run tests/codex-adapter/cli.test.ts -t "stop finds the project from a subfolder"` | passed | yes | new | run 2 |
| codex-adapter | criterion | Install merges the Codex hooks and status lists them | Into an existing hooks file, A second run, A hooks file it cannot read, Status, The launcher without ivk | passed | yes |  |  |
| codex-adapter | scenario | Into an existing hooks file | `npx vitest run tests/codex-adapter/install.test.ts -t "install merges both hooks and keeps the rest"` | passed | yes | new | run 2 |
| codex-adapter | scenario | A second run | `npx vitest run tests/codex-adapter/install.test.ts -t "a second install changes nothing"` | passed | yes | new | run 2 |
| codex-adapter | scenario | A hooks file it cannot read | `npx vitest run tests/codex-adapter/install.test.ts -t "a hooks file that is not an object is left alone"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Status | `npx vitest run tests/codex-adapter/install.test.ts -t "status lists the Codex hooks and their state"` | passed | yes | new | run 2 |
| codex-adapter | scenario | The launcher without ivk | `npx vitest run tests/codex-adapter/install.test.ts -t "the launcher refuses without ivk and lets npm ci through"` | passed | yes | new | run 2 |
| codex-adapter | criterion | The Codex hook files are protected | Edits through a tool call, Edits that keep the hooks, The guard | passed | yes |  |  |
| codex-adapter | scenario | Edits through a tool call | `npx vitest run tests/codex-adapter/hook.test.ts -t "a change that weakens a Codex hook is refused"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Edits that keep the hooks | `npx vitest run tests/codex-adapter/hook.test.ts -t "an edit that keeps the Codex hooks passes"` | passed | yes | new | run 2 |
| codex-adapter | scenario | The guard | `npx vitest run tests/codex-adapter/install.test.ts -t "the guard reports a weakened Codex hook"` | passed | yes | new | run 2 |
| codex-adapter | criterion | The person is told about trust | Added, updated, unchanged, Status cannot see trust | passed | yes |  |  |
| codex-adapter | scenario | Added, updated, unchanged | `npx vitest run tests/codex-adapter/install.test.ts -t "install tells the person about trust when a Codex hook changes"` | passed | yes | new | run 2 |
| codex-adapter | scenario | Status cannot see trust | `npx vitest run tests/codex-adapter/install.test.ts -t "status says it cannot see trust"` | passed | yes | new | run 2 |
| codex-adapter | criterion | The spec skill is where Codex reads skills | Install and status | passed | yes |  |  |
| codex-adapter | scenario | Install and status | `npx vitest run tests/codex-adapter/install.test.ts -t "skills install writes the Codex skill and status reports it"` | passed | yes | new | run 2 |
| codex-adapter | criterion | One real Codex session is on record | The record | passed | yes |  |  |
| codex-adapter | scenario | The record | `npx vitest run tests/codex-adapter/session.test.ts -t "the session record shows the four calls and the version"` | passed | yes | new | run 2 |
| codex-adapter | criterion | The documentation names Codex and its limits | The pages | passed | yes |  |  |
| codex-adapter | scenario | The pages | `npx vitest run tests/codex-adapter/docs.test.ts -t "the documentation names Codex, its version and its limits"` | passed | yes | new | run 2 |
| codex-adapter | constraint | Same rules, one source | A Codex shell command gets the Claude Code answer, `npx vitest run tests/codex-adapter/hook.test.ts -t "the Codex adapter holds no rule and only it names Codex"` | passed | yes | new | run 2 |
| codex-adapter | constraint | Fails closed where Codex lets it | A patch the hook cannot read is refused as a failing hook, The hook fails closed on what it sees | passed | yes |  |  |
| codex-adapter | constraint | Tests need no Codex | `npx vitest run tests/codex-adapter/docs.test.ts -t "the Codex tests start no Codex and use no network"` | passed | yes | baseline | baseline |
| codex-adapter | constraint | No new runtime dependency | `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed | yes | baseline | baseline |
| codex-adapter | assumption | The rules file a Codex refusal names |  |  | yes |  |  |
| codex-adapter | assumption | The project folder of a Codex hook |  |  | yes |  |  |
| codex-adapter | assumption | Which tools the rules see |  |  | yes |  |  |
| codex-adapter | assumption | A timeout of 30 seconds |  |  | yes |  |  |
| codex-adapter | assumption | Only `.codex/hooks.json` is written |  |  | yes |  |  |
| codex-adapter | assumption | Chosen means chosen through harness-choice |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- codex-adapter / constraint / Tests need no Codex: no test started Codex or used a network before this change; the check keeps it so as the Codex tests are added
- codex-adapter / constraint / No new runtime dependency: the runtime dependencies were commander and yaml before this change; the check keeps them so

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed | 0 | 665 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed | 0 | 987 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a tool the rules do not cover passes"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "the recorded session input gets the answers it got"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch gets the answer Claude Code gives for the same file and text"` | passed | 0 | 908 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "one protected file refuses the whole patch"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a move is judged at both paths"` | passed | 0 | 678 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "the text a hunk leaves in change.yaml decides"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "the operations of one patch are judged in order"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk marked End of File that fits the end only without whitespace is refused"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk marked End of File is placed exactly at the end or not at all"` | passed | 0 | 621 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a cd before the patch is refused, not followed"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "only the plain here-document may stand around the patch"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a carriage return leaves the text unknown and refuses where it is needed"` | passed | 0 | 714 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a carriage return in the file or the patch is not placed"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "each file gets the text the patch leaves"` | passed | 0 | 623 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "patch paths are resolved against the session's folder"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "text around the patch is ignored"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a text that is not a patch is refused as a hook failure"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk placed only by ignoring whitespace is refused where the text is needed"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "the lines that shape a patch are read exactly"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk that does not fit is refused only where the text is needed"` | passed | 0 | 682 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed | 0 | 1119 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a failure while deciding refuses the call"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a hook failure reads the same in both adapters"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "stop keeps the agent working while the loop says continue"` | passed | 0 | 793 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "stop lets the agent stop and prints nothing on stdout"` | passed | 0 | 925 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "stop finds the project from a subfolder"` | passed | 0 | 834 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "install merges both hooks and keeps the rest"` | passed | 0 | 787 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a second install changes nothing"` | passed | 0 | 905 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a hooks file that is not an object is left alone"` | passed | 0 | 1034 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "status lists the Codex hooks and their state"` | passed | 0 | 1327 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "the launcher refuses without ivk and lets npm ci through"` | passed | 0 | 1103 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a change that weakens a Codex hook is refused"` | passed | 0 | 782 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "an edit that keeps the Codex hooks passes"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "the guard reports a weakened Codex hook"` | passed | 0 | 787 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "install tells the person about trust when a Codex hook changes"` | passed | 0 | 1037 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "status says it cannot see trust"` | passed | 0 | 915 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "skills install writes the Codex skill and status reports it"` | passed | 0 | 1015 ms | 1 |
| `npx vitest run tests/codex-adapter/session.test.ts -t "the session record shows the four calls and the version"` | passed | 0 | 583 ms | 1 |
| `npx vitest run tests/codex-adapter/docs.test.ts -t "the documentation names Codex, its version and its limits"` | passed | 0 | 571 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "the Codex adapter holds no rule and only it names Codex"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/codex-adapter/docs.test.ts -t "the Codex tests start no Codex and use no network"` | passed | 0 | 571 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed | 0 | 587 ms | 1 |

## Dropped checks

- `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk marked End of File is placed where Codex places it"`: last run in run 12, passed
- `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk marked End of File is looked for at the end only"`: last run in run 12, passed
- `npx vitest run tests/codex-adapter/patch.test.ts -t "a cd before the patch moves where its paths are judged"`: last run in run 12, passed
- `npx vitest run tests/codex-adapter/patch.test.ts -t "only Codex's wrapper may stand around the patch"`: last run in run 12, passed
- `npx vitest run tests/codex-adapter/hook.test.ts -t "a carriage return keeps a line from matching exactly"`: last run in run 16, passed
- `npx vitest run tests/codex-adapter/patch.test.ts -t "carriage returns are kept and compared"`: last run in run 16, passed

## Failures

None.
