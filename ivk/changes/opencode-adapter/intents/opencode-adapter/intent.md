# opencode-adapter

## Intent

A project whose agents run in opencode gets the process rules as text in `AGENTS.md` and the CI
guard after the fact. Nothing stops an opencode agent before a broken rule reaches a commit.

Success: a project that chooses opencode gets the same tool-call check and spec skill as a
Claude Code project, and the documentation says plainly what opencode cannot give: it has no
way to keep an agent from stopping.

## Domain Context

- **opencode:** the open-source coding agent of that name (`anomalyco/opencode`), version 2.
- **Plugin:** a JavaScript module opencode loads from the project's `.opencode/plugins/`. It
  can run code before a tool call and reject the call with a reason.
- **Plugin file:** the plugin Intent Verification Kit writes, wholly its own.
- **opencode config:** `opencode.json` or `opencode.jsonc` at the project root; an entry there
  can turn a plugin off.

## Outcomes

### Outcome: The tool-call check refuses what the rules refuse
Before each shell command and each file edit of an opencode agent (its `shell`, `edit`, `write`
and `patch` tools), the plugin asks `ivk hook opencode pre-tool-use`, which refuses what the
Claude Code hook refuses for the same command, or for the same file and the text it would be
left with. The agent is given the same reason.

### Outcome: Every tool that names a file it writes is checked
A tool call that names a path it writes or removes is checked by that path, also when the tool
is not one of the four above. A patch is judged by every file it touches. *My call
(recommended):* opencode's `execute` tool, which runs a program, is a documented limit, like a
script an agent runs from the shell.

### Outcome: Install and status cover opencode
`ivk hooks install` writes the plugin file and `ivk hooks status` reports it as current, out of
date or missing. The hook and the guard protect the plugin file, and refuse or report an edit
of the opencode config that turns the plugin off.

### Outcome: No stop check, and that is said
opencode has no event that keeps an agent from ending its turn, so this adapter has no stop
hook. `hooks status` lists none for opencode and the documentation says the loop there rests on
the agent running `ivk loop` as `AGENTS.md` tells it. *My call (recommended):* no workaround
that sends a new prompt after the turn has ended.

### Outcome: The spec skill reaches opencode
`ivk skills install` writes the spec skill where opencode reads project skills,
`.agents/skills/ivk-spec/SKILL.md`, and `skills status` reports it.

### Outcome: Tried once against opencode itself
The closing pull request shows one opencode session, with its version: a refused command, a
refused edit with the reason as the agent saw it, an allowed edit, and what happens when the
plugin cannot reach `ivk`. *My call (recommended):* opencode's documentation does not say
whether a failing plugin lets a call run, so this is where it is found out.

### Outcome: The documentation names the limits
The hooks page lists opencode as covered, the version the adapter was written against, and what
stays open: no stop check, the `execute` tool, flags that start opencode without its checks,
and what the trial showed about a plugin that fails.

## Constraints

### Constraint: Same rules, one source
The plugin holds no rule: it passes each call to the CLI and acts on the answer. Everything
that names opencode is in `adapters/opencode/`.

### Constraint: Fails closed
A call the plugin cannot read, an answer it cannot read, or a CLI it cannot start rejects the
tool call, with the message of a hook that failed.

### Constraint: Tests need no opencode
The tests run the plugin file against a stand-in for opencode's plugin interface, with neither
opencode nor a network.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`. The plugin file uses only what opencode and
Node provide.

## Out of Scope

Running the adoption evals with opencode. opencode's own permission rules, and its global
config. `AGENTS.md`, which opencode already reads. opencode version 1. The choice of harnesses,
which is `harness-choice`.

## Ethical Considerations

It affects people who let an opencode agent work in their project. The harm is false assurance:
without a stop check a loop depends on the agent's cooperation, and a plugin can be switched
off outside the project. The documentation says so, and the CI guard stays the check that
binds.
