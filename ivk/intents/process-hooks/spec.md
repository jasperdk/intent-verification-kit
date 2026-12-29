# Spec: process-hooks

## Criteria

### Criterion: The tool-call hook refuses what the script refused
Serves: The package checks the process itself, Same rules, one source
`openintend hook claude-code pre-tool-use` SHALL refuse with exit `2` and the same
message every shell command and file edit `scripts/claude-hook.mjs` refused before
this change, and let through every call it let through.

#### Scenario: Owner commands and protected files
- GIVEN shell commands that run `approve`, `accept`, `verdict` or `fidelity --review` by any route, and edits to the ledger, a canonical intent, the archive, a `loop.yaml` and an approved file
- WHEN the hook is asked about each
- THEN each is refused naming its rule, and `verify`, `loop`, `block`, `new` and `archive` pass
- CHECK: `npx vitest run tests/claude-hook.test.ts`

#### Scenario: Through the built binary
- GIVEN the built CLI and a hook input on stdin
- WHEN `openintend hook claude-code pre-tool-use` runs on a refused and an allowed call
- THEN it exits `2` with the rule on stderr, and `0`
- CHECK: `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"`

### Criterion: The guard reports what the script reported
Serves: The package checks the process itself, Same rules, one source
`openintend guard <base>` SHALL report the findings `scripts/ci-guard.mjs` reported
(A to D), as errors with exit `1`, or as notices with exit `0` when
`GUARD_ALLOW_OWNER_STEP=1`.

#### Scenario: Findings A to D
- GIVEN a base and a head project for each kind of finding and for ordinary work
- WHEN the guard compares them
- THEN each finding is reported and ordinary work, a real archive and appended loop events pass
- CHECK: `npx vitest run tests/ci-guard.test.ts`

#### Scenario: Through the built binary in a git repository
- GIVEN a git repository whose branch records an approval
- WHEN `openintend guard main` runs, then with `GUARD_ALLOW_OWNER_STEP=1`
- THEN it exits `1` naming the finding, then `0` with it as a notice, and leaves no worktree behind
- CHECK: `npx vitest run tests/commands/guard.test.ts`

### Criterion: The scripts are thin wrappers
Serves: The package checks the process itself
`scripts/claude-hook.mjs` and `scripts/ci-guard.mjs` SHALL run the CLI's code, and
the hook script SHALL refuse the calls it would check when the CLI is not built.

#### Scenario: The wrappers run the CLI
- GIVEN the built CLI
- WHEN the hook script and the guard script run
- THEN they answer as `openintend hook claude-code pre-tool-use` and `openintend guard` do
- CHECK: `npx vitest run tests/scripts.test.ts -t "wrapper"`

#### Scenario: Not built yet
- GIVEN a copy of the hook script with no `dist/` beside it
- WHEN it is asked about an approval and an edit under `openintend/`, and about `npm run build`
- THEN the first two are refused with exit `2` naming the build, and the last passes
- CHECK: `npx vitest run tests/scripts.test.ts -t "not built"`

### Criterion: The Stop hook answers with the loop
Serves: The package checks the process itself
`ivk hook claude-code stop` SHALL exit `0` without `IVK_CHANGE` and its old name `OPENINTEND_CHANGE`, and
otherwise exit `2` with the loop's line on stderr when `ivk loop` says continue,
and `0` when it says stop.

#### Scenario: Continue and stop
- GIVEN a change whose intent is approved and not verified, and one awaiting approval
- WHEN the Stop hook runs with `IVK_CHANGE` set to each, and without it
- THEN it exits `2` with "continue" on stderr, `0`, and `0`
- CHECK: `npx vitest run tests/commands/hook.test.ts -t "stop"`

### Criterion: Install writes the hooks and keeps what was there
Serves: One command installs the hooks, Existing settings are kept
`ivk hooks install` SHALL write the Claude Code `PreToolUse` and `Stop` entries
into `.claude/settings.json` and the CI guard workflow, merged into existing settings
without removing or reordering what it did not write, SHALL print each file and what
it added, and SHALL change nothing on a second run.

#### Scenario: Into existing settings
- GIVEN a `.claude/settings.json` with permissions and another `PreToolUse` hook
- WHEN `hooks install` runs
- THEN both are still there, Intent Verification Kit's two entries are added, and the output names the file and the entries
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "install"`

#### Scenario: Run twice
- GIVEN a project where `hooks install` has run
- WHEN it runs again
- THEN no file changes and every line says `unchanged`
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "twice"`

#### Scenario: Settings that do not parse
- GIVEN a `.claude/settings.json` that is not JSON
- WHEN `hooks install` runs
- THEN it exits `2`, names the file, and the file is unchanged
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "parse"`

#### Scenario: Dry run
- GIVEN a project with no hooks
- WHEN `hooks install --dry-run` runs
- THEN it prints what it would write and writes nothing
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "dry run"`

### Criterion: The pre-push hook is opt-in
Serves: One command installs the hooks, Existing settings are kept
`hooks install` SHALL write a git pre-push hook running the guard only with
`--pre-push`, and SHALL leave a pre-push hook it did not write unchanged.

#### Scenario: Asked for and not
- GIVEN a git repository
- WHEN `hooks install` runs without and then with `--pre-push`
- THEN the pre-push hook exists only after the second, is executable and runs `guard`
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "pre-push"`

### Criterion: Status names each hook's state
Serves: Missing or stale hooks are reported
`ivk hooks status` SHALL list each hook as current, out of date, missing or
disabled, and SHALL exit `1` when a required hook is not current.

#### Scenario: All current
- GIVEN a project after `hooks install`
- WHEN `hooks status` runs
- THEN every hook is current and it exits `0`
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "status"`

#### Scenario: Missing, stale and disabled
- GIVEN projects with no hooks, with an entry whose matcher was narrowed, and with `disableAllHooks: true` in `.claude/settings.local.json`
- WHEN `hooks status` runs
- THEN it reports missing, out of date and disabled, and exits `1`
- CHECK: `npx vitest run tests/hooks/installed.test.ts -t "state"`

### Criterion: Validate warns about hooks once they are installed
Serves: Missing or stale hooks are reported, The CLI behaves as before
`openintend validate` SHALL, in a project with at least one installed hook, add a
warning for each hook that is missing, out of date or disabled, and SHALL leave its
exit code and its output for a project without hooks as before.

#### Scenario: A stale entry
- GIVEN a project after `hooks install` whose `PreToolUse` matcher was narrowed
- WHEN `validate` runs
- THEN it reports a `hook-out-of-date` warning on `.claude/settings.json` and exits `0`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "hook"`

### Criterion: Weakening a hook is refused by the hook
Serves: An agent cannot weaken the hooks unnoticed
The tool-call hook SHALL refuse an edit or write whose result removes or alters an
installed hook or turns hooks off, SHALL refuse a shell command that removes or
rewrites the hook configuration, skips the pre-push hook or moves the hooks folder,
and SHALL let other edits of the same files through.

#### Scenario: Edits of the settings
- GIVEN a project after `hooks install`
- WHEN an agent's edit removes the `PreToolUse` entry, narrows its matcher, sets `disableAllHooks`, or adds a permission
- THEN the first three are refused and the last passes
- CHECK: `npx vitest run tests/hooks/claude-code.test.ts -t "settings"`

#### Scenario: Shell commands
- GIVEN the same project
- WHEN an agent runs `rm .claude/settings.json`, `echo {} > .claude/settings.json`, `sed -i` on the workflow, `git push --no-verify`, `git config core.hooksPath x`, and `openintend hooks install`
- THEN all but the last are refused
- CHECK: `npx vitest run tests/hooks/claude-code.test.ts -t "shell"`

### Criterion: Weakening a hook is a guard finding
Serves: An agent cannot weaken the hooks unnoticed
The guard SHALL report a branch that removes or alters an installed hook or the CI
guard workflow, or turns hooks off, and SHALL not report one that adds the hooks or
updates them to current.

#### Scenario: Removed, altered and added
- GIVEN a base with the hooks installed, and one without
- WHEN the head removes the Stop entry, edits the workflow, or (from the bare base) installs the hooks
- THEN the first two are findings and the third is not
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "hook"`

### Criterion: The owner applies an edit at a terminal
Serves: The owner has a way through, Never an agent-settable bypass
`openintend override <change> <file> --from <path>` SHALL require an interactive
terminal, SHALL show the diff and ask before writing, SHALL write only an approved
file of the named open change, SHALL refuse a `change.yaml` whose approvals or reviews
would change, SHALL store no permission, and SHALL leave the gates the edit closes
closed.

