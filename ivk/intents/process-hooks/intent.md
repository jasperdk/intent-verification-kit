# Process hooks

## Intent

Intent Verification Kit's process holds only where something checks it. Approvals, acceptances,
verdicts and fidelity reviews are the owner's; approved files, the ledger, canonical
intents, the archive and a change's `loop.yaml` are not edited by hand; an agent
looping on a change stops only when `ivk loop` says so. In this repository
those rules are checked by a Claude Code hook (`scripts/claude-hook.mjs`), a CI guard
(`scripts/ci-guard.mjs` with `.github/workflows/guard.yml`) and a Stop hook recipe in
the README. None of that ships in the package, so a project that adopts Intent Verification Kit
gets the rules as text and nothing that keeps an agent to them.

Success is that a project that installs Intent Verification Kit can, with one command, put the
same checks in place that this repository has, see at any time whether they are
still in place and current, and trust that an agent cannot quietly remove or weaken
them. The owner keeps a way through for an edit they have decided on themselves, and
that way is never one an agent can take.

## Domain Context

- **Process rules:** the rules an agent never breaks, as CLAUDE.md states them today:
  no approval, acceptance, review or verdict recorded by an agent; no edit to an
  approved file of an open change; no hand edit to the ledger, canonical intents and
  specs, the archive or a change's `loop.yaml`.
- **Hook:** a command a harness or git runs before or after an agent's action and
  whose exit code can stop it.
- **Harness:** the program that runs an agent and its tool calls, such as Claude
  Code.
- **Tool-call hook:** the hook a harness runs before each shell command or file edit
  of an agent (Claude Code: `PreToolUse`). It refuses a call that breaks a process
  rule.
- **Stop hook:** the hook a harness runs when an agent tries to end its session
  (Claude Code: `Stop`). It answers with `ivk loop` for the change being
  worked on.
- **Guard:** the check that compares a branch with its base and reports every way the
  branch breaks a process rule; today `scripts/ci-guard.mjs`.
- **Pre-push hook:** a git hook in the local clone that runs the guard before a push.
- **CI guard workflow:** the CI configuration file that runs the guard on every pull
  request.
- **Hook configuration:** every file that wires a hook: the harness's project
  settings (for Claude Code, `.claude/settings.json` and `.claude/settings.local.json`),
  the pre-push hook and the CI guard workflow.
- **Installed hooks:** the entries Intent Verification Kit writes into the hook configuration.
- **Owner override:** the owner's own decision to let one edit through that a hook
  would refuse.

## Outcomes

### Outcome: The package checks the process itself
The published package contains the guard and the tool-call and Stop hook logic, run
through the CLI (for example `openintend guard <base>` and
`openintend hook claude-code <event>`), and they refuse and allow exactly what
`scripts/claude-hook.mjs` and `scripts/ci-guard.mjs` refuse and allow today, with the
same messages and exit codes. This repository keeps working: `scripts/` holds thin
wrappers over the CLI, or the repository's settings and workflow call the CLI
directly.

### Outcome: One command installs the hooks
One command (for example `openintend hooks install`) writes the installed hooks into a
project: the tool-call hook and the Stop hook into the Claude Code project settings,
and the CI guard workflow; the pre-push hook when asked for it. It merges into
settings that already exist and keeps every entry it did not write. Run again, it
changes nothing. Before or as it writes, it shows each file it writes and what it adds
there. *My call:* the pre-push hook is opt-in, because it lives in `.git/` and is not
shared through the repository.

### Outcome: Missing or stale hooks are reported
A command (for example `ivk hooks status`) lists each installed hook as
present, missing, or out of date with this version of Intent Verification Kit, and exits non-zero
when any is missing or out of date. `ivk validate` reports the same as
warnings. *My call:* in `validate` they are warnings that leave its exit code as it
is, so a project that has not installed hooks still validates; `hooks status` is the
check that fails.

