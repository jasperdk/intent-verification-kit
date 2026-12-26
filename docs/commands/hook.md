# `ivk hook <harness> <event>`

Run by the harness, not by a person: it reads the hook input as JSON on stdin and
answers with the harness's own exit codes. For `claude-code`:

- `pre-tool-use`: exit `2` with the refusal on stderr, which Claude Code shows the
  agent, or `0`. `Bash` and `PowerShell` commands are read by the same rules. The hook
  fails closed: Claude Code lets a call through when a hook fails any way other than
  exit `2`, so input it cannot read (not JSON, no tool name, a shell call without a
  command, an edit without a file) and a failure while it decides (an error in the
  rules, a CLI that cannot be loaded) are exit `2` too, with a message that says the
  hook failed, not that a rule was broken. The way through is to fix the hook
  (`npm run build`, `ivk hooks status`). In this repository, while the hook
  cannot load its own code (a stale `dist/`, conflict markers in the adapter) or fails
  while it decides, the wrapper `scripts/claude-hook.mjs` lets exactly the recovery
  commands through and refuses every other call: `git status`, `git diff`,
  `git merge --abort`, `git checkout -- <path>` (plain paths outside `ivk/`, `.claude/`,
  `.github/`, `.git/` and `hooks/pre-push`), `npm ci`, `npm run build` and
  `npm ci && npm run build` (see [Development](../development.md)). Called directly,
  `ivk hook` still refuses every call when it fails while it decides; meanwhile the owner
  makes the change in their own shell or with [`ivk override`](override.md).
