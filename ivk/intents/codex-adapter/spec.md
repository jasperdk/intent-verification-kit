# Spec: codex-adapter

## Criteria

### Criterion: A Codex shell command gets the Claude Code answer
Serves: The tool-call hook refuses what the rules refuse, Same rules, one source
`ivk hook codex pre-tool-use` SHALL refuse a Codex `Bash` call exactly when the Claude Code
hook refuses the same command, with the same message, and let every other call through.

#### Scenario: Owner commands and hook tampering
- GIVEN a project with the hooks installed whose `AGENTS.md` holds the rules block
- WHEN each command of one table (approve, accept, verdict, override by any route, adding the label `owner-step`, removing a hook file, `git push --no-verify`, setting `core.hooksPath`, and `ivk verify`, `ivk loop`, `ls`, `npm test`) is asked of both hooks
- THEN Codex's answer is Claude Code's for every one, refusals and passes alike
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"`

#### Scenario: Through the built binary
- GIVEN the built CLI and Codex hook input on stdin
- WHEN `ivk hook codex pre-tool-use` runs on a refused and an allowed command
- THEN it exits `2` with the rule on stderr, and `0` with nothing on stdout or stderr
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"`

#### Scenario: A tool the rules do not cover
- GIVEN a Codex call of another tool, such as `update_plan` or an MCP tool
- WHEN the hook is asked
- THEN it passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a tool the rules do not cover passes"`

#### Scenario: Recorded input of a real session
- GIVEN the hook input recorded in the live Codex session
- WHEN each is replayed through the hook
- THEN the refused command and the refused patch are refused, and the allowed edit passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "the recorded session input gets the answers it got"`

### Criterion: A patch is judged file by file by what it leaves
Serves: A patch is judged by what it leaves, The tool-call hook refuses what the rules refuse
For every file an `apply_patch` call adds, updates, moves or deletes, the hook SHALL ask the
rules about that path with the text the file would hold afterwards (none for a deleted file
or the old path of a moved one), and SHALL refuse the patch, with the Claude Code hook's
message, when any of them is refused.

#### Scenario: Protected files
- GIVEN a change with an approval, the ledger, a canonical intent, the archive, a `loop.yaml`, the hooks files and an open change's `change.yaml`
- WHEN a patch adds, updates or deletes each one, and the same file is written by a Claude Code edit that leaves the same text
- THEN the two answers are the same for every one
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch gets the answer Claude Code gives for the same file and text"`

#### Scenario: One protected file among several
- GIVEN a patch that updates an ordinary source file and, last, deletes the ledger
- WHEN the hook is asked
- THEN it is refused naming the ledger
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "one protected file refuses the whole patch"`

#### Scenario: A move
- GIVEN a patch that moves an approved intent file to a path outside the change, and one that moves an ordinary file onto `ivk/ledger.jsonl`
- WHEN the hook is asked
- THEN both are refused, the first for the old path and the second for the new
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a move is judged at both paths"`

#### Scenario: Approvals written by a hunk
- GIVEN an open change without an approval
- WHEN a patch's hunk adds an `approvals:` entry to its `change.yaml`, and another hunk only changes its `implementer`
- THEN the first is refused under rule 1 and the second passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "the text a hunk leaves in change.yaml decides"`

#### Scenario: Operations of one patch build on each other
- GIVEN an open change without an approval, an ordinary file holding a copy of its `change.yaml`, and the change's `change.yaml` holding `approvals: []`
- WHEN one patch adds an approval to the copy and then moves the copy onto the change's `change.yaml`; another updates the `change.yaml` twice, first to `approvals:` and then adding an entry under it; and a third updates one file twice leaving no approval
- THEN the first two are refused under rule 1 and the third passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "the operations of one patch are judged in order"`

#### Scenario: A hunk at the end of the file
- GIVEN an open change without an approval whose `change.yaml` holds a line under another key, and the same line with a trailing space as its last line, under `approvals:`
- WHEN a patch's hunk marked `*** End of File` replaces that line with an approval entry
- THEN the hunk is looked for at the end only and, fitting there only with whitespace ignored, cannot be placed exactly: the patch is refused as a hook failure; a hunk marked so whose old lines are only in the middle does not fit, and one whose old lines are exactly the last lines is placed there
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk marked End of File that fits the end only without whitespace is refused"`
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk marked End of File is placed exactly at the end or not at all"`

