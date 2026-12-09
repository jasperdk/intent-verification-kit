# Spec delta: guard-hardening

## MODIFIED Criteria

### Criterion: The tool-call hook fails closed
Serves: A hook that cannot do its job refuses, Never an agent-settable bypass
`openintend hook claude-code pre-tool-use` and `scripts/claude-hook.mjs` SHALL exit
`2` with a message that says the hook failed, not that a rule was broken, when the
input is not JSON, names no tool, lacks the command or file the tool needs, or when
checking the call fails. When the hook's code cannot be loaded, the criterion "A stale
build lets only the build through" decides instead.

#### Scenario: Input the hook cannot read
- GIVEN empty input, text that is not JSON, JSON with no tool name, and a `Bash` call with no command
- WHEN the hook is asked about each, through the adapter, the built binary and the script
- THEN each exits `2` saying the hook could not read its input, and a readable allowed call exits `0`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"`

#### Scenario: A hook that fails while deciding
- GIVEN an adapter whose check throws, and a project whose files make the rules throw
- WHEN the hook runs
- THEN it exits `2` saying the hook failed while checking the call
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"`

#### Scenario: Not built and unreadable
- GIVEN a copy of the hook script with no `dist/` beside it
- WHEN its input is not JSON
- THEN it exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"`

## ADDED Criteria

### Criterion: A stale build lets only the build through
Serves: A stale build does not lock the agent out, A hook that cannot do its job refuses, The exception cannot be widened, No finding is lost
When the hook's code (the built CLI's hook command or the harness adapter) throws
while `scripts/claude-hook.mjs` loads it, the script SHALL exit `0` for a `Bash` or
`PowerShell` call whose command, without leading and trailing spaces, is exactly
`npm run build`, `npm ci` or `npm ci && npm run build`, and SHALL exit `2` for every
other `pre-tool-use` call and for input it cannot read. A hook whose code loads and
then fails while deciding SHALL refuse the build commands as well.

#### Scenario: The fault of #323
- GIVEN a copy of the hook script whose adapter imports an export its `dist/hooks/rules.js` lacks
- WHEN it is asked about `npm run build`, `npm ci`, `npm ci && npm run build` and ` npm run build ` through `Bash` and `PowerShell`
- THEN each exits `0`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"`

#### Scenario: Everything else is refused
- GIVEN the same copy
- WHEN it is asked about `npm test`, `npm run build && openintend approve x`, `cd . && npm run build`, `npm run build > x`, `openintend approve x`, and an `Edit` of a file under `src/`
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"`

#### Scenario: A built CLI that throws on load
- GIVEN a copy of the hook script whose `dist/` modules throw when imported
- WHEN it is asked about `npm run build` and `npm test`, with and without the `hook claude-code pre-tool-use` arguments
- THEN the build exits `0` and `npm test` exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"`

#### Scenario: Unreadable input with a stale build
- GIVEN the copy whose adapter cannot load
- WHEN its input is not JSON
- THEN it exits `2` saying the hook could not read its input
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"`

#### Scenario: A hook that loads and then fails still refuses the build
- GIVEN a copy whose adapter loads and throws while it checks a call
- WHEN it is asked about `npm run build`
- THEN it exits `2` saying the hook failed while checking the call
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"`

#### Scenario: Nothing widens the build commands
- GIVEN the copy whose adapter cannot load, an environment variable and a file in the copy that each name `npm test`
- WHEN it is asked about `npm test`
- THEN it exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"`

### Criterion: The stale-build refusal names the fix
Serves: The refusal names the fix
A refusal because the hook's code cannot be loaded SHALL say that the build is stale or
broken, quote the load error, name `npm run build` as the command that passes, and say
that the hook failed, not a rule. The `stop` event in the same state SHALL exit `0`
and print the same fix.

#### Scenario: The message
- GIVEN the copy whose adapter imports a missing export
- WHEN it refuses `npm test`
- THEN its message says the hook cannot load its own code, holds the import error, names `npm run build`, and says this is the hook failing, not a rule being broken
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"`

#### Scenario: Stopping
- GIVEN the same copy
- WHEN it runs the `stop` event
- THEN it exits `0` and prints the fix
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"`

### Criterion: The documentation describes the build exception
Serves: The README and CLAUDE.md describe the exception
`README.md` and `CLAUDE.md` SHALL say that the hook lets only the build commands
through while its code cannot load, and name `npm run build`, `npm ci` and
`npm ci && npm run build`.

#### Scenario: The texts
- GIVEN `README.md` and `CLAUDE.md`
- WHEN they are read
- THEN each describes the stale-build exception and names the three build commands
- CHECK: `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"`
