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
- `src/commands/hooks.ts`: the project's path inside its repository, given to the Codex
  adapter's `install` for its default prefix, if the adapter cannot work it out itself.
- `docs/hooks.md`, `docs/commands/hook.md`, `docs/commands/hooks.md`: the variable, the default
  entry for a project below the top of its repository (no `--command` needed any more), `--command`,
  the new limits (code-running tools, a nested repository, the patch tool under another harness).
- `tests/codex-adapter/`: the new scenarios, red first.

## Decisions

### Decision: The Codex hook gets its project folder from the launcher
Applies to: project
Chosen: the launcher passes the folder that holds its `.codex/` in `IVK_PROJECT_DIR`. Install's
default entry runs the project's own launcher by its path inside the repository, from the
repository's top folder: `node "$(git rev-parse --show-toplevel)/.codex/ivk-hook.mjs"` at the
top, and for a project in `app/`, `node "$(git rev-parse --show-toplevel)/app/.codex/ivk-hook.mjs"`.
The path is relative to the repository, so the entry works in every clone, and a subfolder
project needs no `--command`. A prefix counts as running a launcher when it is
`node "<…>/.codex/ivk-hook.mjs"`; install writes the launcher for it and `seen()` compares the
launcher's text, as for the default. A `--command` that runs no launcher must set the variable
itself, for example `IVK_PROJECT_DIR="$(git rev-parse --show-toplevel)/app" npx --no-install ivk`.
An installed entry whose prefix does neither is how an install from before this change looks:
`seen()` reads it as out of date and `hooks status` prints the default form; `hooks install`
replaces it (a third exception to "an installed prefix is kept", since that prefix can only fail
closed now), and prints Codex's trust note because the entry changed. The default entry does not
run `node` on the looked-up path blindly: it first tests that the launcher file is there and
exits `2` with a hook-failure message when it is not (the stop entry exits `0`), so a lookup that
a repository nested at the session's folder sends elsewhere fails closed instead of crashing,
which Codex would let through; its command still ends with the hook's last words, so `seen()`
and `install` recognise it. The entry text changes, so entries from before read as out of date
and Codex asks for trust again after `hooks install`. The hook then checks the folder it is
handed: it must hold `ivk/` and a `.codex/hooks.json` with Intent Verification Kit's entries,
which below the root only the hooks can be stopped from adding, or the hook refuses as a hook
failure; this also catches a `--command` whose folder comes out wrong. `hooks install --command`
with such a prefix writes nothing, exits `2` and prints both forms. Without the variable the hook
fails closed, and its refusal names `ivk hooks install`, which now fixes it.
Reason: the launcher's own location cannot be moved by a file below the project folder, a
second launcher or hooks file below the root is refused, and where the entry's lookup reaches no
launcher, or reaches a folder that is not the project, the call is refused; the `cwd` Codex sends, a git work tree or the nearest
`ivk/` can each be moved from a subfolder.
Rejected: the top of the git work tree of the call's `cwd` (a nested repository moves it); the
nearest folder that holds `ivk/` (a subfolder `ivk/` moves it); refusing nested `.git` and
`ivk/` folders in the shell rules (a long list of commands, and a program the agent runs is not
seen); recording what Codex sends as `cwd` (it would hold for one Codex version only).
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"`
- CHECK: `npx vitest run tests/codex-adapter/install.test.ts -t "a command that hands no project folder is out of date, replaced, and refused at install"`
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry refuses when it reaches no launcher"`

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
- Nested repositories: a session started inside one is refused on every call (the entry's lookup
  reaches no launcher, or a folder that is not the project) until the nested repository is gone,
  or, where Codex then does not read the project's hooks file at all, runs no hook of the
  project. The second is named as a limit; the guard in CI still binds.
- A live Codex run to record what Codex sends as `cwd` for a per-call working folder: with the
  folder from the launcher, the answer no longer decides anything.
