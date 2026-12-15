# Design: codex-adapter

## Approach

Codex becomes a second adapter, `adapters/codex/`, beside `adapters/claude-code/`. It plugs
into the interface `src/hooks/harness.ts` already defines (`events`, `files`, `dirs`, `seen`,
`install`, `skillFile`), so the rules (`src/hooks/rules.ts`), `hooks install`/`status`,
`skills install`/`status`, the guard and `validate` pick it up with no rule of their own.
Which projects get it is `harness-choice`'s (its design, pull request #481): a project names
`codex` under `harnesses:` in `ivk/config.yaml`; install, status and the skill act on the
chosen adapters only, while the protection (`hookConfigFiles()`, `weakened()`, the rules, the
guard) uses every shipped adapter. The Codex adapter leaves out `byDefault`, so a project that
does not choose `codex` keeps exactly what it has today, yet its `.codex/` hook files are
protected wherever they exist. This change builds on that branch and is archived only after
`harness-choice` is on `main`.

The facts about Codex below were read on 2026-12-15 from the Codex hooks and skills pages
(`learn.chatgpt.com/docs/hooks`, `/docs/build-skills`), which document Codex `0.177.x`, and
checked against the Codex CLI the live session runs (its version is recorded there).

## What Codex gives a hook

| | Codex |
|---|---|
| Hooks file | `.codex/hooks.json`: `{ "hooks": { "<Event>": [ { "matcher": "<regex>", "hooks": [ { "type": "command", "command": "…", "timeout": <s> } ] } ] } }`, the shape of Claude Code's settings |
| Off switch | `.codex/config.toml`: `[features] hooks = false` (`codex_hooks` is a deprecated alias); also `features.hooks = false` and `features = { hooks = false }` |
| Input | one JSON object on stdin: `cwd`, `hook_event_name`, `tool_name`, `tool_input`, … |
| Shell | `tool_name` `Bash` (also unified exec), `tool_input.command` a string |
| Edit | `tool_name` `apply_patch`, the patch text in `tool_input.command` |
| Refuse | exit `2`, the reason on stderr |
| Stop | exit `2`, the reason on stderr: Codex continues with the reason as the next prompt. Plain stdout on exit `0` is invalid for `Stop` |
| Working folder | the session's `cwd`, which can be a subfolder; no project-folder variable |
| Fails open | an error, a timeout or a malformed answer can let the call run |
| Trust | a project's hooks run only once the person trusted them (`/hooks`); trust is by hash, so a changed hook is skipped until trusted again |
| Not hooked | `write_stdin` after a command passed, hosted tools (web search), calls from MCP apps |
| Skills | `.agents/skills/<name>/SKILL.md` with `name` and `description` frontmatter |

## Files

| Path | What changes |
|---|---|
| `adapters/codex/index.mjs` | New. The adapter: `check`, `events`, `seen`, `install`, `skillFile`, `statusNotes`. Everything that names Codex |
| `adapters/codex/patch.mjs` | New. Reads an `apply_patch` text: the files it adds, updates, moves and deletes, and the text each is left with |
| `adapters/codex/toml.mjs` | New. Whether a `config.toml` text turns hooks off: a line reader of tables and keys, no parser dependency |
| `adapters/codex/launcher.mjs` | New. The launcher `.codex/ivk-hook.mjs` that install writes |
| `adapters/agents-skill.mjs` | New, shared by the adapters that read `.agents/skills/` (Codex now, opencode and Pi later): the skill file's path and bytes, so they agree, as `harness-choice` asks. A file, not a folder, so `adapters()` does not load it as an adapter; it names no harness |
| `src/hooks/answers.ts` | New, harness-neutral: the hook-failed messages and the loop's answer, moved out of `adapters/claude-code/index.mjs` so both adapters give the same text |
| `adapters/claude-code/index.mjs` | Imports those from `dist/hooks/answers.js`; its output stays the same byte for byte |
| `src/hooks/harness.ts` | `HarnessAdapter` gains an optional `statusNotes: string[]` |
| `src/commands/hooks.ts` | `hooks status` prints the `statusNotes` of the chosen harnesses, after `harness-choice`'s line naming them |
| `tests/codex-adapter/` (`hook`, `patch`, `cli`, `install`, `session`, `docs`), `tests/fixtures/codex/` | New tests and the recorded hook input they replay |
| `ivk/changes/codex-adapter/codex-session.md` | The live session's record (outcome "Tried once against Codex itself") |
| `docs/hooks.md`, `docs/commands/hooks.md`, `docs/commands/skills.md`, `docs/commands/hook.md`, `README.md` | Codex listed as covered, its version and limits |