- Where `ivk` is missing, the launcher `hooks install` writes (`.claude/ivk-hook.mjs`) answers
  instead: exit `2` for every command and edit, saying that `ivk` is not installed and what to
  install, apart from a shell command that is exactly `npm ci`; the stop hook lets the agent stop.
  It never asks a package registry. See [`hooks install`](hooks.md#ivk-hooks-install).
- A refusal names the file that holds the numbered rules, and only a file that exists:
  `AGENTS.md` when it holds the block `ivk init` writes, otherwise `CLAUDE.md` when the
  project has one, otherwise "the rules that `ivk init` writes into AGENTS.md".
- `stop`: exit `0` without `IVK_CHANGE`; otherwise runs `ivk loop` for
  that change and turns its continue (`1`) into `2` with the loop's line on stderr.

For every harness, in a project whose `package.json` lists `ivk` among its packages, the
version the project installed judges the call ([Hooks from the machine](../hooks.md#hooks-from-the-machine)):

- when the project's `node_modules/ivk` is another version than the running CLI (the plain
  versions are compared: a build suffix `+<commit>` is the same version), `ivk hook` hands the
  call to the project's own `ivk` and answers with its exit code, output and error;
- when it is not installed, every call is refused with exit `2`, saying the hook is failing, not a
  rule, apart from a shell command that is exactly `npm ci`; the stop hook lets the agent stop.

A project that does not list `ivk` is answered by the running CLI, as before.

For `codex` (a project that chooses Codex; see [Hooks](../hooks.md#codex)):

- `pre-tool-use`: exit `2` with the refusal on stderr, which Codex gives the agent, or `0`
  with nothing printed. A `Bash` call (Codex's shell, unified exec included) is read as a
  shell command by the same rules as Claude Code's, with the same message, except that a
  command that runs Codex's patch tool (`apply_patch`, `applypatch`, or the Codex binary with
  its apply-patch flag) is judged as an `apply_patch` call with the same patch. Such a command
  must be exactly the tool with its patch, in one here-document (`apply_patch <<'EOF'` … `EOF`;
  an unquoted delimiter only where the body holds nothing the shell expands) or one quoted
  argument. Anything else that may run the tool (a `cd`, a subshell, `env`, a redirection or a
  pipe, another command in the same list, a program name the hook cannot tell, such as a
  variable) is refused with the message of a hook that failed. An `apply_patch`
  call is read file by file: every file the patch adds, updates, moves or deletes is asked
  about with the text it would hold afterwards (none for a deleted file or the old path of a
  moved one), and one refused file refuses the patch. The patch is played through in order, as
  Codex applies it: each operation is judged on what the earlier ones left, so a file changed and
  then moved onto a protected path is judged by the text it arrives with. Relative paths are
  resolved against the call's `cwd`, and judged against the project folder. Only the plain here-document (`apply_patch <<'EOF'` … `EOF`) may stand around the
  patch; any other text, a `cd` included, is refused as unreadable. The lines that shape the patch
  are read exactly. A hunk is placed only where its old lines, and its `@@` context line if it
  has one, each occur exactly once in the file, exactly as written, and where Codex looks for
  them: the context line at or after the end of the hunk before it, the old lines after that
  context line and at or after the end of the hunk before it. No text is trimmed or changed
  before it is compared: where Codex would decide by rules of its own (lines that occur more
  than once, whitespace, a `@@` line that is `@@ ` followed by nothing or only whitespace,
  which Codex reads as a hunk with no context, a carriage return, a blank line in a hunk, a hunk
  with no old lines in a file that is not empty, a file without a final newline), what the patch leaves cannot be told,
  and the patch is refused where the rules need the file's text. Input it cannot read (not JSON, no tool name, a call without a
  string `command`, text that is not a patch, a hunk that does not fit a file whose text the
  rules need) and a failure while it decides are exit `2`, with the message of a hook that
  failed. Other tools pass. A refusal names `AGENTS.md` when it holds the block `ivk init`
  writes, otherwise "the rules that `ivk init` writes into AGENTS.md"; never `CLAUDE.md`,
  which Codex does not read.
- The project folder is the one the installed entry hands over in `IVK_PROJECT_DIR` (see
  [hooks install](hooks.md#ivk-hooks-install)):
  Codex names none, and a session can start in a subfolder. The hook judges every path against
  it, and never works it out from a call's `cwd`. Without `IVK_PROJECT_DIR`, or when the folder it
  names holds no `ivk/` or no Intent Verification Kit entries in `.codex/hooks.json`, every
  command and patch is refused with the message of a hook that failed, naming `ivk hooks install`;
  the stop hook then lets the agent stop and says why.
- `stop`: as for Claude Code, with nothing on stdout (Codex takes plain stdout on a stop
  as invalid): exit `2` with the loop's line on stderr while `ivk loop` says continue, which
  Codex gives the agent as its next prompt; otherwise `0`.
- Where `ivk` is missing, the launcher `.codex/ivk-hook.mjs` answers as Claude Code's does.

For `pi` (a project that chooses Pi; see [Hooks](../hooks.md#pi)), asked by the extension
`.pi/extensions/ivk.js` with one JSON object on stdin:

- `pre-tool-use`: the call as `{ "toolName", "input", "cwd", "root" }`. Exit `2` with the
  refusal on stderr, which the extension gives the agent as the reason it blocks the call, or
  `0` with nothing printed. A `bash` or `powershell` call is read as a shell command by the same
  rules as Claude Code's, with the same message. A `write` is asked about with its `content`; an
  `edit` with the text its `edits` leave, each `oldText` matched exactly once in the file. Paths
  are resolved against `cwd`, as Pi's tools resolve them. Input it cannot read (not JSON, no tool
  name, a call without a string `command`, `path` or `content`, `edits` that is not a list), an
  edit whose result it cannot tell in a file whose text the rules need, and a failure while it
  decides are exit `2`, with the message of a hook that failed. Other tools pass. A refusal names
  the rules file as Claude Code's does: Pi reads `AGENTS.md` and `CLAUDE.md`.
- `stop`: `{ "root" }`. As for Claude Code: exit `0` without `IVK_CHANGE`; otherwise `ivk loop`
  for that change, its continue turned into exit `2` with the loop's line on stderr, which the
  extension gives the agent as one more turn; otherwise exit `0`, with what `ivk loop` printed on
  stdout, which the extension shows.
- The project is `root`, the folder two levels above the extension file.
- The extension itself fails closed: where it cannot find or start `ivk`, or cannot read its
  answer, it blocks the call with the message of a hook that failed (only `npm ci` passes where
  `ivk` is not found); a stop check without an answer keeps the agent working, at most three
  times in a row.

For `opencode` there is one event, `pre-tool-use`, asked by the plugin `ivk hooks install`
writes (`.opencode/plugins/ivk.js`, see [Hooks](../hooks.md#opencode)): `ivk hook opencode pre-tool-use`
reads `{ "tool", "input", "codemode", "directory", "root" }` and answers exit `2` with the refusal on
stderr, which the plugin turns into the reason the agent sees, or `0`. `shell` commands are read
by the same rules as `Bash`; `edit`, `write` and `patch` are judged by every file they touch and
the text they leave; another tool by each path its input names. Paths are resolved as opencode
resolves them (`~`, `~/` and a `local:` prefix); a path with another machine's prefix is exit
`2` as one it cannot tell. Input it cannot read, an edit
whose result it cannot tell in a file whose text the rules need, and a failure while it decides
are exit `2` with the same hook-failed message as for Claude Code. A refusal names `AGENTS.md`
when it holds the block `ivk init` writes, otherwise the block itself. opencode has no stop event.

An unknown harness or event exits `2`, and so does an adapter that cannot be loaded or
fails.

**For every harness** (hook-shell-spellings):

- **A weakened hook file.** Before `pre-tool-use` judges a call, it compares the hook files of
  the chosen harnesses and the guard workflow with the commit the branch shares with the default
  branch. While one reads weaker, every shell command and edit is exit `2` with a refusal that
  names the file, the hooks it weakens, `ivk hooks install` and the git command that restores it,
  except `ivk hooks install`, `ivk hooks status`, `git status`, `git diff`, git restoring exactly
  the weakened files from `HEAD` or that commit, removing a weakened file that commit does not
  have, and an edit that leaves a weakened file reading no weaker. A second guard workflow beside
  the one the commit has is held. `stop` of Claude Code, Codex and Pi answers exit `2` with the same file and command
  meanwhile, also without `IVK_CHANGE`. A project with no repository or no commit is judged
  without the check; git failing while it reads the commit is exit `2`, a hook failure (for a
  checkout git does not trust, the message names `git config --global --add safe.directory`).
  See [A weakened hook file](../hooks.md#a-weakened-hook-file).
- **One budget.** A `pre-tool-use` call has 2 seconds for all its work. A call that does not fit
  is exit `2` with a refusal that says the hook ran out of time; it is not marked as a hook
  failure, so the repository's wrapper lets no recovery command through for it. An input larger
  than 1 MiB, a command's or an edit's, is exit `2` as too large, before it is read as a call.

The tool-call hook refuses:

- `ivk approve` (`--all` included), `accept`, `verdict` and `override`, and two commands
  only [older versions](../earlier-workflow.md#commands-that-are-gone) have, under every
  name the command has had: through `npx` and the other package runners (also with a
  version such as `ivk@latest`), as `node bin/ivk.js`, behind `sudo`, `env`, `exec`,
  `time`, `nohup`, `command`, `xargs`, `timeout`, `nice`, `ionice`, `stdbuf`, `setsid`,
  `doas` or `watch` with their options (also `watch '<command>'`), as the text of `-c` for
  `sh`, `bash`, `zsh`, `dash`, `ksh`, `mksh`, `csh`, `tcsh`, `fish` and `su`, of `env -S`,
  `eval` or `script` (also `script -qc'<command>'`), in a here-document or a here-string
  given to a shell, and inside `$(…)` or backticks within double quotes. Text in single
  quotes and the body of a here-document given to another program are data and pass;
- `gh` commands that add the label `owner-step`, in any capitals: `create` (or `new`) and
  `edit` with a label option, also after `-R`/`--repo`, and `gh api` with a `labels` field
  (also attached to `-f`/`-F`, or given as `--field=`/`--raw-field=`) or with `--input` to an
  issue or its labels;
- edits of the ledger, canonical intents and specs, the archive, the `loop.yaml` of a
  change, its `refused.yaml` (the archive job's refusal record; `ivk archive` and its
  `--undo` still move it with the change folder, and a shell command that writes or
  removes it is left to the [guard](guard.md)), and the approved files of a change that has an approval (`change.yaml` and
  `intents/`), checked at the path given and at its real destination, in other capitals
  too (a disk that ignores them takes them for the same file), under either name of
  the project folder (`ivk/`, and the folder under the product's earlier name in [an old
  project](../old-project.md)). While another archive has moved an
  item the latest approval of a change was bound to, the files under its `intents/`
  may be edited, so the agent can correct them before a person approves again; what was
  approved decides that, never the files as they are now, and `change.yaml` stays refused;
- an edit or write that changes the `approvals:` or `reviews:` of an open change's
  `change.yaml`, whether or not the change has an approval yet (a new `change.yaml`
  written with an approval included), judged by the text the edit leaves; an edit
  whose result cannot be told is refused;
- an edit or write of `.claude/settings.json`, `.claude/settings.local.json`, the guard
  workflow (also under its name after the move, `.github/workflows/ivk-guard.yml`) or the pre-push hook whose result removes or changes an installed hook
  (its command prefix included) or turns hooks off, and one that writes a guard workflow
  under one name while the other name is there. Other edits of the same files, such as an agent's permissions, pass;
- a shell command that removes, moves, overwrites or edits in place one of those
  files or a folder holding one (`rm`, `mv`, `cp`, `tee`, `sed -i`, a `>` redirection,
  `git rm`, `git checkout` of the path, and others), also in other capitals,
  `git push --no-verify` (also shortened, as git allows, to `--no-veri`), and setting
  `core.hooksPath` (with `git config`, `-c`, `--config-env`, the `GIT_CONFIG_*` variables or
  `GIT_CONFIG_PARAMETERS`);
- a git command that edits the local view of the default branch, which `gate` reads the risk
  policy from: `git remote set-head origin` with a branch or `-d`, `git symbolic-ref` or
  `git update-ref` that writes or deletes a ref under `refs/remotes/origin/` (and
  `git update-ref --stdin`), `git branch -r -d origin/…`, and a local branch or tag named
  `origin/…` that git would read before the remote-tracking ref. `git fetch origin` brings the
  view up to date and is not refused.

That is all it reads. It does not follow scripts, aliases, variables, functions or settings
that change how a program starts, a command piped into a shell, or another harness: the
guard in CI is the check that binds.

**A package runner's command line** (`npx`, `bunx`, `npm exec`, `npm x`, `pnpm dlx`,
`yarn dlx`, `bun x`) is read as the runner reads it: its options, with or without a
separate value, before and after its own word, then the program. So options before and
after the runner's word hide nothing. Where the runner takes a package, a package address
counts as the CLI: a repository (`owner/name`, also with `#branch`, of any name), a git or
web address, a path to a folder or package file (also `.` and `..` on their own), or a
name followed by an address (`name@github:owner/name`), also as the value of `-p` or
`--package`. Then the first word after the address, or after the CLI's name, is the
command; with the address in `-p` or `--package`, the first word after the program,
whatever the program is called. An end-of-options marker (`--`) between the package, or the
program, and the command hides nothing: `npx ivk -- approve <change>` is refused. `npx` and
`bunx` have no word of their own, so a program named `exec`, `x` or `dlx` there is a program:
`npx -p <address> exec approve <change>` is refused. Another tool's command of the same name
may be refused with them. Elsewhere `yarn`, `pnpm` and `bun`
run the project's own scripts and files, and an address there is none. The text of `-c`
or `--call` given to the runner before the program is checked as a command, like the text
of `bash -c`. Runners other than these, such as `deno` or `corepack`, are not read; the
owner's commands still refuse to run without a terminal.

`ivk new`, `archive`, `loop`, `block` and `hooks install` write protected files
themselves and pass.