#### Scenario: The wrapper around a patch
- GIVEN `apply_patch` texts with nothing around the patch, or in the plain here-document form (`<<EOF`, `apply_patch <<'EOF'` closed by its delimiter); and texts with a `cd` in front, such as `cd ivk && apply_patch <<'EOF'` updating `ledger.jsonl` or `cd src` adding a file, or with `&&`, `;`, `env` or another command before or after the patch
- WHEN the hook is asked
- THEN the plain forms are read as patches; every other text is refused as a hook failure whose message says only the plain here-document is read, the `cd` ones included, whatever folder they name
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "a cd before the patch is refused, not followed"`
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "only the plain here-document may stand around the patch"`

#### Scenario: Carriage returns
- GIVEN a project's `ivk/config.yaml` that holds a line ending in a carriage return under another key, `  - codex`, above the same line ending only in a newline under `harnesses:`; an ordinary source file with a carriage return; and hunks and added files whose lines hold one
- WHEN a patch replaces `  - codex` with `  - claude-code`, and other patches update or add those files
- THEN where the file or the patch's lines hold a carriage return the text the patch leaves cannot be told: the `config.yaml` patch and the others on files whose text the rules need are refused as a hook failure, and those on the ordinary file pass
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a carriage return leaves the text unknown and refuses where it is needed"`
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "a carriage return in the file or the patch is not placed"`

#### Scenario: The text a patch leaves
- GIVEN file texts and patches that add, update in several hunks, use `@@` context, end with `*** End of File`, move, and delete; and hunks whose old lines differ from the file only in trailing or surrounding whitespace, hunks with no old lines in a file that is not empty, hunks holding a blank line, and files without a final newline
- WHEN the patch is read
- THEN each file gets the text Codex would leave where the reader places every hunk exactly, and the others are not placed: their text cannot be told
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "each file gets the text the patch leaves"`

#### Scenario: Paths relative to the session
- GIVEN a Codex session whose `cwd` is a subfolder of the project
- WHEN a patch names `../ivk/ledger.jsonl`
- THEN it is refused naming the ledger
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "patch paths are resolved against the session's folder"`

#### Scenario: A patch through a shell here-document
- GIVEN an `apply_patch` call whose text wraps the patch in `apply_patch <<'EOF'` … `EOF`
- WHEN the hook is asked about a patch of the ledger in it
- THEN it is refused naming the ledger
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "text around the patch is ignored"`

### Criterion: A patch the hook cannot read is refused as a failing hook
Serves: A patch is judged by what it leaves, Fails closed where Codex lets it
The hook SHALL refuse, with the message of a hook that failed and not of a broken rule, a
patch it cannot read, and a hunk that does not fit a file whose text the rules need.

#### Scenario: Not a patch
- GIVEN `apply_patch` input with no `*** Begin Patch`, with an unknown `***` line, with a hunk line that starts with another character, with an empty path, and with no `command`
- WHEN the hook is asked
- THEN each is refused saying the hook could not read its input
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "a text that is not a patch is refused as a hook failure"`

#### Scenario: A hunk placed only by ignoring whitespace
- GIVEN hunks whose old lines are in `.codex/hooks.json`, in an open change's `change.yaml` and in an ordinary source file only with trailing or surrounding whitespace ignored, or only without their trailing empty line
- WHEN the hook is asked
- THEN the first two are refused as a hook failure, as Codex could place them elsewhere than the hook would, and the third passes: its text is not needed
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk placed only by ignoring whitespace is refused where the text is needed"`

#### Scenario: The lines that shape a patch are read exactly
- GIVEN patches whose `*** Begin Patch`, `*** End Patch` or file line carries a carriage return or other space around it, whose path has space around it, or whose file line lacks the space after its colon
- WHEN the hook is asked
- THEN each is refused as a hook failure
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "the lines that shape a patch are read exactly"`

#### Scenario: A hunk that does not fit
- GIVEN a hunk whose old lines are not in `.codex/hooks.json`, and one whose old lines are not in an ordinary source file
- WHEN the hook is asked
- THEN the first is refused as a hook failure, and the second passes: its text is not needed
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk that does not fit is refused only where the text is needed"`

### Criterion: The hook fails closed on what it sees
Serves: Fails closed where Codex lets it
The hook SHALL refuse with exit `2` and the hook-failed message input that is not a JSON
object, input that names no tool, a `Bash` call without a string command, and any failure
while it decides.