### Outcome: An agent cannot weaken the hooks unnoticed
The tool-call hook refuses an agent's edit or write to the hook configuration whose
result would remove or alter an installed hook or turn hooks off, and refuses a shell
command that removes the hook configuration or rewrites it outside
`openintend hooks install`. The guard reports a branch that removes or alters an
installed hook, or the CI guard workflow, as a finding, as it does for a closed gate.
Adding the installed hooks where they were missing is not a finding. *My call:* other
edits to the same settings files, such as an agent's permissions, still pass.

### Outcome: The owner has a way through
When the owner has decided that an edit a hook refuses should be made (such as a
correction to an approved intent file), they can let it through from an interactive
terminal, in the same way as `openintend approve`: an agent cannot run that step, no
flag, environment variable or file an agent can set has the same effect, and the hook
refuses an agent that tries it. The permission names the change and the file it
covers and does not outlast the edit it was given for. Letting an edit through does
not approve it: an edited approved file still closes the gates it closes today, and
the guard still reports it unless the pull request carries the owner's `owner-step`
label. *My call:* the owner applying the edit in their own shell, outside the
harness, stays a valid way through, and the documentation says so.

### Outcome: Harnesses are named honestly
The documentation says which harnesses are covered: Claude Code now, through its
project settings, and every harness through the pre-push hook and the CI guard. The
rule logic does not depend on Claude Code: it takes a shell command or a file path and
answers allow or refuse with a reason, and a harness is added by translating its hook
input and output to that, without touching the rules.

### Outcome: The README documents it
The documentation page on hooks and the pages of the commands it names, all linked
from the README, describe the commands added, what each installs and where, how to
check that the hooks are current, what the hooks refuse, the owner override, the
harnesses covered and the limits below. The Stop hook recipe becomes the installed
Stop hook.

### Outcome: The override's pull request holds the edit
When the owner confirms an override, the `owner-step` pull request it opens holds the
owner's edit of that file, exactly as written, whether the file is `change.yaml` or
under `intents/`, `design.md` or `tasks.md`. The checkout is put back only once that
pull request holds the edit. *My call:* the edit is published only when the default
branch's file equals the file as the owner saw it before the edit; otherwise nothing
is committed or pushed, the file stays as written, and the commands that publish it
are printed, as for an approval whose files differ on the default branch.

### Outcome: A file edit is judged at the file the harness writes
The Claude Code hook judges an edit, write or notebook edit by the file Claude Code would write: it reads the path the way Claude Code does before any rule sees it, so every spelling Claude Code accepts for a protected file is refused as the plain path is. A path the hook cannot read with certainty is refused, with a message that says so.

### Outcome: A protected file is the same file in any letter case
On a file system that does not tell letter case apart, as on macOS and Windows by default, the shared rules treat a path that differs from a protected file, the project folder or a hook file only in letter case as that file, for every harness, in an edit and in a shell command. On a file system that does tell case apart, the shared rules refuse nothing they allow today. *My call:* forms that only Windows accepts are covered as far as the file system's own reading of a path covers them, and the hooks documentation names the Windows forms that no test shows.

### Outcome: Every Claude Code tool that runs a shell command is checked
Each built-in Claude Code tool that runs a shell command is judged by the same shell rules as `Bash`. The installed hook entry names it, and `hooks status` reports an entry installed without it as out of date until `hooks install` is run again.

### Outcome: Claude Code settings it would skip read as turned off
`hooks status`, the tool-call hook and the guard read the Claude Code project settings the way Claude Code would load them: a settings file Claude Code would skip as invalid, a hooks setting it would not run, or a setting that turns hooks off or keeps only managed hooks, counts as the installed hooks being turned off, so the hook refuses writing it and the guard reports it. Invalid means a file that is not a settings object, or a setting whose wrong kind makes Claude Code skip the file; a wrong kind that drops only that value does not. A setting they do not know leaves the hooks as read, so a later Claude Code setting does not turn them off.

### Outcome: A second tool-call hook cannot change a call after ours
The Claude Code hook refuses an agent's edit or shell command that, in either project settings file (`.claude/settings.json` or `.claude/settings.local.json`), adds another tool-call hook beside the installed one, turns on a plugin, or adds a source of plugins, since a plugin can bring its own tool-call hook. Removing them, and other edits of those files, pass as today. The owner adds them by hand. *My call:* the guard does not report them in a pull request, and the other harnesses do not refuse an agent adding a second hook, plugin or extension of their own; the hooks documentation names both as limits.

