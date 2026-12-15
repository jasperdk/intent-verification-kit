# Spec delta: guard-hardening

## MODIFIED Criteria

### Criterion: The tool-call hook fails closed
Serves: A hook that cannot do its job refuses, Never an agent-settable bypass
`ivk hook claude-code pre-tool-use` and `scripts/claude-hook.mjs` SHALL exit `2` with a
message that says the hook failed, not that a rule was broken, when the input is not
JSON, names no tool, or lacks the command or file the tool needs, and when checking the
call fails. When the hook's code cannot be loaded, or `scripts/claude-hook.mjs` is told
that checking failed, the criterion "A stale build lets only the build through" decides
instead.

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

### Criterion: A stale build lets only the build through
Serves: A stale build does not lock the agent out, A hook that cannot do its job refuses, The exception cannot be widened, No finding is lost
When the hook's code (the built CLI's hook command or the harness adapter) throws
while `scripts/claude-hook.mjs` loads it, or loads and then throws while deciding, the
script SHALL exit `0` for a `Bash` or `PowerShell` call that is a recovery command, and
SHALL exit `2` for every other `pre-tool-use` call and for input it cannot read.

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

#### Scenario: A hook that loads and then fails lets the recovery through
- GIVEN a copy whose adapter loads and throws while it checks a call
- WHEN it is asked about `npm run build`, `git merge --abort` and `npm test`
- THEN the first two exit `0` and `npm test` exits `2` saying the hook failed while checking the call
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: a deciding failure lets the recovery through"`

#### Scenario: Nothing widens the build commands
- GIVEN the copy whose adapter cannot load, an environment variable and a file in the copy that each name `npm test`
- WHEN it is asked about `npm test`
- THEN it exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"`

### Criterion: The stale-build refusal names the fix
Serves: The refusal names the fix
A refusal because the hook's code cannot be loaded, or its rules failed, SHALL say
which of the two happened, quote the error, list every recovery command as it passes
with the route (look, go back, rebuild), and say that the hook failed, not a rule. The
`stop` event in the same state SHALL exit `0` and print the same text.

#### Scenario: The message
- GIVEN the copy whose adapter imports a missing export
- WHEN it refuses `npm test`
- THEN its message says the hook cannot load its own code, holds the import error, names `git status`, `git diff`, `git merge --abort`, `git checkout -- <path>`, `npm ci` and `npm run build`, and says this is the hook failing, not a rule being broken
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"`

#### Scenario: The message of a deciding failure
- GIVEN a copy whose adapter loads and throws while it checks a call
- WHEN it refuses `npm test`
- THEN its message says the hook failed while checking, holds the error, and lists the same recovery commands, and its `stop` event exits `0` and prints the same text
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: the deciding message names the route"`

#### Scenario: Stopping
- GIVEN the same copy
- WHEN it runs the `stop` event
- THEN it exits `0` and prints the fix
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"`

### Criterion: The documentation describes the build exception
Serves: The README and CLAUDE.md describe the exception
`README.md` and `CLAUDE.md` SHALL say that the hook lets only the recovery commands
through while its code cannot load or its rules fail, and name each of them.

#### Scenario: The texts
- GIVEN `README.md` and `CLAUDE.md`
- WHEN they are read
- THEN each describes the exception and names `git status`, `git diff`, `git merge --abort`, `git checkout -- <path>`, `npm ci`, `npm run build` and `npm ci && npm run build`
- CHECK: `npx vitest run tests/guard/docs.test.ts -t "hook-recovery"`

## ADDED Criteria

### Criterion: A broken merge is undone through the recovery commands
Serves: A broken merge can be undone without a person, A stale build does not lock the agent out
While the hook's code cannot load or its rules fail, `scripts/claude-hook.mjs` SHALL
exit `0` for a `Bash` or `PowerShell` call whose command, without leading and trailing
spaces, is exactly `git status`, `git diff`, `git merge --abort`, `npm ci`,
`npm run build` or `npm ci && npm run build`, or is `git checkout -- ` followed by one
or more plain paths, each outside the protected paths.

#### Scenario: Conflict markers in the adapter
- GIVEN a repository in the middle of a merge whose `adapters/claude-code/index.mjs` holds conflict markers, with the hook script wired to it
- WHEN it is asked about `git status`, `git diff`, `git merge --abort` and `npm run build`, and the git commands are run once they pass
- THEN each exits `0`, and after the abort the hook loads and decides again: it lets `npm test` through and refuses `ivk approve x` by its rule
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: conflict markers are undone"`

#### Scenario: Plain paths outside the protected ones
- GIVEN the copy whose adapter cannot load
- WHEN it is asked about `git checkout -- adapters/claude-code/index.mjs` and `git checkout -- src/hooks/rules.ts README.md`
- THEN each exits `0`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: plain paths pass"`

### Criterion: The recovery commands cannot hide another call
Serves: The exception cannot be widened, The recovery set trades reach for safety, Never an agent-settable bypass
While the hook's code cannot load or its rules fail, every call that is not exactly a
recovery command SHALL exit `2`, also when it starts with one.

#### Scenario: Chained, piped, redirected or substituted
- GIVEN the copy whose adapter cannot load
- WHEN it is asked about `git status; ivk approve x`, `git status && rm -rf ivk`, `git diff | sh`, `git diff > ivk/ledger.jsonl`, `git status $(ivk approve x)`, `` git status `x` ``, `(git merge --abort)`, `git diff --output=ivk/ledger.jsonl` and `git merge --abort --no-verify`
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: nothing hides behind a recovery command"`
- BASELINE: while the hook cannot load, every call but the build is refused today; the check keeps these refused once the recovery commands pass

#### Scenario: Paths that reach the protected ones
- GIVEN the same copy
- WHEN it is asked about `git checkout -- .`, `git checkout -- ivk/ledger.jsonl`, `git checkout -- IVK/x`, `git checkout -- src/../ivk/x`, `git checkout -- .claude/settings.json`, `git checkout -- .github/workflows/ivk-guard.yml`, `git checkout -- ':(top)ivk'`, `git checkout -- 'src/*'`, `git checkout -- -f`, `git checkout HEAD -- src/x.ts` and `git checkout --`
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: protected paths are refused"`
- BASELINE: while the hook cannot load, every call but the build is refused today; the check keeps these refused once the recovery commands pass

#### Scenario: What stays a person's
- GIVEN the same copy
- WHEN it is asked about `git reset --hard HEAD~1`, `git rebase --abort`, `git stash`, and an `Edit` and a `Write` of `adapters/claude-code/index.mjs`
- THEN each exits `2`
- CHECK: `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-recovery: the rest stays refused"`
- BASELINE: while the hook cannot load, every call but the build is refused today; the check keeps these refused once the recovery commands pass
