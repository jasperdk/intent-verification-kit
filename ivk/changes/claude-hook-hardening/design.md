# Design: claude-hook-hardening

## Approach

Each outcome is met where the fault is: how the Claude Code adapter reads a path or a
settings file, how the shared rules compare a path with a protected one, and what the
unbuilt wrapper matches. Where the code cannot tell, it errs toward refusal (or toward
"off"), inside the boundary the intent sets, so that commands and edits that touch no
protected file pass as today.

The scenarios are written first in one new file, `tests/hooks/claude-hook-hardening.test.ts`,
and run red on the code at `main` before any fix (`red: required`, `corrects:
[process-hooks]`). Test titles start with `claude-hook-hardening:`, as the spec's
`CHECK:` lines select them.

Public text (this file, the spec, the tests' titles and the documentation) describes
categories and outcomes. Exact identifiers (setting names, spellings, library calls)
appear only in the code and the tests, which land in the same pull request as the fix.

## Modules and files

| File | What changes |
|---|---|
| `adapters/claude-code/index.mjs` | The edit-path reader; the added shell tool; the settings reader; `widens()` |
| `src/hooks/rules.ts` | Path comparison on a case-blind file system; the hook-file word matcher; `checkHookWrite()` asks the adapters' `widens()` |
| `src/hooks/case.ts` (new) | `caseBlind(dir)`: whether the file system at `dir` tells letter case apart |
| `src/hooks/harness.ts` | The optional adapter function `widens` in the adapter description |
| `scripts/claude-hook.mjs` | The unbuilt path: the same shell tools, path reading and hook-file matching, stricter where it cannot be exact |
| `.claude/settings.json` | Reinstalled with `ivk hooks install` once the matcher changes |
| `docs/hooks.md`, `docs/commands/hooks.md`, `README.md` | The tools checked, the wider meaning of `disabled`, and the limits |

`src/guard/` does not change: the guard reads the hooks through `seen()` and
`weakened()`, so it sees the settings Claude Code would skip (outcome 5) without a
change of its own, and it never calls `widens()` (outcome 6's *My call*).

## Edit paths (outcome 1)

A path reader in the adapter applies the steps Claude Code applies to an edit tool's
path before it resolves it, in the same order, and then resolves it against the
project folder. `check()` passes its result to `checkWrite()` and to `after()`. A path
the steps cannot turn into one absolute path is refused with the hook's "could not
read" message.

The steps are the adapter's, not the shared rules': another harness reads paths its
own way, and each adapter keeps its own path function. Steps that apply only on
Windows run only there; no CI run shows them, and the documentation names them.

## Letter case (outcome 2)

- Where an edit lands is resolved to the case on disk, through the nearest existing
  ancestor, so a path in another case resolves to the protected file where the file
  system ignores case.
- The project-path and hook-file comparisons ignore case when `caseBlind(root)` is
  true, and compare exactly as today when it is false.
- `caseBlind(dir)` probes once per folder and caches the answer by comparing the
  folder with the same path in another case. A path with no letter, or a probe that
  fails, reads as case-aware: the rules then do exactly what they do today, which is
  what the intent promises there.

**Testing on Linux CI.** CI's file system tells case apart, so the case-blind scenario
does not rely on it. The test replaces `src/hooks/case.ts` (`vi.mock`) so that
`caseBlind` returns true, and gives the rules a temporary project whose protected files
exist in their on-disk case; the case-blind comparison is what is under test. A second
test runs the real probe: on a case-blind file system it runs the same cases unmocked;
on Linux it asserts the probe reads case-aware. Neither is skipped. Nothing an agent
can set turns the replacement on: it is a test-only module replacement, not an option
or an environment variable.

## Shell tools (outcome 3)

`SHELL_TOOLS` in the adapter gains the built-in tools that run a shell command and are
not in the matcher today. Each one's command field is confirmed against Claude Code's
own tool description before the test is written; when its input has no string command,
the hook refuses it as unreadable, as it does for `Bash`. `MATCHER` follows from `SHELL_TOOLS`, so
`preToolUseEntry()` changes, `seen()` reports an entry installed with the earlier
matcher as `out of date` (it compares the entry with what install writes), and
`weakened()` does not report the reinstall (same prefix, current afterwards).

## Hook-file spellings (outcome 4)

The word matcher in `src/hooks/rules.ts` judges each word in a removing, moving or
overwriting position:

1. it normalizes the word as a path before comparing it with the hook files;
2. a word the shell would expand into several paths counts when any path it could
   expand to is a hook file;
3. a word equal to the end of a hook file's path (its name, or its name with the
   folders above it) counts, **unless** the hook can show that the command works in the
   project folder. The hook shows that only for a command it reads whole, with no
   part that could run in another folder. Anything else (a form it does not know, a
   nested command, a working folder in the call's input other than the project folder) counts. The default is
   "counts", so a form the matcher does not list fails toward refusal.

A word is judged in each of its brace alternatives, and also as the shell decodes its
quoting where it holds such quoting. A pattern may stand for a hidden name too, since the
shell's own options can let it. A pattern word is judged by what it reaches: where the hook
knows the folder the command runs in, by the files it expands to there, and also as written
(what the shell passes on when it matches nothing); a word at the project folder's level, or
any word where the folder is not known, is also matched by name. Reading folders for this
shares one budget per command check (names read and time, well inside the harness's
timeout); past it the hook cannot tell and refuses. Matching a pattern against a name is
bounded too: the matcher reads the pattern once into single-character tokens and stars and
keeps one way back to the last star, so its work is at most the pattern's length times the
name's, whatever the pattern holds. Every other piece of the rules' own work whose cost grows
with the command (brace alternatives, folder parts, names read, comparisons, widening) spends
from one budget of steps per check, with the deadline looked at on every spend; past either,
the check stops and the hook refuses. Brace groups are found in one pass, and expanded paths are
built by appending, never by re-joining the whole prefix. A pattern word longer than any path
is not expanded but judged by name, since what it expands to may be short. Outside the
shells' pattern forms (groups with or without an operator before them, a leading `^`, `#`
repetition, `~` exclusion, number ranges), the characters of a word are literal: a mode word
such as `+x` is no pattern. (Superseded: every pattern character the matcher does not read
exactly stands for any text again, zsh's negation anywhere in a segment reads as any text from
there on, and the one exception is a `+` that opens a word, an option sign. Past any cap (brace
alternatives, widening passes, nesting depth) the hook never drops the rest: alternatives past
the brace limit and groups past the widening passes are read as any text, and text nested past
the depth is refused when it could reach a hook file or run an owner step. A plain mode word
opening with `+` is an option, unless a pattern character follows the sign. Quotes are taken off
without splitting what they held, and an in-place editor's script is no file it edits.) A folder outside the project folder is
never read for this (no hook file is there, and a read there could outlast the timeout); a
word that needs one is judged by name. Glob groups and operators that a shell option, or a
shell's own syntax, turns into patterns are read as the widest pattern they can be; any
other pattern character of the shells an agent may run (sh, bash, zsh) that the matcher does
not read exactly stands for any text, so syntax it does not understand errs toward refusal.
That holds whatever quoting surrounds it and however groups nest, and a bracket expression
the conversion cannot read exactly (a class, for one) matches any one character. The widest
reading serves the hook-file check only; a group attached to a word is a pattern, not a
subshell, so it does not by itself make the command one that may work elsewhere. A program that removes what it
finds, or runs another program on it, is refused when where it starts or what it looks for
could reach a hook file. The adapters pass the project folder to the shell rules; a call
whose input names no working folder counts as one that may work elsewhere.

A word the shell builds from a variable is judged as written, as today; that is the
documented limit of a program the agent runs, not this change's.

## Settings Claude Code would skip (outcome 5)

`seen()` reads the settings file that holds the entries as Claude Code loads it, and
reads the hooks as off when:

- the file is not a JSON object (today it reads `missing`, and `weakened()` already
  reports the change; status will say `disabled` for an existing file it cannot read);
- either of the two settings that turn hooks off or keep only managed hooks is present
  with a value other than `false`, in either settings file;
- the hooks setting, or an entry under the two events we install, is not of the shape
  Claude Code runs. A malformed entry under any other event is not read: Claude Code drops
  that entry alone and keeps the file;
- a setting in a short table of the adapter holds a value of the wrong kind, where that
  wrong kind makes Claude Code skip the whole file. The table is taken from Claude
  Code's settings schema; a setting whose wrong kind drops only that value is not in
  it, and a setting not in the table is not read.

The local settings file counts only for the two settings that turn hooks off or keep
only managed hooks: Claude Code skipping it leaves our entries, which live in
`.claude/settings.json`, in force.

## A second hook or plugin (outcome 6)

The adapter description gains an optional function:

```ts
widens?(before: Record<string, string | null>, after: Record<string, string | null>): string[];
```

It returns what an edit adds that can change a call after ours, one line each, or none.
`checkHookWrite()` in the rules calls it for the adapters whose files the edit
touches, after `weakened()`, and refuses with those lines. The guard does not call it.

The Claude Code adapter's `widens()` compares, across `.claude/settings.json` and
`.claude/settings.local.json`:

- the hook commands under **every** hook event, other than the one installed entry
  (exactly as install writes it; any other entry counts, however its command reads). It fails toward
  "counts": an added hook under any event is an addition, except under the events in
  a short table of those Claude Code gives no way to change a call's input or answer
  for it. An event the table does not know counts.
- the plugins turned on, and the sources of plugins, in the plugin settings.

Anything present after and not before is an addition. Removals and every other setting
are not read.

For the shell route, a write to either settings file is already refused outside
`hooks install`. The adapter also refuses Claude Code's own plugin command when it
installs or turns on a plugin, or adds a source of plugins, at project or local scope;
at user scope it passes (a user-scope write is the limit the intent keeps).

Hooks a skill or a subagent declares for itself are not in a settings file; outcome 8
names them as a limit.

## Before a build (outcome 7)

`scripts/claude-hook.mjs` cannot import `dist/`, so its unbuilt path keeps its own
copies, each with a parity test that ties it to the built code:

- its `SHELL_TOOLS` equals the adapter's (the test reads both);
- its path reading applies the same steps as the adapter's path reader, then compares
  ignoring case whatever the file system (outcome 7 allows that; outcome 2's promise
  is the shared rules');
- its paths and its shell check cover every harness's hook folders and files, the
  workflows, the archive job and the pre-push hook; its shell check refuses a command
  that names a hook file or folder, or the end of a hook file's path, in any spelling,
  ignoring case, and a program that removes what it finds. It is cruder than the built rules and
  stricter; the parity test feeds it every command the built rules refuse for naming a
  hook file and asserts it refuses each, and feeds it the recovery commands and
  asserts they pass.

The stale-build path (hook-recovery) does not change: it already refuses every call
other than the recovery commands.

## Documentation (outcome 8)

- `docs/hooks.md`: the Claude Code section lists every tool of `MATCHER`; the limits
  gain the five items of the intent, and say that Claude Code asks before writing its
  user settings.
- `docs/commands/hooks.md`: the meaning of `disabled` for Claude Code widens to
  outcome 5's list (a settings file Claude Code would skip, the two settings in
  either file, a hooks setting of a shape it would not run), in the same category
  terms.
- `README.md`: its limits name the same five, briefly.

A docs test reads `MATCHER` and checks the section names each tool.

## Out of scope

- The guard reporting a sibling hook or plugin (owner's call: a documented limit).
- Refusing an agent's write to the user settings of any harness (owner's call).
- Hooks a skill or a subagent declares for itself (named as a limit).
- Sibling hooks, plugins and extensions in Codex, opencode and Pi.
- Windows forms beyond what resolving to the case on disk and the adapter's
  Windows-only steps cover; no CI run shows them.
- The Codex and opencode findings of the same audit; each is its own change.
