# Spec: process-hooks

## Criteria

### Criterion: The tool-call hook refuses what the script refused
Serves: The package checks the process itself, Same rules, one source
`openintend hook claude-code pre-tool-use` SHALL refuse with exit `2` and the same
message every shell command and file edit `scripts/claude-hook.mjs` refused before
this change, and let through every call it let through.

#### Scenario: Owner commands and protected files
- GIVEN shell commands that run `approve`, `accept`, `verdict` or `fidelity --review` by any route, and edits to the ledger, a canonical intent, the archive, a `loop.yaml` and an approved file
- WHEN the hook is asked about each
- THEN each is refused naming its rule, and `verify`, `loop`, `block`, `new` and `archive` pass
- CHECK: `npx vitest run tests/claude-hook.test.ts`

#### Scenario: Through the built binary
- GIVEN the built CLI and a hook input on stdin
- WHEN `openintend hook claude-code pre-tool-use` runs on a refused and an allowed call
- THEN it exits `2` with the rule on stderr, and `0`
- CHECK: `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"`

### Criterion: The guard reports what the script reported
Serves: The package checks the process itself, Same rules, one source
`openintend guard <base>` SHALL report the findings `scripts/ci-guard.mjs` reported
(A to D), as errors with exit `1`, or as notices with exit `0` when
`GUARD_ALLOW_OWNER_STEP=1`.

#### Scenario: Findings A to D
- GIVEN a base and a head project for each kind of finding and for ordinary work
- WHEN the guard compares them
- THEN each finding is reported and ordinary work, a real archive and appended loop events pass
- CHECK: `npx vitest run tests/ci-guard.test.ts`

#### Scenario: Through the built binary in a git repository
- GIVEN a git repository whose branch records an approval
- WHEN `openintend guard main` runs, then with `GUARD_ALLOW_OWNER_STEP=1`
- THEN it exits `1` naming the finding, then `0` with it as a notice, and leaves no worktree behind
- CHECK: `npx vitest run tests/commands/guard.test.ts`

### Criterion: The scripts are thin wrappers
Serves: The package checks the process itself
`scripts/claude-hook.mjs` and `scripts/ci-guard.mjs` SHALL run the CLI's code, and
the hook script SHALL refuse the calls it would check when the CLI is not built.

#### Scenario: The wrappers run the CLI
- GIVEN the built CLI
- WHEN the hook script and the guard script run
- THEN they answer as `openintend hook claude-code pre-tool-use` and `openintend guard` do
- CHECK: `npx vitest run tests/scripts.test.ts -t "wrapper"`

#### Scenario: Not built yet
- GIVEN a copy of the hook script with no `dist/` beside it
- WHEN it is asked about an approval and an edit under `openintend/`, and about `npm run build`
- THEN the first two are refused with exit `2` naming the build, and the last passes
- CHECK: `npx vitest run tests/scripts.test.ts -t "not built"`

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

### Criterion: The pre-push hook is opt-in
Serves: One command installs the hooks, Existing settings are kept
`hooks install` SHALL write a git pre-push hook running the guard only with
`--pre-push`, and SHALL leave a pre-push hook it did not write unchanged.

#### Scenario: Asked for and not
- GIVEN a git repository
- WHEN `hooks install` runs without and then with `--pre-push`
- THEN the pre-push hook exists only after the second, is executable and runs `guard`
- CHECK: `npx vitest run tests/commands/hooks.test.ts -t "pre-push"`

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

### Criterion: Validate warns about hooks once they are installed
Serves: Missing or stale hooks are reported, The CLI behaves as before
`openintend validate` SHALL, in a project with at least one installed hook, add a
warning for each hook that is missing, out of date or disabled, and SHALL leave its
exit code and its output for a project without hooks as before.

