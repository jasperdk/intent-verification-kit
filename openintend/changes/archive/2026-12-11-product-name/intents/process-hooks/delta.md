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

### Outcome: Missing or stale hooks are reported
A command (for example `ivk hooks status`) lists each installed hook as
present, missing, or out of date with this version of Intent Verification Kit, and exits non-zero
when any is missing or out of date. `ivk validate` reports the same as
warnings. *My call:* in `validate` they are warnings that leave its exit code as it
is, so a project that has not installed hooks still validates; `hooks status` is the
check that fails.

## MODIFIED Constraints

### Constraint: Existing settings are kept
Installing never removes or rewrites a setting Intent Verification Kit did not write, and a
settings file it cannot parse is reported and left unchanged.