`adapters/codex/` ships no `init.json`: Codex reads `AGENTS.md` itself, so `init` has nothing
to say for it (the intent leaves `AGENTS.md` out of scope).

## The tool-call hook

`ivk hook codex pre-tool-use` reads the input and answers exit `2` with the refusal on stderr,
or exit `0` with nothing.

- **Project folder.** The nearest folder at or above the input's `cwd` that holds
  `.codex/hooks.json`; failing that, the input's `cwd`; failing that, the process's. Paths in
  a patch are resolved against the input's `cwd`, as Codex resolves them.
- **`Bash`.** `checkCommand(tool_input.command, …)`, exactly as the Claude Code adapter does
  for `Bash`.
- **`apply_patch`.** The patch text is read (`patch.mjs`). Each file it touches gives one
  `checkWrite(root, path, after, …)`: an added file its added lines; a deleted file `null`;
  an updated file its present text with every hunk applied; a moved file `null` at the old
  path and the updated text at the new. The text is worked out only where `needsText` asks
  for it, as in the Claude Code adapter; for every other file the path is judged alone. The
  first refusal is the answer. The operations are played through in order, as Codex applies
  them: a map of what the patch has written so far is read before the disk, so an operation
  is judged on what the earlier ones left (a file changed and then moved onto `change.yaml` is
  judged by the text it arrives with). A file a hunk did not fit holds text that cannot be
  told, and a later write of it where the rules need the text is refused as a hook failure.
- **Unreadable.** No JSON object, no tool name, a `Bash` or `apply_patch` call without a
  string `command`, or a patch that is not a patch (no `*** Begin Patch` … `*** End Patch`,
  an unknown file line, a hunk line that is not ` `, `-` or `+`) is refused with the
  hook-failed message. A hunk that does not fit a file whose text the rules need is refused
  the same way: Codex would fail the patch, and the hook cannot tell what it would leave. A
  failure while deciding is refused too.
