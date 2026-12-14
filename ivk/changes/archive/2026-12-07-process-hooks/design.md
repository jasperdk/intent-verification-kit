# Design: process-hooks

## Approach

The rule logic of `scripts/claude-hook.mjs` and `scripts/ci-guard.mjs` moves into
`src/` as TypeScript, unchanged in what it refuses and in its messages. The CLI gains
four commands around it. A new module describes the hooks OpenIntend installs, and
`install`, `status`, `validate`, the tool-call hook and the guard all use it, so they
agree on what "installed", "out of date" and "weakened" mean. The two scripts become
thin wrappers over the built CLI so this repository, its evals and its CI keep
working.

## Modules

| Path | What it holds |
|---|---|
| `src/hooks/shell.ts` | `simpleCommands` and the reading of an `openintend` call inside a shell command (moved from `scripts/claude-hook.mjs`) |
| `src/hooks/rules.ts` | The harness-neutral rules: `checkCommand(command)` and `checkWrite(root, path, after)`, each answering `null` (allow) or the refusal text |
| `src/hooks/installed.ts` | The installed hooks: the guard workflow and pre-push hook, each adapter's files, `hookStates(root)`, the weakening check `weakened(before, after)` and `installHooks` |
| `src/hooks/harness.ts` | What an adapter provides (`HarnessAdapter`), and the loader that finds the package's `adapters/<name>/index.mjs` by name (`require` of an ES module, so the checks stay synchronous) |
| `adapters/claude-code/index.mjs` | The Claude Code adapter, outside `src/`: reads a `PreToolUse` input, works out the file an `Edit`, `MultiEdit` or `Write` would leave, calls the rules naming `CLAUDE.md` as the rules file; the `Stop` event runs the loop; reads and merges `.claude/settings.json` |
| `src/guard/guard.ts` | `guard({ base, head, allowOwnerStep })` (moved from `scripts/ci-guard.mjs`), plus finding E (hooks) |
| `src/commands/guard.ts` | `runGuard`: checks out the base with `git worktree`, calls `guard`, formats the lines |
| `src/commands/hook.ts` | `runHook`: `openintend hook <harness> <event>` |
| `src/commands/hooks.ts` | `runHooksInstall`, `runHooksStatus` |
| `src/commands/override.ts` | `runOverride`: the owner's way through |
| `src/commands/validate.ts` | adds hook warnings |
| `src/cli.ts` | registration only |

`scripts/claude-hook.mjs` imports `dist/cli.js` and runs `hook claude-code
pre-tool-use` (or the arguments it is given). When `dist/` is missing (a worktree that
has not been built) it fails closed for any call it would have checked: a shell
command that names an owner command or the `owner-step` label, and any edit under
`openintend/` or of the hook configuration, are refused with "run npm run build".
Before this change it ran without a build; without this fallback a fresh worktree
would let every call through. `scripts/ci-guard.mjs` re-exports `guard` (the evals
import it) and runs `guard <base>` through `dist/cli.js`.

## Harness code

The canonical `loops` constraint "No harness code in the product" holds unchanged:
nothing under `src/` names a harness (`tests/loop/no-harness.test.ts`). Everything
that names Claude Code is in `adapters/claude-code/index.mjs`, which the package ships
(`package.json` `files`) and the CLI loads by name. `src/` holds what is the same for
every harness: the rules, the guard, the workflow and pre-push hook, the adapter
interface and loader, and the generic handling of hook files (states, weakening,
install), which asks each adapter for its files, its hooks' states and its merge.