#### Scenario: Unreadable input
- GIVEN input that is not JSON, a JSON array, an object without `tool_name`, and a `Bash` call whose `command` is an array
- WHEN `ivk hook codex pre-tool-use` runs on each
- THEN each exits `2`, saying the hook could not read its input and that this is the hook failing, not a rule
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"`

#### Scenario: A failure while deciding
- GIVEN a project whose rules throw while checking a call
- WHEN the hook is asked
- THEN it exits `2` saying the hook failed while checking
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a failure while deciding refuses the call"`

#### Scenario: The same failure text as Claude Code
- GIVEN the same unreadable input for both adapters
- WHEN each hook answers
- THEN the messages are the same
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a hook failure reads the same in both adapters"`

### Criterion: The stop hook answers with the loop
Serves: The stop hook keeps a loop going
`ivk hook codex stop` SHALL exit `0` with nothing on stdout without `IVK_CHANGE`; with it,
exit `2` with the loop's line on stderr when `ivk loop` says continue, and exit `0` with
nothing on stdout when it says stop.

#### Scenario: Continue
- GIVEN a change whose intent is approved and not verified, and `IVK_CHANGE` naming it
- WHEN the stop hook runs on Codex's stop input
- THEN it exits `2` and stderr names the next step, as `ivk loop` prints it
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "stop keeps the agent working while the loop says continue"`

#### Scenario: Stop, and no change named
- GIVEN a change the loop lets stop, and no `IVK_CHANGE`
- WHEN the stop hook runs
- THEN it exits `0` and stdout is empty both times
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "stop lets the agent stop and prints nothing on stdout"`

#### Scenario: Started in a subfolder
- GIVEN Codex's stop input whose `cwd` is a subfolder of the project
- WHEN the stop hook runs with `IVK_CHANGE` set
- THEN it answers for the project's change, as from the project's root
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "stop finds the project from a subfolder"`

### Criterion: Install merges the Codex hooks and status lists them
Serves: Install and status cover Codex
For a project that chooses Codex, `ivk hooks install` SHALL write the `PreToolUse` and `Stop`
entries and the launcher into `.codex/hooks.json` and `.codex/ivk-hook.mjs`, keeping every
key and entry it did not write in order, SHALL change nothing on a second run, and
`ivk hooks status` SHALL list both Codex hooks with their state as it lists Claude Code's.

#### Scenario: Into an existing hooks file
- GIVEN a `.codex/hooks.json` with a `description`, another `PreToolUse` group and a `SessionStart` hook
- WHEN `hooks install` runs
- THEN those are still there in order, the two entries are added, and the output names the file and each entry
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "install merges both hooks and keeps the rest"`

#### Scenario: A second run
- GIVEN a project where install has run
- WHEN it runs again
- THEN no file changes and each Codex line says unchanged
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a second install changes nothing"`

#### Scenario: A hooks file it cannot read
- GIVEN a `.codex/hooks.json` that is not a JSON object, and one whose `hooks` is not an object
- WHEN `hooks install` runs
- THEN it exits `2`, leaves the file as it was and says why
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a hooks file that is not an object is left alone"`

#### Scenario: Status
- GIVEN a project choosing Codex with the hooks installed, then with the Stop entry removed, then with hooks turned off in `.codex/config.toml`
- WHEN `hooks status` runs
- THEN it lists `codex pre-tool-use` and `codex stop` as current; then `codex stop` as missing and exit `1`; then both as disabled and exit `1`
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "status lists the Codex hooks and their state"`

#### Scenario: The launcher without ivk
- GIVEN the launcher install writes, in a project where `ivk` is neither in its packages nor on the path
- WHEN it runs for a command, a patch, `npm ci` and a stop
- THEN the command and the patch are refused with exit `2` naming what to install, `npm ci` passes, and the stop exits `0`
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "the launcher refuses without ivk and lets npm ci through"`

### Criterion: The Codex hook files are protected
Serves: Install and status cover Codex
The tool-call hooks SHALL refuse, and the guard SHALL report, a change that removes, narrows
or swaps a Codex hook entry, changes the launcher, or turns hooks off in `.codex/config.toml`,
as they do for `.claude/settings.json`; edits that leave the hooks as they are SHALL pass.