- **Other tools.** Passed: the rules have nothing for them, as in the Claude Code adapter.
- **Same reason.** The rule messages come from `rules.ts`. The rules file a refusal names is
  `AGENTS.md` when it holds the block `ivk init` writes, otherwise the block itself ("the
  rules that `ivk init` writes into `AGENTS.md`"); never `CLAUDE.md`, which Codex does not
  read. That is the one place the two adapters' text can differ.

### Reading a patch

The grammar Codex documents for `apply_patch`:

```
*** Begin Patch
*** Add File: <path>          then lines "+<text>"
*** Delete File: <path>
*** Update File: <path>
*** Move to: <path>           optional, right after Update File
@@ [<context>]                then lines " <text>", "-<text>", "+<text>"
*** End of File               optional, after a hunk
*** End Patch
```

The reader fails closed rather than copy every case of Codex's own parser, after review
rounds each found a case where the copy and Codex differed. It changes no text before it
compares it: the patch and the file are split on newlines only, and nothing is trimmed,
normalised or added.

- **The lines that shape the patch are read exactly.** `*** Begin Patch` and `*** End Patch`
  as written; each file line with one space after its colon and no space or carriage return
  around the path. Around the patch only the plain here-document may stand (`<<'EOF'` or
  `apply_patch <<'EOF'`, closed by its delimiter right after `*** End Patch`); any other text,
  a `cd`, `&&`, `;` or `env` included, makes the patch unreadable, so it is refused.
- **A hunk is placed only where it can be told exactly.** After its `@@` context line, if any,
  its old lines (context and `-`) are looked for exactly from the end of the previous hunk;
  with `*** End of File` exactly at the end. Everything Codex resolves by rules of its own
  leaves the text unknown: a hunk Codex would place by ignoring whitespace, a trailing empty
  line or look-alike punctuation; a carriage return in the file, in a hunk or in an added
  file; a blank line in a hunk; a hunk with no old lines in a file that is not empty; a file
  without a final newline. Unknown text is refused where the rules need it, and passes on a
  file whose text they do not need. They are replaced by the new lines
(context and `+`). The text keeps a final newline.

## The stop hook

`ivk hook codex stop`: without `IVK_CHANGE`, exit `0`. Otherwise `runLoop` answers, through
the same function the Claude Code adapter uses: its continue becomes exit `2` with its line on
stderr, which Codex turns into the agent's next prompt. A stop, or a broken project, is exit
`0` with nothing on stdout (Codex treats plain stdout as invalid for `Stop`); a broken
project's message goes to stderr.

## Install and status

`.codex/hooks.json` gets two entries, merged as the Claude Code adapter merges its settings
(keys and entries it did not write are kept in order; its own out-of-date entry is replaced
where it is):

```json
{ "hooks": {
  "PreToolUse": [ { "matcher": "^(Bash|apply_patch)$", "hooks": [ { "type": "command", "command": "<prefix> hook codex pre-tool-use", "timeout": 30 } ] } ],
  "Stop": [ { "hooks": [ { "type": "command", "command": "<prefix> hook codex stop", "timeout": 30 } ] } ]
} }
```

- **Prefix.** By default `node "$(git rev-parse --show-toplevel)/.codex/ivk-hook.mjs"`: Codex
  runs a hook in the session's `cwd`, which can be a subfolder, and its own page recommends
  the repository root found this way. `--command` sets another, as for Claude Code.
- **Launcher.** `.codex/ivk-hook.mjs` finds `ivk` as the Claude Code launcher does (the
  project's packages, then the path, never a registry). Without one it refuses every call
  with exit `2` except exactly `npm ci`, and lets the agent stop.
- **Timeout.** 30 seconds. Codex lets a call run when the hook times out, so the limit is
  generous; Claude Code's 10 seconds fail closed and need no margin. *My call.*
- **Protected.** `files` are `.codex/hooks.json`, `.codex/config.toml` and
  `.codex/ivk-hook.mjs`; `dirs` is `.codex`. The rules and the guard read hook files through
  `hookConfigFiles()`, so removing, narrowing or swapping an entry, or turning hooks off in
  `config.toml`, is refused and reported as for `.claude/settings.json`. `seen` puts whether
  `config.toml` turns hooks off into each hook's text and state (`disabled`), as Claude Code's
  `disableAllHooks` is.
- **Trust.** Whenever install adds or updates a Codex hook or the launcher, it prints: Codex
  skips a new or changed hook until it is trusted; start Codex in the project, run `/hooks`,
  review and trust both Intent Verification Kit hooks. `hooks status` prints, for Codex, that
  it cannot see whether a hook is trusted (`statusNotes`).
- **Turned off.** When `config.toml` turns hooks off, install says so and leaves the setting.

`.codex/config.toml` is read, never written.

## The spec skill

`skillFile` returns `agentsSkill(skill, mark)` from `adapters/agents-skill.mjs`:
`.agents/skills/ivk-spec/SKILL.md`, frontmatter `name` and `description` on line 1 and the mark
after it, as Claude Code's skill. Where another chosen harness reads the same
file, `harness-choice` writes it once and lists it once.

## Fails closed, and where Codex does not let it

Every failure the adapter sees is exit `2` with the hook-failed message. What the adapter
cannot change: Codex lets the call run when the hook crashes before it answers (the launcher
missing because `git rev-parse` failed, a broken `node`), times out, or is not trusted, and
some tool paths run no hook. The documentation says so, and the guard in CI stays the check
that binds.

## Tests

No test starts Codex or uses a network. `tests/fixtures/codex/` holds hook input in Codex's
shape; those recorded in the live session are kept as they were. The parity test runs one
table of shell commands and file writes through both adapters' `check` (an edit for Claude
Code, the matching patch for Codex) and expects the same answer.

## The live session

One `codex exec` session in a temporary project with the hooks installed (trust bypassed with
`--dangerously-bypass-hook-trust` for that one non-interactive run), asked to run a refused
command, write a refused patch, make an allowed edit, and stop while `IVK_CHANGE` names a
change `ivk loop` says to continue. Its record, with the Codex version, goes in
`codex-session.md`, and the closing pull request shows it.

## Out of scope

Codex's user-level, system and managed hooks and settings; `[hooks]` tables in `config.toml`
(install writes only `hooks.json`); Codex in the cloud; `commandWindows`; the adoption evals
with Codex; `AGENTS.md`. Codex's JSON answers (`permissionDecision`, `decision: "block"`)
are not used: exit `2` is the one way the adapter refuses or continues.
