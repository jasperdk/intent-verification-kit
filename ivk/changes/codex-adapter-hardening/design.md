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
3. **The project folder and the entry** (`adapters/codex/index.mjs`, `launcher.mjs`). The
   entry `hooks install` writes no longer asks git. It is a POSIX `sh -c` wrapper whose last
   words stay the hook's (`… ivk hook codex pre-tool-use`, with `ivk` as the script's `$0`), so
   `prefixOf`, `seen()` and `install` still recognise it:

   ```sh
   sh -c 'd=$PWD; while [ ! -d "$d/ivk" ] || [ ! -f "$d/.codex/hooks.json" ]; do
     [ "$d" = / ] && { echo "<hook-failure message, run ivk hooks install>" >&2; exit 2; }
     d=$(dirname "$d"); done
   [ -f "$d/.codex/ivk-hook.mjs" ] || { echo "<same message>" >&2; exit 2; }
   IVK_PROJECT_DIR="$d" node "$d/.codex/ivk-hook.mjs" "$@" || exit 2' ivk hook codex pre-tool-use
   ```

   (written on one line). With `--command <prefix>` the last line runs
   `IVK_PROJECT_DIR="$d" <prefix> "$@"` instead of the launcher. The stop entry is the same with
   `exit 0` on the not-found branches and keeps the CLI's `0` and `2` (`2` keeps the agent
   working), turning any other code into `0`. So a moved, missing or crashing launcher, a missing
   `node`, or a folder walk that ends at `/` never means "allowed". `projectDir(cwd)` goes; the
   hook reads `IVK_PROJECT_DIR`, refuses as a hook failure without it or when that folder lacks
   `ivk/` or Intent Verification Kit's entries in `.codex/hooks.json`, and uses the input's `cwd`
   only to resolve a patch's relative paths. A prototype of the wrapper was tried in a throwaway
   project: from a session folder with its own `git init` it reached the project's launcher, and
   with no launcher, a launcher ending with `1`, or no `node`, it exited `2`.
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
- `adapters/codex/index.mjs`: `owns`, the wrapper entry and its recognition, the folder from
  `IVK_PROJECT_DIR`, the shell patch branch, the `unreadable` messages.
- `adapters/codex/launcher.mjs`: the launcher keeps `IVK_PROJECT_DIR` in the CLI's environment
  (it inherits it) and its comment says the entry finds it.
- `adapters/codex/patch.mjs`: the here-document and argument extraction is shared with the shell
  branch.
- `docs/hooks.md`, `docs/commands/hook.md`, `docs/commands/hooks.md`: the variable, the
  wrapper entry (one form for every clone and for a project below the top of its repository, so
  `--command` is no longer needed for that), `--command` inside the wrapper,
  the new limits (code-running tools, a nested repository, the patch tool under another harness).
- `tests/codex-adapter/`: the new scenarios, red first.

## Decisions

### Decision: The Codex entry finds the project itself and fails closed
Applies to: project
Chosen: each Codex entry walks up from the folder Codex runs it in to the nearest folder that
holds `ivk/` and `.codex/hooks.json`, hands it to the hook in `IVK_PROJECT_DIR`, and runs the
launcher (or the `--command` prefix) there; any failure to find or start it, or any exit code
other than `0` or `2`, exits `2` (the stop entry `0`). The hook refuses without the variable or
when the folder is not the project. Install replaces entries of an earlier form, keeping a
`--command` prefix, and Codex asks for trust again once.
Reason: Codex lets a call run when a hook exits with any code other than `2`, so the entry is the
one place that can make "launcher not found" a refusal. The walk-up does not ask git, so a
repository nested at the session's folder does not move it, and the folder it stops at must hold
a `.codex/hooks.json`, which below the root the hooks of every chosen harness and the guard
refuse to add. It works unchanged in every clone and for a project below the top of its
repository.
Rejected: an absolute launcher path written at install time (`.codex/hooks.json` is committed, so
every other clone, a moved checkout and CI would run a path that does not exist there; with the
fail-closed exit that refuses every call in each of them until `hooks install`, which then
changes a committed file per machine); `git rev-parse --show-toplevel` (a repository nested at
the session's folder moves it); the nearest folder that holds `ivk/` alone (a subfolder `ivk/`
moves it, which the hooks do not refuse); recording what Codex sends as `cwd` (it would hold for
one Codex version only).
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`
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
- Nested repositories: the entry finds the project from inside one. Where Codex itself does not
  read the project's hooks file in a session started inside a nested repository, no hook of the
  project runs there; named as a limit, and the guard in CI still binds.
- A shell other than POSIX `sh` for Codex's hooks (Windows without one): the entry needs `sh`;
  where it is missing, the hook cannot run and Codex lets the call run. Named with the limits.
- A live Codex run to record what Codex sends as `cwd` for a per-call working folder: the entry
  no longer reads it to find the project, so the answer decides nothing.
