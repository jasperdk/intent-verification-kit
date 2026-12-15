# Fidelity: opencode-adapter

Verified: run 10 at 2026-12-15T18:51:27.467Z, 38 of 38 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| opencode-adapter | outcome | The tool-call check refuses what the rules refuse | An opencode shell command gets the Claude Code answer, An edit, a write and a patch are judged by the file and the text they leave, What the hook cannot read or tell is refused as a failing hook, The plugin asks the CLI and acts on the answer | passed | yes |  |  |
| opencode-adapter | outcome | Every tool that names a file it writes is checked | An edit, a write and a patch are judged by the file and the text they leave, Every other tool is judged by the paths it names | passed | yes |  |  |
| opencode-adapter | outcome | Install and status cover opencode | Install writes the plugin and status reports it, The plugin file and the opencode config are protected | passed | yes |  |  |
| opencode-adapter | outcome | No stop check, and that is said | Install writes the plugin and status reports it, The documentation names opencode and its limits | passed | yes |  |  |
| opencode-adapter | outcome | The spec skill reaches opencode | The spec skill is where opencode reads skills | passed | yes |  |  |
| opencode-adapter | outcome | Tried once against opencode itself | One real opencode session is on record | passed | yes |  |  |
| opencode-adapter | outcome | The documentation names the limits | One real opencode session is on record, The documentation names opencode and its limits | passed | yes |  |  |
| opencode-adapter | criterion | An opencode shell command gets the Claude Code answer | Owner commands and hook tampering, Through the built binary, Recorded calls of a real session | passed | yes |  |  |
| opencode-adapter | scenario | Owner commands and hook tampering | `npx vitest run tests/opencode-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Through the built binary | `npx vitest run tests/opencode-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Recorded calls of a real session | `npx vitest run tests/opencode-adapter/hook.test.ts -t "the recorded session calls get the answers they got"` | passed | yes | new | run 2 |
| opencode-adapter | criterion | An edit, a write and a patch are judged by the file and the text they leave | Protected files, One protected file among several, A move, Approvals written by an edit, Paths relative to the session, Path forms opencode resolves, The text a patch leaves | passed | yes |  |  |
| opencode-adapter | scenario | Protected files | `npx vitest run tests/opencode-adapter/hook.test.ts -t "an edit, a write and a patch get the answer Claude Code gives for the same file and text"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | One protected file among several | `npx vitest run tests/opencode-adapter/hook.test.ts -t "one protected file refuses the whole patch"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | A move | `npx vitest run tests/opencode-adapter/hook.test.ts -t "a move is judged at both paths"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Approvals written by an edit | `npx vitest run tests/opencode-adapter/hook.test.ts -t "the text an edit leaves in change.yaml decides"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Paths relative to the session | `npx vitest run tests/opencode-adapter/hook.test.ts -t "paths are resolved against the session's location"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Path forms opencode resolves | `npx vitest run tests/opencode-adapter/hook.test.ts -t "path forms opencode resolves are judged where they land"` | passed | yes | new | run 8 |
| opencode-adapter | scenario | The text a patch leaves | `npx vitest run tests/opencode-adapter/patch.test.ts -t "each file gets the text the patch leaves"` | passed | yes | new | run 2 |
| opencode-adapter | criterion | Every other tool is judged by the paths it names | An MCP tool that writes, Read-only tools and execute, A call from Code Mode | passed | yes |  |  |
| opencode-adapter | scenario | An MCP tool that writes | `npx vitest run tests/opencode-adapter/hook.test.ts -t "another tool is judged by every path it names"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Read-only tools and execute | `npx vitest run tests/opencode-adapter/hook.test.ts -t "read-only tools and execute pass"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | A call from Code Mode | `npx vitest run tests/opencode-adapter/hook.test.ts -t "a Code Mode call is judged as a direct call"` | passed | yes | new | run 2 |
| opencode-adapter | criterion | What the hook cannot read or tell is refused as a failing hook | Unreadable input, Not a patch, A result it cannot tell, A failure while deciding, in Claude Code's words | passed | yes |  |  |
| opencode-adapter | scenario | Unreadable input | `npx vitest run tests/opencode-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Not a patch | `npx vitest run tests/opencode-adapter/patch.test.ts -t "a text that is not a patch is refused as a hook failure"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | A result it cannot tell | `npx vitest run tests/opencode-adapter/hook.test.ts -t "a result that cannot be told is refused only where the text is needed"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | A failure while deciding, in Claude Code's words | `npx vitest run tests/opencode-adapter/hook.test.ts -t "a hook failure reads as it does in Claude Code"` | passed | yes | new | run 2 |
| opencode-adapter | criterion | The plugin asks the CLI and acts on the answer | Against the stand-in, The CLI is out of reach or breaks, A prefix given at install, The plugin holds no rule | passed | yes |  |  |
| opencode-adapter | scenario | Against the stand-in | `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin rejects what the CLI refuses and lets the rest run"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | The CLI is out of reach or breaks | `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin fails closed when the CLI cannot answer"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | A prefix given at install | `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin runs the prefix it was installed with"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | The plugin holds no rule | `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin holds no rule and only the adapter names opencode"` | passed | yes | new | run 2 |
| opencode-adapter | criterion | Install writes the plugin and status reports it | Install, then again, A plugin file that is not Intent Verification Kit's, Status, Turned off in the config, Off switches that cannot be told | passed | yes |  |  |
| opencode-adapter | scenario | Install, then again | `npx vitest run tests/opencode-adapter/install.test.ts -t "install writes the plugin once"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | A plugin file that is not Intent Verification Kit's | `npx vitest run tests/opencode-adapter/install.test.ts -t "install leaves a plugin file that is not its own"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Status | `npx vitest run tests/opencode-adapter/install.test.ts -t "status lists the opencode hook and its state"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Turned off in the config | `npx vitest run tests/opencode-adapter/install.test.ts -t "the config turns the plugin off as opencode reads it"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Off switches that cannot be told | `npx vitest run tests/opencode-adapter/install.test.ts -t "a config or plugin that may turn the plugin off reads as off"` | passed | yes | new | run 8 |
| opencode-adapter | criterion | The plugin file and the opencode config are protected | Edits through a tool call, Edits that keep the plugin, The guard, A config or plugin in a subfolder, The guard reads every folder | passed | yes |  |  |
| opencode-adapter | scenario | Edits through a tool call | `npx vitest run tests/opencode-adapter/hook.test.ts -t "a change that weakens the opencode plugin is refused"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | Edits that keep the plugin | `npx vitest run tests/opencode-adapter/hook.test.ts -t "an edit that keeps the opencode plugin passes"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | The guard | `npx vitest run tests/opencode-adapter/install.test.ts -t "the guard reports a weakened opencode plugin"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | A config or plugin in a subfolder | `npx vitest run tests/opencode-adapter/hook.test.ts -t "a config or plugin in a subfolder that turns the plugin off is refused"` | passed | yes | new | run 8 |
| opencode-adapter | scenario | The guard reads every folder | `npx vitest run tests/opencode-adapter/install.test.ts -t "the guard reports a subfolder config or plugin that turns the plugin off"` | passed | yes | new | run 8 |
| opencode-adapter | criterion | The spec skill is where opencode reads skills | Install and status, The same bytes as Claude Code's skill | passed | yes |  |  |
| opencode-adapter | scenario | Install and status | `npx vitest run tests/opencode-adapter/skills.test.ts -t "skills install writes the opencode skill and status reports it"` | passed | yes | new | run 2 |
| opencode-adapter | scenario | The same bytes as Claude Code's skill | `npx vitest run tests/opencode-adapter/skills.test.ts -t "the opencode skill is Claude Code's text at the agents path"` | passed | yes | new | run 2 |
| opencode-adapter | criterion | One real opencode session is on record | The record | passed | yes |  |  |
| opencode-adapter | scenario | The record | `npx vitest run tests/opencode-adapter/session.test.ts -t "the session record shows the calls and the version"` | passed | yes | new | run 2 |
| opencode-adapter | criterion | The documentation names opencode and its limits | The pages | passed | yes |  |  |
| opencode-adapter | scenario | The pages | `npx vitest run tests/opencode-adapter/docs.test.ts -t "the documentation names opencode, its version and its limits"` | passed | yes | new | run 2 |
| opencode-adapter | constraint | Same rules, one source | An opencode shell command gets the Claude Code answer, The plugin asks the CLI and acts on the answer, `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin holds no rule and only the adapter names opencode"` | passed | yes | new | run 2 |
| opencode-adapter | constraint | Fails closed | What the hook cannot read or tell is refused as a failing hook, The plugin asks the CLI and acts on the answer, `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin fails closed when the CLI cannot answer"` | passed | yes | new | run 2 |
| opencode-adapter | constraint | Tests need no opencode | `npx vitest run tests/opencode-adapter/docs.test.ts -t "the opencode tests start no opencode and use no network"` | passed | yes | new | run 2 |
| opencode-adapter | constraint | No new runtime dependency | `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed | yes | baseline | baseline |
| opencode-adapter | assumption | opencode version 2 means 2.5.1 |  |  | yes |  |  |
| opencode-adapter | assumption | The rules file an opencode refusal names |  |  | yes |  |  |
| opencode-adapter | assumption | The project folder of the plugin |  |  | yes |  |  |
| opencode-adapter | assumption | What another tool writes |  |  | yes |  |  |
| opencode-adapter | assumption | Exact matches only where the text is needed |  |  | yes |  |  |
| opencode-adapter | assumption | Chosen means chosen through harness-choice |  |  | yes |  |  |
| opencode-adapter | assumption | The plugin's id |  |  | yes |  |  |
| opencode-adapter | assumption | What opencode 2.5.1 reads, from its source |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- opencode-adapter / constraint / No new runtime dependency: the runtime dependencies were commander and yaml before this change; the check keeps them so

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"` | passed | 0 | 983 ms | 1 |
| `npx vitest run tests/opencode-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"` | passed | 0 | 961 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "the recorded session calls get the answers they got"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "an edit, a write and a patch get the answer Claude Code gives for the same file and text"` | passed | 0 | 1122 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "one protected file refuses the whole patch"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "a move is judged at both paths"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "the text an edit leaves in change.yaml decides"` | passed | 0 | 844 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "paths are resolved against the session's location"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "path forms opencode resolves are judged where they land"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/opencode-adapter/patch.test.ts -t "each file gets the text the patch leaves"` | passed | 0 | 601 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "another tool is judged by every path it names"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "read-only tools and execute pass"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "a Code Mode call is judged as a direct call"` | passed | 0 | 678 ms | 1 |
| `npx vitest run tests/opencode-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"` | passed | 0 | 1520 ms | 1 |
| `npx vitest run tests/opencode-adapter/patch.test.ts -t "a text that is not a patch is refused as a hook failure"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "a result that cannot be told is refused only where the text is needed"` | passed | 0 | 764 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "a hook failure reads as it does in Claude Code"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin rejects what the CLI refuses and lets the rest run"` | passed | 0 | 1161 ms | 1 |
| `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin fails closed when the CLI cannot answer"` | passed | 0 | 2329 ms | 1 |
| `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin runs the prefix it was installed with"` | passed | 0 | 913 ms | 1 |
| `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin holds no rule and only the adapter names opencode"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/opencode-adapter/install.test.ts -t "install writes the plugin once"` | passed | 0 | 942 ms | 1 |
| `npx vitest run tests/opencode-adapter/install.test.ts -t "install leaves a plugin file that is not its own"` | passed | 0 | 837 ms | 1 |
| `npx vitest run tests/opencode-adapter/install.test.ts -t "status lists the opencode hook and its state"` | passed | 0 | 1542 ms | 1 |
| `npx vitest run tests/opencode-adapter/install.test.ts -t "the config turns the plugin off as opencode reads it"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/opencode-adapter/install.test.ts -t "a config or plugin that may turn the plugin off reads as off"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "a change that weakens the opencode plugin is refused"` | passed | 0 | 787 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "an edit that keeps the opencode plugin passes"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/opencode-adapter/install.test.ts -t "the guard reports a weakened opencode plugin"` | passed | 0 | 843 ms | 1 |
| `npx vitest run tests/opencode-adapter/hook.test.ts -t "a config or plugin in a subfolder that turns the plugin off is refused"` | passed | 0 | 925 ms | 1 |
| `npx vitest run tests/opencode-adapter/install.test.ts -t "the guard reports a subfolder config or plugin that turns the plugin off"` | passed | 0 | 846 ms | 1 |
| `npx vitest run tests/opencode-adapter/skills.test.ts -t "skills install writes the opencode skill and status reports it"` | passed | 0 | 1054 ms | 1 |
| `npx vitest run tests/opencode-adapter/skills.test.ts -t "the opencode skill is Claude Code's text at the agents path"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/opencode-adapter/session.test.ts -t "the session record shows the calls and the version"` | passed | 0 | 597 ms | 1 |
| `npx vitest run tests/opencode-adapter/docs.test.ts -t "the documentation names opencode, its version and its limits"` | passed | 0 | 590 ms | 1 |
| `npx vitest run tests/opencode-adapter/docs.test.ts -t "the opencode tests start no opencode and use no network"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 748 ms | 1 |

## Dropped checks

None.

## Failures

None.