### Outcome: Before a build, the same paths are protected
While the hook's built code is missing, the wrapper that stands in for it refuses an edit of a protected path in every spelling the built hook refuses, including letter case, whatever the file system. It judges a call of every tool the installed entry sends it that runs a shell command, as it judges `Bash`, and refuses a shell command that names a hook file in any spelling the built hook refuses. The case-aware promise of "A protected file is the same file in any letter case" is the shared rules', not this wrapper's.

### Outcome: The limits say what is left
The hooks documentation and the README say what the hooks still do not cover after this change: settings outside the project, which an agent's edit can reach where its harness lets it; a second hook or plugin added in a pull request; a second hook, plugin or extension an agent adds in a harness other than Claude Code; a hook that a skill or a subagent declares for itself, outside the settings files; and the Windows forms no test shows. *My call:* the hook does not refuse edits of Claude Code's user settings; Claude Code asks the person before it writes them, and the documentation says so.

### Outcome: The override names the spec it leaves behind
Before it asks `Write it`, `ivk override` says when the edit leaves the change's intent and spec disagreeing, and names each item: a criterion serving an outcome or constraint the edit removes or renames, and an outcome or constraint the edit adds that no criterion serves. The pull request it opens says the same, and that the agent hands the spec edit to the owner, who pushes it to that pull request's branch. *My call:* the override writes no spec file and takes no second file: the spec stays the agent's work, and the owner's step records only the owner's edit.

### Outcome: The hook keeps the refusal record the job's
The tool-call hook refuses an agent's file edit or write to a change's `refused.yaml`, as it refuses one to a change's `loop.yaml`, and the refusal names the rule. The agent's own commands that move the record with its change folder (`ivk archive` and its `--undo`) still run. As for `loop.yaml`, a shell command that removes or writes the record is not refused by the hook; the guard catches it in the pull request. The rule names the file wherever the rules are written for agents: rule 4 of CLAUDE.md and the paragraph on what the hook refuses, the agent instructions `ivk init` writes where they say never to edit `loop.yaml`, `docs/hooks.md` and `docs/commands/hook.md`.

### Outcome: A weakened hook file stops the agent's next call
When a hook file of a chosen harness reads weaker, as the guard judges it, than in the commit the branch shares with the default branch, the tool-call hook refuses every later call except restoring the hooks and reading, until it is restored, naming the file and the restoring command. This holds however the file was written (any shell spelling, a program, an edit), in all four harnesses: Claude Code, Codex, opencode and Pi. Where the harness has a stop hook, it keeps the agent working meanwhile. *My call:* this check, not reading every shell spelling, protects a hook file in any spelling; the shell rules still refuse what they refuse today.

### Outcome: No command the default branch refuses is allowed
A corpus generated from each category of shell syntax the rules read (paths, quoting and escapes, patterns, braces, redirections, options, nested shells, working folders) for sh, bash and zsh, plus every command in the hook tests, is judged in each harness by the shell rules of the commit this change starts from and by this change's. None the first refuses is allowed by the second; the closing pull request gives the counts.

### Outcome: Everyday commands keep passing
A named set of everyday commands passes in each harness, from the project folder and a subfolder, with intact hooks: in-place edits with sed and perl, awk and jq scripts, long here-documents, brace lists, git, npm and chmod commands, and removing build output. A command leaves the set only through a change the owner approves.

### Outcome: Every hook call answers within one budget
All the work of one tool-call hook call (reading it, the shell rules, the hook-file check) shares one budget, well under the shortest installed hook timeout. A call that would exceed it is refused as out of time, never allowed, and no cap judges part of a command and lets the rest through. Every command of both sets above, and generated inputs up to the largest the hook reads, is answered within it.

