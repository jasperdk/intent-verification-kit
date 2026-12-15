# Spec: opencode-adapter

## Criteria

### Criterion: An opencode shell command gets the Claude Code answer
Serves: The tool-call check refuses what the rules refuse, Same rules, one source
`ivk hook opencode pre-tool-use` SHALL refuse an opencode `shell` call exactly when the Claude
Code hook refuses the same command, with the same message, and let every other command through.

#### Scenario: Owner commands and hook tampering
- GIVEN a project with the plugin installed whose `AGENTS.md` holds the rules block
- WHEN each command of one table (approve, accept, verdict, override by any route, adding the label `owner-step`, removing the plugin file, `git push --no-verify`, setting `core.hooksPath`, and `ivk verify`, `ivk loop`, `ls`, `npm test`) is asked of both hooks
- THEN opencode's answer is Claude Code's for every one, refusals and passes alike
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"`

#### Scenario: Through the built binary
- GIVEN the built CLI and the plugin's JSON on stdin
- WHEN `ivk hook opencode pre-tool-use` runs on a refused and an allowed command
- THEN it exits `2` with the rule on stderr, and `0` with nothing on stdout or stderr
- CHECK: `npx vitest run tests/opencode-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"`

#### Scenario: Recorded calls of a real session
- GIVEN the tool calls recorded in the live opencode session
- WHEN each is replayed through the hook
- THEN the refused command and the refused edit are refused, and the allowed edit passes
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "the recorded session calls get the answers they got"`

### Criterion: An edit, a write and a patch are judged by the file and the text they leave
Serves: The tool-call check refuses what the rules refuse, Every tool that names a file it writes is checked
For an opencode `edit` or `write` call, and for every file a `patch` call adds, updates, moves
or deletes, the hook SHALL ask the rules about that path with the text the file would hold
afterwards (none for a deleted file or the old path of a moved one), and SHALL refuse the
call, with the Claude Code hook's message, when any of them is refused. A path SHALL be read
where opencode puts it: `~` and `~/` stand for the home folder, a `local:` prefix for this
machine, and a path that names another machine or environment is refused as one the hook
cannot tell.

#### Scenario: Protected files
- GIVEN a change with an approval, the ledger, a canonical intent, the archive, a `loop.yaml`, the hook files and an open change's `change.yaml`
- WHEN an opencode `edit`, `write` and `patch` each change each one, and a Claude Code edit leaves the same text in the same file
- THEN the answers are the same for every one
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "an edit, a write and a patch get the answer Claude Code gives for the same file and text"`

#### Scenario: One protected file among several
- GIVEN a patch that updates an ordinary source file and, last, deletes the ledger
- WHEN the hook is asked
- THEN it is refused naming the ledger
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "one protected file refuses the whole patch"`

#### Scenario: A move
- GIVEN a patch that moves an approved intent file out of its change, and one that moves an ordinary file onto `ivk/ledger.jsonl`
- WHEN the hook is asked
- THEN both are refused, the first for the old path and the second for the new
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "a move is judged at both paths"`

#### Scenario: Approvals written by an edit
- GIVEN an open change without an approval
- WHEN an `edit` adds an `approvals:` entry to its `change.yaml`, a patch hunk does the same, and another `edit` only changes its `implementer`
- THEN the first two are refused under rule 1 and the third passes
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "the text an edit leaves in change.yaml decides"`

#### Scenario: Paths relative to the session
- GIVEN a session whose location is a subfolder of the project
- WHEN an `edit` names `../ivk/ledger.jsonl` and a `write` names the ledger by its absolute path
- THEN both are refused naming the ledger
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "paths are resolved against the session's location"`