#### Scenario: Edits through a tool call
- GIVEN a project with the Codex hooks installed
- WHEN an agent of either harness removes the `PreToolUse` entry, narrows its matcher, swaps the command for `true`, rewrites the launcher, removes `.codex/hooks.json` by a shell command, or sets `hooks = false` under `[features]`, `features.hooks = false` or `codex_hooks = false` in `.codex/config.toml`
- THEN each is refused naming Intent Verification Kit's hooks
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a change that weakens a Codex hook is refused"`

#### Scenario: Edits that keep the hooks
- GIVEN a project with the Codex hooks installed
- WHEN an agent adds another hook group to `.codex/hooks.json`, or sets a model in `.codex/config.toml`, or sets `hooks = true`
- THEN each passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "an edit that keeps the Codex hooks passes"`

#### Scenario: The guard
- GIVEN a base with the Codex hooks installed
- WHEN a branch removes the Stop entry, and another turns hooks off in `.codex/config.toml`
- THEN the guard reports each as a weakened hook and fails
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "the guard reports a weakened Codex hook"`

### Criterion: The person is told about trust
Serves: The person is told about trust
`ivk hooks install` SHALL print, whenever it adds or updates a Codex hook or the launcher,
that Codex skips a new or changed hook until the person trusts it, and how; it SHALL not
print it when nothing Codex runs changed. `ivk hooks status` SHALL say, for Codex, that it
cannot see whether a hook is trusted.

#### Scenario: Added, updated, unchanged
- GIVEN a project choosing Codex without hooks, then with an out-of-date Stop entry, then with current hooks
- WHEN `hooks install` runs each time
- THEN the trust note naming `/hooks` is printed the first two times and not the third
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "install tells the person about trust when a Codex hook changes"`

#### Scenario: Status cannot see trust
- GIVEN a project choosing Codex
- WHEN `hooks status` runs
- THEN it says it cannot see whether Codex trusts the hooks
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "status says it cannot see trust"`

### Criterion: The spec skill is where Codex reads skills
Serves: The spec skill reaches Codex
For a project that chooses Codex, `ivk skills install` SHALL write the spec skill to
`.agents/skills/ivk-spec/SKILL.md` with `name` and `description` frontmatter on its first
line, and `ivk skills status` SHALL report its state.

#### Scenario: Install and status
- GIVEN a project choosing Codex without the skill
- WHEN `skills status` runs, then `skills install`, then `skills status`
- THEN status reports it missing with exit `1`; install writes it with the frontmatter first and says so; status reports it current with exit `0`
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "skills install writes the Codex skill and status reports it"`

### Criterion: One real Codex session is on record
Serves: Tried once against Codex itself
The change SHALL hold the record of one Codex session with the hooks installed: the Codex
version, a command refused, a patch refused, an edit allowed and a stop kept going, each
with the hook's answer.

#### Scenario: The record
- GIVEN `ivk/changes/codex-adapter/codex-session.md`
- WHEN it is read
- THEN it names a Codex CLI version and has a section for each of the four, each quoting the hook's answer
- CHECK: `npx vitest run tests/codex-adapter/session.test.ts -t "the session record shows the four calls and the version"`

### Criterion: The documentation names Codex and its limits
Serves: The documentation names the limits
The hooks page SHALL list the Codex hooks as covered, the Codex version the adapter was
written against, and that a hook that crashes or times out lets the call run, an untrusted
hook is skipped, and some tool paths run no hook; the pages of `hook`, `hooks` and `skills`
SHALL name Codex's files.

#### Scenario: The pages
- GIVEN `docs/hooks.md` and `docs/commands/hook.md`, `hooks.md` and `skills.md`
- WHEN they are read
- THEN the hooks page lists `codex pre-tool-use` and `codex stop`, a Codex version, and the three limits; and the command pages name `.codex/hooks.json` and `.agents/skills/ivk-spec/SKILL.md`
- CHECK: `npx vitest run tests/codex-adapter/docs.test.ts -t "the documentation names Codex, its version and its limits"`

### Criterion: A hunk is placed where Codex places it, or not at all
Serves: Every hunk is placed where Codex places it, Compared with Codex itself
For every update of a patch, the reader SHALL place each hunk where Codex places it, at or after
the end of the hunk before it, or SHALL leave the file's text untold, so the hook refuses the
patch as a hook failure where the rules need the text. The reader SHALL place a hunk only
where its old lines, and its context line if it has one, each occur exactly once in the whole
file, exactly as written, with the context line at or after the end of the hunk before it and
the old lines after that context line and at or after the end of the hunk before it, and SHALL
leave the text untold otherwise. A hunk whose `@@` line is
`@@ ` followed by nothing or only spaces and tabs SHALL leave the text untold; a bare `@@` stays a
hunk without context.

#### Scenario: Hunks Codex places by its own rules
- GIVEN an unapproved change's `change.yaml` and a patch of several hunks that, as Codex applies it, adds an `approvals:` entry to it
- WHEN the hook is asked about the patch
- THEN it does not pass the patch: the text it judges is the one Codex leaves, or it refuses the patch as a hook failure
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a patch is judged by the text Codex leaves, hunk by hunk"`