### Outcome: The documentation says what is not promised
`docs/hooks.md` and the README say that a hook file is protected by noticing its change: the call that weakens it runs, and the refusal comes at the next call. They name what stays open: a rewritten launcher or other code the hook runs, which ends the check for that session; a session that ends before a stop hook answers, as any opencode session can, after which the next may start without the removed hook; a command that also moves the commit compared with; and a project without that commit. The guard in CI binds in each case.

### Outcome: A project can take a harness's hooks from the machine
A project can name, in `ivk/config.yaml`, chosen harnesses whose hooks the machine its agents run on provides, in that harness's settings outside the project. For those harnesses `hooks install` writes no hook file into the project, and the guard does not report their hook files as missing or removed. The CI guard workflow and the pre-push hook stay the project's, whatever the setting says. *My call (recommended):* a list of adapter names under `machine_hooks`; `validate` reports a name that is not a chosen harness.

### Outcome: Only the owner switches it on
Adding a harness to `machine_hooks` is the owner's step. The tool-call hooks refuse an agent's edit that adds one, as they refuse dropping a harness, and the guard reports a pull request that adds one as a finding that only the owner's `owner-step` label turns into a notice. Taking a harness off the list is no finding. *My call (recommended):* the guard judges which hook files may go by the base branch's list, so the pull request that switches the setting on cannot also remove the files it covers; that takes a later pull request.

### Outcome: Hooks status reports the machine's hook
For a harness on the list, `hooks status` reads that harness's settings outside the project, where its adapter knows them, and reports the hook there as current, out of date, missing or turned off, with the exit code a project hook in that state gets. On a machine without the hook, such as a teammate's own, it says that the project expects the hook from the machine, that agents there are checked only by the guard on their pull request, and what to install where. *My call (recommended):* `validate` warns about no machine's hook, so it answers the same on every machine and in CI; no command writes a machine's settings, and the documentation gives the entry to install.

### Outcome: The repository's ivk judges every call
When `ivk hook` runs in a project that lists `ivk` among its packages, the call is judged by the version the project installed, not by the `ivk` that happens to be on the machine: a different version hands the call to the project's own, and where the project's own is not installed every call is refused except `npm ci`, as when no `ivk` is found. `hooks status` and `validate` report a project that takes hooks from the machine without listing `ivk` among its packages. *My call (recommended).*

### Outcome: Project settings cannot undo the machine's hook
For a harness on the list, the project's own settings files of that harness stay checked as for installed hooks: an edit that turns hooks off is refused by the tool-call hook and reported by the guard, and a tool-call hook added there counts as a second hook beside the installed one.

### Outcome: The machine's entry is protected like a project's
For a harness on the list, the tool-call hook refuses an agent's edit or write of that harness's settings outside the project whose result removes, alters or turns off the installed entry, and a shell command that rewrites that file. *My call (recommended):* for these harnesses only, this replaces the documented limit that the hook does not refuse edits of user settings; where the harness has managed settings, the documentation recommends installing the hook there, outside an agent's reach.

### Outcome: The documentation says what is given up
The hooks page, the pages of `hooks` and `guard`, the file-format page and the README describe `machine_hooks`, who switches it on, the entry to install, and plainly what is given up: the guard cannot see a machine, so nothing in the repository shows that an agent's machine had the hook, had it current or had it on, and an agent on a machine without it works unchecked until the guard judges its pull request. They name what stands in: the guard in CI, which judges every pull request whatever ran on the machine; `hooks status` on each machine; the repository's `ivk` judging every call; and the owner's step to switch the setting on.

### Outcome: A shell write to a hook file inside the temporary folder passes
The shell rule of every harness that shares the rules lets one case through that it refuses today: a writer it knows whose every place that is a hook file (a harness's project settings or other files its adapter owns, a pre-push hook, the CI guard workflow, the archive job's files) or a hook folder (a folder an adapter keeps hook files in, `.github`, `.github/workflows`, `.git/hooks`, or any folder that holds one) is given by an absolute path inside the system temporary folder and neither is nor holds one of the project's hook files or the folder of one. The places are each one it writes, edits, removes or checks out, a move's source and a link's original, a folder destination counting as that folder joined with each source's file name. Every place the default branch's rule names, file or folder, is judged, and the case applies only to a command that has at least one. The temporary folder is the one the hook's own process reports, real path resolved, never one the command names. Sameness is judged by the file's identity (or that of its nearest existing folder), and a place whose identity cannot be told counts as the same. Every other write stays refused as today, and the refusal adds a line naming this case. *My call:* an allow-list, so the rule never has to know where a call runs or which folders are the project; for files it reads as `fixture-config`'s rule, and the folder clause keeps what the default branch refuses.

