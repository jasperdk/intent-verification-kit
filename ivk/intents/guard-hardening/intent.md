# Guard hardening

## Intent

Intent Verification Kit's rules hold where something checks them: a hook that sees an agent's tool calls, and a guard in CI that compares a pull request with its base branch. The guard is the layer every harness passes through, so it is the one that has to hold. Today it has four soft spots. The guard that judges a pull request is that pull request's own copy of the guard script, the CLI build and the workflow, so a pull request can change its own judge. The `owner-step` label turns every finding into a notice, not only the findings an owner step causes. The hook lets a call through when it cannot read its input, and the harness lets a call through when the hook fails for any reason other than a refusal. And the hook has two known gaps: its matcher does not cover every shell tool it has rules for, and it does not protect a `change.yaml` before its first approval, so a hand-written first `approvals:` entry passes locally.

Success is that a pull request is judged by code it cannot edit, that the owner's label waives only what an owner step produces, and that a hook which cannot do its job refuses instead of allowing. None of this asks the owner for a new step.

## Domain Context

- **Guard:** the check that compares a branch with its base and reports every way the branch breaks a process rule; today `scripts/ci-guard.mjs`, run by `.github/workflows/guard.yml`. The open change `process-hooks` moves it into the package.
- **Judge:** everything that decides the guard's answer for a pull request: the guard's own code and the CLI build it asks about gates.
- **Finding:** one rule a branch breaks, as the guard reports it. A finding fails the check.
- **Owner step:** `approve`, `accept`, `verdict` or `fidelity --review`, run by the owner at a terminal. It opens a pull request with the label `owner-step`.
- **Owner-step finding:** a finding an owner step causes by design: an added approval, acceptance or review, or a verdict line in the ledger.
- **Tool-call hook:** the hook a harness runs before an agent's shell command or file edit; today `scripts/claude-hook.mjs`, wired in `.claude/settings.json`.
- **Shell tool:** a harness tool that runs a command line, such as Bash or PowerShell.
- **Hook's code:** what the tool-call hook loads to decide: the built CLI under `dist/` and the harness adapter under `adapters/`, which imports from `dist/`. The adapter is source and changes with a merge; `dist/` changes only with a build.
- **Stale build:** a `dist/` built from older sources than the adapter or the hook script that load it, so that loading it fails (a missing module or export).
- **Build commands:** the shell commands that rebuild the hook's code in this repository: `npm run build`, `npm ci`, and the two together.

## Outcomes

### Outcome: A pull request is judged by the base branch's judge
The guard's code and the CLI build that answer for a pull request come from the base branch, not from the pull request. A pull request that edits the guard, the gate code or the guard workflow is still judged by the versions on the base branch.

### Outcome: The owner's label waives only owner-step findings
With the label `owner-step`, findings that an owner step causes are reported as notices. Every other finding still fails the check, with or without the label, and the output says which findings the label covered.

### Outcome: A hook that cannot do its job refuses
When the tool-call hook cannot read or understand its input, cannot load its own code,
or fails while deciding, the call is refused with a message that says so. The hook's
failure never lets through a call that the working hook would refuse: the only calls
that pass while its code cannot load or its rules fail are the recovery commands, which
the working hook allows too.