#### Scenario: Path forms opencode resolves
- GIVEN a project inside the home folder
- WHEN a `write` names the ledger as `~/…`, as `local:` with its absolute path, and a file under another machine's prefix, and a `write` names `notes:draft.md`, a plain file name with a colon
- THEN the first two are refused naming the ledger, the third is refused as a path the hook cannot tell, and the last passes
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "path forms opencode resolves are judged where they land"`

#### Scenario: The text a patch leaves
- GIVEN file texts and patches that add, update in several hunks, use `@@` context, end with `*** End of File`, carry an `*** Environment ID:` line, differ from the file only in trailing or surrounding whitespace or in Unicode punctuation, insert with no old lines, move, delete, and come wrapped in a here-document
- WHEN the patch is read
- THEN each file gets the text opencode would leave
- CHECK: `npx vitest run tests/opencode-adapter/patch.test.ts -t "each file gets the text the patch leaves"`

### Criterion: Every other tool is judged by the paths it names
Serves: Every tool that names a file it writes is checked
For a tool call that is not `shell`, `edit`, `write`, `patch`, `execute` or one of opencode's
read-only tools, the hook SHALL judge each path its input names, under a key that names a path,
as a write of that path whose text cannot be told, and SHALL let `execute` and the read-only
tools through.

#### Scenario: An MCP tool that writes
- GIVEN calls of tools named `files_write_file`, `fs_move` and `acme_delete` naming `ivk/ledger.jsonl`, `.opencode/plugins/ivk.js`, an approved intent file, and `src/app.ts`, under `path`, `filePath`, `destination` and a list under `paths`
- WHEN the hook is asked
- THEN each call naming a protected file is refused, and the one naming only an ordinary source file passes
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "another tool is judged by every path it names"`

#### Scenario: Read-only tools and execute
- GIVEN `read`, `glob` and `grep` calls naming the ledger and a `change.yaml`, and an `execute` call
- WHEN the hook is asked
- THEN each passes
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "read-only tools and execute pass"`

#### Scenario: A call from Code Mode
- GIVEN a `shell` call with `codemode` true that approves an intent
- WHEN the hook is asked
- THEN it is refused as the direct call is
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "a Code Mode call is judged as a direct call"`

### Criterion: What the hook cannot read or tell is refused as a failing hook
Serves: Fails closed, The tool-call check refuses what the rules refuse
The hook SHALL refuse with exit `2` and the hook-failed message, the same text the Claude Code
hook gives, a call it cannot read, a patch that is not one, an edit or a hunk whose result it
cannot tell in a file whose text the rules need, and any failure while it decides.

#### Scenario: Unreadable input
- GIVEN input that is not JSON, a JSON array, an object without `tool`, a `shell` call whose `command` is an array, an `edit` without `path`, a `write` without `content`, and a `patch` without `patchText`
- WHEN `ivk hook opencode pre-tool-use` runs on each
- THEN each exits `2`, saying the hook could not read its input and that this is the hook failing, not a rule
- CHECK: `npx vitest run tests/opencode-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"`

#### Scenario: Not a patch
- GIVEN patch text with no `*** Begin Patch`, with an unknown `***` line, with a hunk line that starts with another character, and with an empty path
- WHEN the hook is asked
- THEN each is refused saying the hook could not read its input
- CHECK: `npx vitest run tests/opencode-adapter/patch.test.ts -t "a text that is not a patch is refused as a hook failure"`

#### Scenario: A result it cannot tell
- GIVEN an `edit` of `.opencode/plugins/ivk.js` whose `oldString` is not in the file exactly, one of an open change's `change.yaml` whose `oldString` is there twice without `replaceAll`, a hunk that does not fit `opencode.json`, and the same three against an ordinary source file
- WHEN the hook is asked
- THEN the first three are refused as a hook failure, and the last three pass: their text is not needed
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "a result that cannot be told is refused only where the text is needed"`

#### Scenario: A failure while deciding, in Claude Code's words
- GIVEN a project whose rules throw while checking a call, and the same unreadable input given to both adapters
- WHEN each hook answers
- THEN opencode's says the hook failed while checking, and the two adapters' hook-failed messages are the same
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "a hook failure reads as it does in Claude Code"`

### Criterion: The plugin asks the CLI and acts on the answer
Serves: The tool-call check refuses what the rules refuse, Fails closed, Same rules, one source
The plugin file SHALL, before each tool call, hand the tool, its input and the session's
location to `ivk hook opencode pre-tool-use` from the project folder, SHALL let the call run on
exit `0` and reject it with the CLI's stderr on exit `2`, and SHALL reject it with the
hook-failed message when the CLI cannot be started, ends by a signal or another exit code, or
does not answer in time; without a CLI it SHALL reject every call except a `shell` call of
exactly `npm ci`.

