# Fidelity: process-hooks

Verified: run 1 at 2026-12-07T18:10:37.535Z, 27 of 27 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| process-hooks | outcome | The package checks the process itself | The tool-call hook refuses what the script refused, The guard reports what the script reported, The scripts are thin wrappers, The Stop hook answers with the loop, The Claude Code adapter ships outside src/ | passed | yes |
| process-hooks | outcome | One command installs the hooks | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed | yes |
| process-hooks | outcome | Missing or stale hooks are reported | Status names each hook's state, Validate warns about hooks once they are installed | passed | yes |
| process-hooks | outcome | An agent cannot weaken the hooks unnoticed | Weakening a hook is refused by the hook, Weakening a hook is a guard finding | passed | yes |
| process-hooks | outcome | The owner has a way through | The owner applies an edit at a terminal | passed | yes |
| process-hooks | outcome | Harnesses are named honestly | The rules are harness-neutral, The Claude Code adapter ships outside src/, The README documents the hooks | passed | yes |
| process-hooks | outcome | The README documents it | The README documents the hooks | passed | yes |
| process-hooks | criterion | The tool-call hook refuses what the script refused | Owner commands and protected files, Through the built binary | passed | yes |
| process-hooks | scenario | Owner commands and protected files | `npx vitest run tests/claude-hook.test.ts` | passed | yes |
| process-hooks | scenario | Through the built binary | `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | yes |
| process-hooks | criterion | The guard reports what the script reported | Findings A to D, Through the built binary in a git repository | passed | yes |
| process-hooks | scenario | Findings A to D | `npx vitest run tests/ci-guard.test.ts` | passed | yes |
| process-hooks | scenario | Through the built binary in a git repository | `npx vitest run tests/commands/guard.test.ts` | passed | yes |
| process-hooks | criterion | The scripts are thin wrappers | The wrappers run the CLI, Not built yet | passed | yes |
| process-hooks | scenario | The wrappers run the CLI | `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed | yes |
| process-hooks | scenario | Not built yet | `npx vitest run tests/scripts.test.ts -t "not built"` | passed | yes |
| process-hooks | criterion | The Stop hook answers with the loop | Continue and stop | passed | yes |
| process-hooks | scenario | Continue and stop | `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | yes |
| process-hooks | criterion | Install writes the hooks and keeps what was there | Into existing settings, Run twice, Settings that do not parse, Dry run | passed | yes |
| process-hooks | scenario | Into existing settings | `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | yes |
| process-hooks | scenario | Run twice | `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed | yes |
| process-hooks | scenario | Settings that do not parse | `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed | yes |
| process-hooks | scenario | Dry run | `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed | yes |
| process-hooks | criterion | The pre-push hook is opt-in | Asked for and not | passed | yes |
| process-hooks | scenario | Asked for and not | `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed | yes |
| process-hooks | criterion | Status names each hook's state | All current, Missing, stale and disabled | passed | yes |
| process-hooks | scenario | All current | `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed | yes |
| process-hooks | scenario | Missing, stale and disabled | `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed | yes |
| process-hooks | criterion | Validate warns about hooks once they are installed | A stale entry | passed | yes |
| process-hooks | scenario | A stale entry | `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed | yes |
| process-hooks | criterion | Weakening a hook is refused by the hook | Edits of the settings, Shell commands | passed | yes |
| process-hooks | scenario | Edits of the settings | `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed | yes |
| process-hooks | scenario | Shell commands | `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed | yes |
| process-hooks | criterion | Weakening a hook is a guard finding | Removed, altered and added | passed | yes |
| process-hooks | scenario | Removed, altered and added | `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed | yes |
| process-hooks | criterion | The owner applies an edit at a terminal | No terminal, Confirmed and declined, Not an approved file, or an approval smuggled in, An agent cannot run it | passed | yes |
| process-hooks | scenario | No terminal | `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed | yes |
| process-hooks | scenario | Confirmed and declined | `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed | yes |
| process-hooks | scenario | Not an approved file, or an approval smuggled in | `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | yes |
| process-hooks | scenario | An agent cannot run it | `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | yes |
| process-hooks | criterion | The rules are harness-neutral | Called without a harness, No harness code under src/ | passed | yes |
| process-hooks | scenario | Called without a harness | `npx vitest run tests/hooks/rules.test.ts` | passed | yes |
| process-hooks | scenario | No harness code under src/ | `npx vitest run tests/loop/no-harness.test.ts` | passed | yes |
| process-hooks | criterion | The Claude Code adapter ships outside src/ | Packed and found | passed | yes |
| process-hooks | scenario | Packed and found | `npx vitest run tests/hooks/harness.test.ts` | passed | yes |
| process-hooks | criterion | The README documents the hooks | The sections exist | passed | yes |
| process-hooks | scenario | The sections exist | `npx vitest run tests/readme.test.ts -t "hooks"` | passed | yes |
| process-hooks | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | yes |
| process-hooks | constraint | Same rules, one source | The tool-call hook refuses what the script refused, The guard reports what the script reported | passed | yes |
| process-hooks | constraint | Never an agent-settable bypass | The owner applies an edit at a terminal | passed | yes |
| process-hooks | constraint | Existing settings are kept | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed | yes |
| process-hooks | constraint | The CLI behaves as before | Validate warns about hooks once they are installed | passed | yes |
| process-hooks | assumption | Deviation: the Claude Code hook logic is not under src/ |  |  | yes |
| process-hooks | assumption | validate warns only once hooks are installed |  |  | yes |
| process-hooks | assumption | The override performs the edit |  |  | yes |
| process-hooks | assumption | The guard's owner-step switch stays an environment variable |  |  | yes |

## Failures

None.
