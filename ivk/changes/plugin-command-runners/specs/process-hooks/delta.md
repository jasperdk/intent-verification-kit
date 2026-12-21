# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The plugin command through a runner exits 2
Serves: The plugin command is refused through a package runner
The Claude Code hook SHALL exit `2` with the plugin refusal for Claude Code's plugin command that turns on a plugin or adds a source of plugins at project or local scope when each package runner the shell rules read starts it, by the program's name, by Claude Code's package with and without a version, by a package option, by Node on the package's entry file and by an address, also inside a nested shell, `eval` and a runner's command text.

#### Scenario: Each runner and each way of naming
- GIVEN the installed hooks
- WHEN the hook is asked about the plugin command at project and at local scope, started by each runner in each way of naming it
- THEN each exits `2` with the refusal the direct command gets
- CHECK: `npx vitest run tests/hooks/plugin-command-runners.test.ts -t "plugin-command-runners: a runner's plugin command is refused"`

### Criterion: Other runner commands exit 0
Serves: Other runner commands pass
The Claude Code hook SHALL exit `0` for the runner commands this repository's documentation and tests run, for Claude Code started through each runner at user scope or to list or remove plugins, and for other programs whose words contain `plugin`, and `hooks status` SHALL read the installed hooks of this repository as before.

#### Scenario: Runner commands that pass
- GIVEN the installed hooks
- WHEN the hook is asked about those commands
- THEN each exits `0`, and `hooks status` reports the hooks as it did before the change
- CHECK: `npx vitest run tests/hooks/plugin-command-runners.test.ts -t "plugin-command-runners: other runner commands pass"`

### Criterion: The documentation names the plugin command's limit
Serves: The limits name what the plugin rule does not see
`docs/hooks.md` SHALL say that the plugin command is refused through a package runner and SHALL list among its limits a program or script that turns on a plugin or adds a source of plugins, seen by neither the hook nor the guard; `docs/commands/hook.md` and `README.md` SHALL say the same where they describe the plugin refusal or the limits.

#### Scenario: The pages say it
- GIVEN the documentation
- WHEN the hooks page, the hook command's page and the README are read
- THEN each states the refusal through a runner and the limit
- CHECK: `npx vitest run tests/docs.test.ts -t "plugin-command-runners: the limits name the plugin command"`