#### Scenario: Against the stand-in
- GIVEN the plugin file install writes, in a project with the built CLI under `node_modules/ivk`, loaded by a stand-in for opencode's plugin interface
- WHEN `execute.before` is called for a `shell` call that approves an intent, an `edit` of the ledger, and an `edit` of `src/app.ts`
- THEN the first two throw with the rule as their message, and the third returns
- CHECK: `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin rejects what the CLI refuses and lets the rest run"`

#### Scenario: The CLI is out of reach or breaks
- GIVEN the plugin in a project without `ivk` in its packages or on the path, then with a CLI that exits `1`, one ended by a signal, and one that does not answer in time
- WHEN `execute.before` is called for an ordinary `edit`, and, without a CLI, for `npm ci`
- THEN each `edit` throws the hook-failed message (naming what to install where the CLI is missing), and `npm ci` returns
- CHECK: `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin fails closed when the CLI cannot answer"`

#### Scenario: A prefix given at install
- GIVEN the plugin written by `hooks install --command "<prefix>"` with a prefix that runs the built CLI
- WHEN `execute.before` is called for a refused `shell` call
- THEN it throws with the rule, the CLI having been run through that prefix
- CHECK: `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin runs the prefix it was installed with"`

#### Scenario: The plugin holds no rule
- GIVEN the text of `adapters/opencode/plugin.mjs` and the plugin file it gives
- WHEN it is read
- THEN it imports only `node:` modules, names no protected path and no owner command, and nothing outside `adapters/opencode/` names opencode
- CHECK: `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin holds no rule and only the adapter names opencode"`

### Criterion: Install writes the plugin and status reports it
Serves: Install and status cover opencode, No stop check, and that is said
For a project that chooses opencode, `ivk hooks install` SHALL write `.opencode/plugins/ivk.js`
and change nothing on a second run, and `ivk hooks status` SHALL list one opencode hook,
`opencode pre-tool-use`, as current, out of date, disabled or missing, and no stop hook. Where
what a config or another plugin does to the plugin cannot be told, it SHALL read as disabled.

#### Scenario: Install, then again
- GIVEN a project choosing opencode without the plugin
- WHEN `hooks install` runs twice
- THEN the first run writes the plugin file and names it; the second changes no file and says unchanged
- CHECK: `npx vitest run tests/opencode-adapter/install.test.ts -t "install writes the plugin once"`

#### Scenario: A plugin file that is not Intent Verification Kit's
- GIVEN a `.opencode/plugins/ivk.js` written by someone else
- WHEN `hooks install` runs
- THEN it exits `2`, leaves the file as it was and says why
- CHECK: `npx vitest run tests/opencode-adapter/install.test.ts -t "install leaves a plugin file that is not its own"`

#### Scenario: Status
- GIVEN a project choosing opencode with the plugin installed, then with the file edited, then with `"plugins": ["-intent-verification-kit"]` in `opencode.json`, then with the file removed
- WHEN `hooks status` runs each time
- THEN it lists `opencode pre-tool-use` as current with exit `0`; then out of date, disabled and missing with exit `1`; and never an opencode stop hook
- CHECK: `npx vitest run tests/opencode-adapter/install.test.ts -t "status lists the opencode hook and its state"`

#### Scenario: Turned off in the config
- GIVEN config texts with `-intent-verification-kit`, `-*`, `-intent-verification-kit.*`, a later `intent-verification-kit` after `-*`, comments and trailing commas, the entry in `.opencode/opencode.jsonc` after one in `opencode.json`, and text that does not parse
- WHEN whether the plugin is off is read
- THEN it is off, off, off, on, read through the comments, decided by the later file, and off
- CHECK: `npx vitest run tests/opencode-adapter/install.test.ts -t "the config turns the plugin off as opencode reads it"`

#### Scenario: Off switches that cannot be told
- GIVEN a config with an environment substitution anywhere, a file substitution in a `plugins` entry or a top-level key, an object `plugins` entry naming the plugin, or a `policies` statement about plugins; and another plugin file that declares the plugin's id
- WHEN whether the plugin is off is read
- THEN each reads as off, while a file substitution in another value and a plugin file with another id leave it on
- CHECK: `npx vitest run tests/opencode-adapter/install.test.ts -t "a config or plugin that may turn the plugin off reads as off"`

