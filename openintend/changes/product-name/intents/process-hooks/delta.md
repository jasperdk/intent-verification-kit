# Delta: process-hooks

## REPLACED Intent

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

## REPLACED Domain Context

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

## MODIFIED Outcomes

### Outcome: The package checks the process itself
The published package contains the guard and the tool-call and Stop hook logic, run
through the CLI (for example `ivk guard <base>` and
`ivk hook claude-code <event>`), and they refuse and allow exactly what
`scripts/claude-hook.mjs` and `scripts/ci-guard.mjs` refuse and allow today, with the
same messages and exit codes. This repository keeps working: `scripts/` holds thin
wrappers over the CLI, or the repository's settings and workflow call the CLI
directly.

### Outcome: One command installs the hooks
One command (for example `ivk hooks install`) writes the installed hooks into a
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
`ivk hooks install`. The guard reports a branch that removes or alters an
installed hook, or the CI guard workflow, as a finding, as it does for a closed gate.
Adding the installed hooks where they were missing is not a finding. *My call:* other
edits to the same settings files, such as an agent's permissions, still pass.

### Outcome: The owner has a way through
When the owner has decided that an edit a hook refuses should be made (such as a
correction to an approved intent file), they can let it through from an interactive
terminal, in the same way as `ivk approve`: an agent cannot run that step, no
flag, environment variable or file an agent can set has the same effect, and the hook
refuses an agent that tries it. The permission names the change and the file it
covers and does not outlast the edit it was given for. Letting an edit through does
not approve it: an edited approved file still closes the gates it closes today, and
the guard still reports it unless the pull request carries the owner's `owner-step`
label. *My call:* the owner applying the edit in their own shell, outside the
harness, stays a valid way through, and the documentation says so.

## MODIFIED Constraints

### Constraint: Existing settings are kept
Installing never removes or rewrites a setting Intent Verification Kit did not write, and a
settings file it cannot parse is reported and left unchanged.