#### Scenario: A stale entry
- GIVEN a project after `hooks install` whose `PreToolUse` matcher was narrowed
- WHEN `validate` runs
- THEN it reports a `hook-out-of-date` warning on `.claude/settings.json` and exits `0`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "hook"`

### Criterion: Weakening a hook is refused by the hook
Serves: An agent cannot weaken the hooks unnoticed
The tool-call hook SHALL refuse an edit or write whose result removes or alters an
installed hook or turns hooks off, SHALL refuse a shell command that removes or
rewrites the hook configuration, skips the pre-push hook or moves the hooks folder,
and SHALL let other edits of the same files through.

#### Scenario: Edits of the settings
- GIVEN a project after `hooks install`
- WHEN an agent's edit removes the `PreToolUse` entry, narrows its matcher, sets `disableAllHooks`, or adds a permission
- THEN the first three are refused and the last passes
- CHECK: `npx vitest run tests/hooks/claude-code.test.ts -t "settings"`

#### Scenario: Shell commands
- GIVEN the same project
- WHEN an agent runs `rm .claude/settings.json`, `echo {} > .claude/settings.json`, `sed -i` on the workflow, `git push --no-verify`, `git config core.hooksPath x`, and `openintend hooks install`
- THEN all but the last are refused
- CHECK: `npx vitest run tests/hooks/claude-code.test.ts -t "shell"`

### Criterion: Weakening a hook is a guard finding
Serves: An agent cannot weaken the hooks unnoticed
The guard SHALL report a branch that removes or alters an installed hook or the CI
guard workflow, or turns hooks off, and SHALL not report one that adds the hooks or
updates them to current.

#### Scenario: Removed, altered and added
- GIVEN a base with the hooks installed, and one without
- WHEN the head removes the Stop entry, edits the workflow, or (from the bare base) installs the hooks
- THEN the first two are findings and the third is not
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "hook"`

### Criterion: The owner applies an edit at a terminal
Serves: The owner has a way through, Never an agent-settable bypass
`openintend override <change> <file> --from <path>` SHALL require an interactive
terminal, SHALL show the diff and ask before writing, SHALL write only an approved
file of the named open change, SHALL refuse a `change.yaml` whose approvals or reviews
would change, SHALL store no permission, and SHALL leave the gates the edit closes
closed.

#### Scenario: No terminal
- GIVEN an approved change and a proposed intent file
- WHEN `override` runs without a terminal
- THEN it exits `2` and the intent file is unchanged
- CHECK: `npx vitest run tests/commands/override.test.ts -t "terminal"`

#### Scenario: Confirmed and declined
- GIVEN the same at a terminal
- WHEN the owner declines, then confirms
- THEN the file is unchanged, then equals the proposal, the diff was shown, and the intent gate is closed
- CHECK: `npx vitest run tests/commands/override.test.ts -t "confirm"`

#### Scenario: Not an approved file, or an approval smuggled in
- GIVEN a `loop.yaml` path, a path outside the change, and a `change.yaml` proposal with an added approval
- WHEN `override` runs at a terminal
- THEN each is refused and nothing is written
- CHECK: `npx vitest run tests/commands/override.test.ts -t "refuse"`

#### Scenario: An agent cannot run it
- GIVEN the tool-call hook
- WHEN an agent runs `openintend override demo intents/cap/intent.md --from x`
- THEN it is refused as an owner step
- CHECK: `npx vitest run tests/hooks/claude-code.test.ts -t "override"`

### Criterion: The rules are harness-neutral
Serves: Harnesses are named honestly
The rules SHALL take a shell command, or a path with the file it would leave, and
answer allow or a refusal, with no Claude Code input format in them.

#### Scenario: Called without a harness
- GIVEN `checkCommand` and `checkWrite`
- WHEN they are called with plain values
- THEN they refuse an approval and an edit of the ledger, and allow `openintend verify`
- CHECK: `npx vitest run tests/hooks/rules.test.ts`

#### Scenario: No harness code under src/
- GIVEN every file under `src/`
- WHEN each is searched for a harness's name or environment
- THEN none names one: the Claude Code adapter lives in `adapters/claude-code/`
- CHECK: `npx vitest run tests/loop/no-harness.test.ts`

### Criterion: The Claude Code adapter ships outside src/
Serves: The package checks the process itself, Harnesses are named honestly
The package SHALL ship the Claude Code adapter in `adapters/claude-code/`, outside
`src/`, holding everything that names Claude Code: the translation of its PreToolUse
and Stop input and exit codes, and the merge and reading of `.claude/settings.json`.
The CLI SHALL find it by name for `openintend hook claude-code <event>` and
`openintend hooks install` and `status`, and its settings files SHALL be among the
files the hooks protect.

#### Scenario: Packed and found
- GIVEN the package as `npm pack` would publish it
- WHEN its files and the CLI's adapters are listed
- THEN `adapters/claude-code/index.mjs` is in it, the CLI finds `claude-code` with the events `pre-tool-use` and `stop`, and `.claude/settings.json` and `.claude/settings.local.json` are protected
- CHECK: `npx vitest run tests/hooks/harness.test.ts`

