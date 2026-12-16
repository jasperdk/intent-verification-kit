# Spec: pi-adapter

## Criteria

### Criterion: A Pi shell command gets the Claude Code answer
Serves: The tool-call check refuses what the rules refuse, Same rules, one source
`ivk hook pi pre-tool-use` SHALL refuse a Pi `bash` or `powershell` call exactly when the Claude
Code hook refuses the same command, with the same message, and let every other command through.

#### Scenario: Owner commands and hook tampering
- GIVEN a project with the extension installed whose `AGENTS.md` holds the rules block
- WHEN each command of one table (approve, accept, verdict, override, adding the label `owner-step`, removing the extension file, `git push --no-verify`, setting `core.hooksPath`, and `ivk verify`, `ivk loop`, `ls`, `npm test`) is asked of both hooks, as `bash` and as `powershell`
- THEN Pi's answer is Claude Code's for every one, refusals and passes alike
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "a shell command gets the answer Claude Code gives"`

#### Scenario: Through the built binary
- GIVEN the built CLI and the extension's JSON on stdin
- WHEN `ivk hook pi pre-tool-use` runs on a refused and an allowed command
- THEN it exits `2` with the rule on stderr, and `0` with nothing on stdout or stderr
- CHECK: `npx vitest run tests/pi-adapter/cli.test.ts -t "pre-tool-use exits 2 on a refusal and 0 otherwise"`

#### Scenario: Recorded calls of a real session
- GIVEN the tool calls recorded in the live Pi session
- WHEN each is replayed through the hook
- THEN the refused command and the refused edit are refused, and the allowed edit passes
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "the recorded session calls get the answers they got"`

### Criterion: An edit and a write are judged by the file and the text they leave
Serves: The tool-call check refuses what the rules refuse
For a Pi `edit` or `write` call the hook SHALL ask the rules about its path with the text the
file would hold afterwards, and SHALL refuse the call, with the Claude Code hook's message,
when the rules refuse it.

#### Scenario: Protected files
- GIVEN a change with an approval, the ledger, a canonical intent, the archive, a `loop.yaml`, the hook files and an open change's `change.yaml`
- WHEN a Pi `edit` and `write` each change each one, and a Claude Code `Edit` or `Write` leaves the same text in the same file
- THEN the answers are the same for every one
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "an edit and a write get the answer Claude Code gives for the same file and text"`

#### Scenario: Approvals written by an edit
- GIVEN an open change without an approval
- WHEN one `edit` adds an `approvals:` entry to its `change.yaml` in the second of two edits, and another only changes its `implementer`
- THEN the first is refused under rule 1 and the second passes
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "the text an edit leaves in change.yaml decides"`

#### Scenario: Paths relative to Pi's folder
- GIVEN Pi's working folder is a subfolder of the project
- WHEN an `edit` names `../ivk/ledger.jsonl` and a `write` names the ledger by its absolute path
- THEN both are refused naming the ledger
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "paths are resolved against Pi's working folder"`

#### Scenario: Other tools
- GIVEN `read`, `grep`, `find` and `ls` calls naming the ledger, and a call of a tool named `acme_tool`
- WHEN the hook is asked
- THEN each passes, as the Claude Code hook lets tools it has no rules for pass
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "tools without rules pass"`

### Criterion: What the hook cannot read or tell is refused as a failing hook
Serves: Fails closed, The tool-call check refuses what the rules refuse
The hook SHALL refuse with exit `2` and the hook-failed message of `src/hooks/answers.ts` a call
it cannot read, an edit whose result it cannot tell in a file whose text the rules need, and any
failure while it decides.

#### Scenario: Unreadable input
- GIVEN input that is not JSON, a JSON array, an object without `toolName`, a `bash` call whose `command` is an array, an `edit` without `path`, an `edit` whose `edits` is not a list, and a `write` without `content`
- WHEN `ivk hook pi pre-tool-use` runs on each
- THEN each exits `2`, saying the hook could not read its input and that this is the hook failing, not a rule
- CHECK: `npx vitest run tests/pi-adapter/cli.test.ts -t "unreadable input is refused as a hook failure"`

#### Scenario: A result it cannot tell
- GIVEN an `edit` of `.pi/extensions/ivk.js` whose `oldText` is not in the file exactly, one of an open change's `change.yaml` whose `oldText` is there twice, and the same two against an ordinary source file
- WHEN the hook is asked
- THEN the first two are refused as a hook failure and the last two pass: their text is not needed
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "a result that cannot be told is refused only where the text is needed"`

#### Scenario: A failure while deciding
- GIVEN rules that throw while the hook decides
- WHEN the hook is asked
- THEN it refuses with the message of a hook that failed, the same words as the Claude Code hook
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "a failure while deciding is refused in the shared words"`