The rules take the name of the rules file as an option (`RuleOptions.rules`, "the
project's rules" by default); the adapter passes `CLAUDE.md`, so its refusals read as
before. The guard's summary line says "the rules an agent never breaks in the
project's agent instructions" instead of naming `CLAUDE.md`. The pre-push hook no
longer sets a harness's project variable; its command prefix must run from the clone's
top folder. The adapter is plain JavaScript checked with `// @ts-check` and imports the
built `dist/`, so it needs a build, like the CLI.

## Commands

### `openintend guard <base>`
As `node scripts/ci-guard.mjs <base>` today: compares the working tree of the project
with the merge base of `<base>` and `HEAD`, exit `0` ok, `1` findings, `2` when the
base cannot be checked out. Findings become notices with `GUARD_ALLOW_OWNER_STEP=1`,
which only the CI guard workflow sets, from the `owner-step` label; the environment
variable is how the label reaches the guard, as today. In GitHub Actions lines carry
`::error::` and `::notice::`. Gates are asked in-process (`runGate`), not through a
spawned binary. A project below the git top folder is compared at the same prefix in
the base worktree.

### `openintend hook claude-code <event>`
Reads the hook input as JSON on stdin. `pre-tool-use`: exit `2` with the refusal on
stderr, or `0`. Input it cannot read lets the call through, as today. `stop`: without
`OPENINTEND_CHANGE` exit `0`; otherwise runs `openintend loop` for that change in
process and turns its exit `1` into exit `2` with the line on stderr (the README
recipe, now built in). Other harnesses are added as a new adapter beside
a folder in `adapters/`; an unknown harness or event exits `2`.

### `openintend hooks install [--command <prefix>] [--ci-command <prefix>] [--pre-push] [--base <ref>] [--dry-run]`
Writes:

- `.claude/settings.json`: a `PreToolUse` entry with matcher
  `Bash|Edit|Write|MultiEdit|NotebookEdit`, timeout `10`, command
  `<prefix> hook claude-code pre-tool-use`; a `Stop` entry with command
  `<prefix> hook claude-code stop`. The file is parsed as JSON; every key and entry
  not OpenIntend's is kept, in order. An OpenIntend entry found out of date is replaced
  in place. A file that does not parse is reported and left unchanged (exit `2`).
- `.github/workflows/openintend-guard.yml`: the guard workflow (checkout with full
  history, Node 26, `npm ci`, `<ci-command> guard "origin/$BASE_REF"`, the
  `owner-step` label passed as `GUARD_ALLOW_OWNER_STEP`). An existing file is replaced
  only when it is OpenIntend's (it holds the `guard "origin/$BASE_REF"` line);
  otherwise it is reported and left.
- with `--pre-push`: the file `git rev-parse --git-path hooks/pre-push` names, a
  `sh` script that runs `<prefix> guard <base>`; `<base>` is `--base` or
  `origin/<default branch>`. An existing pre-push hook that is not OpenIntend's is
  reported and left.

`<prefix>` defaults to `npx --no-install openintend`, `--ci-command` to `<prefix>`.
Each file is written only when its text changes; every line of output names a file
and what was added, updated or left (`unchanged`), and `--dry-run` prints the same
without writing. Exit `0`, or `2` for a file it refused to touch.

An installed entry is recognised by its command's last words
(`hook claude-code pre-tool-use`, `hook claude-code stop`, `guard "origin/$BASE_REF"`,
`guard <base>`), not by its prefix, so a project may run the CLI however it likes.

### `openintend hooks status [--json]`
One line per hook: `claude-code pre-tool-use`, `claude-code stop`, `ci guard
workflow`, `git pre-push`, each `current`, `out of date`, `missing` or `disabled`
(`disableAllHooks: true` in `.claude/settings.json` or `.claude/settings.local.json`
disables both Claude Code hooks). Exit `1` when any of the first three is not
`current`, or the pre-push hook is present and not `current`; a missing pre-push hook
is reported as `not installed (optional)`. Out of date means the entry differs from
what `install` writes for the same prefix.

### `openintend override <change> <file> --from <path> [--no-pr]`
The owner's way through. `<file>` is relative to the change folder and must be one of
its approved files (rule 2); `loop.yaml` and every other path are refused with the
command that writes them. Requires an interactive terminal (exit `2` without one, as
`approve`). Shows a line diff of `<file>` against `<path>` and the gates the edit will
close, asks "Write it" / "Do not write", re-reads the file, writes it, and publishes
it as an `owner-step` pull request through `OwnerStep`, as `verdict` does. A
`change.yaml` whose `approvals` or `reviews` would differ is refused: an override
never records a decision. It stores no permission anywhere: the command performs the
one edit and ends, so nothing outlasts it and nothing exists for an agent to set. The
tool-call hook refuses `openintend override`, as it refuses `approve`.

## The rules for the hooks themselves

`installed.ts` reduces each hook to a *state* (`missing`, `current`, `out of date`,
`disabled`) and a *text* (the OpenIntend entry or file as canonical JSON or bytes,
plus the disable flags). A change from `before` to `after` *weakens* a hook when the
hook was not `missing` before, is not `current` after, and its text changed. Adding a
hook, updating it to `current`, and every edit that leaves the OpenIntend entries
alone (an agent's permissions in the same file) do not weaken.

- **Tool-call hook.** For `Edit`, `MultiEdit` and `Write` on `.claude/settings.json`,
  `.claude/settings.local.json`, `.github/workflows/openintend-guard.yml` or the
  pre-push hook, the adapter computes the file the call would leave (an `Edit` whose
  `old_string` is not found leaves the file as it is) and refuses when it weakens a
  hook. `NotebookEdit` on those paths is refused. A shell command is refused when it
  removes, moves, overwrites or edits in place one of those files or a folder holding
  one (`rm`, `mv`, `cp`, `tee`, `truncate`, `ln`, `sed -i`, `perl -i`, a `>` or `>>`
  redirection, `git rm`, `git mv`, `git checkout`/`git restore` of the path), runs
  `git push --no-verify`, or sets `core.hooksPath` (`git config`, `git -c`).
  `openintend hooks install` passes.
- **Guard.** Finding E: for each hook in the repository (the two Claude Code entries
  and the workflow), a pull request that weakens it is a finding, under the same
  `owner-step` notice rule as A to D. The pre-push hook is not in the repository.

## validate

`openintend validate` without a path adds, for a project that has at least one
installed hook, a warning for each hook that is `missing`, `out of date` or
`disabled`, reported on the file the hook lives in (codes `hook-missing`,
`hook-out-of-date`, `hooks-disabled`). A project with no installed hook gets none, so
existing projects and their tests validate exactly as before; `hooks status` is the
check that fails. The exit code is unchanged.

## This repository

`.claude/settings.json` and `.github/workflows/openintend-guard.yml` are written by
`hooks install --command 'node "$CLAUDE_PROJECT_DIR/scripts/claude-hook.mjs"'
--ci-command 'npm run build --silent && node bin/openintend.js'`. The workflow replaces
`.github/workflows/guard.yml`; its workflow name `Guard` and job name `guard` stay, so
the check keeps its name. The Stop hook does nothing unless a session sets
`OPENINTEND_CHANGE`.

## Tests

`tests/claude-hook.test.ts` and `tests/ci-guard.test.ts` keep their cases and import
from `src/` (the cases that tested the no-`yaml` fallback of the script go: `src/`
always has `yaml`; the wrapper's no-build fallback gets its own test). New:
`tests/hooks/installed.test.ts`, `tests/hooks/claude-code.test.ts`,
`tests/commands/hooks.test.ts`, `tests/commands/hook.test.ts`,
`tests/commands/guard.test.ts`, `tests/commands/override.test.ts`, and hook-warning
cases in `tests/commands/validate.test.ts`.

## Out of scope

Adapters for other harnesses, CI systems other than GitHub Actions, harness settings
outside the project, and anything that stops a program an agent runs from writing a
file directly. The README names these as limits.
