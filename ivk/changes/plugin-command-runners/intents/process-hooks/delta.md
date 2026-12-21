# Delta: process-hooks

## ADDED Outcomes

### Outcome: The plugin command is refused through a package runner
The Claude Code hook refuses Claude Code's own plugin command that turns on a plugin or adds a source of plugins at project or local scope when a package runner starts it, as it refuses the command run directly: for every runner the shell rules read, however the runner names what it starts (the program, Claude Code's package with or without a version, or a package it is given by an option), and also inside a nested shell, `eval` or a runner's own command text. The refusal is the one the direct command gets. *My call:* Node started on the package's own entry file counts as a runner here, and a package given by an address is refused when the words after it read as that plugin command.

### Outcome: Other runner commands pass
Every package runner command the hook allows today, other than the plugin command of the outcome above, still passes, among them the runner commands this repository's documentation and tests run, Claude Code started through a runner for anything else (including the plugin command at user scope, or one that lists or removes plugins), and other programs whose words merely contain `plugin`. The installed hook entry stays as it is, so no project runs `hooks install` again.

### Outcome: The limits name what the plugin rule does not see
`docs/hooks.md` says that the plugin command is refused through a package runner, and its limits say what stays open: a program or script the agent runs that turns on a plugin or adds a source of plugins in the project settings is not seen by the hook, and, since the guard does not report a plugin added in a pull request, not by the guard either. The limit on programs an agent runs no longer says the guard catches such a write for this case. `docs/commands/hook.md` and the README say the same where they describe the plugin refusal or the limits.