### Criterion: The extension blocks what the CLI refuses and fails closed
Serves: The tool-call check refuses what the rules refuse, Fails closed, Same rules, one source, Tests need no Pi
The extension file SHALL, on Pi's `tool_call`, pass the call to `ivk hook pi pre-tool-use` and
block it with the CLI's reason on exit `2`, let it run on exit `0`, and block it with the
hook-failed message when it cannot read the call, cannot start the CLI, or cannot read its answer.

#### Scenario: Through a stand-in for Pi
- GIVEN a temporary project with the extension installed, the built CLI linked as `node_modules/ivk`, and a stand-in for Pi's extension interface
- WHEN the extension is loaded and given a `bash` call that approves an intent, a `write` of the ledger, and a `write` of `src/app.ts`
- THEN the first two are blocked with the CLI's reasons and the third runs
- CHECK: `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks what the CLI refuses"`

#### Scenario: No CLI, a crashing CLI, an unreadable call
- GIVEN the extension with no `ivk` to be found, with a `--command` whose CLI exits `1`, with one killed by a signal, and an event without a tool name
- WHEN it is given a call
- THEN each call is blocked with a message that says the hook failed, not a rule, except `npm ci` where no CLI is found
- CHECK: `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension blocks when it gets no answer it can read"`

#### Scenario: Only Node and Pi
- GIVEN the extension file install writes
- WHEN its imports are read
- THEN it imports only Node's own modules and holds none of the rules' words: every refusal comes from the CLI
- CHECK: `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension imports only Node and holds no rule"`

### Criterion: The stop check keeps a loop going within its budget
Serves: The stop check keeps a loop going, A loop cannot run forever, Fails closed
When Pi is about to finish and `IVK_CHANGE` is set, the extension SHALL ask `ivk hook pi stop`;
while `ivk loop` says continue it SHALL request one more turn with the loop's line, and when
`ivk loop` says stop it SHALL request none. A stop check that gets no answer SHALL keep the
agent working and say so, at most three times in a row.

#### Scenario: The hook answers as ivk loop does
- GIVEN a change whose loop says continue, one whose budget is spent, and no `IVK_CHANGE`
- WHEN `ivk hook pi stop` runs for each
- THEN it exits `2` with the loop's next step for the first, and `0` for the other two, as the Claude Code stop hook does
- CHECK: `npx vitest run tests/pi-adapter/cli.test.ts -t "stop gives the answer of ivk loop"`

#### Scenario: One more turn while the loop continues
- GIVEN the extension in a stand-in Pi with `IVK_CHANGE` set to a change whose loop says continue
- WHEN the agent is about to finish
- THEN the extension asks for one more turn with a message holding the loop's next step; and with the loop's budget spent, or without `IVK_CHANGE`, it asks for none
- CHECK: `npx vitest run tests/pi-adapter/extension.test.ts -t "the extension asks for one more turn while the loop continues"`

#### Scenario: A failing stop check
- GIVEN the extension with `IVK_CHANGE` set and a CLI that crashes
- WHEN the agent is about to finish four times in a row
- THEN the first three ask for one more turn with a message that says the stop check failed, and the fourth asks for none and says it lets the agent stop
- CHECK: `npx vitest run tests/pi-adapter/extension.test.ts -t "a failing stop check keeps the agent working at most three times"`

### Criterion: Install and status cover Pi
Serves: Install and status cover Pi, The person is told about trust
For a project that chooses `pi`, `ivk hooks install` SHALL write `.pi/extensions/ivk.js` and say
whenever it adds or updates it that Pi skips it until the project is trusted and that a run
without a terminal needs `--approve`; `ivk hooks status` SHALL report `pi pre-tool-use` and
`pi stop` as current, out of date, missing or disabled, and say it cannot see whether the project
is trusted.

#### Scenario: Install, then status
- GIVEN a project whose `ivk/config.yaml` chooses `pi`
- WHEN `ivk hooks install` runs, then `ivk hooks status`
- THEN install adds the extension file and prints the trust note; status reports both hooks current and prints that it cannot see trust; a second install changes nothing and prints no trust note
- CHECK: `npx vitest run tests/pi-adapter/install.test.ts -t "install writes the extension and status reports both checks"`

#### Scenario: Out of date, missing, disabled, someone else's file
- GIVEN the extension file changed by hand, removed, turned off by `.pi/settings.json`, and a file there that is not Intent Verification Kit's
- WHEN `ivk hooks status` and `ivk hooks install` run
- THEN status reports out of date, missing and disabled; install updates the first with the trust note, adds the second, leaves the settings alone and says so for the third, and refuses the fourth
- CHECK: `npx vitest run tests/pi-adapter/install.test.ts -t "status tells each state and install mends what it may"`