#### Scenario: No terminal
- GIVEN an approved change and a proposed intent file
- WHEN `override` runs without a terminal
- THEN it exits `2` and the intent file is unchanged
- CHECK: `npx vitest run tests/commands/override.test.ts -t "terminal"`

#### Scenario: Confirmed and declined
- GIVEN the same at a terminal
- WHEN the owner declines, then confirms
- THEN the file is unchanged, then equals the proposal, the diff was shown, and the intent gate is closed
- CHECK: `npx vitest run tests/commands/override.test.ts -t "confirm"`

#### Scenario: Not an approved file, or an approval smuggled in
- GIVEN a `loop.yaml` path, a path outside the change, and a `change.yaml` proposal with an added approval
- WHEN `override` runs at a terminal
- THEN each is refused and nothing is written
- CHECK: `npx vitest run tests/commands/override.test.ts -t "refuse"`

#### Scenario: An agent cannot run it
- GIVEN the tool-call hook
- WHEN an agent runs `openintend override demo intents/cap/intent.md --from x`
- THEN it is refused as an owner step
- CHECK: `npx vitest run tests/hooks/claude-code.test.ts -t "override"`

### Criterion: The rules are harness-neutral
Serves: Harnesses are named honestly
The rules SHALL take a shell command, or a path with the file it would leave, and
answer allow or a refusal, with no Claude Code input format in them.

#### Scenario: Called without a harness
- GIVEN `checkCommand` and `checkWrite`
- WHEN they are called with plain values
- THEN they refuse an approval and an edit of the ledger, and allow `openintend verify`
- CHECK: `npx vitest run tests/hooks/rules.test.ts`

#### Scenario: No harness code under src/
- GIVEN every file under `src/`
- WHEN each is searched for a harness's name or environment
- THEN none names one: the Claude Code adapter lives in `adapters/claude-code/`
- CHECK: `npx vitest run tests/loop/no-harness.test.ts`

### Criterion: The Claude Code adapter ships outside src/
Serves: The package checks the process itself, Harnesses are named honestly
The package SHALL ship the Claude Code adapter in `adapters/claude-code/`, outside
`src/`, holding everything that names Claude Code: the translation of its PreToolUse
and Stop input and exit codes, and the merge and reading of `.claude/settings.json`.
The CLI SHALL find it by name for `openintend hook claude-code <event>` and
`openintend hooks install` and `status`, and its settings files SHALL be among the
files the hooks protect.

#### Scenario: Packed and found
- GIVEN the package as `npm pack` would publish it
- WHEN its files and the CLI's adapters are listed
- THEN `adapters/claude-code/index.mjs` is in it, the CLI finds `claude-code` with the events `pre-tool-use` and `stop`, and `.claude/settings.json` and `.claude/settings.local.json` are protected
- CHECK: `npx vitest run tests/hooks/harness.test.ts`

### Criterion: The README documents the hooks
Serves: The README documents it, Harnesses are named honestly
The documentation page on hooks (`docs/hooks.md`) and the pages of the commands, all
linked from `README.md`, SHALL describe `guard`, `hook`, `hooks install`, `hooks status` and
`override`, what is installed where, the harnesses covered, and the limits.

#### Scenario: The sections exist
- GIVEN `docs/hooks.md` and the pages of `hooks`, `hook`, `guard` and `override`
- WHEN they are read
- THEN they name each command and `docs/hooks.md` has a "Limits of the hooks" section
- CHECK: `npx vitest run tests/readme.test.ts -t "hooks"`

### Criterion: The override's pull request carries the owner's edit
Serves: The override's pull request holds the edit
`openintend override <change> <file> --from <path>`, confirmed at a terminal with a
remote and `gh`, SHALL commit on its `owner-step` branch exactly the proposed text of
the file, for `change.yaml` as for a file under `intents/`, SHALL put the checkout
back only after the pull request is open, and SHALL publish nothing when the default
branch's file differs from the one the owner was shown.

#### Scenario: A fact of change.yaml
- GIVEN an approved change on the default branch, and a proposal that changes its `change.yaml` from `risk: standard` to `risk: high` with the approvals as they are
- WHEN the owner confirms the override
- THEN the pull request's commit changes that `change.yaml` and holds `risk: high` on the branch, and the checkout holds `risk: standard` again
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"`

#### Scenario: A change.yaml edit that changes no fact
- GIVEN the same change, and a proposal for its `change.yaml` that changes only a comment, with every fact and the approvals as they are
- WHEN the owner confirms the override
- THEN the pull request's commit changes that `change.yaml` and holds the proposed text exactly on the branch
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"`

#### Scenario: An intent file
- GIVEN the same change and a corrected intent file
- WHEN the owner confirms the override
- THEN the pull request's commit holds the corrected intent file and nothing else
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"`

#### Scenario: The default branch moved on
- GIVEN a proposal for `change.yaml`, and the default branch's `change.yaml` changed after the checkout was taken
- WHEN the owner confirms the override
- THEN no branch is pushed and no pull request is opened, the checkout holds the proposal, and the output names the file and prints the commands that publish it
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"`

### Criterion: An owner step never opens an empty pull request
Serves: No owner step opens an empty pull request
An owner step SHALL NOT commit, push or open a pull request when the commit it would
make has no changes on the default branch's tip; it SHALL leave the files it wrote in
the checkout and say that nothing was published and why.

#### Scenario: The record is already on the default branch
- GIVEN an owner step whose written file, laid onto the default branch's tip, equals the tip's file
- WHEN the step publishes
- THEN no branch is created or pushed, `gh pr create` is not called, the written file stays in the checkout, and the output says nothing was published
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"`

### Criterion: An edit path is read as Claude Code reads it
Serves: A file edit is judged at the file the harness writes
`ivk hook claude-code pre-tool-use` SHALL, for `Edit`, `Write`, `MultiEdit` and `NotebookEdit`, resolve the file path the way Claude Code resolves it before the shared rules judge it, and SHALL exit `2` for every spelling Claude Code accepts for a protected file, as for the plain path.

#### Scenario: Claude Code's spellings of a protected file
- GIVEN a project with an approved change, its ledger and its hook settings
- WHEN the hook is asked about edits and writes that name each protected file in each spelling Claude Code resolves to that file
- THEN each exits `2` with the rule the plain path names, and the same spellings of an unprotected file exit `0`
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: edit spellings"`

### Criterion: Letter case does not hide a protected file
Serves: A protected file is the same file in any letter case
The shared rules SHALL, on a file system that does not tell letter case apart, treat a path that differs from a protected file, the project folder or a hook file only in letter case as that file, in an edit and in a shell command, and SHALL leave what they allow on a file system that tells case apart unchanged.

#### Scenario: Another case on a case-blind file system
- GIVEN a project whose file system does not tell letter case apart
- WHEN the rules judge an edit and a shell write that name a protected file with the project folder or the file in another letter case
- THEN each is refused with the rule the plain path names
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-blind"`

#### Scenario: A case-aware file system is unchanged
- GIVEN a project whose file system tells letter case apart
- WHEN the rules judge an edit of a file that differs from a protected file only in letter case
- THEN it is allowed, as before
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: case-aware"`
- BASELINE: the rules compare paths exactly today; this change must leave that as it is where case is told apart

### Criterion: Every shell tool is matched and checked
Serves: Every Claude Code tool that runs a shell command is checked
The installed Claude Code hook entry SHALL name every built-in Claude Code tool that runs a shell command, the adapter SHALL judge each by the shell rules, and `ivk hooks status` SHALL report an entry without one of them as out of date.

#### Scenario: Every shell tool
- GIVEN the installed hooks
- WHEN the hook is asked about a refused shell command through each Claude Code tool that runs one
- THEN each exits `2` as `Bash` does
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell tools"`

#### Scenario: An older matcher is out of date
- GIVEN settings whose hook entry was installed without the added tool
- WHEN `ivk hooks status` runs
- THEN it reports the tool-call hook as out of date, and after `ivk hooks install` as current
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: stale matcher"`

### Criterion: Settings Claude Code would not load read as off
Serves: Claude Code settings it would skip read as turned off
`ivk hooks status`, the tool-call hook and `ivk guard` SHALL count the installed Claude Code hooks as turned off when the settings file that holds them is not a JSON object, when it holds a setting whose wrong kind makes Claude Code skip the file, a hooks setting or hook entry of a shape Claude Code would not run, or a setting that turns hooks off or keeps only managed hooks with any value other than `false`, and when the local settings file turns hooks off or keeps only managed hooks. A setting they do not know SHALL leave the state they read unchanged.

