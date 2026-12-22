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