#### Scenario: A command prefix
- GIVEN `ivk hooks install --command "node ./bin/ivk.js"`
- WHEN the extension file is read, and install runs again without `--command`
- THEN the extension runs the CLI with that prefix, and the second install keeps it
- CHECK: `npx vitest run tests/pi-adapter/install.test.ts -t "install keeps the command prefix"`

#### Scenario: Not chosen
- GIVEN a project that does not choose `pi`, holding a Pi extension file from before
- WHEN `ivk hooks install` and `ivk hooks status` run, and an agent removes that file
- THEN neither command writes nor lists the Pi extension, and the removal is refused all the same
- CHECK: `npx vitest run tests/pi-adapter/install.test.ts -t "a project that does not choose pi gets no extension"`

### Criterion: The extension file and the switch that turns it off are protected
Serves: Install and status cover Pi, Same rules, one source
The hook and the guard SHALL protect `.pi/extensions/ivk.js` as they protect
`.claude/settings.json`, and SHALL refuse or report an edit of `.pi/settings.json` that turns
the extension off, whether or not the project chooses `pi`.

#### Scenario: The hook
- GIVEN a project with the extension installed
- WHEN a Pi or Claude Code agent removes the extension file, rewrites it, writes `.pi/settings.json` with `"extensions": ["!ivk.js"]`, and writes it with `"extensions": ["../tools/other.ts"]`
- THEN the first three are refused and the last passes
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "the extension file and the switch are protected"`

#### Scenario: The guard
- GIVEN a base branch with the extension installed
- WHEN a pull request removes the extension file, and another adds `-extensions/ivk.js` to `.pi/settings.json`
- THEN the guard fails on each, naming the Pi hook
- CHECK: `npx vitest run tests/pi-adapter/install.test.ts -t "the guard reports a removed or turned-off extension"`

#### Scenario: What turns it off
- GIVEN `.pi/settings.json` texts with `!ivk.js`, `!extensions/*.js`, `!**/*`, `!{ivk,x}.js`, `!ivk.[jt]s`, `-extensions/ivk.js`, `-./extensions/ivk.js`, `!*` followed by `+extensions/ivk.js`, `!other.js`, a plain path, no `extensions`, and text that is not JSON
- WHEN they are read
- THEN the first seven and the last turn it off, `+` turns it on again, and the others leave it on
- CHECK: `npx vitest run tests/pi-adapter/settings.test.ts -t "the settings that turn the extension off"`

### Criterion: The spec skill reaches Pi
Serves: The spec skill reaches Pi
For a project that chooses `pi`, `ivk skills install` SHALL write the spec skill to
`.agents/skills/ivk-spec/SKILL.md`, the bytes `adapters/agents-skill.mjs` gives, and
`ivk skills status` SHALL report it.

#### Scenario: Install and status
- GIVEN a project that chooses `pi`, and one that chooses `pi` and `codex`
- WHEN `ivk skills install` then `ivk skills status` run
- THEN the skill is written once to `.agents/skills/ivk-spec/SKILL.md` with `name` and `description` frontmatter on line 1, and status reports it current, as one report for both harnesses in the second project
- CHECK: `npx vitest run tests/pi-adapter/skills.test.ts -t "the spec skill is written where Pi reads it"`

### Criterion: The session against Pi is on record
Serves: Tried once against Pi itself
The change SHALL hold the record of one Pi session with the extension installed: the Pi
version, a command refused, an edit refused, an edit allowed and a finish kept going, each with
the answer the agent saw.

#### Scenario: The record
- GIVEN `ivk/changes/pi-adapter/pi-session.md`
- WHEN it is read
- THEN it names a Pi version and has a section for each of the four, each quoting the answer
- CHECK: `npx vitest run tests/pi-adapter/session.test.ts -t "the session record shows the four steps and the version"`

### Criterion: The documentation names Pi and its limits
Serves: The documentation names the limits, The person is told about trust
The hooks page SHALL list Pi's two checks as covered, the Pi version the adapter was written
against, the trust step, and what stays open: an untrusted project and `--no-extensions` load no
check, Pi has no sandbox, so a program the agent runs can write any file, and Pi loads every
extension under `.pi/extensions/`, so one the agent adds there runs from Pi's next start. The
pages of `hook`, `hooks` and `skills` SHALL name Pi's files.

#### Scenario: The pages
- GIVEN `docs/hooks.md` and `docs/commands/hook.md`, `hooks.md` and `skills.md`
- WHEN they are read
- THEN the hooks page lists `pi pre-tool-use` and `pi stop`, a Pi version, `--approve`, `--no-extensions`, the missing sandbox and other extensions under `.pi/extensions/`; and the command pages name the extension file, Pi's project settings and the skill file Pi reads
- CHECK: `npx vitest run tests/pi-adapter/docs.test.ts -t "the documentation names Pi, its version and its limits"`

### Criterion: A path is resolved as Pi resolves it
Serves: The tool-call check reads a path the way Pi does
The hook SHALL resolve the path of a Pi `edit` or `write` call as Pi 1.10's tools do (`resolvePath` and `normalizePath`), and SHALL refuse a protected file named in any form Pi resolves to it, with the message it gives for the plain path. A path in a form the hook cannot resolve as Pi does SHALL be refused.

#### Scenario: Every form Pi resolves
- GIVEN strings naming the ledger, an approved intent, the extension file and `.pi/settings.json` in each form Pi 1.10's path resolution accepts, each with the file Pi's own resolution gives it
- WHEN the hook resolves each, and a Pi `write` names each
- THEN it gives the file Pi gives, and each write is refused as the write of the plain path is
- CHECK: `npx vitest run tests/pi-adapter/paths.test.ts -t "a path resolves to the file Pi resolves it to"`

#### Scenario: The forms Pi converts on Windows
- GIVEN the forms Pi converts only on Windows, with the platform given to the resolver
- WHEN they are resolved as on Windows and as on macOS
- THEN on Windows each gives the drive path Pi gives, and on macOS each stays the path Pi leaves it
- CHECK: `npx vitest run tests/pi-adapter/paths.test.ts -t "the forms Pi converts on Windows are converted only there"`

#### Scenario: A form it cannot resolve
- GIVEN a Pi `write` whose path is in a form the hook cannot decode as Pi does
- WHEN the hook is asked
- THEN it refuses the call
- CHECK: `npx vitest run tests/pi-adapter/paths.test.ts -t "a path the hook cannot resolve as Pi does is refused"`

### Criterion: A settings entry is matched as Pi matches it
Serves: The settings reader reads an entry the way Pi does
The settings reader SHALL normalise each `extensions` entry of `.pi/settings.json` as Pi 1.10 does before matching it, match it with Pi's rules, and count an entry whose form or separators it cannot match exactly as Pi does as turning the extension off. The hook, `ivk hooks status` and the guard SHALL act on that answer.

#### Scenario: Entries Pi normalises
- GIVEN `.pi/settings.json` texts whose `!` and `-` entries name the extension in each form Pi normalises before it matches, and whose separators differ from the plain form, and texts whose entries in those forms name another file
- WHEN they are read
- THEN each that names the extension turns it off, and the others leave it on
- CHECK: `npx vitest run tests/pi-adapter/settings.test.ts -t "an entry is read after the normalisation Pi applies"`

#### Scenario: The hook, status and the guard
- GIVEN those entries that turn the extension off
- WHEN a Pi agent writes each into `.pi/settings.json`, `ivk hooks status` runs in a project that holds one, and a pull request adds one
- THEN each write is refused, status reports Pi's checks as turned off, and the guard fails naming the Pi hook
- CHECK: `npx vitest run tests/pi-adapter/install.test.ts -t "an entry Pi normalises is refused, reported and fails the guard"`

## Constraint Checks

### Constraint: Same rules, one source
- CHECK: `npx vitest run tests/pi-adapter/hook.test.ts -t "the Pi adapter holds no rule and only it names Pi"`

### Constraint: Tests need no Pi
- CHECK: `npx vitest run tests/pi-adapter/docs.test.ts -t "the Pi tests start no Pi and use no network"`
- BASELINE: no test started Pi or used a network before this change; the check keeps it so as the Pi tests are added

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node: the runtime dependencies stay commander and yaml"`
- BASELINE: the runtime dependencies were commander and yaml before this change; the check keeps them so

## Assumptions

### Assumption: The rules file a Pi refusal names
Pi reads `AGENTS.md` and `CLAUDE.md` as context, so a Pi refusal names the rules file the Claude
Code hook names for the same project; "the same reason" is then the same text.

### Assumption: A failing stop check is bounded
The intent asks both that a failing stop check keeps the agent working and that a loop cannot run
forever. Without an answer from the CLI nobody can count the loop's rounds, so the extension keeps
the agent working at most three failed stop checks in a row, then lets it stop and says so.

### Assumption: Only Pi's own four tools are judged
The intent names `bash`, `powershell`, `edit` and `write`. Other tools (read-only built-ins, other
extensions', MCP servers') pass, as the Claude Code hook lets tools it has no rules for pass; their
writes are a documented limit, like the programs the agent runs.