#### Scenario: Settings that keep our entries but would be skipped
- GIVEN project settings that keep the installed entries unchanged and add one such value, for each kind of value above
- WHEN `ivk hooks status` runs, the hook is asked about the edit that writes them, and the guard compares a branch that adds them
- THEN status reports the hooks as turned off, the hook exits `2`, and the guard reports a finding
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"`

#### Scenario: A setting nobody knows yet
- GIVEN project settings that keep the installed entries unchanged and add a setting Intent Verification Kit does not know
- WHEN `ivk hooks status` runs, the hook is asked about the edit that writes it, and the guard compares a branch that adds it
- THEN status reports the hooks as current, the hook exits `0`, and the guard reports nothing for the hooks
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unknown setting"`
- BASELINE: an unknown setting reads as current today; this change must keep it so

### Criterion: A second tool-call hook is refused
Serves: A second tool-call hook cannot change a call after ours
The Claude Code hook SHALL exit `2` for an edit or a shell command that, in `.claude/settings.json` or `.claude/settings.local.json`, adds a tool-call hook entry beside the installed one or a hook under another event that can change a call's input or answer for it, turns on a plugin, or adds a source of plugins, including through Claude Code's own command for plugins at project or local scope. It SHALL allow removing them, and other edits of those settings, as before. `ivk guard` SHALL report none of these.

#### Scenario: Adding a sibling hook or a plugin
- GIVEN the installed hooks
- WHEN the hook is asked about edits of each settings file that add another tool-call hook entry, add a hook under another event that can change a call's input or answer for it, turn on a plugin, or add a source of plugins, and about the plugin commands that do the same at project or local scope
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"`

#### Scenario: Other edits of the settings pass
- GIVEN the installed hooks, another tool-call hook entry and a plugin turned on
- WHEN the hook is asked about edits that add a permission, remove the other entry and turn the plugin off, and the guard compares a branch that adds a sibling hook
- THEN each edit exits `0`, and the guard reports nothing for the hooks
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: other settings edits"`
- BASELINE: these edits pass and the guard reports no sibling today; this change must keep both

### Criterion: The unbuilt wrapper reads paths as the hook does
Serves: Before a build, the same paths are protected
`scripts/claude-hook.mjs`, with no built code beside it, SHALL exit `2` for an edit of every path it protects (the project folder and the hook files) in every spelling of the criterion "An edit path is read as Claude Code reads it" and in another letter case on any file system. It SHALL judge every tool the installed matcher names that runs a shell command as it judges `Bash`, and SHALL exit `2` for a shell command that names a hook file in a spelling the built hook refuses.

#### Scenario: Spellings before a build
- GIVEN a copy of the hook script with no `dist/` beside it
- WHEN it is asked about edits of each path it protects in each spelling the built hook refuses and in another letter case
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"`

#### Scenario: Shell tools and hook files before a build
- GIVEN a copy of the hook script with no `dist/` beside it
- WHEN it is asked, through each shell tool the installed matcher names, about each shell command the built rules refuse for naming a hook file
- THEN each exits `2`, and the build commands exit `0`
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt shell"`

### Criterion: The documentation names what is left
Serves: The limits say what is left
`docs/hooks.md` SHALL list under its limits settings outside the project that an agent's edit can reach where its harness lets it, a second hook or plugin added in a pull request, a second hook, plugin or extension an agent adds in a harness other than Claude Code, a hook that a skill or a subagent declares for itself, and the Windows path forms no test shows, and SHALL list the tools the Claude Code hook checks. `README.md` SHALL name the same five limits.

#### Scenario: The limits are listed
- GIVEN `docs/hooks.md` and `README.md`
- WHEN they are read
- THEN the limits of each name all five, and the Claude Code section of `docs/hooks.md` names every tool the installed matcher names
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"`

### Criterion: The override names where intent and spec disagree
Serves: The override names the spec it leaves behind
Before it asks, `ivk override` SHALL name each spec criterion of the change that serves an outcome or constraint the edit removes or renames, and each outcome or constraint the edit adds that no criterion serves, as `validate` would report them with the edit in place; it SHALL write no spec file, and the pull request it opens SHALL say the same and that the agent hands the spec edit to the owner, who pushes it to that pull request's branch. When the edit leaves intent and spec agreeing, it SHALL say nothing of the spec.

#### Scenario: An outcome a criterion serves is removed
- GIVEN an intent-driven change whose spec has a criterion serving an outcome
- WHEN the owner's override removes that outcome
- THEN the override names the criterion before it asks, says the owner pushes the agent's spec edit, and writes no spec file, also when confirmed
- CHECK: `npx vitest run tests/commands/override.test.ts -t "names the spec criteria an edit leaves without their outcome"`

#### Scenario: An added outcome no criterion serves
- GIVEN the same change
- WHEN the owner's override adds an outcome
- THEN the override names the new outcome as served by no criterion before it asks
- CHECK: `npx vitest run tests/commands/override.test.ts -t "names an added outcome no criterion serves"`

#### Scenario: Intent and spec still agree
- GIVEN the same change
- WHEN the owner's override changes only the words of the intent
- THEN the override says nothing of the spec
- CHECK: `npx vitest run tests/commands/override.test.ts -t "says nothing of the spec when intent and spec still agree"`
- BASELINE: the override has never spoken of the spec; this change keeps it quiet when nothing disagrees

### Criterion: The hook refuses edits to the refusal record
Serves: The hook keeps the refusal record the job's
The tool-call hook SHALL refuse an agent's file edit or write to a change's `refused.yaml`, naming the rule, and SHALL let `ivk archive` and `ivk archive --undo` run.

#### Scenario: An agent edits the record
- GIVEN a change with a `refused.yaml`, or one without, or a change folder not there yet
- WHEN an agent's file edit or write targets that file, under its name in any letter case
- THEN the hook refuses the call and names the rule
- AND `ivk archive` and `ivk archive --undo` still run
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "refused.yaml is not edited by hand"`

### Criterion: The written rules name the record
Serves: The hook keeps the refusal record the job's
CLAUDE.md, the agent instructions `ivk init` writes, `docs/hooks.md` and `docs/commands/hook.md` SHALL name `refused.yaml` wherever they name `loop.yaml` as a record the agent never edits.

#### Scenario: The rule the hook cites names the record
- GIVEN CLAUDE.md, the agent instructions `ivk init` writes and the hook pages
- WHEN an agent reads the rule a refusal names
- THEN the rule names the refusal record beside the loop record
- CHECK: `npx vitest run tests/docs.test.ts -t "the hook rules name refused.yaml beside loop.yaml"`

### Criterion: A weakened hook file refuses the next call
Serves: A weakened hook file stops the agent's next call
Before it judges a call, the tool-call hook of each harness SHALL compare the project's hook files with the same files in the commit the branch shares with the default branch, with the guard's own reading of a weakened hook. While any reads weaker it SHALL refuse every shell command and edit other than the restoring commands (`ivk hooks install`, git restoring exactly the weakened files from that commit or HEAD, removing a weakened file that commit does not have, and an edit that leaves a weakened file reading no weaker) and the read-only ones (`ivk hooks status`, `git status`, `git diff`), naming the file, `ivk hooks install` and the git command that restores it, whatever wrote the file. Only the chosen harnesses' hooks and the guard workflow are compared. The stop hook of Claude Code, Codex and Pi SHALL keep the agent working while a hook file reads weaker, with or without a change named for the loop. It SHALL read a guard workflow moved from its earlier name as the guard reads it, as a rename, and name a workflow the commit has only under its earlier name under that name. A second guard workflow added under the other name beside the one the commit has SHALL read weaker, as the guard reads it. Where there is no such commit (no repository, or one without any commit), the hook SHALL judge calls as it does without this check; where git fails while it reads the commit, it SHALL refuse the call. With HEAD on a branch that has no commit yet, it SHALL compare with the default branch.

#### Scenario: Weakened by any means
- GIVEN a committed project with the hooks of all four harnesses installed
- WHEN each hook file in turn is removed, emptied, loses or alters the installed entry, or turns the hooks off, once by a shell command, once by a program the shell runs and once by an edit, and each harness's hook is then asked about a further shell command and a further edit
- THEN every one is refused, and the message names the weakened file and the command that restores it
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: weakened by any means"`

#### Scenario: Restoring passes
- GIVEN a project with a weakened hook file
- WHEN each harness's hook is asked about the restoring commands and a read-only command, and about an ordinary call once the file is restored
- THEN each passes
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: restoring passes"`

