# Fidelity: codex-empty-context

Verified: run 2 at 2026-12-15T15:27:55.631Z, 50 of 50 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| codex-adapter | outcome | The tool-call hook refuses what the rules refuse | A Codex shell command gets the Claude Code answer, A patch is judged file by file by what it leaves | passed |  |  |  |
| codex-adapter | outcome | A patch is judged by what it leaves | A patch is judged file by file by what it leaves, A patch the hook cannot read is refused as a failing hook | passed |  |  |  |
| codex-adapter | outcome | The stop hook keeps a loop going | The stop hook answers with the loop | passed |  |  |  |
| codex-adapter | outcome | Install and status cover Codex | Install merges the Codex hooks and status lists them, The Codex hook files are protected | passed |  |  |  |
| codex-adapter | outcome | The person is told about trust | The person is told about trust | passed |  |  |  |
| codex-adapter | outcome | The spec skill reaches Codex | The spec skill is where Codex reads skills | passed |  |  |  |
| codex-adapter | outcome | Tried once against Codex itself | One real Codex session is on record | passed |  |  |  |
| codex-adapter | outcome | The documentation names the limits | The documentation names Codex and its limits | passed |  |  |  |
| codex-adapter | outcome | Every hunk is placed where Codex places it | A hunk is placed where Codex places it, or not at all | passed | yes |  |  |
| codex-adapter | outcome | Compared with Codex itself | A hunk is placed where Codex places it, or not at all | passed |  |  |  |
| codex-adapter | criterion | A Codex shell command gets the Claude Code answer | Owner commands and hook tampering, Through the built binary, A tool the rules do not cover, Recorded input of a real session | passed |  |  |  |
| codex-adapter | scenario | Owner commands and hook tampering | `npx vitest run tests/codex-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed |  | regression | regression |
| codex-adapter | scenario | Through the built binary | `npx vitest run tests/codex-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed |  | regression | regression |
| codex-adapter | scenario | A tool the rules do not cover | `npx vitest run tests/codex-adapter/hook.test.ts -t "a tool the rules do not cover passes"` | passed |  | regression | regression |
| codex-adapter | scenario | Recorded input of a real session | `npx vitest run tests/codex-adapter/hook.test.ts -t "the recorded session input gets the answers it got"` | passed |  | regression | regression |
| codex-adapter | criterion | A patch is judged file by file by what it leaves | Protected files, One protected file among several, A move, Approvals written by a hunk, Operations of one patch build on each other, A hunk at the end of the file, The wrapper around a patch, Carriage returns, The text a patch leaves, Paths relative to the session, A patch through a shell here-document | passed |  |  |  |
| codex-adapter | scenario | Protected files | `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch gets the answer Claude Code gives for the same file and text"` | passed |  | regression | regression |
| codex-adapter | scenario | One protected file among several | `npx vitest run tests/codex-adapter/hook.test.ts -t "one protected file refuses the whole patch"` | passed |  | regression | regression |
| codex-adapter | scenario | A move | `npx vitest run tests/codex-adapter/hook.test.ts -t "a move is judged at both paths"` | passed |  | regression | regression |
| codex-adapter | scenario | Approvals written by a hunk | `npx vitest run tests/codex-adapter/hook.test.ts -t "the text a hunk leaves in change.yaml decides"` | passed |  | regression | regression |
| codex-adapter | scenario | Operations of one patch build on each other | `npx vitest run tests/codex-adapter/hook.test.ts -t "the operations of one patch are judged in order"` | passed |  | regression | regression |
| codex-adapter | scenario | A hunk at the end of the file | `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk marked End of File that fits the end only without whitespace is refused"`, `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk marked End of File is placed exactly at the end or not at all"` | passed |  | regression | regression |
| codex-adapter | scenario | The wrapper around a patch | `npx vitest run tests/codex-adapter/patch.test.ts -t "a cd before the patch is refused, not followed"`, `npx vitest run tests/codex-adapter/patch.test.ts -t "only the plain here-document may stand around the patch"` | passed |  | regression | regression |
| codex-adapter | scenario | Carriage returns | `npx vitest run tests/codex-adapter/hook.test.ts -t "a carriage return leaves the text unknown and refuses where it is needed"`, `npx vitest run tests/codex-adapter/patch.test.ts -t "a carriage return in the file or the patch is not placed"` | passed |  | regression | regression |
| codex-adapter | scenario | The text a patch leaves | `npx vitest run tests/codex-adapter/patch.test.ts -t "each file gets the text the patch leaves"` | passed |  | regression | regression |
| codex-adapter | scenario | Paths relative to the session | `npx vitest run tests/codex-adapter/hook.test.ts -t "patch paths are resolved against the session's folder"` | passed |  | regression | regression |
| codex-adapter | scenario | A patch through a shell here-document | `npx vitest run tests/codex-adapter/patch.test.ts -t "text around the patch is ignored"` | passed |  | regression | regression |
| codex-adapter | criterion | A patch the hook cannot read is refused as a failing hook | Not a patch, A hunk placed only by ignoring whitespace, The lines that shape a patch are read exactly, A hunk that does not fit | passed |  |  |  |
| codex-adapter | scenario | Not a patch | `npx vitest run tests/codex-adapter/patch.test.ts -t "a text that is not a patch is refused as a hook failure"` | passed |  | regression | regression |
| codex-adapter | scenario | A hunk placed only by ignoring whitespace | `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk placed only by ignoring whitespace is refused where the text is needed"` | passed |  | regression | regression |
| codex-adapter | scenario | The lines that shape a patch are read exactly | `npx vitest run tests/codex-adapter/patch.test.ts -t "the lines that shape a patch are read exactly"` | passed |  | regression | regression |
| codex-adapter | scenario | A hunk that does not fit | `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk that does not fit is refused only where the text is needed"` | passed |  | regression | regression |
| codex-adapter | criterion | The hook fails closed on what it sees | Unreadable input, A failure while deciding, The same failure text as Claude Code | passed |  |  |  |
| codex-adapter | scenario | Unreadable input | `npx vitest run tests/codex-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed |  | regression | regression |
| codex-adapter | scenario | A failure while deciding | `npx vitest run tests/codex-adapter/hook.test.ts -t "a failure while deciding refuses the call"` | passed |  | regression | regression |
| codex-adapter | scenario | The same failure text as Claude Code | `npx vitest run tests/codex-adapter/hook.test.ts -t "a hook failure reads the same in both adapters"` | passed |  | regression | regression |
| codex-adapter | criterion | The stop hook answers with the loop | Continue, Stop, and no change named, Started in a subfolder | passed |  |  |  |
| codex-adapter | scenario | Continue | `npx vitest run tests/codex-adapter/cli.test.ts -t "stop keeps the agent working while the loop says continue"` | passed |  | regression | regression |
| codex-adapter | scenario | Stop, and no change named | `npx vitest run tests/codex-adapter/cli.test.ts -t "stop lets the agent stop and prints nothing on stdout"` | passed |  | regression | regression |
| codex-adapter | scenario | Started in a subfolder | `npx vitest run tests/codex-adapter/cli.test.ts -t "stop finds the project from a subfolder"` | passed |  | regression | regression |
| codex-adapter | criterion | Install merges the Codex hooks and status lists them | Into an existing hooks file, A second run, A hooks file it cannot read, Status, The launcher without ivk | passed |  |  |  |
| codex-adapter | scenario | Into an existing hooks file | `npx vitest run tests/codex-adapter/install.test.ts -t "install merges both hooks and keeps the rest"` | passed |  | regression | regression |
| codex-adapter | scenario | A second run | `npx vitest run tests/codex-adapter/install.test.ts -t "a second install changes nothing"` | passed |  | regression | regression |
| codex-adapter | scenario | A hooks file it cannot read | `npx vitest run tests/codex-adapter/install.test.ts -t "a hooks file that is not an object is left alone"` | passed |  | regression | regression |
| codex-adapter | scenario | Status | `npx vitest run tests/codex-adapter/install.test.ts -t "status lists the Codex hooks and their state"` | passed |  | regression | regression |
| codex-adapter | scenario | The launcher without ivk | `npx vitest run tests/codex-adapter/install.test.ts -t "the launcher refuses without ivk and lets npm ci through"` | passed |  | regression | regression |
| codex-adapter | criterion | The Codex hook files are protected | Edits through a tool call, Edits that keep the hooks, The guard | passed |  |  |  |
| codex-adapter | scenario | Edits through a tool call | `npx vitest run tests/codex-adapter/hook.test.ts -t "a change that weakens a Codex hook is refused"` | passed |  | regression | regression |
| codex-adapter | scenario | Edits that keep the hooks | `npx vitest run tests/codex-adapter/hook.test.ts -t "an edit that keeps the Codex hooks passes"` | passed |  | regression | regression |
| codex-adapter | scenario | The guard | `npx vitest run tests/codex-adapter/install.test.ts -t "the guard reports a weakened Codex hook"` | passed |  | regression | regression |
| codex-adapter | criterion | The person is told about trust | Added, updated, unchanged, Status cannot see trust | passed |  |  |  |
| codex-adapter | scenario | Added, updated, unchanged | `npx vitest run tests/codex-adapter/install.test.ts -t "install tells the person about trust when a Codex hook changes"` | passed |  | regression | regression |
| codex-adapter | scenario | Status cannot see trust | `npx vitest run tests/codex-adapter/install.test.ts -t "status says it cannot see trust"` | passed |  | regression | regression |
| codex-adapter | criterion | The spec skill is where Codex reads skills | Install and status | passed |  |  |  |
| codex-adapter | scenario | Install and status | `npx vitest run tests/codex-adapter/install.test.ts -t "skills install writes the Codex skill and status reports it"` | passed |  | regression | regression |
| codex-adapter | criterion | One real Codex session is on record | The record | passed |  |  |  |
| codex-adapter | scenario | The record | `npx vitest run tests/codex-adapter/session.test.ts -t "the session record shows the four calls and the version"` | passed |  | regression | regression |
| codex-adapter | criterion | The documentation names Codex and its limits | The pages | passed |  |  |  |
| codex-adapter | scenario | The pages | `npx vitest run tests/codex-adapter/docs.test.ts -t "the documentation names Codex, its version and its limits"` | passed |  | regression | regression |
| codex-adapter | criterion | A hunk is placed where Codex places it, or not at all | Hunks Codex places by its own rules, A hunk with an empty context, Lines that occur more than once, The reader agrees with Codex | passed | yes |  |  |
| codex-adapter | scenario | Hunks Codex places by its own rules | `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch is judged by the text Codex leaves, hunk by hunk"` | passed |  | regression | regression |
| codex-adapter | scenario | A hunk with an empty context | `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk with an empty context leaves the text untold and refuses where it is needed"`, `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk with an empty context is not placed"` | passed | yes | new | run 1 |
| codex-adapter | scenario | Lines that occur more than once | `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk whose lines occur more than once leaves the text untold and refuses where it is needed"`, `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk is placed only where its lines occur exactly once"` | passed | yes | new | run 1 |
| codex-adapter | scenario | The reader agrees with Codex | `npx vitest run tests/codex-adapter/patch.test.ts -t "the reader gives Codex's text for every recorded patch it does not leave untold by name"` | passed | yes | new | run 1 |
| codex-adapter | constraint | Same rules, one source | A Codex shell command gets the Claude Code answer, `npx vitest run tests/codex-adapter/hook.test.ts -t "the Codex adapter holds no rule and only it names Codex"` | passed |  | regression | regression |
| codex-adapter | constraint | Fails closed where Codex lets it | A patch the hook cannot read is refused as a failing hook, The hook fails closed on what it sees | passed |  |  |  |
| codex-adapter | constraint | Tests need no Codex | `npx vitest run tests/codex-adapter/docs.test.ts -t "the Codex tests start no Codex and use no network"` | passed |  | regression | regression |
| codex-adapter | constraint | No new runtime dependency | `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| codex-adapter | assumption | The rules file a Codex refusal names |  |  |  |  |  |
| codex-adapter | assumption | The project folder of a Codex hook |  |  |  |  |  |
| codex-adapter | assumption | Which tools the rules see |  |  |  |  |  |
| codex-adapter | assumption | A timeout of 30 seconds |  |  |  |  |  |
| codex-adapter | assumption | Only `.codex/hooks.json` is written |  |  |  |  |  |
| codex-adapter | assumption | Chosen means chosen through harness-choice |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: codex-adapter#R12 "A hunk is placed where Codex places it, or not at all"

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed | 0 | 851 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed | 0 | 1077 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a tool the rules do not cover passes"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "the recorded session input gets the answers it got"` | passed | 0 | 673 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch gets the answer Claude Code gives for the same file and text"` | passed | 0 | 923 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "one protected file refuses the whole patch"` | passed | 0 | 805 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a move is judged at both paths"` | passed | 0 | 754 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "the text a hunk leaves in change.yaml decides"` | passed | 0 | 825 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "the operations of one patch are judged in order"` | passed | 0 | 776 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk marked End of File that fits the end only without whitespace is refused"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk marked End of File is placed exactly at the end or not at all"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a cd before the patch is refused, not followed"` | passed | 0 | 680 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "only the plain here-document may stand around the patch"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a carriage return leaves the text unknown and refuses where it is needed"` | passed | 0 | 824 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a carriage return in the file or the patch is not placed"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "each file gets the text the patch leaves"` | passed | 0 | 814 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "patch paths are resolved against the session's folder"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "text around the patch is ignored"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a text that is not a patch is refused as a hook failure"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk placed only by ignoring whitespace is refused where the text is needed"` | passed | 0 | 715 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "the lines that shape a patch are read exactly"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk that does not fit is refused only where the text is needed"` | passed | 0 | 740 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed | 0 | 1876 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a failure while deciding refuses the call"` | passed | 0 | 748 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a hook failure reads the same in both adapters"` | passed | 0 | 715 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "stop keeps the agent working while the loop says continue"` | passed | 0 | 852 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "stop lets the agent stop and prints nothing on stdout"` | passed | 0 | 1007 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "stop finds the project from a subfolder"` | passed | 0 | 863 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "install merges both hooks and keeps the rest"` | passed | 0 | 915 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a second install changes nothing"` | passed | 0 | 1118 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a hooks file that is not an object is left alone"` | passed | 0 | 1157 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "status lists the Codex hooks and their state"` | passed | 0 | 1436 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "the launcher refuses without ivk and lets npm ci through"` | passed | 0 | 1191 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a change that weakens a Codex hook is refused"` | passed | 0 | 848 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "an edit that keeps the Codex hooks passes"` | passed | 0 | 764 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "the guard reports a weakened Codex hook"` | passed | 0 | 860 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "install tells the person about trust when a Codex hook changes"` | passed | 0 | 1137 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "status says it cannot see trust"` | passed | 0 | 1071 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "skills install writes the Codex skill and status reports it"` | passed | 0 | 1125 ms | 1 |
| `npx vitest run tests/codex-adapter/session.test.ts -t "the session record shows the four calls and the version"` | passed | 0 | 608 ms | 1 |
| `npx vitest run tests/codex-adapter/docs.test.ts -t "the documentation names Codex, its version and its limits"` | passed | 0 | 604 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch is judged by the text Codex leaves, hunk by hunk"` | passed | 0 | 716 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk with an empty context leaves the text untold and refuses where it is needed"` | passed | 0 | 824 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk with an empty context is not placed"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk whose lines occur more than once leaves the text untold and refuses where it is needed"` | passed | 0 | 796 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk is placed only where its lines occur exactly once"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/codex-adapter/patch.test.ts -t "the reader gives Codex's text for every recorded patch it does not leave untold by name"` | passed | 0 | 861 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "the Codex adapter holds no rule and only it names Codex"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/codex-adapter/docs.test.ts -t "the Codex tests start no Codex and use no network"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed | 0 | 707 ms | 1 |

## Dropped checks

None.

## Failures

None.
