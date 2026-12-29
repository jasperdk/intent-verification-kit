# Development

```sh
npm ci          # install dependencies
npm run build   # compile TypeScript to dist/
npm test        # build, then run the suite (vitest); CI's
node bin/ivk.js validate   # this repository's own intents must validate
node bin/ivk.js verify --affected   # the checks your changes can affect must pass
node bin/ivk.js verify <change>     # on a change being built: its checks
node bin/ivk.js verify     # the checks of every canonical spec; CI's
```

## The affected run

The local done condition is `npm run build`, `node bin/ivk.js validate`,
`node bin/ivk.js verify --affected` and, on a change being built, `node bin/ivk.js verify <change>`.
Nothing in it is chosen by hand. The full suite and the full `verify` are CI's: CI runs every
check on every pull request and on `main`, and no workflow runs `--affected`. The pull request
lists what its local run left out: the affected run's `Not run` count, and why when it is not
zero.

The affected run ([`verify --affected`](commands/verify.md#run-only-what-a-change-can-affect---affected))
selects by the three rules under `verify.affected` in `ivk/config.yaml`: the product and the
test support files, with the test files whose reach stays inside them; a test file, which
affects its own checks; and the documentation, change records, CI, scripts, site and evals,
which affect only the checks no rule names. The 166 test files that read the repository
(`selectedTests` of `scripts/ci-scope.mjs`) are named by no rule, so they run in every affected
run, and a path no rule matches runs every check. `tests/verify-affected/rules.test.ts` fails
when a named test file reaches a path outside its rule's paths, by importing, reading or
running it (the built program reaches `src/`, `adapters/`, `bin/`, `schemas/` and
`package.json`), or reads the repository: take such a file out of the list, and it runs every
time. A new test file is in no list until it is added, so it too runs every time.

What an affected run selects on this repository, measured on 29 December 2026 against `HEAD`
with one new file of each kind and without running a check; the full run's time is CI's:

| Change | Checks selected | Left out | Test files selected | Full run in CI |
|---|---|---|---|---|
| documentation-only (a new file under `docs/`) | 1506 of 2314 | 808 | 236 of 358 | 12 min 36 s |
| test-only (a new test file) | 1507 of 2315 | 808 | 237 of 359 | 12 min 36 s |
| `src/` (a new file under `src/`) | 2314 of 2314 | 0 | 358 of 358 | 12 min 36 s |

The full run's time is the median of the test step and the verify step together over eight runs
of CI on `main` on 28 December 2026, from 9 min 9 s to 15 min 30 s:
[run 52410814763](https://github.com/jasperdk/intent-verification-kit/actions/runs/52410814763), [run 52403495023](https://github.com/jasperdk/intent-verification-kit/actions/runs/52403495023),
[run 52401993609](https://github.com/jasperdk/intent-verification-kit/actions/runs/52401993609), [run 52399056265](https://github.com/jasperdk/intent-verification-kit/actions/runs/52399056265),
[run 52398797949](https://github.com/jasperdk/intent-verification-kit/actions/runs/52398797949), [run 52392220979](https://github.com/jasperdk/intent-verification-kit/actions/runs/52392220979),
[run 52392126209](https://github.com/jasperdk/intent-verification-kit/actions/runs/52392126209), [run 52320164490](https://github.com/jasperdk/intent-verification-kit/actions/runs/52320164490).

The wall time of an affected run was not measured: it starts one `vitest` process per check, so
each case would take hours on the shared machine this was built on, and every case selects
`tests/commands/verify.test.ts`, whose project-wide `verify` does not finish there.
So no saving is shown for a `src/` change, where every check is selected; for the other two an
affected run leaves out about a third of the checks. The saving is stated by the selection, not by a timed
run: that was the orchestrator's call, not the owner's, and the owner may overrule it.

The tests under `tests/invariants/` generate their own cases with `fast-check` and
hold Intent Verification Kit to the rules listed in
[tests/invariants/INVARIANTS.md](../tests/invariants/INVARIANTS.md). Each run draws a new
seed and prints it; a failure gives the command that replays it, which sets
`INVARIANT_SEED`.
`node tests/invariants/support/budget.mjs` runs them once and exits `1` when the run
fails or takes longer than 120 seconds.

Every test run keeps its temporary folders in one folder, `ivk-test-run-<random>` in the
system's temporary folder, which the vitest global setup
[`tests/helpers/temp-root.ts`](../tests/helpers/temp-root.ts) makes and removes when the
run ends, also when a test fails or the run gets SIGINT or SIGTERM. It points `TMPDIR`,
`TMP` and `TEMP` at that folder, so a test that makes a folder with `mkdtemp(tmpdir())`,
and the CLI, git and the scripts a test starts, need not remove what they make. A test
that starts a process with an environment of its own passes `temporaryFolder()` from that
file along.

A run ended by SIGKILL or SIGHUP leaves its folder. That includes a vitest run that is
the check of an `ivk verify` (or `loop` or `archive`) when the check times out, overflows
its output, or is running when that command is interrupted: the check's process group is
sent SIGKILL. Each run's folder names its process in `.ivk-test-run.pid`. At its start,
every test run removes the folders earlier runs left: only folders directly in the
system's temporary folder named `ivk-test-run-`, not links, owned by the user, untouched
for six hours, and whose pid file is missing or names a process that is no longer running.
A folder whose pid file exists but cannot be read, or names no process, is kept: its run
may still be going. Nothing else is touched; the sweep
of ivk's own folders is the product's, not the suite's.

Product code makes its temporary folders with `makeTemporaryFolder` from
[`src/temp.ts`](../src/temp.ts) and removes them with `removeTemporaryFolder` (or
`withTemporaryFolder`), never with `mkdtemp` of its own. The folders of one process sit in
one root, `ivk-run-<random>`. Its folder stays while the process runs, also when it is
empty, so no other process can make a folder at its path, and it is removed when the
process exits. One watcher
process (`src/verify/cleanup.ts`) per root, started once for the life of the process,
removes it when the process is ended by a signal, SIGKILL included. No signal listener is added, so a signal ends the CLI as before,
also while it waits for a check. The watcher also touches the root every ten minutes, so
that the sweep of another run keeps it; `IVK_TEMP_TOUCH_MS` shortens that interval, for the
tests only. `scripts/archive-job.mjs` cannot use `src/temp.ts` (its jobs do not
build the checkout), so it starts a watcher of its own: the script again, detached, which
undoes what a run journalled and left open once the run has ended
([The archive job](ci.md#the-archive-job)). `IVK_ARCHIVE_JOB_STOP=<point>:<signal>` makes the
script end itself with that signal at a named point (`worktree`, `plan`, `verdict`,
`record`), for the tests only; the workflow never sets it. Every name chosen in the temporary folder begins with a prefix of
`TEMP_PREFIXES` in `src/temp.ts`; the one exception is the owner step's `ivk-before-` copy.
Before a process makes its first root, `sweepTemporaryFolder` removes ivk's own leftovers
older than a day ([Temporary folders](temp-folders.md)). The tests under
`tests/temp-folders/` and `tests/no-temp-leftovers.test.ts` run each command with `TMPDIR`
pointed at an empty folder and read it afterwards. The last also fails when a file under
`src/`, `adapters/`, `scripts/` or `evals/src/` starts to create in the temporary folder
without being covered, or chooses a name outside the list.

For Claude Code, the checked-in `.claude/settings.json` holds the hooks
`hooks install` writes (see [Hooks](hooks.md)), run through
`scripts/claude-hook.mjs`, a thin wrapper over `ivk hook claude-code`. The
wrapper exists for a worktree that has not been built yet: without `dist/` it refuses
every call the hook would check and names the build, so an agent learns about a broken
rule before a pull request exists even there. It also covers a `dist/` that is present
but stale: after a merge that changes `src/hooks/` or the adapter without a rebuild,
the adapter imports an export the old `dist/` lacks. The wrapper loads the hook's code
(`dist/commands/hook.js` and `adapters/<harness>/index.mjs`) before it asks the hook.
A merge can also leave conflict markers in the adapter, and a build cannot repair that.
When the hook cannot load its own code, or loads and fails while it decides, it lets
exactly the recovery commands through, as a `Bash` or `PowerShell` command apart from
leading and trailing spaces, and refuses every other shell command and every edit:

| To | Command |
|---|---|
| look | `git status`, `git diff` |
| go back | `git merge --abort`, `git checkout -- <path>...` |
| rebuild | `npm ci`, `npm run build`, `npm ci && npm run build` |

A path given to `git checkout --` is plain: letters, digits, `.`, `_`, `-` and `/`,
relative, no `..`, and neither inside nor containing `ivk/`, `.claude/`, `.github/`,
`.git/` or `hooks/pre-push`, compared without case. The message quotes the error and
names this route. A prefix such as `cd <dir> &&`, a chained command, a pipe, a redirect,
a substitution, a glob or an option the list does not name is refused. No option,
environment variable or file extends the list. Input it cannot read is still refused.
The `stop` hook in that state lets the agent stop and prints the same text. What the
list cannot repair stays a person's: a broken merge that is already committed, an edit
to the hook's code that must be corrected rather than restored, an abort that git
refuses. Edits, `git reset`, `git rebase --abort` and `git stash` stay refused.
`scripts/ci-guard.mjs <base-ref>` still runs the guard, through the built CLI. This
repository was set up with:

```sh
node bin/ivk.js hooks install --command 'node "$CLAUDE_PROJECT_DIR/scripts/claude-hook.mjs"' \
  --ci-command 'npm run build --silent && node bin/ivk.js'
```

## The build identity

`npm run build` runs `tsc`, then `scripts/build-identity.mjs`, which writes the clone's
record, `dist/build.json`: `{ "commit", "modified" }` of the tree, both `null` outside the
clone's own git checkout. `files` in `package.json` leaves it out of every package, so a plain
`npm pack` and a publish answer `ivk --version` with the plain version. `npm run pack -- <folder>`
runs `scripts/pack.mjs`: it compiles `src/` into a staged copy in the temporary folder, stamps
the copy's `package.json` (the version with build metadata and a `buildIdentity` key) and packs
the copy, so the clone, `dist/` included, is left as it was. `src/build-identity.ts` reads the
identity for `--version` from the kit's own files and runs no git; nothing else reads it. The
user-facing side is in [Install the CLI in a project](hooks.md#install-the-cli-in-a-project).

## Task issues

Each task of a change that has a task list can be tracked as a GitHub issue.
`node scripts/task-issues.mjs <change> [--repo <owner/name>] [--dry-run]` creates or
updates one issue per `## <n>. <title>` section of the change's `tasks.md`, using the
GitHub CLI (`gh`). Run it from the project root; `--repo` defaults to the current
repository and `--dry-run` prints what it would create or change and writes nothing.

- The title is `<change> <n>/<total>: <title>`; the body holds the task text, a link
  to the change folder and a link to `CLAUDE.md` for the workflow rules, which are not
  copied into issues.
- An issue belongs to a task when the first line of its body is the header
  `<!-- ivk-task: <change>/<n> -->`; the same text anywhere else, such as a
  quote in a bug report, does not count. An issue without a header belongs to a task
  when its title starts with `<change> <n>/`, which adopts issues written before the
  script. When two issues claim one task (both by header, both by title, or one of
  each, open or closed) the script names them and stops before writing anything. Issue
  numbers are looked up this way, never computed. Every page of the repository's
  issues, open and closed, is read before anything is created.
- Open issues whose title or body differ are updated, closed issues are left alone and
  missing ones are created, so a second run changes nothing. It never assigns an issue.
- Exit codes: `0` done, `1` a `gh` call failed or two issues claim one task, `2` wrong
  usage or a broken `tasks.md` or `issues.yaml`: a change that is not a folder directly
  under `ivk/changes/` (archived changes are refused), a change without a
  `tasks.md` (the message says the change has no task list), two tasks with one
  number, invalid YAML, an empty `issues.yaml`, or a value of the wrong type. A key
  that is present must hold a valid value: `tasks:` or `owns: null` is refused, not
  read as empty. These are checked before any `gh` call.

What `tasks.md` does not hold goes in `ivk/changes/<change>/issues.yaml`, which
is optional and not covered by any approval:

```yaml
labels: [enhancement]              # added when an issue is created
tasks:
  2:
    depends_on: [1]                # task numbers, shown as their issue numbers
    owns: [src/commands/validate.ts, README.md]
    note: Free text shown under the task.
```

Rules for people and agents working on Intent Verification Kit itself are in
[CLAUDE.md](../CLAUDE.md).

## Releasing

`npm publish` runs `scripts/prepublish.mjs` first (`prepublishOnly` in `package.json`), so a
publish from an unbuilt or changed clone cannot ship an empty or stale `dist/`. It stops the
publish with exit `1` when the clone has uncommitted changes, builds `dist/` from scratch,
packs the package and checks that the packed files hold the CLI, the types, the adapters,
the schemas, the README and the licence and nothing from `src/` or `tests/`, then runs the
packed `ivk --version`, `init`, `new` and `validate` in a new project outside the
repository. Run it by hand with `node scripts/prepublish.mjs`. It runs for `npm publish` in
the clone's folder, not for `npm publish <file>.tgz`, which publishes a packed file as it
is. What a release brings is in [Release notes](release-notes.md).

## The landing page

The page at intentverification.dev is in `site/`, as static files that are no part of the
npm package. It shows commands, the output of the
[handover example](../examples/handover/README.md) and claims that this documentation
backs, and `tests/site/` compares each with the tool and the documentation as they are.
When one of those tests fails after a change to the tool or a page under `docs/`, the
landing page says something that is no longer so: [site/README.md](../site/README.md)
says how to record the outputs again and generate the page.

## Evals

`evals/` holds an experiment that asks whether an agent does better work with
Intent Verification Kit than with only a test suite, or with neither, on small tasks scored by
held-out tests, and what that costs. It also holds the narrow evals, the calibration
against a person's ratings and the guard table, and the comparison of the `ivk`
arm with and without the red rule (a new scenario's check seen failing before the
product code is written), and with the same review of its spec done by the agent itself
and by a second agent with a fresh context (whether that leads to advice here is decided
after the owner's runs), and with and without the [spec skill](commands/skills.md). Running the agent needs the owner's
own model access and a spending limit, so no model run is part of `npm test` or CI;
`npm run eval -- check-tasks` and the guard suite need no model. How to run it, the
hypotheses written down beforehand and the limits are in
[evals/README.md](../evals/README.md). Which failures the CLI, the hook and the CI guard
catch, and which they miss, is in [evals/GUARDS.md](../evals/GUARDS.md).
