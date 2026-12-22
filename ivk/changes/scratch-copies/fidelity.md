# Fidelity: scratch-copies

Verified: run 2 at 2026-12-22T22:24:17.842Z, 109 of 110 checks passed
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
| process-hooks | outcome | A file edit is judged at the file the harness writes | An edit path is read as Claude Code reads it | passed |  |  |  |
| process-hooks | outcome | A protected file is the same file in any letter case | Letter case does not hide a protected file | passed |  |  |  |
| process-hooks | outcome | Every Claude Code tool that runs a shell command is checked | Every shell tool is matched and checked | passed |  |  |  |
| process-hooks | outcome | Claude Code settings it would skip read as turned off | Settings Claude Code would not load read as off | passed |  |  |  |
| process-hooks | outcome | A second tool-call hook cannot change a call after ours | A second tool-call hook is refused | passed |  |  |  |
| process-hooks | outcome | Before a build, the same paths are protected | The unbuilt wrapper reads paths as the hook does | passed |  |  |  |
| process-hooks | outcome | The limits say what is left | The documentation names what is left | passed |  |  |  |
| process-hooks | outcome | The override names the spec it leaves behind | The override names where intent and spec disagree | passed |  |  |  |
| process-hooks | outcome | The hook keeps the refusal record the job's | The hook refuses edits to the refusal record, The written rules name the record | passed |  |  |  |
| process-hooks | outcome | A weakened hook file stops the agent's next call | A weakened hook file refuses the next call | passed |  |  |  |
| process-hooks | outcome | No command the default branch refuses is allowed | The shell rules refuse at least what the base refused | passed |  |  |  |
| process-hooks | outcome | Everyday commands keep passing | Everyday commands pass | passed |  |  |  |
| process-hooks | outcome | Every hook call answers within one budget | One budget per call, and running out refuses | failed |  |  |  |
| process-hooks | outcome | The documentation says what is not promised | The limits name what is not promised | passed |  |  |  |
| process-hooks | outcome | A project can take a harness's hooks from the machine | machine_hooks moves a harness's hooks out of the project | passed |  |  |  |
| process-hooks | outcome | Only the owner switches it on | Switching it on is the owner's | passed |  |  |  |
| process-hooks | outcome | Hooks status reports the machine's hook | Status reads the machine's settings | passed |  |  |  |
| process-hooks | outcome | The repository's ivk judges every call | The project's ivk version judges | passed |  |  |  |
| process-hooks | outcome | Project settings cannot undo the machine's hook | Project settings stay checked beside the machine's hook | passed |  |  |  |
| process-hooks | outcome | The machine's entry is protected like a project's | The machine's entry is protected | passed |  |  |  |
| process-hooks | outcome | The documentation says what is given up | The documentation names the setting and what it gives up | passed |  |  |  |
| process-hooks | outcome | A shell write to a hook file inside the temporary folder passes | Only a shell write to a hook file inside the temporary folder passes | passed | yes |  |  |
| process-hooks | outcome | The project's hook files are named | The project's hook files include its git data and outside settings | passed | yes |  |  |
| process-hooks | outcome | A refusal says what to do | A refusal names the way that passes | passed | yes |  |  |
| process-hooks | outcome | The documentation says where scratch work may write | The documentation says where scratch work may write | passed | yes |  |  |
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
| process-hooks | criterion | An edit path is read as Claude Code reads it | Claude Code's spellings of a protected file | passed |  |  |  |
| process-hooks | scenario | Claude Code's spellings of a protected file | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: edit spellings"` | passed |  | regression | regression |
| process-hooks | criterion | Letter case does not hide a protected file | Another case on a case-blind file system, A case-aware file system is unchanged | passed |  |  |  |
| process-hooks | scenario | Another case on a case-blind file system | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-blind"` | passed |  | regression | regression |
| process-hooks | scenario | A case-aware file system is unchanged | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-aware"` | passed |  | regression | regression |
| process-hooks | criterion | Every shell tool is matched and checked | Every shell tool, An older matcher is out of date | passed |  |  |  |
| process-hooks | scenario | Every shell tool | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell tools"` | passed |  | regression | regression |
| process-hooks | scenario | An older matcher is out of date | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: stale matcher"` | passed |  | regression | regression |
| process-hooks | criterion | Settings Claude Code would not load read as off | Settings that keep our entries but would be skipped, A setting nobody knows yet | passed |  |  |  |
| process-hooks | scenario | Settings that keep our entries but would be skipped | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"` | passed |  | regression | regression |
| process-hooks | scenario | A setting nobody knows yet | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unknown setting"` | passed |  | regression | regression |
| process-hooks | criterion | A second tool-call hook is refused | Adding a sibling hook or a plugin, Other edits of the settings pass | passed |  |  |  |
| process-hooks | scenario | Adding a sibling hook or a plugin | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"` | passed |  | regression | regression |
| process-hooks | scenario | Other edits of the settings pass | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: other settings edits"` | passed |  | regression | regression |
| process-hooks | criterion | The unbuilt wrapper reads paths as the hook does | Spellings before a build, Shell tools and hook files before a build | passed |  |  |  |
| process-hooks | scenario | Spellings before a build | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"` | passed |  | regression | regression |
| process-hooks | scenario | Shell tools and hook files before a build | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt shell"` | passed |  | regression | regression |
| process-hooks | criterion | The documentation names what is left | The limits are listed | passed |  |  |  |
| process-hooks | scenario | The limits are listed | `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"` | passed |  | regression | regression |
| process-hooks | criterion | The override names where intent and spec disagree | An outcome a criterion serves is removed, An added outcome no criterion serves, Intent and spec still agree | passed |  |  |  |
| process-hooks | scenario | An outcome a criterion serves is removed | `npx vitest run tests/commands/override.test.ts -t "names the spec criteria an edit leaves without their outcome"` | passed |  | regression | regression |
| process-hooks | scenario | An added outcome no criterion serves | `npx vitest run tests/commands/override.test.ts -t "names an added outcome no criterion serves"` | passed |  | regression | regression |
| process-hooks | scenario | Intent and spec still agree | `npx vitest run tests/commands/override.test.ts -t "says nothing of the spec when intent and spec still agree"` | passed |  | regression | regression |
| process-hooks | criterion | The hook refuses edits to the refusal record | An agent edits the record | passed |  |  |  |
| process-hooks | scenario | An agent edits the record | `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"` | passed |  | regression | regression |
| process-hooks | criterion | The written rules name the record | The rule the hook cites names the record | passed |  |  |  |
| process-hooks | scenario | The rule the hook cites names the record | `npx vitest run tests/docs.test.ts -t "the hook rules name refused.yaml beside loop.yaml"` | passed |  | regression | regression |
| process-hooks | criterion | A weakened hook file refuses the next call | Weakened by any means, Restoring passes, Honest changes of hook files, Stopping while weakened, Nothing to compare with | passed |  |  |  |
| process-hooks | scenario | Weakened by any means | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: weakened by any means"` | passed |  | regression | regression |
| process-hooks | scenario | Restoring passes | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: restoring passes"` | passed |  | regression | regression |
| process-hooks | scenario | Honest changes of hook files | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: honest changes of hook files"` | passed |  | regression | regression |
| process-hooks | scenario | Stopping while weakened | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: stopping while weakened"` | passed |  | regression | regression |
| process-hooks | scenario | Nothing to compare with | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to compare with"` | passed |  | regression | regression |
| process-hooks | criterion | The shell rules refuse at least what the base refused | The base's refusals hold, The recording is the base's | passed |  |  |  |
| process-hooks | scenario | The base's refusals hold | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the base's refusals hold"` | passed |  | regression | regression |
| process-hooks | scenario | The recording is the base's | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the recording is the base's"` | passed |  | regression | regression |
| process-hooks | criterion | Everyday commands pass | The everyday set passes | passed |  |  |  |
| process-hooks | scenario | The everyday set passes | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the everyday set passes"` | passed |  | regression | regression |
| process-hooks | criterion | One budget per call, and running out refuses | Out of time is a refusal, Every call within the budget | failed |  |  |  |
| process-hooks | scenario | Out of time is a refusal | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: out of time is a refusal"` | passed |  | regression | regression |
| process-hooks | scenario | Every call within the budget | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"` | failed |  | regression | regression |
| process-hooks | criterion | The limits name what is not promised | The limits are listed | passed |  |  |  |
| process-hooks | scenario | The limits are listed | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the limits are listed"` | passed |  | regression | regression |
| process-hooks | criterion | Install writes what it wrote before | Nothing to reinstall | passed |  |  |  |
| process-hooks | scenario | Nothing to reinstall | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to reinstall"` | passed |  | regression | regression |
| process-hooks | criterion | machine_hooks moves a harness's hooks out of the project | Install leaves the harness's files out, Removing the files is no finding, The workflow stays the project's, A value validate refuses | passed |  |  |  |
| process-hooks | scenario | Install leaves the harness's files out | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: install writes no file of a machine harness"` | passed |  | regression | regression |
| process-hooks | scenario | Removing the files is no finding | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard does not report a machine harness's files removed"` | passed |  | regression | regression |
| process-hooks | scenario | The workflow stays the project's | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard workflow stays protected"` | passed |  | regression | regression |
| process-hooks | scenario | A value validate refuses | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate refuses a value that is not a list of chosen harnesses"` | passed |  | regression | regression |
| process-hooks | criterion | Switching it on is the owner's | An agent's edit that adds a harness, Taking it off first does not open the machine's entry, A pull request that switches it on | passed |  |  |  |
| process-hooks | scenario | An agent's edit that adds a harness | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the hook refuses an agent switching it on"` | passed |  | regression | regression |
| process-hooks | scenario | Taking it off first does not open the machine's entry | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: taking it off first does not open the machine's entry"` | passed |  | regression | regression |
| process-hooks | scenario | A pull request that switches it on | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard reports switching it on"` | passed |  | regression | regression |
| process-hooks | criterion | Status reads the machine's settings | A machine with the hook, A machine without it, or with it stale or off, Validate is the same on every machine | passed |  |  |  |
| process-hooks | scenario | A machine with the hook | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports the machine's hook as current"` | passed |  | regression | regression |
| process-hooks | scenario | A machine without it, or with it stale or off | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports a machine without the hook"` | passed |  | regression | regression |
| process-hooks | scenario | Validate is the same on every machine | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate does not depend on the machine"` | passed |  | regression | regression |
| process-hooks | criterion | The project's ivk version judges | Another version on the machine, The same version with another build suffix, A project ivk that fails, An agent's edit of the project's ivk, The project's ivk not installed, A project that does not bring ivk | passed |  |  |  |
| process-hooks | scenario | Another version on the machine | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: another version hands the call to the project's ivk"` | passed |  | regression | regression |
| process-hooks | scenario | The same version with another build suffix | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a build suffix is not another version"` | passed |  | regression | regression |
| process-hooks | scenario | A project ivk that fails | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk that fails refuses"` | passed |  | regression | regression |
| process-hooks | scenario | An agent's edit of the project's ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the project's ivk is not an agent's to edit"` | passed |  | regression | regression |
| process-hooks | scenario | The project's ivk not installed | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk not installed refuses all but npm ci"` | passed |  | regression | regression |
| process-hooks | scenario | A project that does not bring ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project that does not bring ivk is reported"` | passed |  | regression | regression |
| process-hooks | criterion | Project settings stay checked beside the machine's hook | Turning hooks off or adding a hook in the project | passed |  |  |  |
| process-hooks | scenario | Turning hooks off or adding a hook in the project | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: project settings cannot undo the machine's hook"` | passed |  | regression | regression |
| process-hooks | criterion | The machine's entry is protected | Edits of the machine's settings, The installed entry protects itself, An unrelated project may still remove its packages, A pnpm-linked install of the project's ivk, A file-linked install of the project's ivk, The modules a flat install imports, The modules a pnpm install imports, The lookup of the imported modules cannot be steered, A nearer copy in a flat install, A nearer copy in a pnpm install, Changing package.json first does not open the project's ivk, Without the setting nothing changes | passed |  |  |  |
| process-hooks | scenario | Edits of the machine's settings | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the machine's entry is protected"` | passed |  | regression | regression |
| process-hooks | scenario | The installed entry protects itself | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the installed entry protects itself"` | passed |  | regression | regression |
| process-hooks | scenario | An unrelated project may still remove its packages | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: an unrelated project may still remove its packages"` | passed |  | regression | regression |
| process-hooks | scenario | A pnpm-linked install of the project's ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a pnpm-linked install of the project's ivk is protected"` | passed |  | regression | regression |
| process-hooks | scenario | A file-linked install of the project's ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a file-linked install of the project's ivk is protected"` | passed |  | regression | regression |
| process-hooks | scenario | The modules a flat install imports | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a flat install of the project's ivk imports are protected"` | passed |  | regression | regression |
| process-hooks | scenario | The modules a pnpm install imports | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a pnpm install of the project's ivk imports are protected"` | passed |  | regression | regression |
| process-hooks | scenario | The lookup of the imported modules cannot be steered | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the lookup of the modules the project's ivk imports cannot be steered"` | passed |  | regression | regression |
| process-hooks | scenario | A nearer copy in a flat install | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a flat install is refused"` | passed |  | regression | regression |
| process-hooks | scenario | A nearer copy in a pnpm install | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a pnpm install is refused"` | passed |  | regression | regression |
| process-hooks | scenario | Changing package.json first does not open the project's ivk | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: changing package.json first does not open the project's ivk"` | passed |  | regression | regression |
| process-hooks | scenario | Without the setting nothing changes | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: user settings are unchecked without the setting"` | passed |  | regression | regression |
| process-hooks | criterion | The documentation names the setting and what it gives up | The pages | passed |  |  |  |
| process-hooks | scenario | The pages | `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the documentation describes the setting"` | passed |  | regression | regression |
| process-hooks | criterion | Only a shell write to a hook file inside the temporary folder passes | Writes inside the temporary folder, Writes outside it keep today's refusal, The project's hook files reached from inside the temporary folder, The project's hook folders reached from inside the temporary folder, git in a clone | passed | yes |  |  |
| process-hooks | scenario | Writes inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write inside the temporary folder passes in every harness"` | passed | yes | new | run 1 |
| process-hooks | scenario | Writes outside it keep today's refusal | `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write outside the temporary folder keeps today's refusal"` | passed | yes | baseline | baseline |
| process-hooks | scenario | The project's hook files reached from inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files reached from inside the temporary folder stay refused"` | passed | yes | baseline | baseline |
| process-hooks | scenario | The project's hook folders reached from inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook folders reached from inside the temporary folder stay refused"` | passed | yes | baseline | baseline |
| process-hooks | scenario | git in a clone | `npx vitest run tests/scratch-copies/rules.test.ts -t "git in a clone passes only without a work-tree or git-data option"` | passed | yes | new | run 1 |
| process-hooks | criterion | The project's hook files include its git data and outside settings | Settings and git data named by the environment | passed | yes |  |  |
| process-hooks | scenario | Settings and git data named by the environment | `npx vitest run tests/scratch-copies/places.test.ts -t "the project's hook files include its git data and outside settings"` | passed | yes | new | run 1 |
| process-hooks | criterion | A refusal names the way that passes | Refusals near the temporary folder | passed | yes |  |  |
| process-hooks | scenario | Refusals near the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"` | passed | yes | new | run 1 |
| process-hooks | criterion | The documentation says where scratch work may write | The pages say it | passed | yes |  |  |
| process-hooks | scenario | The pages say it | `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name the temporary-folder case for hook files"` | passed | yes | new | run 1 |
| process-hooks | criterion | Every other rule answers as before | Other refusals inside the temporary folder | passed | yes |  |  |
| process-hooks | scenario | Other refusals inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside the temporary folder"` | passed | yes | baseline | baseline |
| process-hooks | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| process-hooks | constraint | Same rules, one source | The tool-call hook refuses what the script refused, The guard reports what the script reported | passed |  |  |  |
| process-hooks | constraint | Never an agent-settable bypass | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | constraint | Existing settings are kept | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | constraint | The CLI behaves as before | Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | constraint | No owner step opens an empty pull request | An owner step never opens an empty pull request | passed |  |  |  |
| process-hooks | constraint | The installed hooks stay as they are | Install writes what it wrote before | passed |  |  |  |
| process-hooks | constraint | Nothing else that main refuses passes | Only a shell write to a hook file inside the temporary folder passes | passed | yes |  |  |
| process-hooks | constraint | No other rule is loosened | Every other rule answers as before | passed | yes |  |  |
| process-hooks | assumption | Deviation: the Claude Code hook logic is not under src/ |  |  |  |  |  |
| process-hooks | assumption | validate warns only once hooks are installed |  |  |  |  |  |
| process-hooks | assumption | The override performs the edit |  |  |  |  |  |
| process-hooks | assumption | The guard's owner-step switch stays an environment variable |  |  |  |  |  |
| process-hooks | assumption | The approvals of an overridden change.yaml are those of the default branch |  |  |  |  |  |
| process-hooks | assumption | The machine's settings are the adapter's to name |  |  |  |  |  |
| process-hooks | assumption | Machine hooks stay protected when present in the project |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- process-hooks / scenario / Writes outside it keep today's refusal: the default branch refuses every one of these; this scenario keeps the exception to absolute paths inside the hook's own temporary folder
- process-hooks / scenario / The project's hook files reached from inside the temporary folder: the default branch refuses every one of these; this scenario keeps the exception from reaching the project
- process-hooks / scenario / The project's hook folders reached from inside the temporary folder: the default branch refuses every one of these; this scenario keeps the exception from reaching a folder that holds the project's hook files
- process-hooks / scenario / Other refusals inside the temporary folder: the default branch refuses every one of these wherever it runs

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/claude-hook.test.ts` | passed | 0 | 13110 ms | 203 |
| `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | 0 | 4705 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts` | passed | 0 | 16349 ms | 42 |
| `npx vitest run tests/commands/guard.test.ts` | passed | 0 | 7308 ms | 5 |
| `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed | 0 | 5063 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "not built"` | passed | 0 | 2612 ms | 1 |
| `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | 0 | 4774 ms | 3 |
| `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | 0 | 4831 ms | 9 |
| `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed | 0 | 2914 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed | 0 | 2931 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed | 0 | 2865 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed | 0 | 2875 ms | 2 |
| `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed | 0 | 4578 ms | 3 |
| `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed | 0 | 2982 ms | 5 |
| `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed | 0 | 3730 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed | 0 | 3052 ms | 19 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed | 0 | 2976 ms | 23 |
| `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed | 0 | 3603 ms | 3 |
| `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed | 0 | 2981 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed | 0 | 2957 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | 0 | 3188 ms | 4 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | 0 | 2822 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts` | passed | 0 | 2715 ms | 23 |
| `npx vitest run tests/loop/no-harness.test.ts` | passed | 0 | 2023 ms | 2 |
| `npx vitest run tests/hooks/harness.test.ts` | passed | 0 | 4238 ms | 2 |
| `npx vitest run tests/readme.test.ts -t "hooks"` | passed | 0 | 2288 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed | 0 | 3509 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed | 0 | 3493 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed | 0 | 3478 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed | 0 | 3628 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed | 0 | 3304 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: edit spellings"` | passed | 0 | 4556 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-blind"` | passed | 0 | 3657 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-aware"` | passed | 0 | 3579 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell tools"` | passed | 0 | 3479 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: stale matcher"` | passed | 0 | 3690 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"` | passed | 0 | 4077 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unknown setting"` | passed | 0 | 3472 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"` | passed | 0 | 4123 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: other settings edits"` | passed | 0 | 3817 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"` | passed | 0 | 16536 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt shell"` | passed | 0 | 52778 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"` | passed | 0 | 3329 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "names the spec criteria an edit leaves without their outcome"` | passed | 0 | 3014 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "names an added outcome no criterion serves"` | passed | 0 | 2728 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "says nothing of the spec when intent and spec still agree"` | passed | 0 | 2669 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"` | passed | 0 | 3732 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the hook rules name refused.yaml beside loop.yaml"` | passed | 0 | 3419 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: weakened by any means"` | passed | 0 | 47170 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: restoring passes"` | passed | 0 | 12330 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: honest changes of hook files"` | passed | 0 | 7121 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: stopping while weakened"` | passed | 0 | 3432 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to compare with"` | passed | 0 | 3308 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the base's refusals hold"` | passed | 0 | 291058 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the recording is the base's"` | passed | 0 | 28814 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the everyday set passes"` | passed | 0 | 20424 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: out of time is a refusal"` | passed | 0 | 4137 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"` | failed | 1 | 303757 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the limits are listed"` | passed | 0 | 11989 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to reinstall"` | passed | 0 | 6494 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: install writes no file of a machine harness"` | passed | 0 | 3623 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard does not report a machine harness's files removed"` | passed | 0 | 3940 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard workflow stays protected"` | passed | 0 | 3826 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate refuses a value that is not a list of chosen harnesses"` | passed | 0 | 5362 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the hook refuses an agent switching it on"` | passed | 0 | 3261 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: taking it off first does not open the machine's entry"` | passed | 0 | 5778 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard reports switching it on"` | passed | 0 | 3998 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports the machine's hook as current"` | passed | 0 | 4274 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports a machine without the hook"` | passed | 0 | 5730 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate does not depend on the machine"` | passed | 0 | 5309 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: another version hands the call to the project's ivk"` | passed | 0 | 3655 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a build suffix is not another version"` | passed | 0 | 3832 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk that fails refuses"` | passed | 0 | 3648 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the project's ivk is not an agent's to edit"` | passed | 0 | 11309 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk not installed refuses all but npm ci"` | passed | 0 | 4812 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project that does not bring ivk is reported"` | passed | 0 | 4786 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: project settings cannot undo the machine's hook"` | passed | 0 | 3356 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the machine's entry is protected"` | passed | 0 | 12527 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the installed entry protects itself"` | passed | 0 | 6121 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: an unrelated project may still remove its packages"` | passed | 0 | 15622 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a pnpm-linked install of the project's ivk is protected"` | passed | 0 | 6069 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a file-linked install of the project's ivk is protected"` | passed | 0 | 6196 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a flat install of the project's ivk imports are protected"` | passed | 0 | 5659 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a pnpm install of the project's ivk imports are protected"` | passed | 0 | 5301 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the lookup of the modules the project's ivk imports cannot be steered"` | passed | 0 | 7632 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a flat install is refused"` | passed | 0 | 4170 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a pnpm install is refused"` | passed | 0 | 4234 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: changing package.json first does not open the project's ivk"` | passed | 0 | 9988 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: user settings are unchecked without the setting"` | passed | 0 | 3813 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the documentation describes the setting"` | passed | 0 | 3101 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write inside the temporary folder passes in every harness"` | passed | 0 | 4290 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write outside the temporary folder keeps today's refusal"` | passed | 0 | 4049 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files reached from inside the temporary folder stay refused"` | passed | 0 | 4045 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook folders reached from inside the temporary folder stay refused"` | passed | 0 | 3843 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "git in a clone passes only without a work-tree or git-data option"` | passed | 0 | 3764 ms | 1 |
| `npx vitest run tests/scratch-copies/places.test.ts -t "the project's hook files include its git data and outside settings"` | passed | 0 | 3236 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"` | passed | 0 | 4187 ms | 1 |
| `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name the temporary-folder case for hook files"` | passed | 0 | 2029 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside the temporary folder"` | passed | 0 | 4025 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 1908 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 4098 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4098 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 2724 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3448 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6345 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3185 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4193 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3263 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4754 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2696 ms | 1 |

## Dropped checks

None.

## Failures

### `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"`: failed (exit 1)

```
      Tests  1 failed | 11 skipped (12)
   Start at  22:35:34
   Duration  301.63s (tests 100%)

JSON report written to /tmp/ivk-run-LmginH/ivk-report-PiG7ml/report.json

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/hooks/hook-shell-spellings.test.ts > one budget per call > hook-shell-spellings: every call within the budget
TestTimeoutError: Test timed out in 300000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ tests/hooks/hook-shell-spellings.test.ts:587:3
    585|   });
    586|
    587|   test('hook-shell-spellings: every call within the budget', async () …
       |   ^
    588|     // The shell rules of each harness on every command of the corpus …
    589|     const everyday = EVERYDAY.map((e) => e.command);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```