### Outcome: The project's hook files are named
For this rule, the project's hook files are its hook files in the project folder, under either name of the folder; the pre-push hook git runs for the project, wherever its git data sits; and every settings file a harness reads for the project from outside it (user and managed settings, and the `machine-hooks` entry), where its adapter finds it from the hook's own environment. git counts as a writer it knows only when no option or environment variable names its work tree or its git data; finding its repository from the folder it starts in, also by `-C`, is fine, as every place is given by an absolute path and judged by identity.

### Outcome: A refusal says what to do
The line a refusal of a hook-file write adds names an absolute path inside the temporary folder as the way that passes. To word it, the message may resolve a relative path against the folder the harness says the call starts in; the allow decision never uses that folder, and the message never suggests a path that is one of the project's hook files or whose identity it cannot tell.

### Outcome: The documentation says where scratch work may write
`docs/hooks.md` and the README, where they list what the hook refuses, say the one shell case that passes for hook files and hook folders, which files are the project's, that scratch work reaches the project only through a push or a pull request the guard judges, and what the hook does not see: a program that writes a hook file, a link made or swapped by a program or between calls, a known writer that copies, syncs or checks out a whole folder or work tree into the project, and a file edit outside the project. The guard reports each once it is committed.

### Outcome: An agent's approving review is refused
The tool-call hook refuses a shell command that gives a pull request an approving review or starts the script that records approvals by review, as it refuses adding the label `owner-step`, naming the rule. A review that only comments, such as a review verdict, passes.

### Outcome: An owner command's help passes
The tool-call hook of every harness that shares the rules (Claude Code, Codex, opencode and Pi) lets an agent's shell command through when all it does is show the help of `ivk approve`, `ivk accept`, `ivk verdict` or `ivk override`: the words the CLI gets are that command and `--help` or `-h`, or `help` and that command, and nothing more. The CLI is started in one of three ways only: by its name or path, by `node` with no option and the CLI's path, or by a package runner with no option and the CLI's name; with no assignment and no wrapper before it. Such a call records nothing, writes no file and opens no pull request. So an agent that prepares an owner step reads the command's options itself and names the exact command for the owner. *My call:* help passes only when it is the whole call; the same command with any other word (a change, a step, an option, a value, `--`), or started in any other way, gets today's answer, so the rule never has to judge what the rest of the call, or the program that starts the CLI, would do. *My call:* `fidelity --review` and `review`, commands only older versions have, stay refused whatever their words: this version has no help of them to show.

### Outcome: The refusal names the help
A refusal of an owner command names its help call as the agent's way to read that command's options, next to the command the owner runs. *My call:* the refusal does not print the usage itself: the CLI's help stays the one source, and a copy in the hook's message would drift from it.

### Outcome: The rules say the help may be read
The rules text `ivk init` writes for agents, `docs/hooks.md` and the README, where they list what the hook refuses, say that the help of an owner command may be run and records nothing, and that every other call of it is the owner's.

