# Design: claude-hook-hardening

## Approach

Each outcome is met where the fault is: how the Claude Code adapter reads a path or a
settings file, how the shared rules compare a path with a protected one, and what the
unbuilt wrapper matches. Every fix errs toward refusal only inside the boundary the
intent sets, so that commands and edits that touch no protected file pass as today.

The scenarios are written first in one new file, `tests/hooks/claude-hook-hardening.test.ts`,
and run red on the code at `main` before any fix (`red: required`, `corrects:
[process-hooks]`). Test titles start with `claude-hook-hardening:`, as the spec's
`CHECK:` lines select them.

Public text (this file, the spec, the tests' titles and the documentation) names
categories of spelling, never a concrete input that gets past the code at `main`. The
tests hold the concrete inputs; they land in the same pull request as the fix.

## Modules and files

| File | What changes |
|---|---|
| `adapters/claude-code/index.mjs` | `claudePath()`; the added shell tool; `seen()` reads settings as Claude Code loads them; `widens()` |
| `src/hooks/rules.ts` | `destination()` and the path comparisons honour a case-blind file system; `namesConfig()` matches spellings and patterns; `checkHookWrite()` asks the adapters' `widens()` |
| `src/hooks/case.ts` (new) | `caseBlind(dir)`: whether the file system at `dir` tells letter case apart |
| `src/hooks/harness.ts` | The optional adapter function `widens` in the adapter description |
| `scripts/claude-hook.mjs` | The unbuilt path: the same shell tools, path reading and hook-file matching, stricter where it cannot be exact |
| `.claude/settings.json` | Reinstalled with `ivk hooks install` once the matcher changes |
| `docs/hooks.md`, `README.md` | The tools checked and the four limits |

`src/guard/` does not change: the guard reads the hooks through `seen()` and
`weakened()`, so it sees the settings Claude Code would skip (outcome 5) without a
change of its own, and it never calls `widens()` (outcome 6's *My call*).

## Edit paths (outcome 1)

`claudePath(file, root)` in the adapter applies the steps Claude Code applies to an
edit tool's path before it resolves it, in the same order, and then resolves it
against the project folder. `check()` passes its result to `checkWrite()` and to
`after()`. A path that holds a character Claude Code would not accept in a path, or
that the steps cannot turn into one absolute path, is refused with the hook's
"could not read" message.

The steps are the adapter's, not the shared rules': another harness reads paths its
own way (Codex does not expand what Claude Code expands), and each adapter keeps its
own path function. The Windows step (a drive written the way a POSIX shell writes it)
runs only on `win32`; no CI run shows it, and the documentation names it.

## Letter case (outcome 2)

- `destination()` uses `realpathSync.native` on the nearest existing ancestor, so a
  path in another case resolves to the case on disk where the file system ignores case.
- `projectPath()` and `hookTarget()` compare with the root case-insensitively when
  `caseBlind(root)` is true, and exactly as today when it is false.
- `caseBlind(dir)` probes once per folder and caches the answer: it compares the
  `stat` of the folder with the `stat` of the same path with its letters' case
  flipped. A path with no letter, or a probe that fails, reads as case-aware: the rules
  then do exactly what they do today, which is what the intent promises there.

**Testing on Linux CI.** CI's file system tells case apart, so the case-blind scenario
does not rely on it. The test mocks `src/hooks/case.ts` (`vi.mock`) so that
`caseBlind` returns true, and gives the rules a temporary project whose protected files
exist in their on-disk case; the mocked comparison is what is under test. A second
test runs the real probe and, on a case-blind file system (macOS by default), the same
cases unmocked; on Linux it asserts the probe reads case-aware. Neither is skipped.
Nothing an agent can set turns the mock on: it is a test-only module replacement, not
an option or an environment variable.

## Shell tools (outcome 3)

`SHELL_TOOLS` in the adapter gains the built-in tool that runs a shell command in the
background. Its command field is confirmed against Claude Code's own tool description
before the test is written; when its input has no string command, the hook refuses it
as unreadable, as it does for `Bash`. `MATCHER` follows from `SHELL_TOOLS`, so
`preToolUseEntry()` changes, `seen()` reports an entry installed with the earlier
matcher as `out of date` (it compares the entry with what install writes), and
`weakened()` does not report the reinstall (same prefix, current afterwards).

## Hook-file spellings (outcome 4)

`namesConfig(word, ctx)` in `src/hooks/rules.ts`:

1. normalizes the word as a POSIX path (`path.posix.normalize`, after `\` → `/`);
2. when the word holds a pattern character (`*`, `?`, `[`), turns it into a pattern
   and refuses when it could match any hook file path or any of its trailing segments;
3. when the command may work in another folder (a `cd`, `pushd` or a `-C`/`--git-dir`
   style option earlier in the command line, or a working folder in the call's input),
   also counts a word equal to the last segment(s) of a hook file path.

A word the shell builds from a variable is judged as written, as today; that is the
documented limit of a program the agent runs, not this change's.

## Settings Claude Code would skip (outcome 5)

`seen()` reads the settings file that holds the entries as Claude Code loads it:

- not a JSON object: off (today it reads `missing`, and `weakened()` already reports
  the change; status will say `disabled` for an existing file it cannot read);
- `disableAllHooks` or `allowManagedHooksOnly` present with a value other than
  `false`, in either settings file: off;
- `hooks` not an object, an event under it not a list, or an entry under
  `PreToolUse` or `Stop` not of the shape Claude Code runs (an object with a `hooks`
  list of objects with a string `type`): off;
- a value of the wrong kind for a key in `STRICT_KEYS`: off. `STRICT_KEYS` is a short
  table in the adapter of the top-level keys whose kind Claude Code checks and whose
  failure skips the file, taken from Claude Code's settings schema, each with its
  kind. A key not in the table is not read.

The local settings file counts only for the two settings that turn hooks off: Claude
Code skipping it leaves our entries, which live in `.claude/settings.json`, in force.

## A second hook or plugin (outcome 6)

The adapter description gains an optional function:

```ts
widens?(before: Record<string, string | null>, after: Record<string, string | null>): string[];
```

It returns what an edit adds that can change a call after ours, one line each, or none.
`checkHookWrite()` in the rules calls it for the adapters whose files the edit
touches, after `weakened()`, and refuses with those lines. The guard does not call it.

The Claude Code adapter's `widens()` compares, across `.claude/settings.json` and
`.claude/settings.local.json`: the `PreToolUse` hook commands other than ours, the
plugins turned on in `enabledPlugins`, and the keys of `extraKnownMarketplaces`.
Anything present after and not before is an addition. Removals and every other key
are not read.

For the shell route, a write to either settings file is already refused outside
`hooks install`. The adapter also refuses Claude Code's own plugin command when it
installs or enables a plugin, or adds a source of plugins, at project or local scope;
at user scope it passes (a user-scope write is the limit the intent keeps).

## Before a build (outcome 7)

`scripts/claude-hook.mjs` cannot import `dist/`, so its unbuilt path keeps its own
copies, each with a parity test that ties it to the built code:

- its `SHELL_TOOLS` equals the adapter's (the test reads both);
- its path reading applies the same steps as `claudePath()`, then compares
  case-insensitively whatever the file system (outcome 7 allows that; outcome 2's
  promise is the shared rules');
- its shell check splits the command into words, normalizes each as in outcome 4, and
  refuses when a word could match a hook file path or a trailing segment of one,
  case-insensitively, or when the command names a hook file's last segment at all. It
  is cruder than the built rules and stricter; the parity test feeds it every command
  the built rules refuse for naming a hook file and asserts it refuses each, and feeds
  it the recovery commands and asserts they pass.

The stale-build path (hook-recovery) does not change: it already refuses every call
other than the recovery commands.

## Documentation (outcome 8)

`docs/hooks.md`: the Claude Code section lists every tool of `MATCHER`; the limits
gain the four items of the intent, and say that Claude Code asks before writing its
user settings. `README.md`: its limits name the same four, briefly. A docs test reads
`MATCHER` and checks the section names each tool.

## Out of scope

- The guard reporting a sibling hook or plugin (owner's call: a documented limit).
- Refusing an agent's write to the user settings of any harness (owner's call).
- Sibling hooks, plugins and extensions in Codex, opencode and Pi.
- Windows forms beyond what `realpathSync.native` and `claudePath()`'s Windows step
  cover; no CI run shows them.
- The Codex and opencode findings of the same audit; each is its own change.
