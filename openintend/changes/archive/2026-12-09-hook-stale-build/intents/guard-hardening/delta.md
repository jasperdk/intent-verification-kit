# Delta: guard-hardening

<!--
Refs #323. A stale dist/ after a merge makes the tool-call hook refuse every call,
including the build that repairs it.
-->

## MODIFIED Outcomes

### Outcome: A hook that cannot do its job refuses
When the tool-call hook cannot read or understand its input, cannot load its own code,
or fails while deciding, the call is refused with a message that says so. The hook's
failure never lets through a call that the working hook would refuse: the only calls
that pass while its code cannot load are the build commands, which the working hook
allows too.

## ADDED Outcomes

### Outcome: A stale build does not lock the agent out
When the hook's own code cannot be loaded, as after a merge that changed `src/hooks/`
or the adapter without a rebuild, the hook lets the build commands through and refuses
every other shell command and every edit. The agent can repair the hook itself, and no
person has to rebuild in their own terminal. *My call:* the build commands are exactly
`npm run build`, `npm ci` and `npm ci && npm run build`; a command passes only when it
equals one of them apart from leading and trailing spaces, so a prefix such as
`cd <dir> &&`, a chained command, a redirect or any other text is refused. *My call:*
the exception covers only a failure to load the hook's code; a hook that loads and
then cannot read its input, or whose rules throw while deciding, still refuses every
call, the build included.

### Outcome: The refusal names the fix
The refusal of a hook whose code cannot be loaded says that the build is stale or
broken, quotes the load error, and names the exact command that passes. *My call:*
the Stop hook in the same state lets the agent stop and prints the same fix, as it
does today when nothing is built, so that a build that does not compile cannot trap
the agent in a loop it has no way out of.

### Outcome: The README and CLAUDE.md describe the exception
`README.md` and `CLAUDE.md` say that the hook fails closed, that the build commands
are the one exception while the hook's code cannot load, and which commands those
are.

## MODIFIED Constraints

### Constraint: No finding is lost
Every finding the guard reports today it still reports, and every call the hook
refuses today it still refuses, except the build commands while the hook's code cannot
load.

## ADDED Constraints

### Constraint: The exception cannot be widened
The build commands are fixed in the hook. No option, environment variable, file,
label or text in the call adds a command to them or lets another call through while
the hook's code cannot load, and an agent that breaks the build on purpose gains
nothing but the build.

## REPLACED Domain Context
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

## REPLACED Out of Scope
Shipping and installing the hooks and the guard, reporting stale hooks and refusing an agent's edits to hook configuration: the open change `process-hooks` covers those. Raising the risk of a change by the paths it touches: that is the change `risk-zones`. Hooks for harnesses other than Claude Code. Branch protection and required checks on the hosting service, which are the owner's settings. Making it impossible for an agent with shell access to break a rule: the hook sees tool calls, not every file a program writes. Rebuilding automatically from inside the hook, judging staleness by file times, and running the hook from source instead of `dist/`: the design weighs these against the build exception. A stale build that still loads and decides with older rules: it refuses no more than before and is fixed by the same build. Installed copies of the package, whose `dist/` and `adapters/` ship together and cannot drift apart.