### Outcome: The hook refuses edits of the default branch's local view
`gate` reads the risk policy from the default branch as the checkout's git names it: `origin/HEAD` and the remote-tracking ref it points to. The shell rule of every harness that shares the rules refuses an agent's git command that edits that view, and the refusal names the rule and says that `git fetch origin` brings the view up to date. Refused, with git's global options in any order: `git remote set-head origin` with a branch name or `-d`/`--delete`; `git symbolic-ref` that writes or deletes a ref under `refs/remotes/origin/`; `git update-ref` that writes or deletes a ref under `refs/remotes/origin/`, and `git update-ref --stdin`; `git branch -d`/`-D` with `-r` on an `origin/` name; and creating, moving or renaming a local branch or tag named `origin/…` or `remotes/origin/…`, which git resolves before the remote-tracking ref of that name. The refusal covers every ref under `refs/remotes/origin/`, not only `origin/HEAD` and the branch it names. *My call:* `update-ref --stdin` is refused whole, because the hook does not read the refs it is given on standard input; and a local branch or tag that shadows an `origin/` name counts as an edit of the view, because `gate` reads the short name.

### Outcome: Fetching from origin and reading the view keep passing
A plain `git fetch` or `git pull` from `origin`, with or without a branch name, and with the options they take today, is not refused. Neither is a command that only reads the view: `git symbolic-ref` that reads a ref, `git rev-parse`, `git branch -r` that lists, `git show-ref`, `git log origin/main`. `git remote set-head origin --auto`, which sets the pointer to what the remote itself reports, is not refused. The everyday commands of "Everyday commands keep passing" still pass. *My call:* `set-head --auto` passes, as it asks the remote like a fetch does.

### Outcome: The documentation says which ref edits are refused
`docs/hooks.md` ("Limits of the hooks"), `docs/commands/hook.md`, the README's Limits and the paragraph of `CLAUDE.md` that lists what the hook refuses say which edits of the default branch's local view the hook refuses, and what it does not see: a fetch or push whose refspec writes under `refs/remotes/origin/` from another source, a change of the `origin` remote itself (its URL, a rename, a removal or a new `origin`), a write of a file under `.git/`, and a program the agent runs that edits a ref. They keep saying that `gate` reads the checkout's view of the default branch and that the guard in CI, which reads the base branch, is the check that binds.