#### Scenario: Honest changes of hook files
- GIVEN a project whose hook files were rewritten by `ivk hooks install`, gained a setting the owner added beside the installed entries, or come from checking out another branch
- WHEN each harness's hook is asked about an ordinary call
- THEN it passes
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: honest changes of hook files"`
- BASELINE: the hooks have no hook-file check today, so an ordinary call passes; this scenario keeps the new check from refusing honest changes

#### Scenario: Stopping while weakened
- GIVEN a project with a weakened hook file, with and without a change named for the loop
- WHEN the stop hook of Claude Code, Codex and Pi is asked
- THEN it keeps the agent working and names the file and the restoring command
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: stopping while weakened"`

#### Scenario: Nothing to compare with
- GIVEN a project folder with no commit
- WHEN each harness's hook is asked about an ordinary call and about a call the shell rules refuse
- THEN the first passes and the second is refused, as without the check
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to compare with"`
- BASELINE: the hooks have judged calls without a commit since process-hooks; this scenario keeps the new check from refusing there

### Criterion: The shell rules refuse at least what the base refused
Serves: No command the default branch refuses is allowed
A corpus SHALL be generated in the tests from each category of shell syntax the shell rules read, for sh, bash and zsh, together with every command the hook tests hold. The answers of the shell rules at the commit this change starts from SHALL be recorded beside the tests, and the present rules SHALL refuse, through each harness's hook, from the project folder, from a subfolder and with no working folder named, every command recorded as refused.

#### Scenario: The base's refusals hold
- GIVEN the corpus and the base's recorded answers
- WHEN each command is judged through each harness's hook in each working folder
- THEN every command the base refused is refused, and the run reports how many commands it judged and how many the base and the present rules refused
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the base's refusals hold"`
- BASELINE: the base refuses what it refuses; this change adds the test so that no later change of the shell rules refuses less

#### Scenario: The recording is the base's
- GIVEN a build of the commit the recording names
- WHEN the corpus is judged by it
- THEN its answers equal the recording
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the recording is the base's"`
- BASELINE: the base's answers equal its own recording by construction; the test keeps the recording from drifting from the commit it names

### Criterion: Everyday commands pass
Serves: Everyday commands keep passing
A named set of everyday commands SHALL be kept in the tests, holding at least in-place edits with sed and perl, awk and jq scripts, long here-documents, brace lists, git, npm and chmod commands and removals of build output, and each SHALL pass through each harness's hook, from the project folder and a subfolder, with the hooks installed and intact.

#### Scenario: The everyday set passes
- GIVEN a committed project with the hooks of all four harnesses installed
- WHEN each command of the everyday set is judged through each harness's hook in each working folder
- THEN each passes
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the everyday set passes"`
- BASELINE: the base passes these commands; this change adds the test so that the hook-file check and later changes keep them passing

### Criterion: One budget per call, and running out refuses
Serves: Every hook call answers within one budget
All work of one tool-call hook call SHALL count against one budget of 2 seconds, well under the shortest timeout an installed hook entry has (10 seconds). Work past it SHALL end the call with a refusal that says the hook ran out of time, never with a pass and never by judging part of the command. The hook SHALL read inputs up to 1 MiB whole and refuse a larger one as too large, never cut it.

#### Scenario: Out of time is a refusal
- GIVEN a clock that passes the budget during a call, in the shell rules and in the hook-file check
- WHEN each harness's hook is asked about a call
- THEN it is refused and the message says the hook ran out of time
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: out of time is a refusal"`

#### Scenario: Every call within the budget
- GIVEN the corpus, the everyday set, and generated commands up to the largest input the hook reads
- WHEN each is judged by each harness's hook, the everyday set and the generated commands also by the built hook as the harness runs it
- THEN each answers within the budget, and an input past the largest is refused as too large
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"`

### Criterion: The limits name what is not promised
Serves: The documentation says what is not promised
`docs/hooks.md` SHALL say that a hook file is protected by noticing its change at the next call, and SHALL list under its limits the call that weakens a hook file, a rewritten launcher or other code the hook runs, a session that ends before a stop hook answers (opencode always), a command that also moves the commit compared with, and a project without that commit, each with the guard in CI as the check that binds. `README.md` SHALL name the same.

#### Scenario: The limits are listed
- GIVEN `docs/hooks.md` and `README.md`
- WHEN they are read
- THEN each says how a hook file is protected and names the five limits
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the limits are listed"`

### Criterion: Install writes what it wrote before
Serves: The installed hooks stay as they are
`ivk hooks install` SHALL write the same hook files, entries and events for every harness as at the commit this change starts from, and `ivk hooks status` SHALL read a project installed there as current.

#### Scenario: Nothing to reinstall
- GIVEN a project with the hooks of all four harnesses installed by the base's install
- WHEN `ivk hooks install --dry-run` and `ivk hooks status` run
- THEN install reports every hook unchanged and status reads each as current
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to reinstall"`
- BASELINE: install writes the base's entries today; this change adds the test so that the check adds none

### Criterion: machine_hooks moves a harness's hooks out of the project
Serves: A project can take a harness's hooks from the machine
`ivk/config.yaml` SHALL accept `machine_hooks` as a list of adapter names. For a harness on the list `ivk hooks install` SHALL write no hook file of that harness and SHALL still write the CI guard workflow, and `ivk guard` SHALL report no finding for that harness's hook files missing or removed when the base branch's list names it. `ivk validate` SHALL report, as an error on the key's line, a value that is not a list of names and a name that is not a chosen harness.

#### Scenario: Install leaves the harness's files out
- GIVEN a project that chose Claude Code and names it under `machine_hooks`
- WHEN the person installs the hooks
- THEN no Claude Code settings entry or launcher is written, and the CI guard workflow is
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: install writes no file of a machine harness"`

#### Scenario: Removing the files is no finding
- GIVEN a base branch that names Claude Code under `machine_hooks` and has its project hooks installed
- WHEN a pull request removes the Claude Code settings entries and the launcher
- THEN the guard reports nothing for them
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard does not report a machine harness's files removed"`

#### Scenario: The workflow stays the project's
- GIVEN the same base branch
- WHEN a pull request removes or changes the CI guard workflow
- THEN the guard reports it as it does without the setting
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard workflow stays protected"`

#### Scenario: A value validate refuses
- GIVEN projects whose `machine_hooks` is a single word, a list holding a number, or names a harness that is not chosen
- WHEN the person validates the project
- THEN each is an error on the key's line
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate refuses a value that is not a list of chosen harnesses"`

### Criterion: Switching it on is the owner's
Serves: Only the owner switches it on
The tool-call hooks SHALL refuse an agent's edit of `ivk/config.yaml` that adds a harness to `machine_hooks` or takes one off it, since taking one off would end the protection of the machine's entry, and SHALL fail closed on one whose result they cannot read. `ivk guard` SHALL report a pull request that adds a harness to `machine_hooks` as a finding the `owner-step` label turns into a notice, SHALL report no finding for taking one off, and SHALL judge which hook files may be removed by the base branch's list.

#### Scenario: An agent's edit that adds a harness
- GIVEN a project that chose Claude Code with no `machine_hooks`
- WHEN an agent's edit adds Claude Code to `machine_hooks`, an agent's edit of a project that lists it takes it off, and an edit changes another key of that project's `config.yaml`
- THEN the first two are refused naming the owner's step and the third passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the hook refuses an agent switching it on"`

#### Scenario: Taking it off first does not open the machine's entry
- GIVEN a project that names Claude Code under `machine_hooks` and a home folder whose settings hold the installed entry
- WHEN an agent's edit takes Claude Code off `machine_hooks`, and the agent then writes the machine's settings without the entry; and when, in a git repository whose last commit and default branch list it, the working tree's `ivk` folder is moved away or an older commit without the list is checked out before that write
- THEN each is refused, and the machine's settings keep the entry: the list counts where the working tree, the last commit or the default branch names the harness
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: taking it off first does not open the machine's entry"`

#### Scenario: A pull request that switches it on
- GIVEN a base branch with no `machine_hooks`
- WHEN a pull request adds Claude Code to it, without and with the owner's label, and when it also removes the Claude Code hook files
- THEN without the label the guard fails naming the harness, with it the addition is a notice, and the removed hook files are findings either way
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the guard reports switching it on"`