### Criterion: The README documents the hooks
Serves: The README documents it, Harnesses are named honestly
The documentation page on hooks (`docs/hooks.md`) and the pages of the commands, all
linked from `README.md`, SHALL describe `guard`, `hook`, `hooks install`, `hooks status` and
`override`, what is installed where, the harnesses covered, and the limits.

#### Scenario: The sections exist
- GIVEN `docs/hooks.md` and the pages of `hooks`, `hook`, `guard` and `override`
- WHEN they are read
- THEN they name each command and `docs/hooks.md` has a "Limits of the hooks" section
- CHECK: `npx vitest run tests/readme.test.ts -t "hooks"`

### Criterion: The override's pull request carries the owner's edit
Serves: The override's pull request holds the edit
`openintend override <change> <file> --from <path>`, confirmed at a terminal with a
remote and `gh`, SHALL commit on its `owner-step` branch exactly the proposed text of
the file, for `change.yaml` as for a file under `intents/`, SHALL put the checkout
back only after the pull request is open, and SHALL publish nothing when the default
branch's file differs from the one the owner was shown.

#### Scenario: A fact of change.yaml
- GIVEN an approved change on the default branch, and a proposal that changes its `change.yaml` from `risk: standard` to `risk: high` with the approvals as they are
- WHEN the owner confirms the override
- THEN the pull request's commit changes that `change.yaml` and holds `risk: high` on the branch, and the checkout holds `risk: standard` again
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"`

#### Scenario: A change.yaml edit that changes no fact
- GIVEN the same change, and a proposal for its `change.yaml` that changes only a comment, with every fact and the approvals as they are
- WHEN the owner confirms the override
- THEN the pull request's commit changes that `change.yaml` and holds the proposed text exactly on the branch
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"`

#### Scenario: An intent file
- GIVEN the same change and a corrected intent file
- WHEN the owner confirms the override
- THEN the pull request's commit holds the corrected intent file and nothing else
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"`

#### Scenario: The default branch moved on
- GIVEN a proposal for `change.yaml`, and the default branch's `change.yaml` changed after the checkout was taken
- WHEN the owner confirms the override
- THEN no branch is pushed and no pull request is opened, the checkout holds the proposal, and the output names the file and prints the commands that publish it
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"`

### Criterion: An owner step never opens an empty pull request
Serves: No owner step opens an empty pull request
An owner step SHALL NOT commit, push or open a pull request when the commit it would
make has no changes on the default branch's tip; it SHALL leave the files it wrote in
the checkout and say that nothing was published and why.

#### Scenario: The record is already on the default branch
- GIVEN an owner step whose written file, laid onto the default branch's tip, equals the tip's file
- WHEN the step publishes
- THEN no branch is created or pushed, `gh pr create` is not called, the written file stays in the checkout, and the output says nothing was published
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`

## Assumptions

### Assumption: Deviation: the Claude Code hook logic is not under src/
The outcome "The package checks the process itself" says the package contains the
tool-call and Stop hook logic, run through the CLI. The canonical `loops` constraint
"No harness code in the product" says nothing under `src/` is specific to a harness,
and the owner decided to keep it unchanged. So the harness-neutral rules, the guard
and the generic hook files are under `src/`, and everything that names Claude Code is
in `adapters/claude-code/index.mjs`, shipped in the package and loaded by the CLI by
name. `openintend hook claude-code <event>` still runs through the CLI; what differs
from the outcome's wording is that this part of the logic is not in `src/` and is plain
JavaScript, not compiled TypeScript. This is a deviation for the fidelity report.

### Assumption: validate warns only once hooks are installed
The intent says `validate` reports missing or stale hooks as warnings, and its
constraint says the CLI otherwise behaves as before. Warning in every project that
never installed hooks would change the output of `validate` for every existing
project. So a project with no installed hook gets no hook warning; `hooks status`
reports it.

### Assumption: The override performs the edit
"No file an agent can set has the same effect" rules out a stored permission the hook
would read. The override command therefore writes the one file itself and keeps
nothing, so the permission cannot outlast the edit.

### Assumption: The guard's owner-step switch stays an environment variable
`GUARD_ALLOW_OWNER_STEP=1` is how the CI workflow passes the `owner-step` label to the
guard today. An agent setting it locally only changes its own local output; in CI only
the workflow sets it, and the workflow is itself protected.

### Assumption: The approvals of an overridden change.yaml are those of the default branch
An override refuses a proposal whose approvals or reviews differ from the checkout's,
and it is published only when the default branch's `change.yaml` equals the
checkout's. So the published file's records are the default branch's records, and
the override adds no merge of records, which would be the decision step's job.