### Outcome: A redirect into a named file is a write in every form the shell accepts
Two forms of output redirect that name a file are read by the tool-call hook's shell rules as a write to that file: the form with an ampersand that sends both outputs into the file the next word names (with or without a space before the file, with or without a leading descriptor 1, and zsh's appending and clobbering spellings of it), and the clobber form that overwrites the file even where the shell is told not to (with a bar, and zsh's spelling with an exclamation mark), together with the appending spellings of both, which append to the file whatever the shell's no-clobber setting. Quoted or not, each rule that reads redirects (the hook files, the machine's hook settings, the project's installed ivk and its `node_modules`, the project's `config.yaml`) refuses such a command exactly when it refuses the same command written with the plain redirect, in all four harnesses: Claude Code, Codex, opencode and Pi. A redirect into a descriptor (such as `2>&1` or `>&2`) stays what it is today and is judged as before.

### Outcome: The shell-syntax corpus holds the forms
The corpus of shell syntax the hook tests generate gains these forms among its redirections, so the comparison with the commit this change starts from covers them: none it refuses there is allowed here, and each the rules above refuse is refused in every harness. The everyday set keeps passing, with commands that redirect into a descriptor among them.

## Constraints

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`. Hooks use Node's own modules and
the CLI.

### Constraint: Same rules, one source
The hooks and the guard in the package and in this repository run the same code. A
rule is defined once, and this repository's own enforcement does not weaken in the
move.

### Constraint: Never an agent-settable bypass
No option, environment variable, file or label that an agent can set turns a hook off
or lets a refused call through. The `owner-step` label stays the CI's way to report
findings as notices, and only the owner adds it.

### Constraint: Existing settings are kept
Installing never removes or rewrites a setting Intent Verification Kit did not write, and a
settings file it cannot parse is reported and left unchanged.

### Constraint: The CLI behaves as before
Existing commands keep their options, output and exit codes, apart from the warnings
`validate` adds.

### Constraint: No owner step opens an empty pull request
An owner step (`approve`, `accept`, `verdict`, `fidelity --review`, `override`) never
commits, pushes or opens a pull request whose commit changes nothing on the default
branch. When the commit it would make has no changes, it opens nothing, leaves the
files it wrote as they are in the checkout, and says that nothing was published and
why.

### Constraint: The installed hooks stay as they are
`hooks install` writes no new hook entry, event or file, so no project reinstalls, and `hooks status` reads an installed project as before.

### Constraint: Nothing else that main refuses passes
Every shell write the default branch refuses is still refused, in every harness and shell tool, with the same reason apart from the added line, unless it is the case above: a project hook file or hook folder by either folder name, in any case, by a relative path, through a symlink or hard link, as a move's source, removed or moved with a folder that holds it, and from a call that runs inside the temporary folder. A command whose places include one of the project's hook files, or a folder of one, is refused.

### Constraint: No other rule is loosened
Wherever a call runs, `ivk approve`, `accept`, `verdict` and `override` (apart from their help, `owner-command-help`), the `owner-step` label, `git push --no-verify` and setting `core.hooksPath` stay refused, and so does a write to the ledger, a canonical file, the archive, a `loop.yaml` or an approved file of the project. File edits, the guard, the pre-push hook and `hooks install` are unchanged; a weakened hook file of the project still stops the next call (`hook-shell-spellings`). Out of scope: a key that marks a folder as scratch, shell writes outside the temporary folder or by a relative path, reads refused today, and refusing a push from the temporary folder, which the guard judges.

### Constraint: The help records nothing
For each of the four commands, its help call prints the usage and exits `0` without asking at a terminal, writing a file, committing, pushing or opening a pull request, in a project and outside one.

### Constraint: Nothing else passes
Every shell command the rules refuse on the default branch is still refused, in every harness and in each shell tool a harness has (Claude Code's `Bash` and `PowerShell` among them), with the same reason, apart from the line that names the help; the help calls above are the only difference. A help call that shares its simple command with anything more, such as a redirect, gets today's answer, and so does one whose text holds a quote, an escape or a line continuation, which the shells a harness runs may read differently; every other command on the same line is judged on its own as today. A rule that refuses every call, as before a build, refuses the help too. The guard and the pre-push hook, which judge files and not commands, are unchanged.

## Out of Scope

- Hooks for harnesses other than Claude Code (Codex, Cursor and others). The rule
  logic is ready for them; each is its own later change.
- CI systems other than GitHub Actions for the installed workflow file. The guard
  command itself runs anywhere.
- User-level and managed settings of a harness, outside the project, which can also
  turn hooks off, except for a harness the project takes from the machine, whose
  installed entry there `hooks status` reads and the tool-call hook protects. The
  README names the rest as a limit.
- Writing a machine's settings, and showing the guard which hook a machine ran.
- Making it impossible for an agent with shell access to break a rule. A hook sees an
  agent's tool calls, not every file a program it starts writes; the pre-push hook and
  CI catch those afterwards.
- Branch protection and required checks on the hosting service; the README says to
  require the guard check.
- An `init` command that sets up a whole project.
- Refusing a fetch or push whose refspec writes under `refs/remotes/origin/` from a source other than `origin`.
- Refusing a change of the `origin` remote itself: `git remote set-url`, `rename`, `remove` or `add` for `origin`.
- Refusing a file edit or shell write under `.git/` (`refs/remotes/`, `packed-refs`).
- The refs of remotes other than `origin`, which `gate` does not read.
- Changing how `gate` or the guard finds the default branch.

## Ethical Considerations

The people affected are the owner, who relies on the process to know that what they
approved is what gets built, and the agents' users, who read a green run as evidence
that the rules held. The harm to avoid is false assurance: hooks that look installed
but are stale, a guard that passes because an agent edited its configuration, or an
override that an agent can trigger. That is why the status is checked, why weakening
a hook is itself refused and reported, and why the override is a person's act at a
terminal.

The opposite harm is real too. A hook that refuses what the owner has decided makes
the owner work around their own tool, as happened when an approved intent file needed
a correction and the only route was a patch applied by hand. Each refusal is a cost to
the person the process serves, so the override must be quick, and the hooks refuse
only what the process rules forbid.

The hooks bound an agent that cooperates with its harness. They are not a security
boundary, and the README must not describe them as one.
