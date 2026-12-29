# Fidelity: hook-redirect-ampersand

Verified: run 5 at 2026-12-29T02:08:40.392Z, 128 of 128 checks passed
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
| process-hooks | outcome | Every hook call answers within one budget | One budget per call, and running out refuses | passed |  |  |  |
| process-hooks | outcome | The documentation says what is not promised | The limits name what is not promised | passed |  |  |  |
| process-hooks | outcome | A project can take a harness's hooks from the machine | machine_hooks moves a harness's hooks out of the project | passed |  |  |  |
| process-hooks | outcome | Only the owner switches it on | Switching it on is the owner's | passed |  |  |  |
| process-hooks | outcome | Hooks status reports the machine's hook | Status reads the machine's settings | passed |  |  |  |
| process-hooks | outcome | The repository's ivk judges every call | The project's ivk version judges | passed |  |  |  |
| process-hooks | outcome | Project settings cannot undo the machine's hook | Project settings stay checked beside the machine's hook | passed |  |  |  |
| process-hooks | outcome | The machine's entry is protected like a project's | The machine's entry is protected | passed |  |  |  |
| process-hooks | outcome | The documentation says what is given up | The documentation names the setting and what it gives up | passed |  |  |  |
| process-hooks | outcome | A shell write to a hook file inside the temporary folder passes | Only a shell write to a hook file inside the temporary folder passes | passed |  |  |  |
| process-hooks | outcome | The project's hook files are named | The project's hook files include its git data and outside settings | passed |  |  |  |
| process-hooks | outcome | A refusal says what to do | A refusal names the way that passes | passed |  |  |  |
| process-hooks | outcome | The documentation says where scratch work may write | The documentation says where scratch work may write | passed |  |  |  |
| process-hooks | outcome | An agent's approving review is refused | The hook refuses an approving review and the recording script | passed |  |  |  |
| process-hooks | outcome | An owner command's help passes | The help of an owner command passes in every harness | passed |  |  |  |
| process-hooks | outcome | The refusal names the help | The refusal and the rules name the help | passed |  |  |  |
| process-hooks | outcome | The rules say the help may be read | The refusal and the rules name the help | passed |  |  |  |
| process-hooks | outcome | The hook refuses edits of the default branch's local view | An edit of the default branch's local view is refused | passed |  |  |  |
| process-hooks | outcome | Fetching from origin and reading the view keep passing | Fetching and reading the view pass | passed |  |  |  |
| process-hooks | outcome | The documentation says which ref edits are refused | The documentation names the refused ref edits | passed |  |  |  |
| process-hooks | outcome | A redirect into a named file is a write in every form the shell accepts | Every output redirect form names its file | passed | yes |  |  |
| process-hooks | outcome | The shell-syntax corpus holds the forms | The corpus holds every redirect form | passed | yes |  |  |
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
| process-hooks | criterion | One budget per call, and running out refuses | Out of time is a refusal, Every call within the budget | passed |  |  |  |
| process-hooks | scenario | Out of time is a refusal | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: out of time is a refusal"` | passed |  | regression | regression |
| process-hooks | scenario | Every call within the budget | `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"` | passed |  | regression | regression |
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
| process-hooks | criterion | Only a shell write to a hook file inside the temporary folder passes | Writes inside the temporary folder, Writes outside it keep today's refusal, The project's hook files reached from inside the temporary folder, The project's hook folders reached from inside the temporary folder, git in a clone | passed |  |  |  |
| process-hooks | scenario | Writes inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write inside the temporary folder passes in every harness"` | passed |  | regression | regression |
| process-hooks | scenario | Writes outside it keep today's refusal | `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write outside the temporary folder keeps today's refusal"` | passed |  | regression | regression |
| process-hooks | scenario | The project's hook files reached from inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files reached from inside the temporary folder stay refused"` | passed |  | regression | regression |
| process-hooks | scenario | The project's hook folders reached from inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook folders reached from inside the temporary folder stay refused"` | passed |  | regression | regression |
| process-hooks | scenario | git in a clone | `npx vitest run tests/scratch-copies/rules.test.ts -t "git in a clone passes only without a work-tree or git-data option"` | passed |  | regression | regression |
| process-hooks | criterion | The project's hook files include its git data and outside settings | Settings and git data named by the environment | passed |  |  |  |
| process-hooks | scenario | Settings and git data named by the environment | `npx vitest run tests/scratch-copies/places.test.ts -t "the project's hook files include its git data and outside settings"` | passed |  | regression | regression |
| process-hooks | criterion | A refusal names the way that passes | Refusals near the temporary folder | passed |  |  |  |
| process-hooks | scenario | Refusals near the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"` | passed |  | regression | regression |
| process-hooks | criterion | The documentation says where scratch work may write | The pages say it | passed |  |  |  |
| process-hooks | scenario | The pages say it | `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name the temporary-folder case for hook files"` | passed |  | regression | regression |
| process-hooks | criterion | Every other rule answers as before | Other refusals inside the temporary folder | passed |  |  |  |
| process-hooks | scenario | Other refusals inside the temporary folder | `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside the temporary folder"` | passed |  | regression | regression |
| process-hooks | criterion | The hook refuses an approving review and the recording script | An approving review, the recording script and a comment review | passed |  |  |  |
| process-hooks | scenario | An approving review, the recording script and a comment review | `npx vitest run tests/hooks/rules.test.ts -t "an approving review and the recording script are refused and a comment review passes"` | passed |  | regression | regression |
| process-hooks | criterion | The help of an owner command passes in every harness | Help as the whole call, Help beside anything more, Help started in another way, Before a build | passed |  |  |  |
| process-hooks | scenario | Help as the whole call | `npx vitest run tests/owner-command-help/rules.test.ts -t "the help of an owner command passes in every harness"` | passed |  | regression | regression |
| process-hooks | scenario | Help beside anything more | `npx vitest run tests/owner-command-help/rules.test.ts -t "help beside anything more is refused as before"` | passed |  | regression | regression |
| process-hooks | scenario | Help started in another way | `npx vitest run tests/owner-command-help/rules.test.ts -t "help started in another way is refused as before"` | passed |  | regression | regression |
| process-hooks | scenario | Before a build | `npx vitest run tests/owner-command-help/rules.test.ts -t "before a build the help is refused like every call"` | passed |  | regression | regression |
| process-hooks | criterion | The help call records nothing | Help leaves the project as it was | passed |  |  |  |
| process-hooks | scenario | Help leaves the project as it was | `npx vitest run tests/owner-command-help/records-nothing.test.ts -t "the help of an owner command records nothing"` | passed |  | regression | regression |
| process-hooks | criterion | The refusal and the rules name the help | The refusal points to the help, The texts say so | passed |  |  |  |
| process-hooks | scenario | The refusal points to the help | `npx vitest run tests/owner-command-help/rules.test.ts -t "a refusal names the help of the command"` | passed |  | regression | regression |
| process-hooks | scenario | The texts say so | `npx vitest run tests/owner-command-help/docs.test.ts -t "the rules and the documentation say the help may be read"` | passed |  | regression | regression |
| process-hooks | criterion | An edit of the default branch's local view is refused | Ref edits in every harness | passed |  |  |  |
| process-hooks | scenario | Ref edits in every harness | `npx vitest run tests/hook-remote-refs/rules.test.ts -t "an edit of the default branch's local view is refused in every harness"` | passed |  | regression | regression |
| process-hooks | criterion | Fetching and reading the view pass | Fetches and reads in every harness | passed |  |  |  |
| process-hooks | scenario | Fetches and reads in every harness | `npx vitest run tests/hook-remote-refs/rules.test.ts -t "fetching from origin and reading the view pass in every harness"` | passed |  | regression | regression |
| process-hooks | criterion | The documentation names the refused ref edits | The pages say it | passed |  |  |  |
| process-hooks | scenario | The pages say it | `npx vitest run tests/hook-remote-refs/docs.test.ts -t "the documentation names the refused ref edits and what the hook does not see"` | passed |  | regression | regression |
| process-hooks | criterion | Every output redirect form names its file | Each form into a project's protected file is refused, Each form into the machine's settings or the project's ivk is refused, Descriptors and other files pass as before, The temporary-folder cases do not take these forms | passed | yes |  |  |
| process-hooks | scenario | Each form into a project's protected file is refused | `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: each form into a protected file of the project is refused"` | passed | yes | new | run 2 |
| process-hooks | scenario | Each form into the machine's settings or the project's ivk is refused | `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: each form into the machine's settings or the project's ivk is refused"` | passed | yes | new | run 2 |
| process-hooks | scenario | Descriptors and other files pass as before | `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: descriptors and unprotected files pass as before"` | passed | yes | baseline | baseline |
| process-hooks | scenario | The temporary-folder cases do not take these forms | `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the temporary-folder cases do not take these forms"` | passed | yes | new | run 2 |
| process-hooks | criterion | The corpus holds every redirect form | The corpus has the forms, The everyday set duplicates descriptors | passed | yes |  |  |
| process-hooks | scenario | The corpus has the forms | `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the corpus holds every redirect form"` | passed | yes | new | run 2, not replayed: its test reads only the test side: the corpus and its recording are under tests/, so on the code at red the present files already hold the forms |
| process-hooks | scenario | The everyday set duplicates descriptors | `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the everyday set duplicates descriptors"` | passed | yes | baseline | baseline |
| process-hooks | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| process-hooks | constraint | Same rules, one source | The tool-call hook refuses what the script refused, The guard reports what the script reported | passed |  |  |  |
| process-hooks | constraint | Never an agent-settable bypass | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | constraint | Existing settings are kept | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | constraint | The CLI behaves as before | Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | constraint | No owner step opens an empty pull request | An owner step never opens an empty pull request | passed |  |  |  |
| process-hooks | constraint | The installed hooks stay as they are | Install writes what it wrote before | passed |  |  |  |
| process-hooks | constraint | Nothing else that main refuses passes | Only a shell write to a hook file inside the temporary folder passes | passed |  |  |  |
| process-hooks | constraint | No other rule is loosened | Every other rule answers as before | passed |  |  |  |
| process-hooks | constraint | The help records nothing | The help call records nothing | passed |  |  |  |
| process-hooks | constraint | Nothing else passes | The help of an owner command passes in every harness | passed |  |  |  |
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
| Owner prompts are built once | project | current | `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- process-hooks / scenario / Descriptors and other files pass as before: the default branch already passes these; this change adds the test so that reading the new forms refuses none of them
- process-hooks / scenario / The everyday set duplicates descriptors: the commands this change adds to the everyday set pass on the default branch; the test keeps them in the set

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/claude-hook.test.ts` | passed | 0 | 0 ms | 203 |
| `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts` | passed | 0 | 0 ms | 46 |
| `npx vitest run tests/commands/guard.test.ts` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "not built"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | 0 | 0 ms | 9 |
| `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed | 0 | 0 ms | 19 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed | 0 | 0 ms | 23 |
| `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | 0 | 0 ms | 4 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts` | passed | 0 | 0 ms | 24 |
| `npx vitest run tests/loop/no-harness.test.ts` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/hooks/harness.test.ts` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/readme.test.ts -t "hooks"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: edit spellings"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-blind"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-aware"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell tools"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: stale matcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unknown setting"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: other settings edits"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt shell"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "names the spec criteria an edit leaves without their outcome"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "names an added outcome no criterion serves"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/override.test.ts -t "says nothing of the spec when intent and spec still agree"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the hook rules name refused.yaml beside loop.yaml"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: weakened by any means"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: restoring passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: honest changes of hook files"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: stopping while weakened"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to compare with"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the base's refusals hold"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the recording is the base's"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the everyday set passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: out of time is a refusal"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the limits are listed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to reinstall"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: install writes no file of a machine harness"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard does not report a machine harness's files removed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard workflow stays protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate refuses a value that is not a list of chosen harnesses"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the hook refuses an agent switching it on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: taking it off first does not open the machine's entry"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard reports switching it on"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports the machine's hook as current"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports a machine without the hook"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate does not depend on the machine"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: another version hands the call to the project's ivk"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a build suffix is not another version"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk that fails refuses"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the project's ivk is not an agent's to edit"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk not installed refuses all but npm ci"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project that does not bring ivk is reported"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: project settings cannot undo the machine's hook"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the machine's entry is protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the installed entry protects itself"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: an unrelated project may still remove its packages"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a pnpm-linked install of the project's ivk is protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a file-linked install of the project's ivk is protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a flat install of the project's ivk imports are protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a pnpm install of the project's ivk imports are protected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the lookup of the modules the project's ivk imports cannot be steered"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a flat install is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a pnpm install is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: changing package.json first does not open the project's ivk"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: user settings are unchecked without the setting"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the documentation describes the setting"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write inside the temporary folder passes in every harness"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write outside the temporary folder keeps today's refusal"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files reached from inside the temporary folder stay refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook folders reached from inside the temporary folder stay refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "git in a clone passes only without a work-tree or git-data option"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/places.test.ts -t "the project's hook files include its git data and outside settings"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name the temporary-folder case for hook files"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside the temporary folder"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts -t "an approving review and the recording script are refused and a comment review passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-command-help/rules.test.ts -t "the help of an owner command passes in every harness"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-command-help/rules.test.ts -t "help beside anything more is refused as before"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-command-help/rules.test.ts -t "help started in another way is refused as before"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-command-help/rules.test.ts -t "before a build the help is refused like every call"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-command-help/records-nothing.test.ts -t "the help of an owner command records nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-command-help/rules.test.ts -t "a refusal names the help of the command"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-command-help/docs.test.ts -t "the rules and the documentation say the help may be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hook-remote-refs/rules.test.ts -t "an edit of the default branch's local view is refused in every harness"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hook-remote-refs/rules.test.ts -t "fetching from origin and reading the view pass in every harness"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hook-remote-refs/docs.test.ts -t "the documentation names the refused ref edits and what the hook does not see"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: each form into a protected file of the project is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: each form into the machine's settings or the project's ivk is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: descriptors and unprotected files pass as before"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the temporary-folder cases do not take these forms"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the corpus holds every redirect form"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the everyday set duplicates descriptors"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 0 ms | 1 |

## Dropped checks

None.

## Failures

None.
