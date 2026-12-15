# Design: pi-adapter

## Approach

Pi becomes an adapter, `adapters/pi/`, beside `adapters/claude-code/`, `adapters/codex/` and
`adapters/opencode/`. It plugs into the interface of `src/hooks/harness.ts` (`events`, `files`,
`dirs`, `seen`, `install`, `skillFile`, `statusNotes`), so the rules (`src/hooks/rules.ts`),
`hooks install`/`status`, `skills install`/`status`, the guard and `validate` pick it up with no
rule of their own, and nothing under `src/` names Pi.

Which projects get it is `harness-choice`'s (pull request #481): a project names `pi` under
`harnesses:` in `ivk/config.yaml`. Install, status and the skill act on the chosen adapters only;
the protection (`hookConfigFiles()`, `weakened()`, the rules, the guard) uses every shipped
adapter. The adapter leaves out `byDefault`, so a project that does not choose `pi` keeps what it
has, yet its Pi extension file and settings are protected wherever they exist.

Like opencode, and unlike Claude Code and Codex, Pi has no command hooks: it runs extensions in
its own process. So the adapter has two halves:

- **The extension file** `.pi/extensions/ivk.js`, which `hooks install` writes. It holds no rule.
  Before each tool call it hands the call to `ivk hook pi pre-tool-use` and blocks the call when
  the answer is a refusal or cannot be read; when the agent is about to finish and `IVK_CHANGE`
  is set, it asks `ivk hook pi stop` and requests one more turn while the answer is "continue".
- **The adapter** `adapters/pi/index.mjs`, which answers those two events with the same rules
  and the same loop answer as the Claude Code adapter.

## What Pi gives an extension

Read on 2026-12-15 from Pi's documentation and source at tag `v1.10.0` (`earendil-works/pi`,
the latest release, 2026-12-11; package `@earendil-works/pi-coding-agent`):
`packages/coding-agent/docs/{extensions,settings,skills,security,cli}.md`,
`packages/coding-agent/src/core/extensions/{runner,types,loader}.ts`,
`src/core/agent-session.ts`, `src/core/package-manager.ts`, `src/core/tools/{bash,powershell,edit,edit-diff,write,index}.ts`.
The live session checks them against the `pi` it runs (its version is recorded there).

