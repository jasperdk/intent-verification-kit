# Design: codex-adapter-hardening

## Approach

Four places where the Codex adapter's view can differ from Codex's are brought into line, each
inside `adapters/codex/` plus the shared hook-file hooks the adapters already have, and the
hooks page is extended. No rule moves into the adapter and no rule names Codex.

1. **The off switch** (`adapters/codex/toml.mjs`). `hooksOff` gets a small TOML tokenizer
   instead of the line reader: basic and literal strings, multi-line strings, escapes in keys
   and headers, dotted keys, and inline tables that run over several lines. It reads the
   `features` table and its `hooks` and `codex_hooks` keys from the tokens. Anything outside
   what it tokenizes (an unknown escape, an unclosed string or table, a form it does not know)
   returns "cannot read", which every caller treats as off. The answer becomes three-valued
   inside the adapter (`on`, `off`, `unreadable`); `seen()` maps `unreadable` to `disabled` and
   the refusal and the status line say the text cannot be read and a plain form can.
2. **Subfolder files** (`adapters/codex/index.mjs`). The adapter exports `owns(path)`, as the
   opencode adapter does, true for `.codex/config.toml`, `.codex/hooks.json` and
   `.codex/ivk-hook.mjs` in any folder below the root. The shared rules (`hookTarget`,
   `namesConfig`) and the guard's tree scan (`treeHookFiles`) already ask `owns`, so the hook of
   every chosen harness and the guard protect these files without new shared code. A subfolder's
   `config.toml` is weakening when it reads as off or unreadable; a subfolder's `hooks.json` or
   launcher is weakening whenever it is added or changed.
3. **The project folder** (`adapters/codex/launcher.mjs`, `index.mjs`). The launcher already
   knows its own folder (`dirname(dirname(import.meta.url))`). It passes it to `ivk hook codex`
   in the environment variable `IVK_PROJECT_DIR`. `projectDir` is replaced by reading that
   variable; the hook input's `cwd` is used only to resolve a patch's relative paths. Without the
   variable, pre-tool-use refuses as a hook failure naming `ivk hooks install`, and stop lets
   the agent stop with the same reason on stderr. The launcher text changes, so `seen()` reads
   an installed earlier launcher as out of date and `hooks install` rewrites it; `hooks.json`
   and its trusted entries do not change, so Codex does not ask for trust again.
4. **The patch tool in the shell** (`adapters/codex/index.mjs`, `patch.mjs`). Before the shared
   `checkCommand`, the Codex `Bash` branch looks for a simple command whose program is one of
   the patch tool's names (`apply_patch`, `applypatch`, and the Codex binary with its apply-patch
   flag). When one is found, the command must be exactly that program with its patch as one
   here-document or one argument; the patch is then judged by `checkPatch` as an `apply_patch`
   call. Anything else in the command (a `cd`, a subshell, `env`, a redirection other than the
   here-document, a pipe, another command in the list) refuses as a hook failure. Where the hook
   cannot tell whether a word is the patch tool (a variable, a quoted program name it cannot
   decode), it refuses as a hook failure too.

## Files

- `adapters/codex/toml.mjs`: the tokenizer and the three-valued reading.
- `adapters/codex/index.mjs`: `owns`, the folder from `IVK_PROJECT_DIR`, the shell patch branch,
  the `unreadable` messages.
- `adapters/codex/launcher.mjs`: the launcher passes `IVK_PROJECT_DIR`.
- `adapters/codex/patch.mjs`: the here-document and argument extraction is shared with the shell
  branch.
- `docs/hooks.md`, `docs/commands/hook.md`, `docs/commands/hooks.md`: the variable, `--command`,
  the new limits (code-running tools, a nested repository, the patch tool under another harness).
- `tests/codex-adapter/`: the new scenarios, red first.

## Decisions

### Decision: The Codex hook gets its project folder from the launcher
Applies to: project
Chosen: the launcher passes the folder that holds its `.codex/` in `IVK_PROJECT_DIR`; a hook
installed with `--command` must set the variable itself, and `hooks install --command` says so.
Without it the hook fails closed.
Reason: the launcher's own location cannot be moved by a file below the project folder, and a
second launcher below the root is refused; the `cwd` Codex sends, a git work tree or the nearest
`ivk/` can each be moved from a subfolder.
Rejected: the top of the git work tree of the call's `cwd` (a nested repository moves it); the
nearest folder that holds `ivk/` (a subfolder `ivk/` moves it); refusing nested `.git` and
`ivk/` folders in the shell rules (a long list of commands, and a program the agent runs is not
seen); recording what Codex sends as `cwd` (it would hold for one Codex version only).
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"`

### Decision: A Codex config the reader cannot read counts as off
Applies to: project
Chosen: the reader tokenizes the TOML forms Codex accepts for keys, headers, strings and inline
tables, and reads anything else as off, also a valid text that leaves hooks on.
Reason: a false "on" lets a pull request turn the hooks off unseen; a false "off" costs one
rewrite of `config.toml` in a plain form, and the message says so.
Rejected: a TOML dependency (the runtime dependencies stay `commander` and `yaml`); the line
reader with more special cases (each Codex release can add a form).
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"`

## Out of scope

- Judging a call of Codex's patch tool as a patch in the Claude Code and Pi hooks (the shared
  shell rules). The patch tool is normally only on the path inside a Codex session; the hooks
  page names it as a limit.
- Nested repositories: a session started inside one runs no hook of the project. Named as a
  limit; the guard in CI still binds.
- A live Codex run to record what Codex sends as `cwd` for a per-call working folder: with the
  folder from the launcher, the answer no longer decides anything.