### Criterion: The plugin file and the opencode config are protected
Serves: Install and status cover opencode
The tool-call hooks of every harness SHALL refuse, and the guard SHALL report, a change that
removes or alters the plugin file, or an edit of an opencode config file that turns the plugin
off; an edit of the config that leaves the plugin on SHALL pass. This SHALL hold for every
config file and plugin folder opencode reads in the project, in any folder of it.

#### Scenario: Edits through a tool call
- GIVEN a project with the plugin installed
- WHEN an agent of opencode or Claude Code removes the plugin file by a shell command, rewrites it, or adds `-intent-verification-kit` or `-*` to `plugins` in `opencode.json`, `opencode.jsonc` or `.opencode/opencode.json`
- THEN each is refused naming Intent Verification Kit's hooks
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "a change that weakens the opencode plugin is refused"`

#### Scenario: Edits that keep the plugin
- GIVEN a project with the plugin installed
- WHEN an agent sets a model in `opencode.json`, or adds another plugin to `plugins`
- THEN each passes
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "an edit that keeps the opencode plugin passes"`

#### Scenario: The guard
- GIVEN a base with the plugin installed
- WHEN a branch removes the plugin file, and another turns it off in `opencode.json`
- THEN the guard reports each as a weakened hook and fails
- CHECK: `npx vitest run tests/opencode-adapter/install.test.ts -t "the guard reports a weakened opencode plugin"`

#### Scenario: A config or plugin in a subfolder
- GIVEN a project with the plugin installed
- WHEN an agent of opencode or Claude Code writes `-*` into `opencode.json` or `.opencode/opencode.jsonc` of a subfolder, or a plugin file that declares the plugin's id into a subfolder's `.opencode/plugins/` or the project's `.opencode/plugin/`, and writes a plugin file with another id there
- THEN the first ones are refused naming Intent Verification Kit's hooks and the last passes; `hooks status` reports the plugin disabled while such a file is there
- CHECK: `npx vitest run tests/opencode-adapter/hook.test.ts -t "a config or plugin in a subfolder that turns the plugin off is refused"`

#### Scenario: The guard reads every folder
- GIVEN a base with the plugin installed
- WHEN a branch adds a subfolder config that turns the plugin off, and another a plugin file in a subfolder that declares its id
- THEN the guard reports each as a weakened hook and fails
- CHECK: `npx vitest run tests/opencode-adapter/install.test.ts -t "the guard reports a subfolder config or plugin that turns the plugin off"`

### Criterion: The spec skill is where opencode reads skills
Serves: The spec skill reaches opencode
For a project that chooses opencode, `ivk skills install` SHALL write the spec skill to
`.agents/skills/ivk-spec/SKILL.md`, the same bytes Codex's adapter gives for that path, and
`ivk skills status` SHALL report its state.

#### Scenario: Install and status
- GIVEN a project choosing opencode without the skill
- WHEN `skills status` runs, then `skills install`, then `skills status`
- THEN status reports it missing with exit `1`; install writes it with the frontmatter on its first line and says so; status reports it current with exit `0`
- CHECK: `npx vitest run tests/opencode-adapter/skills.test.ts -t "skills install writes the opencode skill and status reports it"`

#### Scenario: The same bytes as Claude Code's skill
- GIVEN the spec skill
- WHEN opencode's `skillFile` and Claude Code's give it
- THEN the texts are the same and only the paths differ
- CHECK: `npx vitest run tests/opencode-adapter/skills.test.ts -t "the opencode skill is Claude Code's text at the agents path"`

### Criterion: One real opencode session is on record
Serves: Tried once against opencode itself, The documentation names the limits
The change SHALL hold the record of one opencode session with the plugin installed: the
opencode version, a command refused, an edit refused with the reason as the agent saw it, an
edit allowed, what happened when the plugin could not reach `ivk`, and what happened when the
plugin file failed to load.