| | Pi 1.10 |
|---|---|
| Where | `.pi/extensions/*.js` or `*.ts` (also `*/index.js`), loaded through jiti, only after the project is trusted |
| Shape | A default export: a function that receives `pi` (`ExtensionAPI`) and subscribes with `pi.on(event, handler)`; no import of Pi's packages is needed |
| Before a tool call | `tool_call`: `event.toolName`, `event.input` (the tool's arguments), `event.parentToolCallId` for a call another tool made |
| Refuse | Return `{ block: true, reason }`; the agent sees the reason. A handler that throws also blocks: `agent-session.ts` rethrows it ("Extension failed, blocking execution") |
| Tools | `bash` (`command`), `powershell` (`command`), `edit` (`path`, `edits: [{ oldText, newText }]`, each matched against the original text), `write` (`path`, `content`); read-only `read`, `grep`, `find`, `ls` |
| About to finish | `agent_before_settle`: return `{ entries: [...event.entries, { type: 'custom_message', customType, content, display }], continue: true }` for one more provider request with that message. A handler that throws is reported and requests nothing. An aborted run (Escape) skips the event |
| The person's own commands | `!`/`!!` in Pi's editor fire `user_bash`, not `tool_call` |
| Off switch | `extensions` in `.pi/settings.json`: `!<glob>` excludes, `+<path>` force-includes, `-<path>` force-excludes, matched against the path relative to `.pi/`, the file name or the absolute path (`isEnabledByOverrides`). `pi --no-extensions` (`-ne`) skips every discovered extension. Global `~/.pi/agent/settings.json` and trust record are outside the project |
| Trust | `.pi/settings.json`, `.pi/extensions` and `.agents/skills` need the person to trust the project; without a terminal (print, JSON, RPC mode) Pi skips them unless started with `--approve` (`-a`) or `defaultProjectTrust: "always"` |
| Skills | `SKILL.md` with `name` and `description` frontmatter under `.agents/skills/<name>/` (also `.pi/skills/`) |
| Sandbox | None: tools and the programs they start run with the person's permissions |

## Files

| Path | What changes |
|---|---|
| `adapters/pi/index.mjs` | New. The adapter: `check`, `events` (`pre-tool-use`, `stop`), `files`, `dirs`, `seen`, `install`, `skillFile`, `statusNotes`. Everything that names Pi, apart from the files below |
| `adapters/pi/extension.mjs` | New. The text of the extension file, `extensionText(command)` |
| `adapters/pi/settings.mjs` | New. Whether `.pi/settings.json` turns the extension off: the `extensions` entries and a small glob matcher |
| `tests/pi-adapter/` (`hook`, `extension`, `cli`, `install`, `settings`, `skills`, `session`, `docs`), `tests/fixtures/pi/`, `tests/hooks/harness.test.ts` (the shipped adapters), `tests/hints/complete.test.ts` (the adapter's exit `2` answers listed beside the others) | Tests, the stand-in for Pi's extension interface, and the recorded tool calls |
| `ivk/changes/pi-adapter/pi-session.md` | The live session's record (outcome "Tried once against Pi itself") |
| `docs/hooks.md`, `docs/commands/hooks.md`, `docs/commands/hook.md`, `docs/commands/skills.md` | Pi listed as covered, its version, the trust note and the limits. The README names no single harness and is unchanged |
| `site/page.html`, `site/claims.json`, `site/public/index.html` | The page's sentence on which harnesses have a tool-call hook, which quotes `docs/hooks.md` |

`adapters/pi/` ships no `init.json`: Pi reads `AGENTS.md` itself (out of scope).

### Shared with codex-adapter

`codex-adapter` owns the two shared files; this change creates no copy of either and merges
`codex-adapter`'s branch to get them:

- `src/hooks/answers.ts` (`HOOK_FAILED`, `unreadable`, `failedWhileChecking`): the adapter's
  refusals for input it cannot read and failures while it decides, and, built into the
  extension text by `extensionText`, the extension's own refusals.
- `adapters/agents-skill.mjs` (`agentsSkill`): `skillFile` returns `agentsSkill(skill, mark)`, so
  Codex, opencode and Pi write the same bytes to `.agents/skills/ivk-spec/SKILL.md` and
  harness-choice groups them into one report.

The changes are archived in the order `harness-choice`, `codex-adapter`, `opencode-adapter`,
`pi-adapter`; this one only once the other three are on `main`.

## The extension file

`.pi/extensions/ivk.js`, written by `hooks install`, wholly Intent Verification Kit's. Its first
line is the mark `// Written by "ivk hooks install":`; a `const COMMAND = …;` line holds the
`--command` prefix as a JSON string, or `null`.

```js
export default function (pi) {
  pi.on('tool_call', async (event, ctx) => {
    const refusal = await ask(...);           // ivk hook pi pre-tool-use
    if (refusal !== null) return { block: true, reason: refusal };
  });
  pi.on('agent_before_settle', async (event, ctx) => {
    if (!process.env.IVK_CHANGE) return;
    const next = await stopAnswer(...);        // ivk hook pi stop
    if (next === null) return;
    return { entries: [...event.entries, { type: 'custom_message', customType: 'ivk-loop', content: next, display: true }], continue: true };
  });
}
```

- **Project folder.** Two levels above the extension file (`new URL('../..', import.meta.url)`),
  else `ctx.cwd`: Pi loads `.pi/` only from its working folder, so the two agree. The CLI runs
  there and the JSON names it as `root`.
- **Finding the CLI.** As opencode's plugin does: with `COMMAND` null, the project's
  `node_modules/ivk` (run with Node; when Pi's own executable is not Node, `node` from the path),
  here or in a folder above, then `ivk` on the path, never a package registry. With `--command`,
  `<prefix> hook pi <event>` through the shell.
- **Asking.** One JSON object on stdin. `pre-tool-use`:
  `{ "toolName", "input", "cwd", "root" }`; exit `0` lets the call run, exit `2` blocks it with
  stderr as the reason. `stop`: `{ "root" }`; exit `2` means "keep working" with stderr as the
  next step, exit `0` means "may stop".
- **Fails closed (tool call).** A call without a tool name, a CLI that cannot be started, is
  ended by a signal, exits with another code, exits `2` with nothing on stderr, or does not answer
  within 30 seconds blocks the call with the hook-failed message (`failedWhileChecking`, `unreadable`
  of `answers.ts`). Where no CLI is found, every call is blocked except a `bash` call whose command
  is exactly `npm ci`, as the Claude Code launcher and opencode's plugin do. The handler body is
  in a `try`; anything it throws becomes the hook-failed block, and Pi blocks on a throw anyway.
- **Fails closed (stop).** When the stop check cannot get an answer (the same failures), the
  extension keeps the agent working with a message that says the stop check failed and why, and
  that the agent should run `ivk loop <change>` itself. *My call:* at most **3 failed stop checks
  in a row** keep it working; the fourth lets the agent stop and says so (`ctx.ui.notify` where there is a
  UI, and in the message). This holds both constraints: a failing check keeps the agent working
  and says so, and a loop whose CLI is broken cannot run forever, since without the CLI nobody can
  count its rounds. A stop check that answers resets the count.
- **Only Node and Pi.** `node:child_process`, `node:fs`, `node:path`, `node:url`; no import of
  `@earendil-works/*` (constraint "No new runtime dependency").

## The tool-call hook

`ivk hook pi pre-tool-use` reads the extension's JSON; exit `2` with the refusal on stderr, or
exit `0` with nothing. `check(call, root)`:

- **Paths** are resolved against `cwd` (Pi's working folder) when it is a string, else the
  project folder, as Pi's tools resolve them.
- **`bash`, `powershell`.** `checkCommand(input.command, …)`, as the Claude Code adapter does for
  `Bash` and `PowerShell`.
- **`write`.** `checkWrite(root, path, content, …)`.
- **`edit`.** `checkWrite(root, path, after, …)`, `after` worked out only where `needsText` asks
  for it: the present text (BOM stripped, line endings as LF, as Pi matches) with each
  `edits[i].oldText` replaced by its `newText`, each matched in the original text. Pi also falls
  back to a fuzzy match (trailing whitespace, Unicode quotes and dashes); the hook does not copy
  that: when an `oldText` is not in the text exactly once, or two overlap, in a file whose text
  the rules need, the hook cannot tell what the edit leaves and refuses with the hook-failed
  message. The legacy single form (`oldText`/`newText` at the top) is read as one edit.
- **Every other tool** passes, as in the Claude Code adapter: `read`, `grep`, `find`, `ls`, and
  tools of other extensions or MCP servers, whose writes are a documented limit like the programs
  the agent runs. A call another tool made (`parentToolCallId`, Code Mode) reaches `tool_call`
  too and is judged the same way.
- **Unreadable.** No JSON object, no tool name, a `bash`/`powershell` call without a string
  `command`, a `write`/`edit` without a string `path`, a `write` without a string `content`, an
  `edit` without a list of edits with string `oldText` and `newText`: refused with
  `unreadable(...)`; a failure while deciding with `failedWhileChecking(...)`.
- **Same reason.** The rule messages come from `rules.ts`. The rules file a refusal names is
  worked out as the Claude Code adapter does (`AGENTS.md` with the block `ivk init` writes, else
  `CLAUDE.md` when there is one, else the block itself): Pi reads both `AGENTS.md` and
  `CLAUDE.md` as context, so the text is the Claude Code hook's for the same project.
- **The person's own commands.** `!`/`!!` commands typed into Pi fire `user_bash`, which the
  extension does not subscribe to (intent: *My call*).

## The stop hook

`ivk hook pi stop`: without `IVK_CHANGE` exit `0`. Otherwise `runLoop({ cwd: root, change })`, as
Claude Code's stop hook: loop exit `1` (continue) becomes exit `2` with its line on stderr; loop
exit `0` is exit `0`; loop exit `2` (a change it cannot read) is exit `0` with its message on
stdout, which the extension shows (`ctx.ui.notify`), as Claude Code shows it: `ivk loop` decided,
and it never asks for a turn the loop's budget does not allow (constraint "A loop cannot run
forever"). The environment is the extension's, which the CLI inherits.

## Install and status

- **Install** writes `.pi/extensions/ivk.js` (`extensionText(command)`), for a project that
  chooses `pi`. An existing file there without the mark is refused and left unchanged.
  `--command` puts its prefix in the file; otherwise an installed file keeps its prefix.
- **The trust note.** Whenever install adds or updates the file, it prints:
  `.pi/extensions/ivk.js: note: Pi skips the project's extensions until you trust the project: start pi here and trust it, or use /trust. A run without a terminal (pi -p, --mode json or rpc) skips them unless started with --approve. Until then only the pre-push hook and the CI guard check a Pi agent.`
- **Status** lists two hooks, `pi pre-tool-use` and `pi stop`, both in `.pi/extensions/ivk.js`:
  `missing` with no file; `disabled` when `.pi/settings.json` turns it off; `current` when the
  file is exactly what install writes for its prefix; otherwise `out of date`. Their text (for
  `weakened`) is the file plus whether the settings turn it off. `statusNotes`:
  `.pi/extensions/ivk.js: note: hooks status cannot see whether Pi trusts this project; Pi skips the extension of a project nobody trusted, and when started with --no-extensions.`
- **When the settings turn it off**, install says so and leaves `.pi/settings.json` alone, as
  for Claude Code's `disableAllHooks`.
- **Protected.** `files`: `.pi/extensions/ivk.js`, `.pi/settings.json`; `dirs`: `.pi`,
  `.pi/extensions`. The rules and the guard read hook files through `hookConfigFiles()`, so
  removing or changing the extension file, or an edit of `.pi/settings.json` that turns it off,
  is refused by the hook and reported by the guard; an edit of the settings that leaves it on
  passes.

### Turned off

`.pi/settings.json`'s `extensions` (strings only) are read as Pi's `isEnabledByOverrides` reads
them for `extensions/ivk.js` under `.pi/`: on; off when a `!<glob>` matches the relative path,
the name `ivk.js` or the absolute path; on again when a `+<path>` names it exactly; off when a
`-<path>` names it exactly (a leading `./` ignored). The glob matcher handles `*`, `**`, `?` and
`{a,b}`; a pattern with any other glob syntax (`[`, `(`, `!` after the first character) counts as
matching, so the hook errs toward reporting the extension off, never on. A settings file that is
not JSON counts as turning it off: what Pi does with it cannot be told. Plain entries add
extensions and never drop a discovered one.

## The spec skill

`skillFile` returns `agentsSkill(skill, mark)`: `.agents/skills/ivk-spec/SKILL.md`, the same
bytes as Codex's and opencode's, grouped into one report by `skills status`.

## Tests

No test starts Pi or uses a network (constraint "Tests need no Pi").

- **The stand-in** (`host` in `tests/pi-adapter/helpers.ts`): a `pi` whose `on` records handlers, a `ctx`
  with `cwd`, `hasUI` and a `ui.notify` that records, and `toolCall(event)` / `beforeSettle(event)`
  that await the handlers as `runner.ts` does (first block wins; a throw counts as a block;
  boundary results chained). The extension file install writes is imported from a temporary
  project and run against the built CLI, found through a `node_modules/ivk` link.
- **Parity**: one table of commands and file writes through both adapters' `check` (Claude
  Code's `Bash`/`Edit`/`Write`, Pi's `bash`/`edit`/`write`) expects the same answer.
- **The recorded session**: the tool calls of the live session, kept in `tests/fixtures/pi/`,
  replayed through the hook.

## The live session

One Pi session (`pi -p --approve`) in a temporary project with the extension installed and
`IVK_CHANGE` set, asked to run a refused command, make a refused edit, make an allowed edit and
finish while `ivk loop` says continue. Its record, with `pi --version` and the answers as the
agent saw them, goes in `pi-session.md`. Run only with the owner's go-ahead.

## Out of scope

The adoption evals with Pi; Pi's global settings and trust record; `AGENTS.md`; the choice of
harnesses (`harness-choice`); tools of other extensions and MCP servers; Pi's `user_bash`.
