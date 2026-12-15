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

### Criterion: Every shell tool is matched and checked
Serves: Every Claude Code tool that runs a shell command is checked
The installed Claude Code hook entry SHALL name every built-in Claude Code tool that runs a shell command, the adapter SHALL judge each by the shell rules, and `ivk hooks status` SHALL report an entry without one of them as out of date.

#### Scenario: A background shell tool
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
The shell rules SHALL refuse a command that removes, moves or overwrites a hook file however its words spell the path, SHALL refuse where a word could match a hook file or the hook cannot tell, and SHALL allow commands that touch no hook file as before.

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

### Criterion: Settings Claude Code would not load read as off
Serves: Claude Code settings it would skip read as turned off
`ivk hooks status`, the tool-call hook and `ivk guard` SHALL count the installed Claude Code hooks as turned off when the project settings hold a value that makes Claude Code skip the file or its hooks, a hooks setting Claude Code would not run, or a setting that turns hooks off or keeps only managed hooks, and where they cannot tell.

#### Scenario: Settings that keep our entries but would be skipped
- GIVEN project settings that keep the installed entries unchanged and add one such value
- WHEN `ivk hooks status` runs, the hook is asked about the edit that writes them, and the guard compares a branch that adds them
- THEN status reports the hooks as turned off, the hook exits `2`, and the guard reports a finding
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: skipped settings"`

### Criterion: A second tool-call hook is refused
Serves: A second tool-call hook cannot change a call after ours
The Claude Code hook SHALL exit `2` for an edit or a shell command that adds a tool-call hook entry to the project settings beside the installed one, and SHALL allow other edits of those settings as before.

#### Scenario: Adding a sibling hook
- GIVEN the installed hooks
- WHEN the hook is asked about an edit that adds another tool-call hook entry to the project settings
- THEN it exits `2`, and an edit that adds a permission exits `0`
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: sibling hook"`

### Criterion: The unbuilt wrapper reads paths as the hook does
Serves: Before a build, the same paths are protected
`scripts/claude-hook.mjs`, with no built code beside it, SHALL exit `2` for an edit of a protected path in every spelling of the criterion "An edit path is read as Claude Code reads it" that it can resolve without the built code.

#### Scenario: Spellings before a build
- GIVEN a copy of the hook script with no `dist/` beside it
- WHEN it is asked about edits of the ledger in spellings with surrounding white space and in another letter case
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: unbuilt spellings"`

### Criterion: The documentation names what is left
Serves: The limits say what is left
`docs/hooks.md` SHALL list under its limits settings outside the project that an agent's edit can reach where its harness lets it, a second hook added in a pull request, and the Windows path forms no test shows, and SHALL list the tools the Claude Code hook checks.

#### Scenario: The limits are listed
- GIVEN `docs/hooks.md`
- WHEN it is read
- THEN its limits name each of the three, and its Claude Code section names every tool the installed matcher names
- CHECK: `npx vitest run tests/hooks/claude-hook-hardening.test.ts -t "claude-hook-hardening: documented limits"`
