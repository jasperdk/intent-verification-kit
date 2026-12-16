# Fidelity: pi-adapter-hardening

Verified: run 2 at 2026-12-16T13:23:09.932Z, 35 of 35 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| pi-adapter | outcome | The tool-call check refuses what the rules refuse | A Pi shell command gets the Claude Code answer, An edit and a write are judged by the file and the text they leave, What the hook cannot read or tell is refused as a failing hook, The extension blocks what the CLI refuses and fails closed | passed |  |  |  |
| pi-adapter | outcome | The stop check keeps a loop going | The stop check keeps a loop going within its budget | passed |  |  |  |
| pi-adapter | outcome | Install and status cover Pi | Install and status cover Pi, The extension file and the switch that turns it off are protected | passed |  |  |  |
| pi-adapter | outcome | The person is told about trust | Install and status cover Pi, The documentation names Pi and its limits | passed |  |  |  |
| pi-adapter | outcome | The spec skill reaches Pi | The spec skill reaches Pi | passed |  |  |  |
| pi-adapter | outcome | Tried once against Pi itself | The session against Pi is on record | passed |  |  |  |
| pi-adapter | outcome | The documentation names the limits | The documentation names Pi and its limits | passed | yes |  |  |
| pi-adapter | outcome | The tool-call check reads a path the way Pi does | A path is resolved as Pi resolves it | passed | yes |  |  |
| pi-adapter | outcome | The settings reader reads an entry the way Pi does | A settings entry is matched as Pi matches it | passed | yes |  |  |
| pi-adapter | criterion | A Pi shell command gets the Claude Code answer | Owner commands and hook tampering, Through the built binary, Recorded calls of a real session | passed |  |  |  |
| pi-adapter | scenario | Owner commands and hook tampering | `npx vitest run tests/pi-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed |  | regression | regression |
| pi-adapter | scenario | Through the built binary | `npx vitest run tests/pi-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed |  | regression | regression |
| pi-adapter | scenario | Recorded calls of a real session | `npx vitest run tests/pi-adapter/hook.test.ts -t "the recorded session calls get the answers they got"` | passed |  | regression | regression |
| pi-adapter | criterion | An edit and a write are judged by the file and the text they leave | Protected files, Approvals written by an edit, Paths relative to Pi's folder, Other tools | passed |  |  |  |
| pi-adapter | scenario | Protected files | `npx vitest run tests/pi-adapter/hook.test.ts -t "an edit and a write get the answer Claude Code gives for the same file and text"` | passed |  | regression | regression |
| pi-adapter | scenario | Approvals written by an edit | `npx vitest run tests/pi-adapter/hook.test.ts -t "the text an edit leaves in change.yaml decides"` | passed |  | regression | regression |
| pi-adapter | scenario | Paths relative to Pi's folder | `npx vitest run tests/pi-adapter/hook.test.ts -t "paths are resolved against Pi's working folder"` | passed |  | regression | regression |
| pi-adapter | scenario | Other tools | `npx vitest run tests/pi-adapter/hook.test.ts -t "tools without rules pass"` | passed |  | regression | regression |
| pi-adapter | criterion | What the hook cannot read or tell is refused as a failing hook | Unreadable input, A result it cannot tell, A failure while deciding | passed |  |  |  |
| pi-adapter | scenario | Unreadable input | `npx vitest run tests/pi-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed |  | regression | regression |
| pi-adapter | scenario | A result it cannot tell | `npx vitest run tests/pi-adapter/hook.test.ts -t "a result that cannot be told is refused only where the text is needed"` | passed |  | regression | regression |
| pi-adapter | scenario | A failure while deciding | `npx vitest run tests/pi-adapter/hook.test.ts -t "a failure while deciding is refused in the shared words"` | passed |  | regression | regression |
| pi-adapter | criterion | The extension blocks what the CLI refuses and fails closed | Through a stand-in for Pi, No CLI, a crashing CLI, an unreadable call, Only Node and Pi | passed |  |  |  |
| pi-adapter | scenario | Through a stand-in for Pi | `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks what the CLI refuses"` | passed |  | regression | regression |
| pi-adapter | scenario | No CLI, a crashing CLI, an unreadable call | `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks when it gets no answer it can read"` | passed |  | regression | regression |
| pi-adapter | scenario | Only Node and Pi | `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension imports only Node and holds no rule"` | passed |  | regression | regression |
| pi-adapter | criterion | The stop check keeps a loop going within its budget | The hook answers as ivk loop does, One more turn while the loop continues, A failing stop check | passed |  |  |  |
| pi-adapter | scenario | The hook answers as ivk loop does | `npx vitest run tests/pi-adapter/cli.test.ts -t "stop gives the answer of ivk loop"` | passed |  | regression | regression |
| pi-adapter | scenario | One more turn while the loop continues | `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension asks for one more turn while the loop continues"` | passed |  | regression | regression |
| pi-adapter | scenario | A failing stop check | `npx vitest run tests/pi-adapter/extension.test.ts -t "a failing stop check keeps the agent working at most three times"` | passed |  | regression | regression |
| pi-adapter | criterion | Install and status cover Pi | Install, then status, Out of date, missing, disabled, someone else's file, A command prefix, Not chosen | passed |  |  |  |
| pi-adapter | scenario | Install, then status | `npx vitest run tests/pi-adapter/install.test.ts -t "install writes the extension and status reports both checks"` | passed |  | regression | regression |
| pi-adapter | scenario | Out of date, missing, disabled, someone else's file | `npx vitest run tests/pi-adapter/install.test.ts -t "status tells each state and install mends what it may"` | passed |  | regression | regression |
| pi-adapter | scenario | A command prefix | `npx vitest run tests/pi-adapter/install.test.ts -t "install keeps the command prefix"` | passed |  | regression | regression |
| pi-adapter | scenario | Not chosen | `npx vitest run tests/pi-adapter/install.test.ts -t "a project that does not choose pi gets no extension"` | passed |  | regression | regression |
| pi-adapter | criterion | The extension file and the switch that turns it off are protected | The hook, The guard, What turns it off | passed |  |  |  |
| pi-adapter | scenario | The hook | `npx vitest run tests/pi-adapter/hook.test.ts -t "the extension file and the switch are protected"` | passed |  | regression | regression |
| pi-adapter | scenario | The guard | `npx vitest run tests/pi-adapter/install.test.ts -t "the guard reports a removed or turned-off extension"` | passed |  | regression | regression |
| pi-adapter | scenario | What turns it off | `npx vitest run tests/pi-adapter/settings.test.ts -t "the settings that turn the extension off"` | passed |  | regression | regression |
| pi-adapter | criterion | The spec skill reaches Pi | Install and status | passed |  |  |  |
| pi-adapter | scenario | Install and status | `npx vitest run tests/pi-adapter/skills.test.ts -t "the spec skill is written where Pi reads it"` | passed |  | regression | regression |
| pi-adapter | criterion | The session against Pi is on record | The record | passed |  |  |  |
| pi-adapter | scenario | The record | `npx vitest run tests/pi-adapter/session.test.ts -t "the session record shows the four steps and the version"` | passed |  | regression | regression |
| pi-adapter | criterion | The documentation names Pi and its limits | The pages | passed | yes |  |  |
| pi-adapter | scenario | The pages | `npx vitest run tests/pi-adapter/docs.test.ts -t "the documentation names Pi, its version and its limits"` | passed | yes | new | run 1 |
| pi-adapter | criterion | A path is resolved as Pi resolves it | Every form Pi resolves, The forms Pi converts on Windows, A form it cannot resolve | passed | yes |  |  |
| pi-adapter | scenario | Every form Pi resolves | `npx vitest run tests/pi-adapter/paths.test.ts -t "a path resolves to the file Pi resolves it to"` | passed | yes | new | run 1 |
| pi-adapter | scenario | The forms Pi converts on Windows | `npx vitest run tests/pi-adapter/paths.test.ts -t "the forms Pi converts on Windows are converted only there"` | passed | yes | new | run 1 |
| pi-adapter | scenario | A form it cannot resolve | `npx vitest run tests/pi-adapter/paths.test.ts -t "a path the hook cannot resolve as Pi does is refused"` | passed | yes | new | run 1 |
| pi-adapter | criterion | A settings entry is matched as Pi matches it | Entries Pi normalises, The hook, status and the guard | passed | yes |  |  |
| pi-adapter | scenario | Entries Pi normalises | `npx vitest run tests/pi-adapter/settings.test.ts -t "an entry is read after the normalisation Pi applies"` | passed | yes | new | run 1 |
| pi-adapter | scenario | The hook, status and the guard | `npx vitest run tests/pi-adapter/install.test.ts -t "an entry Pi normalises is refused, reported and fails the guard"` | passed | yes | new | run 1 |
| pi-adapter | constraint | Same rules, one source | A Pi shell command gets the Claude Code answer, The extension blocks what the CLI refuses and fails closed, The extension file and the switch that turns it off are protected, `npx vitest run tests/pi-adapter/hook.test.ts -t "the Pi adapter holds no rule and only it names Pi"` | passed |  | regression | regression |
| pi-adapter | constraint | Fails closed | What the hook cannot read or tell is refused as a failing hook, The extension blocks what the CLI refuses and fails closed, The stop check keeps a loop going within its budget | passed |  |  |  |
| pi-adapter | constraint | A loop cannot run forever | The stop check keeps a loop going within its budget | passed |  |  |  |
| pi-adapter | constraint | Tests need no Pi | The extension blocks what the CLI refuses and fails closed, `npx vitest run tests/pi-adapter/docs.test.ts -t "the Pi tests start no Pi and use no network"` | passed |  | regression | regression |
| pi-adapter | constraint | No new runtime dependency | `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| pi-adapter | assumption | The rules file a Pi refusal names |  |  |  |  |  |
| pi-adapter | assumption | A failing stop check is bounded |  |  |  |  |  |
| pi-adapter | assumption | Only Pi's own four tools are judged |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: pi-adapter#R10 "The documentation names Pi and its limits"

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/pi-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/pi-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed | 0 | 1200 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "the recorded session calls get the answers they got"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "an edit and a write get the answer Claude Code gives for the same file and text"` | passed | 0 | 1074 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "the text an edit leaves in change.yaml decides"` | passed | 0 | 928 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "paths are resolved against Pi's working folder"` | passed | 0 | 982 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "tools without rules pass"` | passed | 0 | 1031 ms | 1 |
| `npx vitest run tests/pi-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed | 0 | 3629 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "a result that cannot be told is refused only where the text is needed"` | passed | 0 | 1156 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "a failure while deciding is refused in the shared words"` | passed | 0 | 1193 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks what the CLI refuses"` | passed | 0 | 1471 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks when it gets no answer it can read"` | passed | 0 | 1322 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension imports only Node and holds no rule"` | passed | 0 | 1482 ms | 1 |
| `npx vitest run tests/pi-adapter/cli.test.ts -t "stop gives the answer of ivk loop"` | passed | 0 | 2872 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension asks for one more turn while the loop continues"` | passed | 0 | 2926 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "a failing stop check keeps the agent working at most three times"` | passed | 0 | 1346 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "install writes the extension and status reports both checks"` | passed | 0 | 1240 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "status tells each state and install mends what it may"` | passed | 0 | 2330 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "install keeps the command prefix"` | passed | 0 | 1050 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "a project that does not choose pi gets no extension"` | passed | 0 | 1078 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "the extension file and the switch are protected"` | passed | 0 | 844 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "the guard reports a removed or turned-off extension"` | passed | 0 | 906 ms | 1 |
| `npx vitest run tests/pi-adapter/settings.test.ts -t "the settings that turn the extension off"` | passed | 0 | 948 ms | 1 |
| `npx vitest run tests/pi-adapter/skills.test.ts -t "the spec skill is written where Pi reads it"` | passed | 0 | 1847 ms | 1 |
| `npx vitest run tests/pi-adapter/session.test.ts -t "the session record shows the four steps and the version"` | passed | 0 | 860 ms | 1 |
| `npx vitest run tests/pi-adapter/docs.test.ts -t "the documentation names Pi, its version and its limits"` | passed | 0 | 1394 ms | 1 |
| `npx vitest run tests/pi-adapter/paths.test.ts -t "a path resolves to the file Pi resolves it to"` | passed | 0 | 2702 ms | 1 |
| `npx vitest run tests/pi-adapter/paths.test.ts -t "the forms Pi converts on Windows are converted only there"` | passed | 0 | 1637 ms | 1 |
| `npx vitest run tests/pi-adapter/paths.test.ts -t "a path the hook cannot resolve as Pi does is refused"` | passed | 0 | 1713 ms | 1 |
| `npx vitest run tests/pi-adapter/settings.test.ts -t "an entry is read after the normalisation Pi applies"` | passed | 0 | 1811 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "an entry Pi normalises is refused, reported and fails the guard"` | passed | 0 | 8236 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "the Pi adapter holds no rule and only it names Pi"` | passed | 0 | 1456 ms | 1 |
| `npx vitest run tests/pi-adapter/docs.test.ts -t "the Pi tests start no Pi and use no network"` | passed | 0 | 1238 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed | 0 | 1826 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2246 ms | 1 |

## Dropped checks

None.

## Failures

None.
