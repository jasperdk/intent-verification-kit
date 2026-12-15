# Design: opencode-adapter

## Approach

opencode becomes an adapter, `adapters/opencode/`, beside `adapters/claude-code/`. It plugs
into the interface `src/hooks/harness.ts` defines (`events`, `files`, `dirs`, `seen`,
`install`, `skillFile`), so the rules (`src/hooks/rules.ts`), `hooks install`/`status`,
`skills install`/`status`, the guard and `validate` pick it up with no rule of their own.

Which projects get it is `harness-choice`'s (its design, pull request #481): a project names
`opencode` under `harnesses:` in `ivk/config.yaml`; install, status and the skill act on the
chosen adapters only, while the protection (`hookConfigFiles()`, `weakened()`, the rules, the
guard) uses every shipped adapter. The adapter leaves out `byDefault`, so a project that does
not choose `opencode` keeps exactly what it has today, yet its opencode plugin file and config
are protected wherever they exist. This change builds on that branch and is archived only
after `harness-choice` is on `main`.

Unlike Claude Code and Codex, opencode has no command hooks: it runs JavaScript plugins inside
its own process. So the adapter has two halves:

- **The plugin file** `.opencode/plugins/ivk.js`, which `hooks install` writes. It holds no
  rule. Before each tool call it hands the call to `ivk hook opencode pre-tool-use` and rejects
  the call when the answer is a refusal, or when there is no answer it can read.
- **The adapter** `adapters/opencode/index.mjs`, which answers that event with the same rules
  as the Claude Code adapter.

The facts about opencode below were read on 2026-12-15 from opencode's documentation and
source at tag `v2.5.1` (`anomalyco/opencode`, the latest release, 2026-12-09):
`services/site/src/docs/content/{plugins,tools,skills,config}.mdx`,
`build/plugins/{index,server,migrate-v1}.mdx`, and `packages/core/src/{tool.ts,plugin/module.ts,plugin/hooks.ts}`,
`packages/plugin/src/promise/adapter.ts`, `packages/util/src/patch.ts`,
`packages/core/src/tool/plugin/{edit,write,patch,shell}.ts`. The live session checks them
against the opencode binary it runs (its version is recorded there).

## What opencode 2 gives a plugin