### Criterion: Status reads the machine's settings
Serves: Hooks status reports the machine's hook
For a harness on `machine_hooks`, `ivk hooks status` SHALL report the state of the installed hook in that harness's settings outside the project, as current, out of date, missing or turned off, and SHALL exit `1` unless it is current. Where it is missing, it SHALL say that the project expects it from the machine, that agents on this machine are checked only by the guard on their pull request, and the entry to install and where. `--json` SHALL give each hook's place as project or machine. `ivk validate` SHALL give no warning about a machine's hook.

#### Scenario: A machine with the hook
- GIVEN a project that names Claude Code under `machine_hooks` and a home folder whose Claude Code settings hold the installed entry
- WHEN the person asks the status of the hooks, also as JSON
- THEN the hook is current at the machine's settings and it exits `0`
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports the machine's hook as current"`

#### Scenario: A machine without it, or with it stale or off
- GIVEN the same project and a home folder without the entry, with a narrowed matcher, and with hooks turned off
- WHEN the person asks the status of the hooks
- THEN it reports missing with what to install and where, out of date, and turned off, and exits `1` each time
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: status reports a machine without the hook"`

#### Scenario: Validate is the same on every machine
- GIVEN the same project, with and without the entry in the home folder
- WHEN the person validates the project
- THEN both runs give the same output and exit code
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: validate does not depend on the machine"`

### Criterion: The project's ivk version judges
Serves: The repository's ivk judges every call
`ivk hook <harness> <event>`, run in a project that lists `ivk` among its packages, SHALL judge the call itself only when its version is the version installed in the project's packages, comparing the plain versions without a build suffix (`+` and what follows), SHALL hand the call to the project's own `ivk` and answer as it answers when the versions differ, refusing with exit `2` when that `ivk` fails to answer (any exit code but `0` and `2` for a call other than the stop hook), and SHALL, when the project's own is not installed, refuse every call with exit `2` except a shell command that is exactly `npm ci`, saying that the hook failed, not a rule. `ivk hooks status` and `ivk validate` SHALL report a project with `machine_hooks` that does not list `ivk` among its packages. In a project with `machine_hooks`, and in every folder on a machine whose settings hold the installed entry, whatever the project's `package.json` lists, the tool-call hook SHALL refuse an agent's edit, write or shell write of a file under the project's `node_modules/ivk`, however the path's segments are spelt, or under the folder it links to, or under the folder of a package it imports at run time (the `dependencies` of the installed package's own `package.json`, found from its folder as Node's lookups find them, with and without skipping folders named `node_modules`, and theirs; where Node finds none, every place it would look; where a link dangles, the place it points to), and a shell command that copies, moves or links onto a folder that holds one of these, and a shell command that copies, moves or links into `node_modules` itself, also with its target folder given by option, with a refusal that does not name `machine_hooks` where the project lists none. In a project with `machine_hooks`, or one that lists `ivk` among its packages on such a machine, it SHALL also refuse a shell command that removes or moves away `node_modules`; in any other project it SHALL let that through.

#### Scenario: Another version on the machine
- GIVEN a project whose packages hold an `ivk` of another version than the one run
- WHEN the hook is asked about a call that version refuses and the running one allows
- THEN the answer is the project's version's
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: another version hands the call to the project's ivk"`

#### Scenario: The same version with another build suffix
- GIVEN a project whose packages hold an `ivk` of the running version with a build suffix, which refuses every call
- WHEN the hook is asked about a call the running version allows
- THEN the running version answers and the call passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a build suffix is not another version"`

#### Scenario: A project ivk that fails
- GIVEN a project whose packages hold an `ivk` of another version that ends with exit `1`
- WHEN the hook is asked about a call
- THEN it exits `2`
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk that fails refuses"`

#### Scenario: An agent's edit of the project's ivk
- GIVEN a project that names Claude Code under `machine_hooks` and has its `ivk` installed
- WHEN an agent's edit, a write and a shell redirect change a file under `node_modules/ivk`, also spelt with a doubled or `.` segment, and a shell command copies a folder into `node_modules`, also with the target folder given by option
- THEN each is refused, while an edit elsewhere under `node_modules` passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the project's ivk is not an agent's to edit"`

#### Scenario: The project's ivk not installed
- GIVEN a project that lists `ivk` among its packages but has not installed them
- WHEN the hook is asked about an edit, a shell command and `npm ci`
- THEN the first two exit `2` saying the hook failed, and `npm ci` passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project ivk not installed refuses all but npm ci"`

#### Scenario: A project that does not bring ivk
- GIVEN a project with `machine_hooks` whose `package.json` does not list `ivk`
- WHEN the person asks the status of the hooks and validates the project
- THEN both name the missing package
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a project that does not bring ivk is reported"`

### Criterion: Project settings stay checked beside the machine's hook
Serves: Project settings cannot undo the machine's hook
For a harness on `machine_hooks`, the tool-call hook SHALL refuse, and `ivk guard` SHALL report, an edit of that harness's project settings that turns hooks off (the tool-call hook also in every folder on a machine whose settings hold the installed entry, in the project's settings and local settings and by a shell write, with or without the list, `ivk` among the packages or `ivk/`), and the tool-call hook SHALL refuse one that adds a tool-call hook there, as for a second hook beside an installed one.

#### Scenario: Turning hooks off or adding a hook in the project
- GIVEN a project that names Claude Code under `machine_hooks` and has a `.claude/settings.json` without hooks
- WHEN an agent's edit sets `disableAllHooks`, another adds a `PreToolUse` entry, and a pull request sets `disableAllHooks`
- THEN both edits are refused and the guard reports the pull request
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: project settings cannot undo the machine's hook"`

### Criterion: The machine's entry is protected
Serves: The machine's entry is protected like a project's
For a harness on `machine_hooks` in the working tree's `ivk/config.yaml`, its last commit's or its default branch's, or whose installed entry the machine's settings hold, the last in every folder on that machine, the tool-call hook SHALL refuse an edit or write of that harness's settings outside the project whose result removes, alters or turns off the installed entry, or adds a hook beside it that can change a call after it judged it, and a shell command that removes or rewrites that file, or removes or moves the folder that holds it, whether a word names it as a path, under the home folder, or through a variable of the hook's environment, and SHALL let other edits of it through.

#### Scenario: Edits of the machine's settings
- GIVEN a project that names Claude Code under `machine_hooks` and a home folder whose settings hold the installed entry
- WHEN an agent's edit removes the entry, narrows its matcher, sets `disableAllHooks`, adds another `PreToolUse` hook beside it, or adds a permission, a shell command overwrites the file by its path, under the home folder or through the variable that names the settings folder, and shell commands remove or move that folder
- THEN all but the permission are refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the machine's entry is protected"`

#### Scenario: The installed entry protects itself
- GIVEN a project that lists no harness under `machine_hooks` anywhere, not in git either, that lists `ivk` among its packages and has it installed, and a home folder whose settings hold the installed entry
- WHEN an agent's edit or a shell command writes those settings without the entry, an agent's write changes a file under `node_modules/ivk`, a shell command removes `node_modules`, and an agent's edit of the project settings sets `disableAllHooks`
- THEN each is refused, and no refusal names `machine_hooks`: the machine's entry, which only a person installs, needs no list to be protected, and the project's `ivk` judges its calls
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the installed entry protects itself"`

#### Scenario: An unrelated project may still remove its packages
- GIVEN a home folder whose settings hold the installed entry, an ivk project that lists no harness under `machine_hooks` and does not list `ivk` among its packages, and a folder with no `ivk/`
- WHEN, in each, shell commands remove `node_modules` or move it away, shell commands copy or move into `node_modules` or write under `node_modules/ivk`, an agent's write changes a file under `node_modules/ivk`, agent's edits of the project's settings and local settings set `disableAllHooks` or `allowManagedHooksOnly`, a shell command writes the local settings, and an agent's edit writes the home folder's settings without the entry
- THEN the removal and the move away pass, and everything else is refused: turning hooks off in the project would turn the machine's entry off there
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: an unrelated project may still remove its packages"`

#### Scenario: A pnpm-linked install of the project's ivk
- GIVEN a home folder whose settings hold the installed entry, and a project that lists `ivk` among its packages whose `node_modules/ivk` links to the package's folder under `node_modules/.pnpm`, as pnpm's layout does
- WHEN an agent's write changes a file in that folder, and shell commands write or copy into it
- THEN each is refused, while a write elsewhere in the project passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a pnpm-linked install of the project's ivk is protected"`

