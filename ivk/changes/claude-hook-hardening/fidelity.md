# Fidelity: claude-hook-hardening

Verified: run 15 at 2026-12-18T19:52:32.090Z, 54 of 54 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| process-hooks | outcome | The package checks the process itself | The tool-call hook refuses what the script refused, The guard reports what the script reported, The scripts are thin wrappers, The Stop hook answers with the loop, The Claude Code adapter ships outside src/ | passed |  |  |  |
| process-hooks | outcome | One command installs the hooks | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | outcome | Missing or stale hooks are reported | Status names each hook's state, Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | outcome | An agent cannot weaken the hooks unnoticed | Weakening a hook is refused by the hook, Weakening a hook is a guard finding | passed |  |  |  |
| process-hooks | outcome | The owner has a way through | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | outcome | Harnesses are named honestly | The rules are harness-neutral, The Claude Code adapter ships outside src/, The README documents the hooks | passed |  |  |  |
| process-hooks | outcome | The README documents it | The README documents the hooks | passed |  |  |  |
| process-hooks | outcome | The override's pull request holds the edit | The override's pull request carries the owner's edit | passed |  |  |  |
| process-hooks | outcome | A file edit is judged at the file the harness writes | An edit path is read as Claude Code reads it | passed | yes |  |  |
| process-hooks | outcome | A protected file is the same file in any letter case | Letter case does not hide a protected file | passed | yes |  |  |
| process-hooks | outcome | Every Claude Code tool that runs a shell command is checked | Every shell tool is matched and checked | passed | yes |  |  |
| process-hooks | outcome | A hook file is named in any spelling | Hook files are found in any spelling of a shell word | passed | yes |  |  |
| process-hooks | outcome | Claude Code settings it would skip read as turned off | Settings Claude Code would not load read as off | passed | yes |  |  |
| process-hooks | outcome | A second tool-call hook cannot change a call after ours | A second tool-call hook is refused | passed | yes |  |  |
| process-hooks | outcome | Before a build, the same paths are protected | The unbuilt wrapper reads paths as the hook does | passed | yes |  |  |
| process-hooks | outcome | The limits say what is left | The documentation names what is left | passed | yes |  |  |
| process-hooks | criterion | The tool-call hook refuses what the script refused | Owner commands and protected files, Through the built binary | passed |  |  |  |
| process-hooks | scenario | Owner commands and protected files | `npx vitest run tests/claude-hook.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | Through the built binary | `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed |  | regression | regression |
| process-hooks | criterion | The guard reports what the script reported | Findings A to D, Through the built binary in a git repository | passed |  |  |  |
| process-hooks | scenario | Findings A to D | `npx vitest run tests/ci-guard.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | Through the built binary in a git repository | `npx vitest run tests/commands/guard.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The scripts are thin wrappers | The wrappers run the CLI, Not built yet | passed |  |  |  |
| process-hooks | scenario | The wrappers run the CLI | `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed |  | regression | regression |
| process-hooks | scenario | Not built yet | `npx vitest run tests/scripts.test.ts -t "not built"` | passed |  | regression | regression |
| process-hooks | criterion | The Stop hook answers with the loop | Continue and stop | passed |  |  |  |
| process-hooks | scenario | Continue and stop | `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed |  | regression | regression |
| process-hooks | criterion | Install writes the hooks and keeps what was there | Into existing settings, Run twice, Settings that do not parse, Dry run | passed |  |  |  |
| process-hooks | scenario | Into existing settings | `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed |  | regression | regression |
| process-hooks | scenario | Run twice | `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed |  | regression | regression |
| process-hooks | scenario | Settings that do not parse | `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed |  | regression | regression |
| process-hooks | scenario | Dry run | `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed |  | regression | regression |
| process-hooks | criterion | The pre-push hook is opt-in | Asked for and not | passed |  |  |  |
| process-hooks | scenario | Asked for and not | `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed |  | regression | regression |
| process-hooks | criterion | Status names each hook's state | All current, Missing, stale and disabled | passed |  |  |  |
| process-hooks | scenario | All current | `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed |  | regression | regression |
| process-hooks | scenario | Missing, stale and disabled | `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed |  | regression | regression |
| process-hooks | criterion | Validate warns about hooks once they are installed | A stale entry | passed |  |  |  |
| process-hooks | scenario | A stale entry | `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed |  | regression | regression |
| process-hooks | criterion | Weakening a hook is refused by the hook | Edits of the settings, Shell commands | passed |  |  |  |
| process-hooks | scenario | Edits of the settings | `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed |  | regression | regression |
| process-hooks | scenario | Shell commands | `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed |  | regression | regression |
| process-hooks | criterion | Weakening a hook is a guard finding | Removed, altered and added | passed |  |  |  |
| process-hooks | scenario | Removed, altered and added | `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed |  | regression | regression |
| process-hooks | criterion | The owner applies an edit at a terminal | No terminal, Confirmed and declined, Not an approved file, or an approval smuggled in, An agent cannot run it | passed |  |  |  |
| process-hooks | scenario | No terminal | `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed |  | regression | regression |
| process-hooks | scenario | Confirmed and declined | `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed |  | regression | regression |
| process-hooks | scenario | Not an approved file, or an approval smuggled in | `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed |  | regression | regression |
| process-hooks | scenario | An agent cannot run it | `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed |  | regression | regression |
| process-hooks | criterion | The rules are harness-neutral | Called without a harness, No harness code under src/ | passed |  |  |  |
| process-hooks | scenario | Called without a harness | `npx vitest run tests/hooks/rules.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | No harness code under src/ | `npx vitest run tests/loop/no-harness.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The Claude Code adapter ships outside src/ | Packed and found | passed |  |  |  |
| process-hooks | scenario | Packed and found | `npx vitest run tests/hooks/harness.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The README documents the hooks | The sections exist | passed |  |  |  |
| process-hooks | scenario | The sections exist | `npx vitest run tests/readme.test.ts -t "hooks"` | passed |  | regression | regression |
| process-hooks | criterion | The override's pull request carries the owner's edit | A fact of change.yaml, A change.yaml edit that changes no fact, An intent file, The default branch moved on | passed |  |  |  |
| process-hooks | scenario | A fact of change.yaml | `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed |  | regression | regression |
| process-hooks | scenario | A change.yaml edit that changes no fact | `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed |  | regression | regression |
| process-hooks | scenario | An intent file | `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed |  | regression | regression |
| process-hooks | scenario | The default branch moved on | `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed |  | regression | regression |
| process-hooks | criterion | An owner step never opens an empty pull request | The record is already on the default branch | passed |  |  |  |
| process-hooks | scenario | The record is already on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed |  | regression | regression |
| process-hooks | criterion | An edit path is read as Claude Code reads it | Claude Code's spellings of a protected file | passed | yes |  |  |
| process-hooks | scenario | Claude Code's spellings of a protected file | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: edit spellings"` | passed | yes | new | run 1 |
| process-hooks | criterion | Letter case does not hide a protected file | Another case on a case-blind file system, A case-aware file system is unchanged | passed | yes |  |  |
| process-hooks | scenario | Another case on a case-blind file system | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-blind"` | passed | yes | new | run 1 |
| process-hooks | scenario | A case-aware file system is unchanged | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-aware"` | passed | yes | baseline | baseline |
| process-hooks | criterion | Every shell tool is matched and checked | Every shell tool, An older matcher is out of date | passed | yes |  |  |
| process-hooks | scenario | Every shell tool | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell tools"` | passed | yes | new | run 1 |
| process-hooks | scenario | An older matcher is out of date | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: stale matcher"` | passed | yes | new | run 1 |
| process-hooks | criterion | Hook files are found in any spelling of a shell word | Other spellings of a hook file, Ordinary commands still pass | passed | yes |  |  |
| process-hooks | scenario | Other spellings of a hook file | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell spellings"` | passed | yes | new | run 1 |
| process-hooks | scenario | Ordinary commands still pass | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: ordinary commands"` | passed | yes | baseline | baseline |
| process-hooks | criterion | Settings Claude Code would not load read as off | Settings that keep our entries but would be skipped, A setting nobody knows yet | passed | yes |  |  |
| process-hooks | scenario | Settings that keep our entries but would be skipped | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"` | passed | yes | new | run 1 |
| process-hooks | scenario | A setting nobody knows yet | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unknown setting"` | passed | yes | baseline | baseline |
| process-hooks | criterion | A second tool-call hook is refused | Adding a sibling hook or a plugin, Other edits of the settings pass | passed | yes |  |  |
| process-hooks | scenario | Adding a sibling hook or a plugin | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"` | passed | yes | new | run 1 |
| process-hooks | scenario | Other edits of the settings pass | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: other settings edits"` | passed | yes | baseline | baseline |
| process-hooks | criterion | The unbuilt wrapper reads paths as the hook does | Spellings before a build, Shell tools and hook files before a build | passed | yes |  |  |
| process-hooks | scenario | Spellings before a build | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"` | passed | yes | new | run 1 |
| process-hooks | scenario | Shell tools and hook files before a build | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt shell"` | passed | yes | new | run 1 |
| process-hooks | criterion | The documentation names what is left | The limits are listed | passed | yes |  |  |
| process-hooks | scenario | The limits are listed | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"` | passed | yes | new | run 1 |
| process-hooks | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| process-hooks | constraint | Same rules, one source | The tool-call hook refuses what the script refused, The guard reports what the script reported | passed |  |  |  |
| process-hooks | constraint | Never an agent-settable bypass | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | constraint | Existing settings are kept | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | constraint | The CLI behaves as before | Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | constraint | No owner step opens an empty pull request | An owner step never opens an empty pull request | passed |  |  |  |
| process-hooks | assumption | Deviation: the Claude Code hook logic is not under src/ |  |  |  |  |  |
| process-hooks | assumption | validate warns only once hooks are installed |  |  |  |  |  |
| process-hooks | assumption | The override performs the edit |  |  |  |  |  |
| process-hooks | assumption | The guard's owner-step switch stays an environment variable |  |  |  |  |  |
| process-hooks | assumption | The approvals of an overridden change.yaml are those of the default branch |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- process-hooks / scenario / A case-aware file system is unchanged: the rules compare paths exactly today; this change must leave that as it is where case is told apart
- process-hooks / scenario / Ordinary commands still pass: these commands pass today; this change must keep them passing
- process-hooks / scenario / A setting nobody knows yet: an unknown setting reads as current today; this change must keep it so
- process-hooks / scenario / Other edits of the settings pass: these edits pass and the guard reports no sibling today; this change must keep both

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/claude-hook.test.ts` | passed | 0 | 5763 ms | 202 |
| `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | 0 | 1255 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts` | passed | 0 | 3361 ms | 27 |
| `npx vitest run tests/commands/guard.test.ts` | passed | 0 | 2465 ms | 5 |
| `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed | 0 | 1378 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "not built"` | passed | 0 | 1091 ms | 1 |
| `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | 0 | 1199 ms | 3 |
| `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | 0 | 1426 ms | 9 |
| `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed | 0 | 761 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed | 0 | 850 ms | 2 |
| `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed | 0 | 1331 ms | 3 |
| `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed | 0 | 881 ms | 5 |
| `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed | 0 | 885 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed | 0 | 976 ms | 19 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed | 0 | 927 ms | 23 |
| `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed | 0 | 841 ms | 3 |
| `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed | 0 | 887 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed | 0 | 825 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | 0 | 881 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | 0 | 741 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts` | passed | 0 | 792 ms | 23 |
| `npx vitest run tests/loop/no-harness.test.ts` | passed | 0 | 721 ms | 2 |
| `npx vitest run tests/hooks/harness.test.ts` | passed | 0 | 1143 ms | 2 |
| `npx vitest run tests/readme.test.ts -t "hooks"` | passed | 0 | 744 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed | 0 | 1350 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed | 0 | 1288 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed | 0 | 1309 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed | 0 | 1272 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed | 0 | 1199 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: edit spellings"` | passed | 0 | 1419 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-blind"` | passed | 0 | 830 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-aware"` | passed | 0 | 817 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell tools"` | passed | 0 | 788 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: stale matcher"` | passed | 0 | 908 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell spellings"` | passed | 0 | 3351 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: ordinary commands"` | passed | 0 | 812 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"` | passed | 0 | 1090 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unknown setting"` | passed | 0 | 817 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"` | passed | 0 | 905 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: other settings edits"` | passed | 0 | 824 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"` | passed | 0 | 12618 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt shell"` | passed | 0 | 18888 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"` | passed | 0 | 767 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1019 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1321 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1041 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 906 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1236 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 849 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2002 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 791 ms | 1 |

## Dropped checks

None.

## Failures

None.
