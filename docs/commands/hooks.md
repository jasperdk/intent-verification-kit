# `ivk hooks`

## `ivk hooks install`

`ivk hooks install [--command <prefix>] [--ci-command <prefix>] [--pre-push] [--base <ref>] [--dry-run]`

Writes the hooks of the harnesses the project chose (`harnesses` in `ivk/config.yaml`;
[Choose the harnesses](../hooks.md#choose-the-harnesses)), and the guard workflow, into the
project, merged into what is there. With no choice that is Claude Code's. A file two chosen
harnesses share is merged and written once; the files of a harness that is not chosen are
left as they are. A choice that names a harness the package has no adapter for is refused
with exit `2`, and nothing is written. A harness under `machine_hooks` in `ivk/config.yaml`
gets no file in the project: `install` prints that its hooks come from the machine, and the
entry to put in the harness's settings there ([Hooks from the machine](../hooks.md#hooks-from-the-machine)).
For Claude Code it writes:

- In `.claude/settings.json`, a `PreToolUse` entry for
  `Bash|PowerShell|Monitor|Edit|Write|MultiEdit|NotebookEdit` (every tool the hook has rules
  for) that runs
  `<prefix> hook claude-code pre-tool-use` (timeout 10 seconds), and a `Stop` entry
  that runs `<prefix> hook claude-code stop`. Every other key and entry is kept, in
  order. An Intent Verification Kit entry that is out of date is replaced where it is. A settings
  file that is not a JSON object is named and left unchanged.
- For a project that chooses Codex, in `.codex/hooks.json`, a `PreToolUse` entry for
  `^(Bash|apply_patch)$` and a `Stop` entry, both with a timeout of 30 seconds (Codex lets a call
  run when its hook times out, so the limit is generous). Each entry's command is a POSIX
  `sh -c '…' ivk hook codex pre-tool-use` (or `… hook codex stop`) wrapper. It walks up from the
  folder Codex runs it in to the nearest folder that holds `ivk/` and `.codex/hooks.json`, without
  asking git, hands that folder to the hook in `IVK_PROJECT_DIR`, and runs the launcher there, or
  the `--command` prefix. The same entry works in every clone and in a project below the top of its
  repository, and holds no absolute path. The pre-tool-use entry exits `2` with the message of a
  hook that failed, naming `ivk hooks install`, whenever it finds no such folder, finds no
  launcher, cannot start it, or the hook ends with any code but `0` or `2`; the stop entry then
  exits `0`, saying why. Entries of an earlier form (one that asked `git rev-parse
  --show-toplevel`, or ran a `--command` prefix directly) are replaced with this form, keeping the
  `--command` prefix they ran, and Codex asks for trust again. Every other key and entry is kept,
  in order; a hooks file that is not a JSON object, or whose `hooks` is not one, is named and
  left unchanged. `.codex/config.toml` is read, never written. Whenever it adds or updates a
  Codex hook or its launcher, install ends with a note: Codex skips a new or changed hook
  until the person trusts it (start Codex in the project, run `/hooks`, review and trust
  both); a hook nobody trusted does not run.
- For a project that chooses Pi, the extension `.pi/extensions/ivk.js`, which Pi loads from the
  project and which holds both Pi hooks: before each tool call it runs
  `<prefix> hook pi pre-tool-use`, and when the agent is about to finish and `IVK_CHANGE` is set,
  `<prefix> hook pi stop`. By default it finds `ivk` in the project's own packages
  (`node_modules/ivk`), then on the path, as the Claude Code launcher does; `--command` puts a
  prefix into the file. A file at that path that is not Intent Verification Kit's is named and
  left unchanged. `.pi/settings.json` is read, never written. Whenever it adds or updates the
  extension, install ends with a note: Pi skips the project's extensions until the person
  trusts the project (start `pi` there and trust it, or `/trust`), and a run without a terminal
  skips them unless started with `--approve`.
- `.github/workflows/ivk-guard.yml`, which runs on `pull_request_target`: it
  checks out the base branch (the judge) and the pull request's head into
  `.ivk-pr`, both without keeping credentials, runs `npm ci` in the base
  checkout only, and then `<ci-command> guard "origin/$BASE_REF" --head .ivk-pr`
  there, with the label `owner-step` passed to the guard. Nothing from the pull request
  is installed or run. A file at that path that is not Intent Verification Kit's is named and left
  unchanged; an older Intent Verification Kit workflow (on `pull_request`, without `--head`) is
  updated. The workflow under its earlier name in [an old project](../old-project.md) is
  replaced: this one is written, and that one removed when it is Intent Verification Kit's.
  While it is there, `status` lists it as a hook of its own, `ci guard workflow under its
  earlier name`, never current.
- For a project that chooses `opencode` (`harnesses:` in `ivk/config.yaml`), the plugin
  `.opencode/plugins/ivk.js` (id `intent-verification-kit`), which asks
  `<prefix> hook opencode pre-tool-use` before each tool call of an opencode agent; by default
  it finds `ivk` as the launcher below does. A file at that path that is not Intent Verification Kit's
  is named and left unchanged. When the project's opencode config turns the plugin off under
  `plugins`, install says so and leaves the config. There is no opencode stop hook. See
  [Hooks](../hooks.md#opencode).
- With `--pre-push`, the pre-push hook git names for the clone, which runs
  `<prefix> guard <base>` from the clone's top folder. `<base>` is `--base`, or `origin/` and the remote's default
  branch. By default it finds `ivk` in the project's `node_modules/.bin`, then on the path, and stops the
  push when neither has it. A pre-push hook that is not Intent Verification Kit's is named and left unchanged.
- `.claude/ivk-hook.mjs`, the launcher the Claude Code entries run by default, written whenever an entry
  runs it. It finds `ivk` in the project's own packages (`node_modules/ivk`), then on the path, and runs
  `ivk hook claude-code <event>`; it never asks a package registry. Where `ivk` is missing it refuses every
  command and edit with exit `2` and says what to install; only a shell command that is exactly `npm ci`
  passes. The stop hook then lets the agent stop and says the same.

- `.codex/ivk-hook.mjs`, the launcher the Codex entries run by default, written whenever an entry
  runs it. It works as the Claude Code launcher does, runs `ivk hook codex <event>` and passes on
  `IVK_PROJECT_DIR`.

`<prefix>` is how the hooks run the CLI. By default the Claude Code entries run the launcher
(`node "$CLAUDE_PROJECT_DIR/.claude/ivk-hook.mjs"`), the Codex entries run theirs in the project folder their
wrapper finds (`node "$d/.codex/ivk-hook.mjs"`; with `--command`, the prefix runs inside the wrapper instead),
the pre-push hook looks `ivk` up as above,
and the guard workflow runs `npx --no-install ivk` after its `npm ci`. A prefix already installed is
kept, with two exceptions it replaces: one that runs the command by its earlier name, and the earlier
default `npx --no-install ivk` of the Claude Code entries and the pre-push hook, which asked a registry
where `ivk` was missing. `--ci-command` defaults to `--command`. An entry is recognised by
the last words of its command (`hook claude-code pre-tool-use`, `hook claude-code
stop`, `guard "origin/$BASE_REF" --head .ivk-pr`), so a project may run the
CLI however it likes.
Each file is written only when its text changes, and every line of output names a
file and what was `added`, `updated` or left `unchanged`; run again, it changes
nothing. `--dry-run` prints the same lines (`would add`, `would update`) and writes
nothing. Exit `0`, or `2` when it left a file untouched (the reason is on stderr).

When the project's `package.json` lists `ivk` in none of `dependencies`,
`devDependencies` and `optionalDependencies`, or there is no `package.json`, it ends with
a note that `ivk` is only on this machine: a teammate's agent is refused until `ivk` is
installed, and the CI guard cannot run. The note links to
[Install the CLI in a project](../hooks.md#install-the-cli-in-a-project); the exit code stays.

Wherever the guard workflow (`.github/workflows/ivk-guard.yml`) is there after the command
(with `--dry-run`, where it would be added), it also ends with a note on the Actions policy: a
public repository on GitHub needs one that allows `pull_request_target` for the guard workflow,
or the workflow never starts and the required `guard` check never reports; a private repository
needs none. The note says to create it in Settings, Actions, Policies and links
[Branch protection and the Actions policy](../hooks.md#branch-protection-and-the-actions-policy).
It is printed for every project, public or not, since the tool does not ask GitHub, and the exit
code stays.

```text
.claude/settings.json: added claude-code pre-tool-use ({"matcher":"Bash|PowerShell|Monitor|Edit|Write|MultiEdit|NotebookEdit",...})
.claude/settings.json: added claude-code stop ({"hooks":[{"type":"command","command":"node \"$CLAUDE_PROJECT_DIR/.claude/ivk-hook.mjs\" hook claude-code stop"}]})
.claude/ivk-hook.mjs: added claude-code launcher
.github/workflows/ivk-guard.yml: added ci guard workflow (runs "npx --no-install ivk guard")
```

## `ivk hooks status [--json]`

One line per hook, as `current`, `out of date` (it differs from what `install` writes
for the same prefix, its launcher differs, or its prefix is one `install` replaces: the
command's earlier name, or the earlier default `npx --no-install ivk`), `missing` or `disabled` (`disableAllHooks` or `allowManagedHooksOnly` with any value but
`false` in `.claude/settings.json` or `.claude/settings.local.json` turns both Claude Code
hooks off, and so does a `.claude/settings.json` that Claude Code would skip: one that is not a
JSON object, a setting Claude Code checks strictly with a value of the wrong kind, or a hooks
entry of a shape it would not run; a setting Intent Verification Kit does not know changes nothing; `hooks = false` or `codex_hooks = false` under `[features]` in a `.codex/config.toml`, the
project's or one in any subfolder, in any form of key, table or string Codex reads, turns both
Codex hooks off, and so does a text the reader cannot read exactly as Codex does, also a valid one
that leaves hooks on (a line under the list says so, and that a plain form can be read); a
`.codex/hooks.json` or `.codex/ivk-hook.mjs` below the project folder counts as turning them off too; an `extensions` entry in `.pi/settings.json` that excludes
`extensions/ivk.js`, such as `"!ivk.js"` or `"-extensions/ivk.js"`, turns both Pi hooks off). A pre-push hook that is not there is `not installed (optional)`. Exit `1` when
one of the first three is not current, or the pre-push hook is there and not current;
otherwise `0`. It ends with the same notes as `install`: on the Actions policy where the guard
workflow is there, and when `ivk` is only on this machine, without changing the exit code; the
Actions policy note has no field in `--json`. `--json` prints
`{ "hooks": [{ "id", "file", "state", "note"? }], "localOnly": true|false }`, where `note` says what a
state does not, such as a settings file the reader cannot read.

For a harness under `machine_hooks` in `ivk/config.yaml` ([Hooks from the machine](../hooks.md#hooks-from-the-machine)),
it reads the hooks from the harness's settings on this machine, lists the file it found them
in, and fails on one that is not current as on a project hook. Missing, it says that the project
expects them from the machine, that agents here are checked only by the guard on their pull
request, and the entry to put where. With `machine_hooks`, every hook in `--json` has
`"place": "project"` or `"machine"`.

It lists the hooks of the chosen harnesses only (`harnesses` in `ivk/config.yaml`). Where the
project names its harnesses, a line after the table says so and what the others rely on, and
`--json` adds `"harnesses": [...]`:

```text
Harnesses chosen in ivk/config.yaml: claude-code. An agent of any other harness is checked only by the pre-push hook and the CI guard.
```

With no choice neither is printed. A choice it cannot read is exit `2`.

For Codex it adds a note: it cannot see whether Codex trusts the hooks, and Codex skips a
hook nobody trusted; `/hooks` in Codex shows it. For Pi it adds that it cannot see whether
Pi trusts the project: Pi skips the extension of a project nobody trusted, and when started with
`--no-extensions`.

In a project that has installed at least one hook, `ivk validate` reports the
same, for the chosen harnesses, as warnings on the file the hook lives in (`hook-missing`, `hook-out-of-date`,
`hooks-disabled`), without changing its exit code. A project with no hook installed
gets no such warning.