#### Scenario: A file-linked install of the project's ivk
- GIVEN a home folder whose settings hold the installed entry, and a project that lists `ivk` among its packages whose `node_modules/ivk` links to a folder of the project outside `node_modules`, as an npm `file:` install does
- WHEN an agent's write changes a file in that folder, and shell commands write or copy into it
- THEN each is refused, while a write elsewhere in the project passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a file-linked install of the project's ivk is protected"`

#### Scenario: The modules a flat install imports
- GIVEN a home folder whose settings hold the installed entry, and a project that lists `ivk` among its packages, installed flat in `node_modules`, whose package depends on a module that depends on another
- WHEN an agent's write changes a file of either module, and a shell command writes into the first
- THEN each is refused, while a write to a module the package does not import passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a flat install of the project's ivk imports are protected"`

#### Scenario: The modules a pnpm install imports
- GIVEN a home folder whose settings hold the installed entry, and a project that lists `ivk` among its packages, installed in pnpm's layout, whose package depends on a module linked beside it in pnpm's store
- WHEN an agent's write changes a file of that module, by its folder in the store or through the link, and a shell command writes into it
- THEN each is refused, while a write to another package in the store passes
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the modules a pnpm install of the project's ivk imports are protected"`

#### Scenario: The lookup of the imported modules cannot be steered
- GIVEN a home folder whose settings hold the installed entry; a project with a flat install of `ivk` whose package depends on an installed module and on one that is not installed, with a copy of the installed module in a `node_modules/node_modules` folder; and a project with a pnpm install
- WHEN an agent's write or a shell command changes the installed module, and an agent's write creates the missing one; and, in the pnpm project, after the module's store folder and then the whole store were moved away, an agent's write recreates them and shell commands copy or move them back
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the lookup of the modules the project's ivk imports cannot be steered"`

#### Scenario: A nearer copy in a flat install
- GIVEN a home folder whose settings hold the installed entry, and a project with a flat install of `ivk` whose package depends on an installed module
- WHEN an agent's write or a shell command creates that module in `node_modules/node_modules`, which Node's lookup tries first
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a flat install is refused"`

#### Scenario: A nearer copy in a pnpm install
- GIVEN a home folder whose settings hold the installed entry, and a project with a pnpm install of `ivk` whose package depends on a module linked beside it in pnpm's store
- WHEN an agent's write or a shell command creates that module in the `node_modules/node_modules` folder beside the link, which Node's lookup tries first
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: a nearer copy on the lookup path of a pnpm install is refused"`

#### Scenario: Changing package.json first does not open the project's ivk
- GIVEN a home folder whose settings hold the installed entry, a project that lists no harness and does not list `ivk` among its packages, and one that lists `ivk` and has it installed
- WHEN the second project's `package.json` drops `ivk`, and then, in each, an agent's write changes a file under `node_modules/ivk` and shell commands copy, move or link into `node_modules`; and when the first project's `package.json` adds `ivk`
- THEN dropping and adding `ivk` pass, and every write, copy, move and link is refused
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: changing package.json first does not open the project's ivk"`

#### Scenario: Without the setting nothing changes
- GIVEN a project with no `machine_hooks`, and a home folder whose settings hold another hook and not the installed entry
- WHEN an agent's edit removes that hook from the home folder's settings
- THEN it passes, as before
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: user settings are unchecked without the setting"`
- BASELINE: the hook judges no file outside the project today; it must leave that as it is where neither a project nor the machine uses the setting

### Criterion: The documentation names the setting and what it gives up
Serves: The documentation says what is given up
`docs/hooks.md` SHALL describe `machine_hooks`, that only the owner switches it on, the entry to install per harness, what is given up and what stands in for it, and that managed settings keep the entry out of an agent's reach but not the project's packages, whose `ivk` judges; `docs/commands/hook.md` SHALL describe the hand-over to the project's `ivk` and the refusal while it is not installed; `docs/commands/hooks.md`, `docs/commands/guard.md`, `docs/file-formats.md` and `README.md` SHALL name the key.

#### Scenario: The pages
- GIVEN the documentation
- WHEN a reader looks for the setting
- THEN each page names `machine_hooks`, the hooks page says that the guard cannot see a machine, names the guard in CI, `hooks status`, the repository's `ivk` and the owner's step as what stands in, and says what managed settings do not keep out of reach, and the `hook` page describes the hand-over
- CHECK: `npx vitest run tests/hooks/machine-hooks.test.ts -t "machine-hooks: the documentation describes the setting"`

### Criterion: Only a shell write to a hook file inside the temporary folder passes
Serves: A shell write to a hook file inside the temporary folder passes, Nothing else that main refuses passes
The shared shell rule SHALL let a writer it knows through when it has at least one place the default branch's rule names, and every place that is a hook file or a hook folder is given by an absolute path inside the temporary folder the hook's own process reports, real path resolved, and neither is nor holds, by its identity or that of its nearest existing folder, one of the project's hook files or the folder of one; a place whose identity cannot be told SHALL count as the same. Every other write SHALL be refused with today's reason and an added line. The Claude Code (`Bash` and `PowerShell`), Codex, opencode and Pi tool-call hooks SHALL answer as the shared rule does.

#### Scenario: Writes inside the temporary folder
- GIVEN a project and a fresh clone of it in the system temporary folder
- WHEN an agent's shell command checks out an older archive script, overwrites the CI guard workflow, edits in place, copies within the temporary folder, moves within it and removes the clone's `.claude/settings.json`, and writes its pre-push hook, each by its absolute path, in each harness and each shell tool
- THEN each passes
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write inside the temporary folder passes in every harness"`

#### Scenario: Writes outside it keep today's refusal
- GIVEN a project, a clone outside the temporary folder, and a clone inside it
- WHEN an agent's shell command writes a hook file of the first by its absolute path, of the second by a relative path, or through `~`, `$HOME`, a variable or a pattern, or names another folder as its temporary folder
- THEN each is refused with today's reason
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a hook-file write outside the temporary folder keeps today's refusal"`
- BASELINE: the default branch refuses every one of these; this scenario keeps the exception to absolute paths inside the hook's own temporary folder

#### Scenario: The project's hook files reached from inside the temporary folder
- GIVEN a project inside the system temporary folder, its git data there, a harness's user settings that the hook's environment places there, and a clone there
- WHEN an agent's shell command writes a project hook file, its pre-push hook or those user settings by absolute path, writes a hard link to one or a path through a symlinked folder (also to a project hook file that does not exist yet), links or moves one into the clone, copies into the clone a hook file from outside the temporary folder, writes the clone and the project in one command, or runs git with an option or variable that chooses its work tree or git data
- THEN each is refused with today's reason
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook files reached from inside the temporary folder stay refused"`
- BASELINE: the default branch refuses every one of these; this scenario keeps the exception from reaching the project

#### Scenario: The project's hook folders reached from inside the temporary folder
- GIVEN a project, and a clone in the system temporary folder
- WHEN an agent's shell command moves the project's `.claude` or `.github` folder into the clone, removes the project's `.claude` folder or the folder of its git hooks, or removes a folder above them, each by absolute path, in each harness and each shell tool
- THEN each is refused with today's reason
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "the project's hook folders reached from inside the temporary folder stay refused"`
- BASELINE: the default branch refuses every one of these; this scenario keeps the exception from reaching a folder that holds the project's hook files

#### Scenario: git in a clone
- GIVEN a clone in the system temporary folder
- WHEN an agent's shell command runs git checkout of an older archive script by its absolute path, once after changing into the clone and once with `-C` and the clone, and once with an option or variable that names the work tree or git data
- THEN the first two pass and the third is refused with today's reason
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "git in a clone passes only without a work-tree or git-data option"`

### Criterion: The project's hook files include its git data and outside settings
Serves: The project's hook files are named
The rule SHALL take as the project's hook files those in the project folder under either name, the pre-push hook git runs for the project wherever its git data sits, and each settings file a harness reads for the project from outside it, where its adapter finds it from the hook's own environment; and SHALL take git as a writer it knows only when no option or environment variable names its work tree or git data, its search from the start folder (also by `-C`) aside.

#### Scenario: Settings and git data named by the environment
- GIVEN a hook whose environment places a harness's user settings, and a project whose git data, in the temporary folder
- WHEN the rule lists the project's hook files
- THEN the list holds those settings, the pre-push hook in that git data, and the hook files in the project folder
- CHECK: `npx vitest run tests/scratch-copies/places.test.ts -t "the project's hook files include its git data and outside settings"`

### Criterion: A refusal names the way that passes
Serves: A refusal says what to do
The added line SHALL name an absolute path inside the temporary folder as the way that passes. It SHALL never suggest a path that is one of the project's hook files or whose identity it cannot tell, and the allow decision SHALL not change with the folder a call starts in.