### Outcome: The hook covers every shell tool it has rules for
Every shell tool the hook's rules handle is matched in the adapter's matcher and in the
entry `ivk hooks install` writes, and a test fails when they disagree. This repository's
own `.claude/settings.json` names each of them too, except a tool whose reinstall is
pending: the pull request that makes the adapter check a tool cannot also reinstall the
settings, since the guard judges that against the base branch, so the reinstall is a pull
request of its own after the merge. A pending reinstall is never silent: `ivk hooks
status` reports the install as out of date, and once its date has passed every CI run
shows a warning. A pending reinstall cannot be put off: once a tool is listed, no pull
request moves its date later or gives it a date that is not a date, and no pull request
takes it off the list before the settings name it, so it is overdue at most 14 days after
it was first listed. An overdue reinstall does not stop unrelated work; it stops only a
pull request that touches the hook files, the adapter or the pending list without
finishing the reinstall. On a pull request these rules are judged by the base branch's
code, not the pull request's own: a pull request that changes the script that holds them
is judged as if it had not. A pending entry for a tool the settings already have fails at
once. Other projects see no change. *My call:* the edit to `.claude/settings.json` is the
owner's to make or approve, since it is permission configuration. *My call:* pending tools
are listed, each with a date at most 14 days ahead, in a file under `tests/hooks/`; a
script that CI runs prints the warning and, on a pull request, compares with the base
branch. *My call:* the same comparison refuses a pull request whose list gives a tool the
base lists a later date, with no owner exception: a reinstall that needs longer stays
overdue, which stops only hook work. *My call:* the base's code judges the overdue rule,
the renewal rule and the 14-day limit of a new entry, the way the class of a CI run is
decided: CI runs the base branch's copy of the script. A pull request that edits the CI
step itself can still weaken it; `docs/ci.md` says so. *My call:* that edit to
`.github/workflows/ci.yml` is the owner's: the agent hands it over as a patch with the
commands to apply it, and never makes it. *My call:* re-listing is closed,
not documented as a limit: a tool the base lists stays listed until the settings name it,
also when the pull request makes the adapter stop checking it, so there is no fresh date
to give. *My call:* the pull requests of hook-reinstall-lag land in this order: its
build; then #592 (claude-hook-hardening), with `.claude/settings.json` as on `main` and `Monitor`
listed as pending; then the reinstall, which runs `ivk hooks install` and empties the
list.

### Outcome: An unapproved change.yaml cannot be given an approval by hand
The hook refuses an edit or write that adds `approvals:` or `reviews:` content to a `change.yaml`, whether or not the change has an approval yet.

### Outcome: The README says what binds
`README.md` and `CLAUDE.md` describe the guard and the hook as they now behave, name the hook as an early warning and the guard as the check that binds, and say that the guard check has to be a required check on the hosting service for any of this to hold.

### Outcome: A stale build does not lock the agent out
When the hook's own code cannot be loaded, or loads and its rules fail while deciding,
the hook lets the recovery commands through and refuses every other shell command and
every edit. A hook that cannot read its input still refuses every call, the recovery
commands included.

### Outcome: The refusal names the fix
The refusal of a hook whose code cannot load, or whose rules fail, says which of the
two happened, quotes the error, and lists the recovery commands exactly as they pass,
with the route: look (`git status`, `git diff`), go back (`git merge --abort` or
`git checkout -- <path>`), rebuild. The Stop hook in the same state lets the agent stop
and prints the same text.

### Outcome: The README and CLAUDE.md describe the exception
`README.md` and `CLAUDE.md` say that the hook fails closed, that the recovery commands
are the one exception while its code cannot load or its rules fail, and name each one.

### Outcome: An approval is compared when its change is archived
When a pull request archives a change, the guard compares the approvals, acceptances and
reviews in the archive with those of the same change on the base branch, as it does for
an open change. One that was added is a finding the owner's label `owner-step` covers.
One that was altered or removed is a finding with or without the label. A change that is
opened and archived in one pull request, or archived under another name, is refused as
today.

### Outcome: A linked change folder hides nothing
A change whose folder is a symbolic link is judged like any other change. *My call:* this
belongs here because it is the other way an added approval passes the guard unseen: the
CLI reads such a folder and accepts its approval, and the guard skips it.

### Outcome: A broken merge can be undone without a person
When a merge leaves the hook's code with conflict markers or a missing import, the agent
can see what happened, go back to the commit before the merge, and rebuild, all through
the recovery commands, with no person at a terminal. *My call:* the recovery commands are
exactly `git status`, `git diff`, `git merge --abort`, `git checkout -- <path>...`,
`npm ci`, `npm run build` and `npm ci && npm run build`. Each passes only when the whole
command equals it apart from leading and trailing spaces. In the one with paths, every
path is plain: letters, digits, `.`, `_`, `-` and `/` only, relative, no `..` part, not
starting with `-` or `:`, and neither inside nor containing a protected path (`ivk/`,
`.claude/`, `.github/`, `hooks/pre-push`, `.git/`).

### Outcome: An override can bring the spec edit it calls for
An owner's override of one approved file of an intent-driven change may share its pull request with edits to that change's companion files: files under `specs/`, `design.md` and `tasks.md`, and no other. The label covers the intent gate this closes only when the override alone closes it: with the companion files as on the base branch, the gate is closed for the same reason. So an override that leaves intent and spec disagreeing, and the spec edit that makes them agree again, land in one pull request that passes every required check. The agent hands the spec edit to the owner, who pushes it to the override's branch; an agent's push there ends the owner's step as today. `docs/commands/guard.md` and `docs/ci.md` say so.

