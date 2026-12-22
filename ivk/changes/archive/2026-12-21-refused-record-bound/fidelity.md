# Fidelity: refused-record-bound

Verified: run 8 at 2026-12-21T21:39:24.302Z, 105 of 105 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| guard-coverage | outcome | A pull request from a fork is judged | The installed workflow lets the guard judge a fork, The documentation says what is new | passed |  |  |  |
| guard-coverage | outcome | Dropping an approved change is a visible decision | Dropping an approved change is a finding the label covers, The documentation says what is new | passed |  |  |  |
| guard-coverage | outcome | No protected path has a double | A double of a protected path is a finding | passed |  |  |  |
| guard-coverage | outcome | The ledger line matches the archive | An archive's ledger line is worked out again | passed |  |  |  |
| guard-coverage | outcome | An archived loop record is complete | The loop record is compared when its change is archived | passed |  |  |  |
| guard-coverage | outcome | A package address hides no command | A package address is read as the CLI | passed |  |  |  |
| guard-coverage | outcome | A runner's wording hides no command | The runner's options and text are read | passed |  |  |  |
| guard-coverage | outcome | A renamed program is read by its place | The word after a renamed program is the command | passed |  |  |  |
| guard-coverage | outcome | A bare folder is an address | A bare dot is a path | passed |  |  |  |
| guard-coverage | outcome | The guard's git starts nothing else | No filter of the machine runs on the head | passed |  |  |  |
| guard-coverage | outcome | A runner's line is read to its end | The hook reads a runner's line to its end | passed |  |  |  |
| guard-coverage | outcome | A queued archive is judged with the base ledger | A queued archive is judged with the base ledger | passed |  |  |  |
| guard-coverage | outcome | The job's refusal record is the job's | A pull request leaves the refusal record alone, The documentation names the record | passed | yes |  |  |
| guard-coverage | criterion | The installed workflow lets the guard judge a fork | The pull request of a fork is asked for, This repository has the same workflow, A commit from a fork breaks a rule, A project with the workflow from before | passed |  |  |  |
| guard-coverage | scenario | The pull request of a fork is asked for | `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed |  | regression | regression |
| guard-coverage | scenario | This repository has the same workflow | `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed |  | regression | regression |
| guard-coverage | scenario | A commit from a fork breaks a rule | `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed |  | regression | regression |
| guard-coverage | scenario | A project with the workflow from before | `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed |  | regression | regression |
| guard-coverage | criterion | The guard's job runs nothing from the pull request | The steps of the job, A pull request that brings its own programs | passed |  |  |  |
| guard-coverage | scenario | The steps of the job | `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed |  | regression | regression |
| guard-coverage | scenario | A pull request that brings its own programs | `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed |  | regression | regression |
| guard-coverage | criterion | Dropping an approved change is a finding the label covers | The whole change, and only its main file, An approval that is no longer current, Dropped under another name, Deletions that are free | passed |  |  |  |
| guard-coverage | scenario | The whole change, and only its main file | `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed |  | regression | regression |
| guard-coverage | scenario | An approval that is no longer current | `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed |  | regression | regression |
| guard-coverage | scenario | Dropped under another name | `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed |  | regression | regression |
| guard-coverage | scenario | Deletions that are free | `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed |  | regression | regression |
| guard-coverage | criterion | A double of a protected path is a finding | Doubles in each protected place, The same letters, stored another way, A zone that holds no file yet, Names that are no double | passed |  |  |  |
| guard-coverage | scenario | Doubles in each protected place | `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed |  | regression | regression |
| guard-coverage | scenario | The same letters, stored another way | `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed |  | regression | regression |
| guard-coverage | scenario | A zone that holds no file yet | `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed |  | regression | regression |
| guard-coverage | scenario | Names that are no double | `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed |  | regression | regression |
| guard-coverage | criterion | An archive's ledger line is worked out again | One fact altered at a time, Several archives in one pull request, What the guard cannot know, Archives as they are made, A correction with decisions, A correction of an archive in the same pull request, Facts that cannot be worked out, The base ledger | passed |  |  |  |
| guard-coverage | scenario | One fact altered at a time | `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"`, `npx vitest run tests/guard/archive-line.test.ts -t "a fact taken out of a correction is named with both values"` | passed |  | regression | regression |
| guard-coverage | scenario | Several archives in one pull request | `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed |  | regression | regression |
| guard-coverage | scenario | What the guard cannot know | `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed |  | regression | regression |
| guard-coverage | scenario | Archives as they are made | `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed |  | regression | regression |
| guard-coverage | scenario | A correction with decisions | `npx vitest run tests/guard/archive-line.test.ts -t "a correction with decisions is worked out with the base ledger"` | passed |  | regression | regression |
| guard-coverage | scenario | A correction of an archive in the same pull request | `npx vitest run tests/guard/archive-line.test.ts -t "a correction of an archive in the same pull request is worked out"` | passed |  | regression | regression |
| guard-coverage | scenario | Facts that cannot be worked out | `npx vitest run tests/guard/archive-line.test.ts -t "a line that cannot be worked out is a finding either way"` | passed |  | regression | regression |
| guard-coverage | scenario | The base ledger | `npx vitest run tests/guard/archive-line.test.ts -t "a missing base ledger is empty and an unreadable one is a finding"` | passed |  | regression | regression |
| guard-coverage | criterion | The loop record is compared when its change is archived | An event gone, altered, or the whole record, A record that only grew | passed |  |  |  |
| guard-coverage | scenario | An event gone, altered, or the whole record | `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed |  | regression | regression |
| guard-coverage | scenario | A record that only grew | `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed |  | regression | regression |
| guard-coverage | criterion | A package address is read as the CLI | Every kind of address, Addresses that are used for something else | passed |  |  |  |
| guard-coverage | scenario | Every kind of address | `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed |  | regression | regression |
| guard-coverage | scenario | Addresses that are used for something else | `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed |  | regression | regression |
| guard-coverage | criterion | The runner's options and text are read | Options in every place, The command as text, Text that is no command | passed |  |  |  |
| guard-coverage | scenario | Options in every place | `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed |  | regression | regression |
| guard-coverage | scenario | The command as text | `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed |  | regression | regression |
| guard-coverage | scenario | Text that is no command | `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed |  | regression | regression |
| guard-coverage | criterion | The documentation says what is new | The pages | passed |  |  |  |
| guard-coverage | scenario | The pages | `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed |  | regression | regression |
| guard-coverage | criterion | The word after a renamed program is the command | A program under another name | passed |  |  |  |
| guard-coverage | scenario | A program under another name | `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"` | passed |  | regression | regression |
| guard-coverage | criterion | A bare dot is a path | The current and the parent folder | passed |  |  |  |
| guard-coverage | scenario | The current and the parent folder | `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"` | passed |  | regression | regression |
| guard-coverage | criterion | No filter of the machine runs on the head | A filter in the user's configuration | passed |  |  |  |
| guard-coverage | scenario | A filter in the user's configuration | `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"` | passed |  | regression | regression |
| guard-coverage | criterion | The hook reads a runner's line to its end | A separator before the command, A program named like a runner's word, What was refused stays refused | passed |  |  |  |
| guard-coverage | scenario | A separator before the command | `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"` | passed |  | regression | regression |
| guard-coverage | scenario | A program named like a runner's word | `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"` | passed |  | regression | regression |
| guard-coverage | scenario | What was refused stays refused | `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"` | passed |  | regression | regression |
| guard-coverage | criterion | A queued archive is judged with the base ledger | A queued correction | passed |  |  |  |
| guard-coverage | scenario | A queued correction | `npx vitest run tests/guard/archive-line.test.ts -t "a queued correction is judged with the base ledger"` | passed |  | regression | regression |
| guard-coverage | criterion | A pull request leaves the refusal record alone | A record altered or removed, A record added, A record under a look-alike name | passed | yes |  |  |
| guard-coverage | scenario | A record altered or removed | `npx vitest run tests/ci-guard.test.ts -t "a pull request that alters or removes refused.yaml is a finding the label does not cover"` | passed | yes | new | run 2 |
| guard-coverage | scenario | A record added | `npx vitest run tests/ci-guard.test.ts -t "a pull request that adds refused.yaml is a finding"` | passed | yes | new | run 2 |
| guard-coverage | scenario | A record under a look-alike name | `npx vitest run tests/ci-guard.test.ts -t "refused.yaml under a look-alike name is a finding"` | passed | yes | new | run 2 |
| guard-coverage | criterion | The archive carries the record unchanged | The archive moves the record, A re-queue leaves the record, The archive alters the record | passed | yes |  |  |
| guard-coverage | scenario | The archive moves the record | `npx vitest run tests/ci-guard.test.ts -t "refused.yaml moved unchanged by archive passes"` | passed | yes | baseline | baseline |
| guard-coverage | scenario | A re-queue leaves the record | `npx vitest run tests/ci-guard.test.ts -t "refused.yaml left by a re-queue passes"` | passed | yes | baseline | baseline |
| guard-coverage | scenario | The archive alters the record | `npx vitest run tests/ci-guard.test.ts -t "an archive that alters or adds refused.yaml is a finding"` | passed | yes | new | run 2 |
| guard-coverage | criterion | The documentation names the record | The pages name the record | passed | yes |  |  |
| guard-coverage | scenario | The pages name the record | `npx vitest run tests/docs.test.ts -t "the guard pages name refused.yaml as the archive job's"` | passed | yes | new | run 2 |
| guard-coverage | constraint | A stranger's code is read, never run | The guard's job runs nothing from the pull request | passed |  |  |  |
| guard-coverage | constraint | Honest work passes as before | An archive's ledger line is worked out again, A queued archive is judged with the base ledger, `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed |  | regression | regression |
| guard-coverage | constraint | Nothing gets weaker | The documentation says what is new, `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed |  | regression | regression |
| guard-coverage | constraint | The job's own moves still pass | The archive carries the record unchanged | passed | yes |  |  |
| guard-coverage | assumption | Holding an approval means having one on record |  |  |  |  |  |
| guard-coverage | assumption | Two names are the same when they fold to the same |  |  |  |  |  |
| guard-coverage | assumption | The double rule is tested on lists of names |  |  |  |  |  |
| guard-coverage | assumption | An unknown key in a ledger line is no finding |  |  |  |  |  |
| guard-coverage | assumption | A path counts as an address |  |  |  |  |  |
| guard-coverage | assumption | A real fork is tried after the repository is public |  |  |  |  |  |
| guard-coverage | assumption | The base is where the branch started |  |  |  |  |  |
| guard-coverage | assumption | The workflow keeps the trigger it has |  |  |  |  |  |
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
| process-hooks | outcome | The hook keeps the refusal record the job's | The hook refuses edits to the refusal record, The written rules name the record | passed | yes |  |  |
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
| process-hooks | criterion | The hook refuses edits to the refusal record | An agent edits the record | passed | yes |  |  |
| process-hooks | scenario | An agent edits the record | `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"` | passed | yes | new | run 2 |
| process-hooks | criterion | The written rules name the record | The rule the hook cites names the record | passed | yes |  |  |
| process-hooks | scenario | The rule the hook cites names the record | `npx vitest run tests/docs.test.ts -t "the hook rules name refused.yaml beside loop.yaml"` | passed | yes | new | run 2 |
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
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- guard-coverage / scenario / The archive moves the record: the guard has no rule on the record before this change, so the move passes already; the check holds that the new rule keeps the job's own moves passing
- guard-coverage / scenario / A re-queue leaves the record: the guard has no rule on the record before this change, so a re-queue passes already; the check holds that the new rule leaves a re-queue without a finding

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guard/fork.test.ts -t "only the checkout of the pull request asks for a fork's files"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "this repository's guard workflow is the one install writes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a commit that is on no branch of the project is judged"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "a workflow from before is out of date and updated in place"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/fork.test.ts -t "the job installs before it fetches, and gives the pull request nothing to run with"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "a branch that replaces its own guard, CLI and workflow is judged by the base build"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approved change that is deleted is a finding the label covers"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an approval that went stale still makes the deletion visible"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "a change moved to another name is reported as dropped"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/dropped-change.test.ts -t "an unapproved change can be deleted, and an archived one is not dropped"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a name in other case beside each protected place"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "the same accent in another Unicode form"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "a zone without files is protected by its pattern"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/doubles.test.ts -t "what is no double of a protected path"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "an altered fact is named with both values"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a fact taken out of a correction is named with both values"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "two archives are worked out in their order"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "facts of the agent's machine and unknown keys are left alone"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "every honest archive passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a correction with decisions is worked out with the base ledger"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a correction of an archive in the same pull request is worked out"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a line that cannot be worked out is a finding either way"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a missing base ledger is empty and an unreadable one is a finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "an event that is gone or altered in the archive fails"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archived-loop.test.ts -t "a record that grew, or never was, passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command through a package address is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an address without an owner-only command after it is allowed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "options before and after the runner's word hide nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a command passed as text is read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "text that is no command is allowed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "guard-gaps"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "an owner-only command after a renamed program is refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runners.test.ts -t "a bare dot as the package is an address"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "no filter of the machine runs on the pull request"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "a separator before the command"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "a program named like a runner's word"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/runner-lines.test.ts -t "what was refused stays refused"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/archive-line.test.ts -t "a queued correction is judged with the base ledger"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "a pull request that alters or removes refused.yaml is a finding the label does not cover"` | passed | 0 | 0 ms | 5 |
| `npx vitest run tests/ci-guard.test.ts -t "a pull request that adds refused.yaml is a finding"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts -t "refused.yaml under a look-alike name is a finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "refused.yaml moved unchanged by archive passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "refused.yaml left by a re-queue passes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/ci-guard.test.ts -t "an archive that alters or adds refused.yaml is a finding"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the guard pages name refused.yaml as the archive job's"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guard/approved-archive.test.ts tests/guard/archived-approvals.test.ts tests/lasting-decisions` | passed | 0 | 0 ms | 117 |
| `npx vitest run tests/ci-guard.test.ts tests/claude-hook.test.ts tests/hooks/rules.test.ts tests/guard/owner-step.test.ts tests/guard/zone-findings.test.ts tests/guard/policy-findings.test.ts tests/guard/linked-files.test.ts` | passed | 0 | 0 ms | 325 |
| `npx vitest run tests/claude-hook.test.ts` | passed | 0 | 0 ms | 203 |
| `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | 0 | 0 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts` | passed | 0 | 0 ms | 42 |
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
| `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | 0 | 0 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts` | passed | 0 | 0 ms | 23 |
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
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 0 ms | 1 |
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