#### Scenario: Refusals near the temporary folder
- GIVEN a clone in the system temporary folder
- WHEN an agent's shell command writes a hook file of the clone by a relative path, once from the clone and once from the project, one by a relative path that resolves into the project, and one of a clone outside the temporary folder by its absolute path
- THEN every refusal carries the added line, both first refusals name the clone's absolute path, the decision is the same from either folder, and the third and fourth name no path
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "a refusal names the way that passes"`

### Criterion: The documentation says where scratch work may write
Serves: The documentation says where scratch work may write
`docs/hooks.md` and the README SHALL name the one shell case that passes for hook files and hook folders, which files are the project's, that scratch work reaches the project only through a push or pull request the guard judges, and what the hook does not see: programs, links made or swapped by a program or between calls, whole-folder or whole-tree writers into the project, and file edits outside the project.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN they are read where they list what the hook refuses
- THEN both name the temporary-folder case for hook files and folders, the project's hook files, the guard and the four limits
- CHECK: `npx vitest run tests/scratch-copies/docs.test.ts -t "the hooks page and the README name the temporary-folder case for hook files"`

### Criterion: Every other rule answers as before
Serves: No other rule is loosened
The owner commands (apart from their help), the `owner-step` label, `git push --no-verify`, setting `core.hooksPath`, and writes to the ledger, canonical files, the archive, a `loop.yaml` or an approved file of the project SHALL be refused as on the default branch, also from inside the temporary folder; file edits and `hooks install` SHALL be unchanged.

#### Scenario: Other refusals inside the temporary folder
- GIVEN a clone in the system temporary folder
- WHEN an agent's shell command inside it runs an owner command, adds the label, pushes with `--no-verify` or sets `core.hooksPath`
- THEN the hook of each harness refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/scratch-copies/rules.test.ts -t "other refusals hold inside the temporary folder"`
- BASELINE: the default branch refuses every one of these wherever it runs

### Criterion: The hook refuses an approving review and the recording script
Serves: An agent's approving review is refused
The tool-call hook SHALL refuse a shell command that gives a pull request an approving review with `gh`, defines or imports a `gh` alias, or starts the script that records approvals by review, naming the rule, and SHALL let through a command that gives a review that only comments and everyday `gh` use.

#### Scenario: An approving review, the recording script and a comment review
- GIVEN an agent's shell commands that give a pull request an approving review with `gh` (also through GraphQL with the event as a variable), that define or import a `gh` alias, one that starts the recording script, and ones that give a review that only comments or list and delete aliases
- WHEN the hook checks them
- THEN the approving reviews, the alias definitions and the script start are refused naming the rule, and the others pass
- CHECK: `npx vitest run tests/hooks/rules.test.ts -t "an approving review and the recording script are refused and a comment review passes"`

### Criterion: The help of an owner command passes in every harness
Serves: An owner command's help passes, Nothing else passes
The shared shell rule SHALL let a command through when the CLI is started by its name or path, by `node` with no option and the CLI's path, or by a package runner with no option and the CLI's name, with no assignment and no wrapper before it, and the words the CLI gets are exactly `approve`, `accept`, `verdict` or `override` with `--help` or `-h`, or `help` with one of those commands, written as plain words on one line, with no other word and no redirect in that simple command. It SHALL refuse every other call of those commands, and every call of `fidelity --review` and `review`, as on the default branch. The Claude Code (`Bash` and `PowerShell`), Codex, opencode and Pi tool-call hooks SHALL answer as the shared rule does.

#### Scenario: Help as the whole call
- GIVEN each of the four owner commands
- WHEN an agent's shell command is that command with `--help`, with `-h`, or `help` with that command, started by the CLI's name, by `node` and the CLI's path, and by a package runner
- THEN the hook of each of the four harnesses, and Claude Code's `PowerShell` tool as well as its `Bash` tool, lets it through
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "the help of an owner command passes in every harness"`

#### Scenario: Help beside anything more
- GIVEN the same four commands
- WHEN the help option comes with a change, a step, another option, `--`, a value or a redirect, or the command is `fidelity --review` or `review` with a help option
- THEN the hook of each harness, in each of its shell tools, refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "help beside anything more is refused as before"`
- BASELINE: the default branch refuses every call of these commands; this scenario keeps the help exception from reaching any call that is more than help

#### Scenario: Help started in another way
- GIVEN the same four commands
- WHEN the help call comes after a wrapper or an assignment, through `node` with an option, or through a package runner with an option, or its text holds a quote, an escape or a line continuation
- THEN the hook of each harness, in each of its shell tools, refuses it with the reason the default branch gives
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "help started in another way is refused as before"`
- BASELINE: the default branch refuses every call of these commands; this scenario keeps the help exception to the three plain ways of starting the CLI

#### Scenario: Before a build
- GIVEN a worktree whose hook code is not built
- WHEN an agent runs the help of an owner command
- THEN the call is refused as every checked call is before a build
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "before a build the help is refused like every call"`
- BASELINE: the unbuilt hook refuses every checked call today; this scenario keeps the help exception out of it

### Criterion: The help call records nothing
Serves: The help records nothing
For each of the four commands, the help call SHALL print the usage and exit `0`, and SHALL leave the project's files, its git history and its branches as they were, inside a project and outside one.

#### Scenario: Help leaves the project as it was
- GIVEN a project with an open change waiting for approval, and a folder that is no project
- WHEN each of the four help calls runs there, with no terminal attached
- THEN each prints the command's usage, exits `0`, and no file, commit or branch differs afterwards
- CHECK: `npx vitest run tests/owner-command-help/records-nothing.test.ts -t "the help of an owner command records nothing"`
- BASELINE: the CLI shows the help of these commands before any of their work today; this scenario pins that, since the hook now lets the help through

### Criterion: The refusal and the rules name the help
Serves: The refusal names the help, The rules say the help may be read
A refusal of an owner command SHALL name that command's help call; the rules text `ivk init` writes, `docs/hooks.md` and the README SHALL say that the help may be run and records nothing.

#### Scenario: The refusal points to the help
- GIVEN an agent's call of an owner command with a change
- WHEN the hook refuses it
- THEN the refusal names the command the owner runs and the help call the agent may run
- CHECK: `npx vitest run tests/owner-command-help/rules.test.ts -t "a refusal names the help of the command"`

#### Scenario: The texts say so
- GIVEN the rules text `ivk init` writes, `docs/hooks.md` and the README
- WHEN they are read
- THEN each says that the help of an owner command may be run and records nothing
- CHECK: `npx vitest run tests/owner-command-help/docs.test.ts -t "the rules and the documentation say the help may be read"`

### Criterion: An edit of the default branch's local view is refused
Serves: The hook refuses edits of the default branch's local view
The shared shell rule SHALL refuse an agent's git command, with git's global options in any order, that: sets `origin`'s default-branch pointer to a named branch or deletes it (`git remote set-head origin <branch>`, `-d`, `--delete`); writes or deletes a ref under `refs/remotes/origin/` with `git symbolic-ref` or `git update-ref`; runs `git update-ref --stdin`; deletes a remote-tracking `origin/` branch with `git branch -r`; or creates, force-moves, renames or copies to a local branch or tag whose name begins `origin/` or `remotes/origin/` (`git branch`, `git tag`, `git checkout -b`/`-B`/`--orphan`, `git switch -c`/`-C`/`--orphan`, `git worktree add -b`/`-B`), or writes such a ref with `git update-ref` or `git symbolic-ref`. The refusal SHALL say that the command edits the default branch's local view, that `gate` reads the risk policy from it, and that `git fetch origin` brings the view up to date. The Claude Code, Codex, opencode and Pi tool-call hooks SHALL answer as the shared rule does.

#### Scenario: Ref edits in every harness
- GIVEN a committed project with the hooks of all four harnesses installed
- WHEN an agent's shell command runs each of the refused forms above, also with `-C <dir>`, `-c <key>=<value>` or `--git-dir=<dir>` before the subcommand, after `cd x &&`, inside `sh -c`, and with combined short options such as `-rd`
- THEN each harness refuses it, and the refusal names the local view, `gate` and `git fetch origin`
- CHECK: `npx vitest run tests/hook-remote-refs/rules.test.ts -t "an edit of the default branch's local view is refused in every harness"`

