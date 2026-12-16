# pi-adapter

## Intent

A project whose agents run in Pi gets the process rules as text in `AGENTS.md` and the CI guard
after the fact. Pi has no permission system of its own, so nothing at all stands between a Pi
agent and an approved file, the ledger or an owner's command.

Success: a project that chooses Pi gets the same tool-call check, stop check and spec skill as
a Claude Code project, and the documentation says plainly when Pi does not load them.

## Domain Context

- **Pi:** the coding agent `pi` (`earendil-works/pi`).
- **Extension:** a module Pi loads from the project's `.pi/extensions/`. It can refuse a tool
  call with a reason, and ask for one more turn when the agent is about to finish.
- **Extension file:** the extension Intent Verification Kit writes, wholly its own.
- **Trust:** Pi loads a project's extensions only after the person has trusted the project.
  Run without a terminal, it skips them unless it is started with `--approve`.

## Outcomes

### Outcome: The tool-call check refuses what the rules refuse
Before each shell command and each file edit of a Pi agent (its `bash`, `powershell`, `edit`
and `write` tools), the extension asks `ivk hook pi pre-tool-use`, which refuses what the
Claude Code hook refuses for the same command, or for the same file and the text it would be
left with. The agent is given the same reason. *My call (recommended):* a command the person
types into Pi themselves is not checked, as their own shell is not.

### Outcome: The stop check keeps a loop going
When a Pi agent is about to finish and `IVK_CHANGE` is set, the extension asks
`ivk hook pi stop`; while `ivk loop` says continue, the agent gets one more turn and is told
the next step.

### Outcome: Install and status cover Pi
`ivk hooks install` writes the extension file and `ivk hooks status` reports both checks as
current, out of date or missing. The hook and the guard protect the extension file, and refuse
or report an edit of `.pi/settings.json` that turns extensions off.

### Outcome: The person is told about trust
`hooks install` says, whenever it adds or updates the extension file, that Pi skips it until
the project is trusted, and that a run without a terminal needs `--approve`. `hooks status`
says it cannot see whether the project is trusted.

### Outcome: The spec skill reaches Pi
`ivk skills install` writes the spec skill where Pi reads project skills,
`.agents/skills/ivk-spec/SKILL.md`, and `skills status` reports it.

### Outcome: Tried once against Pi itself
The closing pull request shows one Pi session, with its version: a refused command, a refused
edit, an allowed edit and a finish that was kept going. *My call (recommended):* without it,
the adapter rests on documentation alone.

### Outcome: The documentation names the limits
The hooks page lists Pi as covered, the version the adapter was written against, and what stays
open: an untrusted project and `--no-extensions` load no check, Pi has no sandbox, so a program
the agent runs can write any file, and Pi loads every extension under `.pi/extensions/`, so one
the agent adds there runs from Pi's next start.

### Outcome: The tool-call check reads a path the way Pi does
The file an `edit` or `write` call names is resolved as Pi 1.10's tools resolve it (`resolvePath` and `normalizePath` in Pi's `utils/paths.js`), in every form Pi accepts, so a protected file is refused whichever form names it. A form the check cannot resolve as Pi does is refused. The tests hold, for each form Pi accepts, the file Pi's own resolution gives. *My call (recommended):* the forms Pi converts only on Windows are converted the same way when the check runs on Windows, and tested with the platform given to the resolver, since CI does not run on Windows.

### Outcome: The settings reader reads an entry the way Pi does
Whether `.pi/settings.json` turns the extension off is decided after the normalisation Pi applies to each `extensions` entry before matching it, with Pi's matching rules. An entry whose form or separators the reader cannot match exactly as Pi does counts as turning the extension off: the hook refuses writing it, `ivk hooks status` reports the checks as turned off, and the guard reports it.

## Constraints

### Constraint: Same rules, one source
The extension holds no rule: it passes each call to the CLI and acts on the answer. Everything
that names Pi is in `adapters/pi/`.

### Constraint: Fails closed
A call the extension cannot read, an answer it cannot read, or a CLI it cannot start refuses
the tool call, with the message of a hook that failed. A stop check that fails keeps the agent
working and says so.

### Constraint: A loop cannot run forever
The stop check never asks for more turns than the change's loop allows; `ivk loop` decides, as
for Claude Code.

### Constraint: Tests need no Pi
The tests run the extension file against a stand-in for Pi's extension interface, with neither
Pi nor a network.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`. The extension file uses only what Pi and Node
provide.

## Out of Scope

Running the adoption evals with Pi. Pi's global settings and its trust record. `AGENTS.md`,
which Pi already reads. The choice of harnesses, which is `harness-choice`.

## Ethical Considerations

It affects people who let a Pi agent work in their project. The harm is false assurance: Pi
loads the checks only in a trusted project, and the same person who starts it can start it
without them. The documentation and `hooks install` say so, and the CI guard stays the check
that binds.