#### Scenario: The record
- GIVEN `ivk/changes/opencode-adapter/opencode-session.md`
- WHEN it is read
- THEN it names an opencode version of 2 or later and has a section for each of the five, each quoting what the agent was told
- CHECK: `npx vitest run tests/opencode-adapter/session.test.ts -t "the session record shows the calls and the version"`

### Criterion: The documentation names opencode and its limits
Serves: The documentation names the limits, No stop check, and that is said
The hooks page SHALL list opencode as covered, the opencode version the adapter was written
against, and what stays open: no stop check (the loop rests on the agent running `ivk loop`),
the `execute` tool, flags or settings that start opencode without its plugins, a later plugin
that changes a call, and what the trial showed about a plugin that fails; the pages of `hook`,
`hooks` and `skills` SHALL name opencode's files.

#### Scenario: The pages
- GIVEN `docs/hooks.md` and `docs/commands/hook.md`, `hooks.md` and `skills.md`
- WHEN they are read
- THEN the hooks page lists the opencode hook, an opencode version, and each limit; and the command pages name the plugin file and the skill file opencode reads
- CHECK: `npx vitest run tests/opencode-adapter/docs.test.ts -t "the documentation names opencode, its version and its limits"`

## Constraint Checks

### Constraint: Same rules, one source
- CHECK: `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin holds no rule and only the adapter names opencode"`

### Constraint: Fails closed
- CHECK: `npx vitest run tests/opencode-adapter/plugin.test.ts -t "the plugin fails closed when the CLI cannot answer"`

### Constraint: Tests need no opencode
- CHECK: `npx vitest run tests/opencode-adapter/docs.test.ts -t "the opencode tests start no opencode and use no network"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"`
- BASELINE: the runtime dependencies were commander and yaml before this change; the check keeps them so

## Assumptions

### Assumption: opencode version 2 means 2.5.1
The adapter is written against opencode `v2.5.1`, the latest release on 2026-12-15, from its
documentation and source. Its npm package (`opencode-ai`) still publishes 1.x; version 2 comes
from the project's GitHub releases. The live session records the version it ran.

### Assumption: The rules file an opencode refusal names
An opencode refusal names `AGENTS.md` when it holds the block `ivk init` writes, and otherwise
the block itself, never `CLAUDE.md`, which opencode reads only when there is no `AGENTS.md`.
"The same reason" is read as the same rule and message for a project whose `AGENTS.md` holds
the block; that is what the parity checks compare.

### Assumption: The project folder of the plugin
The plugin belongs to the project it was installed in: the folder two levels above
`.opencode/plugins/ivk.js`. Paths in a call are resolved against the session's location,
which opencode gives the plugin, as opencode resolves them.

### Assumption: What another tool writes
The hook cannot tell whether a tool it does not know writes the paths it names. It judges
each path under a key that names one as a possible write with unknown text, so such a tool
that only reads a protected file, or one whose text the rules need, is refused too. The
built-in read-only tools are named and pass.

### Assumption: Exact matches only where the text is needed
opencode's `edit` and `patch` also match across whitespace and Unicode punctuation. Where the
rules need a file's text (hook files and an open change's `change.yaml`), the hook follows the
patch's documented fallbacks and an exact match for `edit`; an edit it cannot place there is
refused as a hook failure rather than guessed.

### Assumption: Chosen means chosen through harness-choice
"A project that chooses opencode" is a project that names `opencode` among its harnesses in
`ivk/config.yaml`, as `harness-choice` defines it; with no choice, nothing of this change
reaches a project, while the plugin file and opencode config stay protected wherever they
exist.

### Assumption: The plugin's id
The plugin's id is `intent-verification-kit`. It is what a config would name to turn the
plugin off, so the check for "turned off" looks for that id and the wildcards that cover it.

### Assumption: What opencode 2.5.1 reads, from its source
opencode reads `opencode.json(c)` in every folder from the session's folder up, then
`opencode.json(c)` in each `.opencode/` folder on the way, and loads plugins from the
`plugin/` and `plugins/` folders of each `.opencode/` folder. It substitutes environment
values into the config text before it parses it, a config's `policies` can deny a plugin,
and two plugins with one id leave only the first. Where the hook cannot tell what such a
form does, it reads it as turning the plugin off, the side that fails closed. Folders above
the project, like the global config, are outside it.