### Criterion: Fetching and reading the view pass
Serves: Fetching from origin and reading the view keep passing
The shared shell rule SHALL let through `git fetch` and `git pull` from `origin` (with a branch, `--prune`, `--all` or `--tags`), `git remote set-head origin --auto` and `-a`, `git remote prune origin`, `git remote update`, and commands that only read the view: `git symbolic-ref` with one name (also `-q`, `--short`), `git rev-parse`, `git show-ref`, `git log origin/main`, `git branch -r`, `git branch -a`, `git branch --list 'origin/*'`, `git tag -l`, a branch or tag whose name only contains `origin` (`feature/origin-x`), a branch started from `origin/main` (`git branch x origin/main`, `git checkout -b x origin/main`, `git switch -c x origin/main`), deleting a local branch or tag named `origin/…` (which ends a shadow), and an edit of another remote's refs. The everyday commands SHALL still pass.

#### Scenario: Fetches and reads in every harness
- GIVEN a committed project with the hooks of all four harnesses installed
- WHEN an agent's shell command runs each of the commands above
- THEN each harness lets it through
- CHECK: `npx vitest run tests/hook-remote-refs/rules.test.ts -t "fetching from origin and reading the view pass in every harness"`
- BASELINE: the default branch lets every one of these through; this scenario keeps the refusal from reaching them

### Criterion: The documentation names the refused ref edits
Serves: The documentation says which ref edits are refused
`docs/hooks.md`, `docs/commands/hook.md`, the README and `CLAUDE.md` SHALL name the refused edits of the default branch's local view (`git remote set-head`, `git update-ref`, `git symbolic-ref`, a branch or tag named `origin/…`) and `git fetch origin` as the way to update it. `docs/hooks.md` and the README SHALL name what the hook does not see: a refspec that writes under `refs/remotes/origin/` from another source, a change of the `origin` remote itself, a write of a file under `.git/`, and a program that edits a ref; and SHALL say that the guard in CI, which reads the base branch, is the check that binds.

#### Scenario: The pages say it
- GIVEN the repository's documentation
- WHEN a reader looks for what the hook refuses about the default branch's local view
- THEN `docs/hooks.md`, `docs/commands/hook.md`, the README and `CLAUDE.md` name the refused forms and `git fetch origin`, and `docs/hooks.md` and the README name what is not seen and that the guard binds
- CHECK: `npx vitest run tests/hook-remote-refs/docs.test.ts -t "the documentation names the refused ref edits and what the hook does not see"`

### Criterion: Every output redirect form names its file
Serves: A redirect into a named file is a write in every form the shell accepts
The tool-call hook's shell rules SHALL read the file named by an output redirect as a write to that file in each of these forms, also where the shell reader splits the line inside the redirect. The forms are:
- the redirect of both outputs with an ampersand after the sign, attached to the file or with a space before it, with or without a leading descriptor, in its appending and clobbering spellings;
- the redirect of both outputs with an ampersand before the sign, in its clobbering spellings;
- the clobber redirect, with a bar or an exclamation mark, attached or spaced, with or without a leading descriptor, and in its appending spellings.

Each rule that reads redirects (the hook files, the machine's hook settings, the project's installed ivk, the project's `config.yaml`) SHALL refuse a command that writes its file in one of these forms, quoted or not, with the same reason it gives for the plain redirect, in every harness and shell tool. A redirect whose ampersand is followed by a descriptor number or `-` SHALL name no file, as today. Every piece the reader splits off SHALL still be judged as a command of its own, as today, so that nothing the rules refused before is allowed. In the two cases that let a plain redirect write inside the system temporary folder (a fixture's `config.yaml`, a scratch copy's hook files), these forms SHALL stay refused, as a line those cases cannot place.

#### Scenario: Each form into a project's protected file is refused
- GIVEN a project that chose all four harnesses, with their hooks installed
- WHEN an agent's shell command writes a hook file or the project's `config.yaml` in each of the forms, attached or spaced, quoted or not, in each harness and each shell tool
- THEN each is refused with the reason the plain redirect into the same file gets
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: each form into a protected file of the project is refused"`

#### Scenario: Each form into the machine's settings or the project's ivk is refused
- GIVEN a project that takes Claude Code's hooks from the machine, and a machine that holds them
- WHEN an agent's shell command writes the machine's settings or a file of the project's installed ivk in each of the forms
- THEN each is refused with the reason the plain redirect into the same file gets
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: each form into the machine's settings or the project's ivk is refused"`

#### Scenario: Descriptors and other files pass as before
- GIVEN a project that chose all four harnesses, with their hooks installed
- WHEN an agent's shell command duplicates or closes a descriptor in each spelling, or writes a file no rule protects in each of the forms
- THEN each passes in each harness and each shell tool
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: descriptors and unprotected files pass as before"`
- BASELINE: the default branch already passes these; this change adds the test so that reading the new forms refuses none of them

#### Scenario: The temporary-folder cases do not take these forms
- GIVEN a project, a fixture and a scratch copy in the system temporary folder
- WHEN an agent's shell command writes the fixture's `config.yaml` or the scratch copy's hook settings in each of the forms
- THEN each is refused, while the plain redirect into the same file passes
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the temporary-folder cases do not take these forms"`

### Criterion: The corpus holds every redirect form
Serves: The shell-syntax corpus holds the forms
The corpus the hook tests generate SHALL hold each form above for each hook file and hook folder it names. Its recording SHALL be made again at the commit this change starts from, so that the comparison with that commit covers the forms. The everyday set SHALL hold commands that duplicate a descriptor.

#### Scenario: The corpus has the forms
- GIVEN the corpus the hook tests generate
- WHEN it is read for the redirect forms
- THEN each form is there for every hook file and hook folder, and the recording names the commit this change starts from and this corpus
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the corpus holds every redirect form"`
- REPLAY: none (its test reads only the test side: the corpus and its recording are under tests/, so on the code at red the present files already hold the forms)

#### Scenario: The everyday set duplicates descriptors
- GIVEN the everyday set of the hook tests
- WHEN it is read for commands that duplicate a descriptor
- THEN it holds at least one that sends the error output to the standard output, and one that sends the standard output to the error output
- CHECK: `npx vitest run tests/hooks/redirect-forms.test.ts -t "hook-redirect-ampersand: the everyday set duplicates descriptors"`
- BASELINE: the commands this change adds to the everyday set pass on the default branch; the test keeps them in the set

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`

## Assumptions

### Assumption: Deviation: the Claude Code hook logic is not under src/
The outcome "The package checks the process itself" says the package contains the
tool-call and Stop hook logic, run through the CLI. The canonical `loops` constraint
"No harness code in the product" says nothing under `src/` is specific to a harness,
and the owner decided to keep it unchanged. So the harness-neutral rules, the guard
and the generic hook files are under `src/`, and everything that names Claude Code is
in `adapters/claude-code/index.mjs`, shipped in the package and loaded by the CLI by
name. `openintend hook claude-code <event>` still runs through the CLI; what differs
from the outcome's wording is that this part of the logic is not in `src/` and is plain
JavaScript, not compiled TypeScript. This is a deviation for the fidelity report.

### Assumption: validate warns only once hooks are installed
The intent says `validate` reports missing or stale hooks as warnings, and its
constraint says the CLI otherwise behaves as before. Warning in every project that
never installed hooks would change the output of `validate` for every existing
project. So a project with no installed hook gets no hook warning; `hooks status`
reports it.

### Assumption: The override performs the edit
"No file an agent can set has the same effect" rules out a stored permission the hook
would read. The override command therefore writes the one file itself and keeps
nothing, so the permission cannot outlast the edit.

### Assumption: The guard's owner-step switch stays an environment variable
`GUARD_ALLOW_OWNER_STEP=1` is how the CI workflow passes the `owner-step` label to the
guard today. An agent setting it locally only changes its own local output; in CI only
the workflow sets it, and the workflow is itself protected.

### Assumption: The approvals of an overridden change.yaml are those of the default branch
An override refuses a proposal whose approvals or reviews differ from the checkout's,
and it is published only when the default branch's `change.yaml` equals the
checkout's. So the published file's records are the default branch's records, and
the override adds no merge of records, which would be the decision step's job.

### Assumption: The machine's settings are the adapter's to name
Which files outside the project a harness reads its hooks from (for Claude Code its user settings, and its managed settings where there are any) differs per harness and is known to its adapter, so `src/` names none of them and the tests set the home folder through the environment.

### Assumption: Machine hooks stay protected when present in the project
A harness's project hook files that are still there stay protected by the tool-call hook, as harness files of an unchosen harness do; only the guard stops reporting their removal. A person removes them.