## Constraints

### Constraint: No new step for a person
Nothing is added that the owner has to run, approve or tick. Owner steps open the same pull request with the same label as before, and that pull request passes the guard as before.

### Constraint: No finding is lost
Every finding the guard reports today it still reports, and every call the hook
refuses today it still refuses, with three exceptions. The recovery commands pass while
the hook's code cannot load or its rules fail while deciding. An intent gate that the
pull request's own archive closed in another change, whose files are untouched, is
reported as a notice and does not fail the check. And the hook lets an agent edit the
files under `intents/` of a change whose intent gate is closed because another archive
altered an item it names; a person still has to approve that change again.

### Constraint: Never an agent-settable bypass
No option, environment variable, file or label that an agent can set turns a finding into a notice, or lets a refused call through.

### Constraint: One source for the rules
The changes are made where `process-hooks` puts the guard and the hook, so that the package and this repository keep running the same code.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

### Constraint: The exception cannot be widened
The recovery commands are a fixed list in the hook, not a pattern. No option,
environment variable, file, label or text in the call adds a command to them or lets
another call through while the hook cannot do its job. A command that chains, pipes,
redirects, substitutes, quotes, globs or opens a subshell is not one of them and is
refused, and so is any option the list does not name. None of them records an approval,
acceptance, review or verdict, changes the hook configuration, or writes a protected
path with anything but content the branch already committed. An agent that breaks the
hook on purpose gains nothing but the recovery commands.

### Constraint: Archiving approved work needs no label
A pull request that archives a change whose approvals, acceptances and reviews are all on
the base branch, unchanged, passes without a label, also when the archive was undone and
made again on the way. Nobody gets a new step.

### Constraint: The recovery set trades reach for safety
The set is small on purpose, and some failures stay a person's to repair: a committed
broken merge, an edit to the hook's code that must be corrected rather than restored,
and an abort that git refuses. Edits, `git reset`, `git rebase --abort` and `git stash`
stay refused. The price is an occasional person at the terminal; in return, a hook that
cannot check a call never passes one that could record a decision or change a protected
file.

### Constraint: The label covers nothing more
Beside an override, the guard still fails what it fails today, with or without the label: a second approved file of the change changed, its approvals or reviews changed, a file of the change other than the companion files, a file outside that change's folder that the label does not cover today, and a gate the companion files close or help close. Companion files that change the capabilities the change touches, or its effective risk, are no override's companions. Without the label, an edit of an approved file fails as today. *My call:* a change of the earlier workflow, whose other gates count those files, gets no companions; the guard reads the flow from the base branch, since the override may be of `change.yaml`.

### Constraint: Intent and spec still agree both ways
`ivk validate` keeps refusing a spec that serves an item the intent no longer has, and an intent item no spec criterion serves. The fix is the shared pull request, never a looser `validate`.

## Out of Scope

Shipping and installing the hooks and the guard, reporting stale hooks and refusing an agent's edits to hook configuration: the open change `process-hooks` covers those. Raising the risk of a change by the paths it touches: that is the change `risk-zones`. Hooks for harnesses other than Claude Code. Branch protection and required checks on the hosting service, which are the owner's settings. Making it impossible for an agent with shell access to break a rule: the hook sees tool calls, not every file a program writes. Rebuilding automatically from inside the hook, judging staleness by file times, and running the hook from source instead of `dist/`: the design weighs these against the build exception. A stale build that still loads and decides with older rules: it refuses no more than before and is fixed by the same build. Installed copies of the package, whose `dist/` and `adapters/` ship together and cannot drift apart.

## Ethical Considerations

The people affected are the owner, who relies on a green guard to mean that what they approved is what is merged, and anyone who reads that green check as evidence. The harm this reduces is false assurance: a guard that passes because the pull request rewrote it, a label that hides more than the owner meant to waive, and a hook that silently stood aside. The opposite harm is a hook that refuses work the rules allow, which makes the owner work around their own tool. A hook that fails closed will sometimes refuse for no good reason, so its message has to say that the hook failed and not that a rule was broken, and the owner's way through that `process-hooks` adds has to cover it. The hooks bound an agent that cooperates with its harness; they are not a security boundary and must not be described as one.
