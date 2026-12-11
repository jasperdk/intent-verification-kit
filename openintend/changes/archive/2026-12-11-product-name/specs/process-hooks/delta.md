# Spec delta: process-hooks

## MODIFIED Criteria

### Criterion: The Stop hook answers with the loop
Serves: The package checks the process itself
`ivk hook claude-code stop` SHALL exit `0` without `IVK_CHANGE` and its old name `OPENINTEND_CHANGE`, and
otherwise exit `2` with the loop's line on stderr when `ivk loop` says continue,
and `0` when it says stop.

#### Scenario: Continue and stop
- GIVEN a change whose intent is approved and not verified, and one awaiting approval
- WHEN the Stop hook runs with `IVK_CHANGE` set to each, and without it
- THEN it exits `2` with "continue" on stderr, `0`, and `0`
- CHECK: `npx vitest run tests/commands/hook.test.ts -t "stop"`

### Criterion: Install writes the hooks and keeps what was there
Serves: One command installs the hooks, Existing settings are kept
`ivk hooks install` SHALL write the Claude Code `PreToolUse` and `Stop` entries
into `.claude/settings.json` and the CI guard workflow, merged into existing settings
without removing or reordering what it did not write, SHALL print each file and what
it added, and SHALL change nothing on a second run.

#### Scenario: Into existing settings
- GIVEN a `.claude/settings.json` with permissions and another `PreToolUse` hook
- WHEN `hooks install` runs
- THEN both are still there, Intent Verification Kit's two entries are added, and the output names the file and the entries
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "install"`

#### Scenario: Run twice
- GIVEN a project where `hooks install` has run
- WHEN it runs again
- THEN no file changes and every line says `unchanged`
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "twice"`

#### Scenario: Settings that do not parse
- GIVEN a `.claude/settings.json` that is not JSON
- WHEN `hooks install` runs
- THEN it exits `2`, names the file, and the file is unchanged
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "parse"`

#### Scenario: Dry run
- GIVEN a project with no hooks
- WHEN `hooks install --dry-run` runs
- THEN it prints what it would write and writes nothing
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "dry run"`

### Criterion: Status names each hook's state
Serves: Missing or stale hooks are reported
`ivk hooks status` SHALL list each hook as current, out of date, missing or
disabled, and SHALL exit `1` when a required hook is not current.

#### Scenario: All current
- GIVEN a project after `hooks install`
- WHEN `hooks status` runs
- THEN every hook is current and it exits `0`
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "status"`

#### Scenario: Missing, stale and disabled
- GIVEN projects with no hooks, with an entry whose matcher was narrowed, and with `disableAllHooks: true` in `.claude/settings.local.json`
- WHEN `hooks status` runs
- THEN it reports missing, out of date and disabled, and exits `1`
- CHECK: `npx vitest run tests/hooks/installed.test.ts -t "state"`