#### Scenario: A hunk with an empty context
- GIVEN files whose text the rules need and an ordinary source file, each holding an empty line
- WHEN a patch updates each one with a hunk whose `@@` line has nothing, or only spaces and tabs, after the `@@ `
- THEN the reader leaves the text untold: the patches on files whose text the rules need are refused as a hook failure, and the one on the ordinary file passes
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk with an empty context leaves the text untold and refuses where it is needed"`
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk with an empty context is not placed"`

#### Scenario: Lines that occur more than once
- GIVEN files whose text the rules need and an ordinary source file, in each of which a hunk's old lines occur twice, or its `@@` context line occurs twice; the same files where a hunk's old lines occur once exactly, before the hunk before it or before its own context line, and once more later with a trailing space; and the same files with those lines once, where Codex looks for them
- WHEN a patch updates each one with that hunk
- THEN where the lines occur twice, or their one exact copy lies before where Codex looks for them, the reader leaves the text untold: the patches on files whose text the rules need are refused as a hook failure, and the one on the ordinary file passes; where they occur once where Codex looks, the hunk is placed there and the text it leaves is judged
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "a hunk whose lines occur more than once leaves the text untold and refuses where it is needed"`
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "a hunk is placed only where its lines occur exactly once"`

#### Scenario: The reader agrees with Codex
- GIVEN recorded patches, among them a hunk with an empty context, and the texts Codex's own `apply_patch` left for them
- WHEN the reader reads each patch
- THEN it gives Codex's text for every patch Codex placed and no text for every patch Codex refused; it gives no text for a patch Codex placed only where the recorded case is marked as one the reader leaves untold
- CHECK: `npx vitest run tests/codex-adapter/patch.test.ts -t "the reader gives Codex's text for every recorded patch it does not leave untold by name"`

## Constraint Checks

### Constraint: Same rules, one source
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "the Codex adapter holds no rule and only it names Codex"`

### Constraint: Tests need no Codex
- CHECK: `npx vitest run tests/codex-adapter/docs.test.ts -t "the Codex tests start no Codex and use no network"`
- BASELINE: no test started Codex or used a network before this change; the check keeps it so as the Codex tests are added

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"`
- BASELINE: the runtime dependencies were commander and yaml before this change; the check keeps them so

## Assumptions

### Assumption: The rules file a Codex refusal names
A Codex refusal names `AGENTS.md` when it holds the block `ivk init` writes, and otherwise the
block itself, never `CLAUDE.md`, which Codex does not read. "The same reason" is read as the
same rule and message for a project whose `AGENTS.md` holds the block; that is what the
parity checks compare.

### Assumption: The project folder of a Codex hook
Codex gives a hook no project folder, and its `cwd` can be a subfolder. The hook takes the
nearest folder at or above `cwd` that holds `.codex/hooks.json`, as that is where the hook it
runs was installed.

### Assumption: Which tools the rules see
Codex reports shell commands, unified exec included, as `Bash` and every file edit as
`apply_patch`; the hook's matcher is `^(Bash|apply_patch)$`, and every other tool passes as
it does for Claude Code.

### Assumption: A timeout of 30 seconds
Codex lets a call run when a hook times out, so the hook's timeout is generous (30 seconds,
against 10 for Claude Code, whose hook fails closed). The intent leaves the number open.

### Assumption: Only `.codex/hooks.json` is written
`hooks install` writes the hooks into `.codex/hooks.json` and only reads `.codex/config.toml`,
as the intent's *My call* chose; `[hooks]` tables in `config.toml` are the person's and are
neither read as Intent Verification Kit's nor protected beyond the file itself.

### Assumption: Chosen means chosen through harness-choice
"A project that chooses Codex" is a project that names `codex` among its harnesses in
`ivk/config.yaml`, as `harness-choice` defines it; with no choice, nothing of this change
reaches a project.
