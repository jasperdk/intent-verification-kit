# Spec delta: process-hooks

## ADDED Criteria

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

### Criterion: Hook files are found in any spelling of a shell word
Serves: A hook file is named in any spelling
The shell rules SHALL refuse a command that removes, moves or overwrites a hook file however its words spell the path, SHALL refuse where a word could match a hook file as a pattern, SHALL count a bare hook file name as naming the hook file where the command may work in another folder, and SHALL allow commands that touch no hook file as before.

#### Scenario: Other spellings of a hook file
- GIVEN the installed hooks
- WHEN the rules judge commands that remove, move or overwrite each hook file through spellings other than the plain path
- THEN each is refused with the rule for hook files
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: shell spellings"`

#### Scenario: Ordinary commands still pass
- GIVEN the installed hooks
- WHEN the rules judge commands that write, move or remove files that are not hook files
- THEN each is allowed
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: ordinary commands"`
- BASELINE: these commands pass today; this change must keep them passing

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
`scripts/claude-hook.mjs`, with no built code beside it, SHALL exit `2` for an edit of every path it protects (the project folder and the hook files) in every spelling of the criterion "An edit path is read as Claude Code reads it" and in another letter case on any file system. It SHALL judge every tool the installed matcher names that runs a shell command as it judges `Bash`, and SHALL exit `2` for a shell command that names a hook file in a spelling the criterion "Hook files are found in any spelling of a shell word" refuses.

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
