# Fidelity: override-change-yaml

Verified: run 3 at 2026-12-09T14:26:00.671Z, 32 of 32 checks passed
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
| process-hooks | outcome | The override's pull request holds the edit | The override's pull request carries the owner's edit | passed | yes |  |  |
| process-hooks | criterion | The tool-call hook refuses what the script refused | Owner commands and protected files, Through the built binary | passed |  |  |  |
| process-hooks | scenario | Owner commands and protected files | `npx vitest run tests/claude-hook.test.ts` | passed |  | regression | - |
| process-hooks | scenario | Through the built binary | `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed |  | regression | - |
| process-hooks | criterion | The guard reports what the script reported | Findings A to D, Through the built binary in a git repository | passed |  |  |  |
| process-hooks | scenario | Findings A to D | `npx vitest run tests/ci-guard.test.ts` | passed |  | regression | - |
| process-hooks | scenario | Through the built binary in a git repository | `npx vitest run tests/commands/guard.test.ts` | passed |  | regression | - |
| process-hooks | criterion | The scripts are thin wrappers | The wrappers run the CLI, Not built yet | passed |  |  |  |
| process-hooks | scenario | The wrappers run the CLI | `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed |  | regression | - |
| process-hooks | scenario | Not built yet | `npx vitest run tests/scripts.test.ts -t "not built"` | passed |  | regression | - |
| process-hooks | criterion | The Stop hook answers with the loop | Continue and stop | passed |  |  |  |
| process-hooks | scenario | Continue and stop | `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed |  | regression | - |
| process-hooks | criterion | Install writes the hooks and keeps what was there | Into existing settings, Run twice, Settings that do not parse, Dry run | passed |  |  |  |
| process-hooks | scenario | Into existing settings | `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed |  | regression | - |
| process-hooks | scenario | Run twice | `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed |  | regression | - |
| process-hooks | scenario | Settings that do not parse | `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed |  | regression | - |
| process-hooks | scenario | Dry run | `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed |  | regression | - |
| process-hooks | criterion | The pre-push hook is opt-in | Asked for and not | passed |  |  |  |
| process-hooks | scenario | Asked for and not | `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed |  | regression | - |
| process-hooks | criterion | Status names each hook's state | All current, Missing, stale and disabled | passed |  |  |  |
| process-hooks | scenario | All current | `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed |  | regression | - |
| process-hooks | scenario | Missing, stale and disabled | `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed |  | regression | - |
| process-hooks | criterion | Validate warns about hooks once they are installed | A stale entry | passed |  |  |  |
| process-hooks | scenario | A stale entry | `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed |  | regression | - |
| process-hooks | criterion | Weakening a hook is refused by the hook | Edits of the settings, Shell commands | passed |  |  |  |
| process-hooks | scenario | Edits of the settings | `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed |  | regression | - |
| process-hooks | scenario | Shell commands | `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed |  | regression | - |
| process-hooks | criterion | Weakening a hook is a guard finding | Removed, altered and added | passed |  |  |  |
| process-hooks | scenario | Removed, altered and added | `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed |  | regression | - |
| process-hooks | criterion | The owner applies an edit at a terminal | No terminal, Confirmed and declined, Not an approved file, or an approval smuggled in, An agent cannot run it | passed |  |  |  |
| process-hooks | scenario | No terminal | `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed |  | regression | - |
| process-hooks | scenario | Confirmed and declined | `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed |  | regression | - |
| process-hooks | scenario | Not an approved file, or an approval smuggled in | `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed |  | regression | - |
| process-hooks | scenario | An agent cannot run it | `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed |  | regression | - |
| process-hooks | criterion | The rules are harness-neutral | Called without a harness, No harness code under src/ | passed |  |  |  |
| process-hooks | scenario | Called without a harness | `npx vitest run tests/hooks/rules.test.ts` | passed |  | regression | - |
| process-hooks | scenario | No harness code under src/ | `npx vitest run tests/loop/no-harness.test.ts` | passed |  | regression | - |
| process-hooks | criterion | The Claude Code adapter ships outside src/ | Packed and found | passed |  |  |  |
| process-hooks | scenario | Packed and found | `npx vitest run tests/hooks/harness.test.ts` | passed |  | regression | - |
| process-hooks | criterion | The README documents the hooks | The sections exist | passed |  |  |  |
| process-hooks | scenario | The sections exist | `npx vitest run tests/readme.test.ts -t "hooks"` | passed |  | regression | - |
| process-hooks | criterion | The override's pull request carries the owner's edit | A fact of change.yaml, A change.yaml edit that changes no fact, An intent file, The default branch moved on | passed | yes |  |  |
| process-hooks | scenario | A fact of change.yaml | `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed | yes | new | - |
| process-hooks | scenario | A change.yaml edit that changes no fact | `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed | yes | new | - |
| process-hooks | scenario | An intent file | `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed | yes | new | - |
| process-hooks | scenario | The default branch moved on | `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed | yes | new | - |
| process-hooks | criterion | An owner step never opens an empty pull request | The record is already on the default branch | passed | yes |  |  |
| process-hooks | scenario | The record is already on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed | yes | new | - |
| process-hooks | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | - |
| process-hooks | constraint | Same rules, one source | The tool-call hook refuses what the script refused, The guard reports what the script reported | passed |  |  |  |
| process-hooks | constraint | Never an agent-settable bypass | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | constraint | Existing settings are kept | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | constraint | The CLI behaves as before | Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | constraint | No owner step opens an empty pull request | An owner step never opens an empty pull request | passed | yes |  |  |
| process-hooks | assumption | Deviation: the Claude Code hook logic is not under src/ |  |  |  |  |  |
| process-hooks | assumption | validate warns only once hooks are installed |  |  |  |  |  |
| process-hooks | assumption | The override performs the edit |  |  |  |  |  |
| process-hooks | assumption | The guard's owner-step switch stays an environment variable |  |  |  |  |  |
| process-hooks | assumption | The approvals of an overridden change.yaml are those of the default branch |  |  | yes |  |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/claude-hook.test.ts` | passed | 0 | 6759 ms | 142 |
| `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | 0 | 2241 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts` | passed | 0 | 4965 ms | 30 |
| `npx vitest run tests/commands/guard.test.ts` | passed | 0 | 3409 ms | 5 |
| `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed | 0 | 1665 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "not built"` | passed | 0 | 1369 ms | 1 |
| `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | 0 | 1395 ms | 3 |
| `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | 0 | 2059 ms | 9 |
| `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed | 0 | 881 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed | 0 | 831 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed | 0 | 880 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed | 0 | 918 ms | 2 |
| `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed | 0 | 1576 ms | 3 |
| `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed | 0 | 1040 ms | 5 |
| `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed | 0 | 1352 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed | 0 | 1229 ms | 19 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed | 0 | 1122 ms | 23 |
| `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed | 0 | 996 ms | 3 |
| `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed | 0 | 1166 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed | 0 | 944 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | 0 | 1222 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | 0 | 840 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts` | passed | 0 | 867 ms | 3 |
| `npx vitest run tests/loop/no-harness.test.ts` | passed | 0 | 881 ms | 2 |
| `npx vitest run tests/hooks/harness.test.ts` | passed | 0 | 1115 ms | 2 |
| `npx vitest run tests/readme.test.ts -t "hooks"` | passed | 0 | 793 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed | 0 | 1621 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed | 0 | 1594 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed | 0 | 1591 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed | 0 | 1583 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed | 0 | 1479 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 883 ms | 1 |

## Dropped checks

None.

## Failures

None.