| | opencode 2 |
|---|---|
| Where | A `.js` or `.ts` file directly in `.opencode/plugins/` is loaded automatically, in every discovered `.opencode/` folder |
| Shape | The default export: an object with a string `id` and a `setup(ctx)` function (the "promise" form). `Plugin.define` from `@opencode/plugin` only types it, so a plain object needs no import |
| Before a tool call | `await ctx.tool.hook("execute.before", (event) => …)`; `event.tool` (the tool's name), `event.input` (its arguments), `event.codemode`, `event.sessionID`, … |
| Refuse | Throwing, or returning a rejected promise, from `execute.before`: opencode turns any error into a `Tool.Error` whose message the model sees, and that call alone fails |
| Code Mode | The calls the `execute` tool makes go through `execute.before` too, with `codemode: true` |
| Other plugins | Run in plugin order on the same event; a later one sees, and may change, the call after ours judged it |
| Off switch | `"plugins": ["-<id>"]` in `opencode.json(c)` (also `-*`, and `-<prefix>.*`); entries processed in order, a later plain id re-enables; project files are `opencode.json(c)` and `.opencode/opencode.json(c)`, the latter applied last. Global (`~/.config/opencode/`), system (`/etc/opencode/`) and managed settings can do the same, outside the project |
| A plugin that fails to load | `LoadError` logged; the plugin is not loaded (to be confirmed by the live session) |
| Tools | `shell` (`command`, `workdir`), `edit` (`path`, `oldString`, `newString`, `replaceAll`), `write` (`path`, `content`), `patch` (`patchText`, Codex's `apply_patch` grammar), `execute` (Code Mode), and read-only tools (`read`, `glob`, `grep`, `webfetch`, `websearch`, `question`, `skill`, `todowrite`); MCP and plugin tools add their own names |
| Stop | No event that keeps an agent from ending its turn |
| Skills | `SKILL.md` under `.opencode/skills/`, `.claude/skills/` or `.agents/skills/`; the skill's id is its folder's name, so the same `ivk-spec` folder in two of them is one skill |

## Files

| Path | What changes |
|---|---|
| `adapters/opencode/index.mjs` | New. The adapter: `check`, `events`, `files`, `dirs`, `seen`, `install`, `skillFile`. Everything that names opencode, apart from the two files below |
| `adapters/opencode/plugin.mjs` | New. The text of the plugin file install writes, `pluginText(command)` |
| `adapters/opencode/patch.mjs` | New. Reads a `patch` text as opencode reads it: the files it adds, updates, moves and deletes, and the text each is left with |
| `adapters/opencode/config.mjs` | New. Whether the project's opencode config turns the plugin off: a JSONC reader (comments and trailing commas) and the `plugins` entries in order |
| `tests/opencode-adapter/` (`hook`, `patch`, `plugin`, `cli`, `install`, `skills`, `session`, `docs`), `tests/fixtures/opencode/` | New tests, the stand-in for opencode's plugin interface, and the recorded tool calls they replay |
| `ivk/changes/opencode-adapter/opencode-session.md` | The live session's record (outcome "Tried once against opencode itself") |
| `docs/hooks.md`, `docs/commands/hooks.md`, `docs/commands/hook.md`, `docs/commands/skills.md`, `README.md` | opencode listed as covered, its version and limits |

Nothing under `src/` changes for opencode: the adapter needs no new field in
`HarnessAdapter`. `adapters/opencode/` ships no `init.json`: opencode reads `AGENTS.md` itself
(the intent leaves `AGENTS.md` out of scope).

### Sharing with codex-adapter

`codex-adapter` owns the two shared files its design plans: `adapters/agents-skill.mjs` (the
bytes of `.agents/skills/ivk-spec/SKILL.md`) and `src/hooks/answers.ts` (the hook-failed
messages, moved out of the Claude Code adapter). The changes are archived in the order
`harness-choice`, `codex-adapter`, `opencode-adapter`, `pi-adapter`. This change does not
create those files; once `codex-adapter`'s branch has them, it is merged into this one and:

- **The skill**: `skillFile` returns `agentsSkill(skill, mark)` from `adapters/agents-skill.mjs`.
  Until then it gives the same bytes itself, and a test holds them equal to Claude Code's text.
- **The hook-failed messages** come from `dist/hooks/answers.js`, for the adapter and for the
  text of the plugin file. Until then they are imported from `adapters/claude-code/index.mjs`,
  which exports them for this with its output unchanged; that export is dropped then, so no
  adapter duplicates them.
- **The patch reader** stays opencode's own (`adapters/opencode/patch.mjs`): opencode's
  `Patch.parse`/`derive` differ from Codex's in small ways (an `*** Environment ID:` line, a
  Unicode-punctuation match), and the reader follows the harness that applies the patch.

## The plugin file

`.opencode/plugins/ivk.js`, written by `hooks install`, wholly Intent Verification Kit's:

```js
// Written by "ivk hooks install" … Update it with "ivk hooks install", not by hand.
import { spawn } from 'node:child_process';
…
const COMMAND = null; // or the --command prefix, as a JSON string
export default {
  id: 'intent-verification-kit',
  async setup(ctx) {
    await ctx.tool.hook('execute.before', async (event) => {
      const refusal = await ask({ tool: event.tool, input: event.input, codemode: event.codemode === true, directory: ctx.location?.directory });
      if (refusal !== null) throw new Error(refusal);
    });
  },
};
```

- **Project folder.** The folder two levels above the plugin file (`new URL('../..', import.meta.url)`):
  the plugin belongs to the project it was installed in. The CLI runs there.
- **Finding the CLI.** With `COMMAND` null, as the Claude Code launcher finds it: the
  project's `node_modules/ivk` (run with `node`, never opencode's own executable, which is
  not Node) here or in a folder above, then `ivk` on the path; never a package registry.
  With `--command`, that prefix through the shell: `<prefix> hook opencode pre-tool-use`.
- **Asking.** The call goes to the CLI as one JSON object on stdin:
  `{ "tool", "input", "codemode", "directory", "root" }`. Exit `0` lets the call run; exit `2`
  rejects it with stderr as the reason, which the agent sees.
- **Fails closed.** A CLI that cannot be started, is ended by a signal, exits with another
  code, or does not answer within 30 seconds rejects the call with the hook-failed message
  (constraint "Fails closed"). An event the plugin cannot read (no tool name) is rejected the
  same way. Where no CLI is found, every call is rejected except a `shell` call whose command
  is exactly `npm ci`, as the Claude Code launcher does.
- **Only Node and opencode.** `node:child_process`, `node:fs`, `node:path`, `node:url`;
  no import of `@opencode/plugin` (constraint "No new runtime dependency").
- **The id** `intent-verification-kit` is what an opencode config would name to turn it off.

## The tool-call hook

`ivk hook opencode pre-tool-use` reads the plugin's JSON and answers exit `2` with the refusal
on stderr, or exit `0` with nothing. `check(call, root)`:

- **Paths** are resolved against `directory` (the session's location) when it is a string,
  else against the project folder; `shell`'s `workdir` is not needed by the rules.
- **`shell`.** `checkCommand(input.command, …)`, exactly as the Claude Code adapter does for
  `Bash`.
- **`edit`, `write`.** `checkWrite(root, path, after, …)`. `after` is worked out only where
  `needsText` asks for it: `write` its `content`; `edit` the present text with `oldString`
  replaced by `newString` (every occurrence with `replaceAll`). opencode's `edit` also matches
  across line endings, trailing whitespace and Unicode punctuation; the hook does not copy
  that: when `oldString` is not in the text exactly (or is there more than once without
  `replaceAll`) in a file whose text the rules need, the hook cannot tell what the edit
  leaves and refuses with the hook-failed message. An exact edit is always judged.
- **`patch`.** The patch text is read (`patch.mjs`). Each file it touches gives one
  `checkWrite`: an added file its added lines; a deleted file `null`; an updated file its text
  with every hunk applied; a moved file `null` at the old path and the updated text at the
  new. As for `edit`, the text is worked out only where `needsText` asks for it, and a hunk
  that does not fit such a file is a hook failure. The first refusal is the answer.
- **Read-only tools** (`read`, `glob`, `grep`, `webfetch`, `websearch`, `question`, `skill`,
  `todowrite`) pass.
- **`execute`** passes: it runs JavaScript with no file access of its own, and every tool it
  calls comes back through `execute.before` with `codemode: true`, where it is judged as a
  direct call. That a program run this way is not judged as a whole is a documented limit
  (intent: *My call*).
- **Every other tool** (MCP tools, other plugins' tools, built-ins this list does not name):
  each string under a key that names a path (`path`, `filePath`, `file_path`, `file`,
  `filename`, `target`, `destination`, `dest`, `source`, `from`, `to`, `output`, and the same
  keys holding a list of strings), at the top of its input, is judged as a write of that path
  with an unknown text (`checkWrite(root, p, undefined)`). A path the rules protect, or whose
  text they need, is refused; every other path passes. So an unknown tool that only reads a
  protected file is refused too: the hook cannot tell a read from a write (outcome "Every tool
  that names a file it writes is checked").
- **Unreadable.** No JSON object, no tool name, a `shell` call without a string `command`, an
  `edit`/`write` without a string `path`, a `write` without a string `content`, a `patch`
  without a string `patchText`, or a patch that is not one (no `*** Begin Patch` … `*** End Patch`,
  an unknown `***` line, a hunk line that is not ` `, `-` or `+`) is refused with the
  hook-failed message, and so is a failure while deciding.
- **Same reason.** The rule messages come from `rules.ts`. The rules file a refusal names is
  `AGENTS.md` when it holds the block `ivk init` writes, otherwise the block itself ("the rules
  that `ivk init` writes into `AGENTS.md`"); never `CLAUDE.md`, which opencode reads only as a
  fallback. That is the one place the text can differ from Claude Code's.

### Reading a patch

The grammar opencode documents (`packages/core/src/tool/patch-grammar.txt`, Codex's):

```
*** Begin Patch
*** Environment ID: <id>      optional, ignored
*** Add File: <path>          then lines "+<text>"
*** Delete File: <path>
*** Update File: <path>
*** Move to: <path>           optional, right after Update File
@@ [<context>]                then lines " <text>", "-<text>", "+<text>"
*** End of File               optional, after a hunk
*** End Patch
```

A here-document around it (`<<'EOF'` … `EOF`) is ignored, as opencode's `stripHeredoc` does.
A hunk is applied as opencode's `derive` applies it: after its `@@` context, if any, its old
lines are looked for from the end of the previous hunk, exactly, then ignoring trailing
whitespace, then surrounding whitespace, then Unicode punctuation; with `*** End of File` at the
end; with no old lines the new lines go at the end. The text keeps a final newline.

## No stop hook

opencode has no event that keeps an agent from ending its turn. The adapter's `events` hold
only `pre-tool-use`, `seen` lists only `opencode pre-tool-use`, and nothing sends a new prompt
after a turn (intent: *My call*). The documentation says that a loop in opencode rests on the
agent running `ivk loop` as `AGENTS.md` tells it.

## Install and status

- **Install** writes `.opencode/plugins/ivk.js` (`pluginText(command)`), for a project that
  chooses `opencode`. An existing file that is not Intent Verification Kit's plugin (no
  "Written by "ivk hooks install"" line) is refused and left unchanged. `--command` puts its
  prefix into the file; otherwise an installed file keeps its prefix, as the Claude Code
  settings do.
- **Status** lists one hook, `opencode pre-tool-use`, in `.opencode/plugins/ivk.js`:
  `missing` with no file; `disabled` when the project's opencode config turns the plugin off;
  `current` when the file is exactly what install writes for its prefix; otherwise
  `out of date`. Its text for `weakened` is the plugin text plus whether the config turns it
  off, as Claude Code's `disableAllHooks` is part of its hooks' text.
- **When the config turns it off**, install says so and leaves the config alone, as for
  Claude Code.
- **Protected.** `files` are `.opencode/plugins/ivk.js`, `opencode.json`, `opencode.jsonc`,
  `.opencode/opencode.json` and `.opencode/opencode.jsonc`; `dirs` are `.opencode` and
  `.opencode/plugins`. The rules and the guard read hook files through `hookConfigFiles()`, so
  removing or changing the plugin file, or a config edit that turns it off, is refused by the
  hook and reported by the guard, as for `.claude/settings.json`. An edit of the config that
  leaves the plugin on passes: it weakens nothing.
- **Any folder.** opencode reads config files in every folder from the session's up, and loads
  plugins from the `plugin/` and `plugins/` folders of each `.opencode/` folder. The adapter's
  `owns(path)` names these anywhere in the project (`opencode.json(c)`, `.opencode/opencode.json(c)`,
  anything under `.opencode/plugin(s)/`). The harness-neutral side reads them through it:
  `readHookFiles` adds the files adapters own in the tree (`.git` and `node_modules` not read),
  the hook treats an owned path as a hook file (also as a shell word), and the guard compares
  them between base and head. A plugin file other than ours that declares the plugin's id
  reads as turning it off: opencode keeps one of two plugins with one id.

### Turned off

The config files are read in opencode's order (`opencode.json`, `opencode.jsonc`,
`.opencode/opencode.json`, `.opencode/opencode.jsonc`), their `plugins` string entries in
order: `-<p>` turns the plugin off when `<p>` matches `intent-verification-kit`, a later
`<p>` turns it on again. `<p>` matches when it is `*`, the id itself, or `<prefix>.*` /
`<prefix>*` with the id starting with `<prefix>` (a little wider than opencode, which only errs
toward reporting the plugin off). A config file that does not parse counts as turning it off:
what it does cannot be told, so an edit that leaves one is refused.

What else cannot be told counts as off too (opencode 2.5.1's source, `config/variable.ts`,
`config/plugin/source.ts`, `plugin/supervisor.ts`, `plugin/module.ts`): an environment
substitution anywhere in a config (it is put into the text before parsing), a file substitution
in a `plugins` entry or a top-level key, an object `plugins` entry that names the plugin or its
file, and `policies` that mention plugins or a wildcard. A config in a subfolder counts on its
own, for a session started there.

### Paths

`landing(base, path)` resolves a path as opencode's `resolvePath` and environment paths do:
`local:` before a rooted path is this machine; any other prefix of two or more characters
before a rooted path is another machine or environment, refused as unreadable; Git Bash and
Cygwin drive forms on Windows; `~` and `~/` to the home folder; then against the session's
folder.

## The spec skill

`skillFile` returns `.agents/skills/ivk-spec/SKILL.md`, frontmatter `name` and `description`
on line 1 and the mark after it, the same bytes Codex's design gives (see "Sharing with
codex-adapter"). opencode also reads `.claude/skills/`; the skill's id is its folder name, so
a project with Claude Code and opencode has one `ivk-spec` skill in opencode, not two.

## Tests

No test starts opencode or uses a network (constraint "Tests need no opencode").

- **The stand-in** (`tests/fixtures/opencode/host.mjs`): a `ctx` whose `tool.hook` records the
  callback, whose `location.directory` is the temporary project, and an `execute.before` call
  that awaits the callback and reports whether it threw and with what message, as opencode's
  promise adapter does. The plugin file install writes is imported from the temporary project
  and run against it, with the built CLI found through a `node_modules/ivk` link.
- **Parity**: one table of shell commands and file writes through both adapters' `check` (an
  `Edit`/`Write` for Claude Code, the matching `edit`/`write`/`patch` for opencode) expects
  the same answer.
- **The recorded session**: the tool calls the live session made, kept in
  `tests/fixtures/opencode/` as recorded, replayed through the hook.

## The live session

One `opencode run` session in a temporary project with the plugin installed, asked to run a
refused command, make a refused edit, make an allowed edit, and then run once with the CLI out
of reach (no `node_modules/ivk`, none on the path) and once with a CLI that crashes. Its record,
with `opencode --version` and the reasons as the agent saw them, goes in `opencode-session.md`,
and the closing pull request shows it. It also checks the table above where opencode's
documentation is silent: whether a plugin file that fails to load lets calls run, and which
flags of `opencode --help` start opencode without project plugins.

## Out of scope

opencode version 1 (its `server()` plugin form is not written); opencode's permission rules,
global, system and managed config; `AGENTS.md`; the adoption evals with opencode; TUI and
desktop parts of a plugin.
