# Fidelity: pi-adapter

Verified: run 8 at 2026-12-15T16:50:34.368Z, 30 of 30 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| pi-adapter | outcome | The tool-call check refuses what the rules refuse | A Pi shell command gets the Claude Code answer, An edit and a write are judged by the file and the text they leave, What the hook cannot read or tell is refused as a failing hook, The extension blocks what the CLI refuses and fails closed | passed | yes |  |  |
| pi-adapter | outcome | The stop check keeps a loop going | The stop check keeps a loop going within its budget | passed | yes |  |  |
| pi-adapter | outcome | Install and status cover Pi | Install and status cover Pi, The extension file and the switch that turns it off are protected | passed | yes |  |  |
| pi-adapter | outcome | The person is told about trust | Install and status cover Pi, The documentation names Pi and its limits | passed | yes |  |  |
| pi-adapter | outcome | The spec skill reaches Pi | The spec skill reaches Pi | passed | yes |  |  |
| pi-adapter | outcome | Tried once against Pi itself | The session against Pi is on record | passed | yes |  |  |
| pi-adapter | outcome | The documentation names the limits | The documentation names Pi and its limits | passed | yes |  |  |
| pi-adapter | criterion | A Pi shell command gets the Claude Code answer | Owner commands and hook tampering, Through the built binary, Recorded calls of a real session | passed | yes |  |  |
| pi-adapter | scenario | Owner commands and hook tampering | `npx vitest run tests/pi-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed | yes | new | run 2 |
| pi-adapter | scenario | Through the built binary | `npx vitest run tests/pi-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed | yes | new | run 2 |
| pi-adapter | scenario | Recorded calls of a real session | `npx vitest run tests/pi-adapter/hook.test.ts -t "the recorded session calls get the answers they got"` | passed | yes | new | run 2 |
| pi-adapter | criterion | An edit and a write are judged by the file and the text they leave | Protected files, Approvals written by an edit, Paths relative to Pi's folder, Other tools | passed | yes |  |  |
| pi-adapter | scenario | Protected files | `npx vitest run tests/pi-adapter/hook.test.ts -t "an edit and a write get the answer Claude Code gives for the same file and text"` | passed | yes | new | run 2 |
| pi-adapter | scenario | Approvals written by an edit | `npx vitest run tests/pi-adapter/hook.test.ts -t "the text an edit leaves in change.yaml decides"` | passed | yes | new | run 2 |
| pi-adapter | scenario | Paths relative to Pi's folder | `npx vitest run tests/pi-adapter/hook.test.ts -t "paths are resolved against Pi's working folder"` | passed | yes | new | run 2 |
| pi-adapter | scenario | Other tools | `npx vitest run tests/pi-adapter/hook.test.ts -t "tools without rules pass"` | passed | yes | new | run 2 |
| pi-adapter | criterion | What the hook cannot read or tell is refused as a failing hook | Unreadable input, A result it cannot tell, A failure while deciding | passed | yes |  |  |
| pi-adapter | scenario | Unreadable input | `npx vitest run tests/pi-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed | yes | new | run 2 |
| pi-adapter | scenario | A result it cannot tell | `npx vitest run tests/pi-adapter/hook.test.ts -t "a result that cannot be told is refused only where the text is needed"` | passed | yes | new | run 2 |
| pi-adapter | scenario | A failure while deciding | `npx vitest run tests/pi-adapter/hook.test.ts -t "a failure while deciding is refused in the shared words"` | passed | yes | new | run 2 |
| pi-adapter | criterion | The extension blocks what the CLI refuses and fails closed | Through a stand-in for Pi, No CLI, a crashing CLI, an unreadable call, Only Node and Pi | passed | yes |  |  |
| pi-adapter | scenario | Through a stand-in for Pi | `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks what the CLI refuses"` | passed | yes | new | run 2 |
| pi-adapter | scenario | No CLI, a crashing CLI, an unreadable call | `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks when it gets no answer it can read"` | passed | yes | new | run 2 |
| pi-adapter | scenario | Only Node and Pi | `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension imports only Node and holds no rule"` | passed | yes | new | run 2 |
| pi-adapter | criterion | The stop check keeps a loop going within its budget | The hook answers as ivk loop does, One more turn while the loop continues, A failing stop check | passed | yes |  |  |
| pi-adapter | scenario | The hook answers as ivk loop does | `npx vitest run tests/pi-adapter/cli.test.ts -t "stop gives the answer of ivk loop"` | passed | yes | new | run 2 |
| pi-adapter | scenario | One more turn while the loop continues | `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension asks for one more turn while the loop continues"` | passed | yes | new | run 2 |
| pi-adapter | scenario | A failing stop check | `npx vitest run tests/pi-adapter/extension.test.ts -t "a failing stop check keeps the agent working at most three times"` | passed | yes | new | run 2 |
| pi-adapter | criterion | Install and status cover Pi | Install, then status, Out of date, missing, disabled, someone else's file, A command prefix, Not chosen | passed | yes |  |  |
| pi-adapter | scenario | Install, then status | `npx vitest run tests/pi-adapter/install.test.ts -t "install writes the extension and status reports both checks"` | passed | yes | new | run 2 |
| pi-adapter | scenario | Out of date, missing, disabled, someone else's file | `npx vitest run tests/pi-adapter/install.test.ts -t "status tells each state and install mends what it may"` | passed | yes | new | run 2 |
| pi-adapter | scenario | A command prefix | `npx vitest run tests/pi-adapter/install.test.ts -t "install keeps the command prefix"` | passed | yes | new | run 2 |
| pi-adapter | scenario | Not chosen | `npx vitest run tests/pi-adapter/install.test.ts -t "a project that does not choose pi gets no extension"` | passed | yes | new | run 2 |
| pi-adapter | criterion | The extension file and the switch that turns it off are protected | The hook, The guard, What turns it off | passed | yes |  |  |
| pi-adapter | scenario | The hook | `npx vitest run tests/pi-adapter/hook.test.ts -t "the extension file and the switch are protected"` | passed | yes | new | run 2 |
| pi-adapter | scenario | The guard | `npx vitest run tests/pi-adapter/install.test.ts -t "the guard reports a removed or turned-off extension"` | passed | yes | new | run 2 |
| pi-adapter | scenario | What turns it off | `npx vitest run tests/pi-adapter/settings.test.ts -t "the settings that turn the extension off"` | passed | yes | new | run 2 |
| pi-adapter | criterion | The spec skill reaches Pi | Install and status | passed | yes |  |  |
| pi-adapter | scenario | Install and status | `npx vitest run tests/pi-adapter/skills.test.ts -t "the spec skill is written where Pi reads it"` | passed | yes | new | run 2 |
| pi-adapter | criterion | The session against Pi is on record | The record | passed | yes |  |  |
| pi-adapter | scenario | The record | `npx vitest run tests/pi-adapter/session.test.ts -t "the session record shows the four steps and the version"` | passed | yes | new | run 2 |
| pi-adapter | criterion | The documentation names Pi and its limits | The pages | passed | yes |  |  |
| pi-adapter | scenario | The pages | `npx vitest run tests/pi-adapter/docs.test.ts -t "the documentation names Pi, its version and its limits"` | passed | yes | new | run 2 |
| pi-adapter | constraint | Same rules, one source | A Pi shell command gets the Claude Code answer, The extension blocks what the CLI refuses and fails closed, The extension file and the switch that turns it off are protected, `npx vitest run tests/pi-adapter/hook.test.ts -t "the Pi adapter holds no rule and only it names Pi"` | passed | yes | new | run 2 |
| pi-adapter | constraint | Fails closed | What the hook cannot read or tell is refused as a failing hook, The extension blocks what the CLI refuses and fails closed, The stop check keeps a loop going within its budget | passed | yes |  |  |
| pi-adapter | constraint | A loop cannot run forever | The stop check keeps a loop going within its budget | passed | yes |  |  |
| pi-adapter | constraint | Tests need no Pi | The extension blocks what the CLI refuses and fails closed, `npx vitest run tests/pi-adapter/docs.test.ts -t "the Pi tests start no Pi and use no network"` | passed | yes | baseline | baseline |
| pi-adapter | constraint | No new runtime dependency | `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed | yes | baseline | baseline |
| pi-adapter | assumption | The rules file a Pi refusal names |  |  | yes |  |  |
| pi-adapter | assumption | A failing stop check is bounded |  |  | yes |  |  |
| pi-adapter | assumption | Only Pi's own four tools are judged |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- pi-adapter / constraint / Tests need no Pi: no test started Pi or used a network before this change; the check keeps it so as the Pi tests are added
- pi-adapter / constraint / No new runtime dependency: the runtime dependencies were commander and yaml before this change; the check keeps them so

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/pi-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed | 0 | 897 ms | 1 |
| `npx vitest run tests/pi-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed | 0 | 1164 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "the recorded session calls get the answers they got"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "an edit and a write get the answer Claude Code gives for the same file and text"` | passed | 0 | 1009 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "the text an edit leaves in change.yaml decides"` | passed | 0 | 776 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "paths are resolved against Pi's working folder"` | passed | 0 | 834 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "tools without rules pass"` | passed | 0 | 776 ms | 1 |
| `npx vitest run tests/pi-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed | 0 | 1724 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "a result that cannot be told is refused only where the text is needed"` | passed | 0 | 858 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "a failure while deciding is refused in the shared words"` | passed | 0 | 990 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks what the CLI refuses"` | passed | 0 | 1287 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks when it gets no answer it can read"` | passed | 0 | 1065 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension imports only Node and holds no rule"` | passed | 0 | 802 ms | 1 |
| `npx vitest run tests/pi-adapter/cli.test.ts -t "stop gives the answer of ivk loop"` | passed | 0 | 1903 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension asks for one more turn while the loop continues"` | passed | 0 | 1348 ms | 1 |
| `npx vitest run tests/pi-adapter/extension.test.ts -t "a failing stop check keeps the agent working at most three times"` | passed | 0 | 1167 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "install writes the extension and status reports both checks"` | passed | 0 | 1268 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "status tells each state and install mends what it may"` | passed | 0 | 2376 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "install keeps the command prefix"` | passed | 0 | 1250 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "a project that does not choose pi gets no extension"` | passed | 0 | 1094 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "the extension file and the switch are protected"` | passed | 0 | 897 ms | 1 |
| `npx vitest run tests/pi-adapter/install.test.ts -t "the guard reports a removed or turned-off extension"` | passed | 0 | 1069 ms | 1 |
| `npx vitest run tests/pi-adapter/settings.test.ts -t "the settings that turn the extension off"` | passed | 0 | 704 ms | 1 |
| `npx vitest run tests/pi-adapter/skills.test.ts -t "the spec skill is written where Pi reads it"` | passed | 0 | 1592 ms | 1 |
| `npx vitest run tests/pi-adapter/session.test.ts -t "the session record shows the four steps and the version"` | passed | 0 | 791 ms | 1 |
| `npx vitest run tests/pi-adapter/docs.test.ts -t "the documentation names Pi, its version and its limits"` | passed | 0 | 634 ms | 1 |
| `npx vitest run tests/pi-adapter/hook.test.ts -t "the Pi adapter holds no rule and only it names Pi"` | passed | 0 | 798 ms | 1 |
| `npx vitest run tests/pi-adapter/docs.test.ts -t "the Pi tests start no Pi and use no network"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 1151 ms | 1 |

## Dropped checks

None.

## Failures

None.
