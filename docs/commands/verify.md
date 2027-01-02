# `ivk verify [change] [--json] [--results <path>]`, `ivk verify <change> --list [--json]`, `ivk verify <change> --red [--json]`, `ivk verify <change> --replay [--json]`, `ivk verify --replay --since <ref> [--json]`, `ivk verify --affected [--since <ref>] [--results <path>] [--json]`

| What do you want to check? | Command | Where to read the result |
|---|---|---|
| The change you are building | `ivk verify shift-handover` | The change’s `fidelity.md` and `verify.yaml` |
| The published specs across the project | `ivk verify` | A summary in the terminal, grouped by capability |
| The published specs using existing CI reports | `ivk verify --results ./test-results` | The same summary, including how many checks the reports answered |
| Which checks a change would run, without running them | `ivk verify shift-handover --list` | The terminal; nothing is written |
| That the new checks fail before the code exists | `ivk verify shift-handover --red` | The terminal and `verify.yaml`; no `fidelity.md` |
| That the finished checks still fail on the code as it was at red | `ivk verify shift-handover --replay` | The terminal and `verify.yaml`; the next `fidelity.md` |
| The same in CI, for every red run a pull request adds | `ivk verify --replay --since origin/main` | The terminal; nothing is written |
| Locally, only the published checks your changes can affect | `ivk verify --affected` | The terminal; nothing is written, and it is never a full run |

A change whose folder `ivk/changes/<id>` is a link exits `2` (`the change folder ivk/changes/<id> is a link`): a change folder is a plain folder ([file formats](../file-formats.md#project-layout)). `ivk verify` without a change leaves such a folder out of the open changes it reads.

## Verify an open change

The CLI checks the files before it runs any commands.

1. A capability with an intent but no spec is refused (`<capability> has an intent but
   no spec: write ivk/changes/<id>/specs/<capability>/spec.md`), exit `1`.
   So is an outcome or a constraint that the change adds or modifies and that the
   change's own spec does not cover, one line per item: `<capability>: outcome
   "<name>" is changed by <id> but no criterion of the change's own spec serves it`
   or `<capability>: constraint "<name>" is changed by <id> but the change's own spec
   has no criterion that serves it and no constraint check for it`, each followed by where the spec belongs. No
   command is run and nothing is written. See [Change coverage](../intents-and-specs.md#change-coverage).
3. The change's intents and specs are validated as `validate` does. An error exits `1`
   with the issues listed; **no command is run** and nothing is written. So does the warning
   `delta-item-moved` ([validate](validate.md)): the delta names an item an archive moved, so it
   no longer applies to the canonical text (`<change>: its delta names an item an archive moved,
   so it no longer applies to the canonical text; no check was run`), and the next step is the
   owner's: the change's `intents/` corrected to fit, then `ivk approve <change>`. `--red` and
   `--replay` refuse it the same way.
4. Every distinct `CHECK` command of the merged spec of every capability the change
   touches runs once, one at a time, from the project root, through the shell. For a
   change that uses deltas that is the whole merged spec, so a regression in a
   criterion the change did not touch is caught. The checks of the
   [decisions](../decisions.md) the change adds and of the current decisions where it
   applies run with them, and `fidelity.md` gets a `## Decisions` section with a row for
   each; a decision `validate` reports refuses the run before anything runs. Each command has a time limit,
   `verify.timeout_seconds` in `config.yaml` (default 600); a value that is not a
   positive number is exit `2`, before anything runs.

After the run, `verify <change>` writes the gates the
[risk policy](../workflow.md#person-steps-and-a-lights-off-project) opened instead of a person
under `policy:` in the change's `change.yaml` (`{ step, key, value, commit }` each), replacing
the list, and takes the key out when there are none. It writes nothing there when no gate was
opened that way, and never touches `approvals:` or `reviews:`.

A check **passes** when its command exits `0`. It is `failed` on any other exit and
`timed out` when it is stopped at the time limit or prints more than 16 MiB. A check
that Intent Verification Kit reads as a **test selection** (`npx vitest run [filter…] [-t
<pattern>]`, the shape `--results` reads below, or a selection of a runner declared
under [Other test runners](#other-test-runners)) is run with a report added: for
Vitest its json reporter (`--reporter=default --reporter=json
"--outputFile.json=<file>"`), for a declared runner the words of its `report`, the
file in a temporary folder outside the project. The number of tests that ran (passed
or failed; skipped, pending and todo did not run) is recorded; which runner a check
belonged to is not. A selection that exits
`0` having run no test is **`no tests`**, which does not pass: a `-t` pattern that
matches nothing, or a renamed test, no longer counts as a green check. A selection
whose report cannot be read is judged by its exit code alone and its count is not
known; every other command, including one that mentions a runner in another shape, is
run as written and judged by its exit code, as before. A check
that is stopped is stopped together with every process it started (the process tree
on Windows, the process group elsewhere), so a hung test runner or server is not left
running.

The checks of every [rule](../rules.md) in scope for the change run beside its own,
each distinct command once, and a failing rule fails the run. `fidelity.md` then has a
section `## Inherited rules`, a row per rule with its rule set, its checks and its status;
an unchecked rule there reads `unchecked: not asked: judged when the rule was approved`
and asks for no acceptance. The run records `rules:`, each rule set in scope with a hash
of its text.

It then writes `fidelity.md` and appends the run to `verify.yaml`; see
[The fidelity report and `verify.yaml`](../file-formats.md#the-fidelity-report-and-verifyyaml). It exits
`0` only when validation has no error, at least one check ran and every check passed:

```
$ ivk verify shift-handover
shift-handover: run 1, 2 of 2 checks passed; wrote ivk/changes/shift-handover/fidelity.md
```

For a change with `red: required` it also exits `1` while a new item is not
[seen red](../intents-and-specs.md#red-before-green), after recording the run and writing `fidelity.md`: stderr
names each such item (`<capability> > <item>: new, no red on record`, or `…: new, its
red is stale: …`) and `ivk verify <change> --red`. The run itself is recorded as
what its checks did.

A change with `red: required` that names an archived change in `corrects` also needs
[a reproduction](../intents-and-specs.md#a-correction-reproduces-the-fault-first): without one it exits
`1`, after recording the run, with `<id>: corrects <ids> but has no check that failed before the
correction: …` on stderr. When the correction only removes, stdout says `<id>: the correction only
removes: no reproduction was asked`.

Otherwise it exits `1` and prints each failed command with the end of its output
(``` `<command>`: no tests ``` for a selection that ran no test, followed by `ran no
test: the selection exited 0 without running one`), or `no check ran`. `--json` prints
`{ "change", "ok", "run", "rows", "failures", "issues", "removed", "dropped",
"fewer_tests" }`: `run` is the run as recorded, with its `results`; `removed` is a list
of `{ "capability", "kind", "item", "checks", "scenarios"? }`, `dropped` of `{
"command", "run", "status" }` and `fewer_tests` of `{ "command", "run", "before",
"after" }`, as in [the fidelity report](../file-formats.md#the-fidelity-report-and-verifyyaml).
`missing_red` lists the new items not seen red of a bound change, each `{ "capability",
"kind", "criterion", "name", "red" }` with `red` `no red`, `error` or `stale`; it is empty
otherwise. `reproduction` is `not asked` (the change corrects nothing or is not bound), `seen`
(a new item is seen red), `pending` (a new item waits for its red), `only removes` or
`missing`; it is absent when no check was run.
With an `on:` map in `config.yaml`, `"events"` lists the
[event commands](../file-formats.md#event-commands) that ran, each `{ "event", "command",
"exitCode", "timedOut" }` (`[]` when none ran); without one the key is absent. A run
that passes fires `verified`; a command of it that fails is a warning on stderr and
never changes the exit code.

## Record a red run: `--red`

`ivk verify <change> --red` is the step before the code (see
[Red before green](../intents-and-specs.md#red-before-green)). It refuses and validates exactly as `verify`
does, then runs each distinct command of the change's `new` and `baseline` items once:
regressions and items whose only check is `none` are not run. Each check of a new item
is expected to end `failed`; each check of a baseline to end `passed`. It appends the
run to `verify.yaml` with `kind: red` and one entry per item, and writes no
`fidelity.md`. In a git repository the run also names the commit checked out when it
started (`commit`) and whether nothing in the repository was changed or untracked then
(`clean`; the change's own `verify.yaml`, when it is the one changed file, does not
count). Commit the spec and the tests before the red run: a red run on a tree that is not clean
[cannot be replayed](#replay-a-red-run---replay).

The checks of each [decision](../decisions.md) the change adds run too. They usually pass,
because a decision guards what is built later: such an entry has `class: decision` and, when
its checks passed, `red: false` with `reason: guards what is built later`. It never counts
against the run and never stops the change; a replay does not run it.

```
$ ivk verify shift-handover --red
shift-handover: run 1 is a red run; 2 of 2 items did what their class says
```

It exits `0` when every item did what its class says and `1` otherwise, with one line
per item and command that did not:

```
shift-handover > One task open, one done: new, but `<command>` passed before the code: the behaviour exists already (declare a baseline with a reason) or the check tests nothing
shift-handover > Read only: baseline, but `<command>` failed: it is not a baseline
```

A new check that timed out says `timed out: a check that timed out is not red`, and a
selection that ran no test `ran no test: the check tests nothing`.

**What counts as red.** A failed check of a new item counts as red only when it failed
for a reason that could be the missing behaviour:

- A command that is not a test selection is judged by its exit code alone: red on any
  exit code other than `0`, `126` and `127`. Exit `126` or `127`, or a command that
  could not start or was ended by a signal, is an error: `is not red: not found or not
  executable (exit 127)`, followed by the last lines of its output. Without an exit code
  the brackets say `it did not start` or `it was ended by <signal>`.
- A test selection is red only when the test report `verify` adds lists at least one
  failed test and no file that failed to load. A file failed to load when none of its
  tests ran and the report marks it failed or gives a message (a syntax error, a missing
  import); in a JUnit report, a suite with an `<error>` or `<failure>` of its own and
  no test of its file that ran, or pytest's `collection failure` testcase. Otherwise it
  is an error: `is not red: a test file did not load: <file>:
  <first line of its message>` with the last lines of the output, `is not red: its test
  report could not be read`, or `is not red: tests ran but none failed` (an unhandled
  error or a coverage threshold failed the run); a failed selection that ran no test
  `ran no test`.

An error does not count as red, and nothing counts as red by default. Each check of a
new item that is not red gets `not_red:` in the run's `results` in `verify.yaml`, and
the fidelity report's `Red` column says `error` for an item whose checks failed only
as errors. A red check is still only a failed test: what made it fail is not read, so it
shows the check can fail, not that it tests the behaviour. Passing runs are not judged
this way: `verify`, `verify --results` and `archive` give each check the status they
gave before.

A change with no new
or baseline item that has a check is refused (exit `1`) and nothing is recorded.
`--red` with `--list`, with `--results`, or without a change exits `2`. `--json` prints
`{ "change", "ok", "run", "red": { "run", "items" }, "findings", "issues" }`. It works
the same way on a change without `red: required`; nothing there requires it.

## Replay a red run: `--replay`

A red run is a record the agent writes, bound to the spec's text and commands and not to
the files a command runs. `ivk verify <change> --replay` does not trust it: it
runs the checks as they are **now** against the code as it was **then**. For each item
with a red it

1. makes a temporary checkout of the commit the item's red run names, outside the
   repository;
2. puts the present **test side** in it: every file `verify.test_paths` matches, tracked
   or not but not ignored, in place of the ones the commit has. Every other file is
   product code and stays as the commit has it;
3. runs `verify.replay_setup` there, when the project sets it;
4. runs the item's present checks there. Every check of a new item has to be red, by the
   [rule a red run uses](#record-a-red-run---red), and every check of a baseline has to pass.

```
$ ivk verify shift-handover --replay
shift-handover: run 3 is a replay; 2 of 2 items did on the code at red what their class says
```

It exits `0` when every item replayed did, and `1` otherwise, naming each item and check:

```
shift-handover > One task open, one done: new, but `<command>` passed on the code at red (1d959eb): it no longer tests the change
shift-handover > Read only: baseline, but `<command>` failed on the code at red (1d959eb): it is not a baseline
shift-handover > Two open: cannot replay: red run 1 was made on a tree that was not clean
```

- **Which items.** A new item is replayed at the commit of the red run that saw it red, the
  latest when there are several; a baseline at the latest red run that held it with its
  present text. An item never seen red is not replayed: it already fails `verify` on a
  change with `red: required`. A change with nothing to replay is refused (exit `1`).
- **`cannot replay`** fails the replay. The reason is a red run made on a tree that was
  not clean, one that names no commit (recorded before red runs did), a commit the
  repository does not have, or a temporary checkout or setup command that failed.
- **`not replayed`** does not fail it. When a file a check runs is both test and product
  code (a doctest, a test beside its module), no replay can judge the item: write
  `- REPLAY: none (<reason>)` beside its `CHECK` lines. The reason is in `fidelity.md`,
  for the owner to read. Adding the line does not make the red stale.

The replay is appended to `verify.yaml` with `kind: replay`, and the `Red` column of the
next `fidelity.md` says what it found; see
[the file format](../file-formats.md#the-fidelity-report-and-verifyyaml). It is never the passing run
`accept`, `gate` or `archive` look for. `archive` asks for a replay only when the project
sets `verify.replay_required: true`. Then the `archive` gate stays closed until the last
replay passed on the present intent, spec, test side and replay settings, and covered
the latest red of every item but those marked `REPLAY: none`. Product code may change
after it: a replay takes that from the red commit.

**Setting it up.** In `ivk/config.yaml`:

```yaml
verify:
  test_paths: ["tests/**"]
  replay_setup: 'ln -s "$IVK_CHECKOUT/node_modules" node_modules'
```

`test_paths` is required: without it, or outside a git repository, `--replay` exits `2`.
The [patterns](../workflow.md#zones-the-autonomy-boundary) are those of `force_high`, relative to the project root.
Name everything the tests read that is not product code: fixtures and helpers too. The
temporary checkout holds no ignored file, so link installed dependencies or build there
with `replay_setup`; `IVK_CHECKOUT` is the path of the checkout the replay was
started in, and the command has the time limit of a check.

**Keeping a red replayable.** The red commit has to stay in the history: after a red run,
merge the default branch, do not rebase. A squash merge drops the red commit too: when a
change is split over several pull requests and one with a red run was squash-merged, a
later one that adds another red run for the change can fail `--since` with `cannot
replay`. For such a change, use a merge commit. A test file has to load on the code at red: a
static import of a module the change adds makes every test of the file an error there,
not red, as it would in the red run. Put such tests in a file of their own.

**In CI.** `ivk verify --replay --since <ref>` replays every change, open or
archived, whose `verify.yaml` has a red run that the last commit shared with `<ref>` does not have
with every field the same. It records nothing, exits `1` when the replay of any change
fails, and `0` otherwise, also when there is nothing to replay. A new red run that names
no commit fails, so a red run written by hand cannot leave the commit out; one already on `<ref>`
is let through. A change bound to red that the branch archived has to have its red on
record. A ref that cannot be read is exit `2`. [CI](../ci.md#replay-in-your-own-ci) has a job to copy.

**What a replay leaves behind.** Nothing in the checkout it is started in but the run in
`verify.yaml`: no file, index, branch, stash or worktree changes. The temporary checkout
is removed when it ends, also when a check fails or times out, or the replay is
interrupted or killed.

**What it does not show.** A replay runs the repository's commands with your permissions,
as `verify` does. It shows that today's tests fail on the code at red, not that they test the
intent well, nor who ran the red run. A dependency that changed since red is
replayed with the present dependencies. The temporary checkout is not a git
repository and holds no submodules: a check that needs either has to be marked.

`--replay` with `--red`, `--list` or `--results`, with neither a change nor `--since`, or
with both, exits `2`. `--json` prints `{ "change", "ok", "run", "replay": { "run",
"items" }, "findings", "issues" }`, and with `--since` `{ "since", "ok", "changes": [{
"change", "ok", "items", "findings" }] }`.

## List a change's checks

`ivk verify <change> --list` prints the check list of a change: every distinct
check command of the merged spec of each capability it touches, in the order `verify`
runs them, each with the scenarios (and their criterion) and constraint checks it
serves. It runs nothing, writes no file, records no run and leaves the loop untouched;
it reads only the specs, so a broken `verify.yaml` does not stop it. It exits `0`.

```
$ ivk verify shift-handover --list
shift-handover: 2 checks, listed and not run
`npx vitest run tests/handover.test.ts -t "one done, one open"`
  shift-handover: scenario One task done, one open (criterion The note lists outstanding tasks)
`npx vitest run tests/handover.test.ts -t "does not write"`
  shift-handover: constraint Read only
```

A spec without a command prints `<id>: no checks`. `--json` prints `{ "change",
"checks": [{ "command", "items": [{ "capability", "kind", "item", "criterion"? }] }]
}`, `kind` being `scenario` or `constraint`. `--list` without a change, or with `--results`, exits
`2`.

## Read a project-wide result

With no change ID, `verify` looks for drift from the canonical specs in
`ivk/intents/`. It runs each distinct command once with the same time
limit as a change check. Each [rule set](../rules.md) is listed after the
capabilities, by its name (`rules`, `rules/<context>`), and its checks join the
distinct commands. It prints the results without writing files. CI runs
this check on pull requests and on `main`.

| Capability status | How to read it |
|---|---|
| `passed` | Every check in the published spec passed. |
| `failed` | At least one check failed and no approved open change covers the capability. Read the command and its output on stderr. |
| `pending <change>[, <change>]` | A check failed, and an open change with an approved intent touches this capability. Its code and its updated spec can reach the default branch at different times. The CLI names the change and allows the project check to succeed. |
| `skipped (old format)`, `skipped (no spec)` or `skipped (no check)` | The capability still uses the old intent format, has no published spec, or has no check command. |

Each current [decision](../decisions.md) gets a line too, `decision <name> (<scope>):` with
`passed`, `failed`, `pending <change>` (an open change with an approved intent supersedes or
removes it) or `skipped (no check can show it)`. A failed decision exits `1`.

The summary prints `<passed> of <checks> checks passed`. Read it alongside
the exit code. A successful project run can include pending capabilities.

It exits `1` only when a capability is `failed`. When nothing ran (a new project, or
only skipped capabilities) it prints `Nothing to verify.` and exits `0`: the rule that
at least one check must run applies to a change, not to the project. `--json` prints
`{ "ok", "checks", "capabilities", "failures" }`, with `"decisions"` (each `{ "decision",
"scope", "state" }`) when the project has a current decision.

## Run only what a change can affect: `--affected`

`ivk verify --affected` is the project-wide run limited to the checks the changed files can
affect. It is for a contributor's machine when the full run does not finish there; the archive
job never runs it. It writes nothing (no `verify.yaml`, `fidelity.md`, `loop.yaml`, ledger line or other
file), fires no event, and no `archive`, `loop`, `status`, `gate` or guard decision sees it.

**The changed files** are those that differ between the merge base of `--since <ref>` and
`HEAD`, and the working tree: committed, staged, unstaged and untracked files (not ignored),
deletions included, a rename as both its paths. Without `--since` the ref is the default branch
on `origin` (`origin/HEAD`; `git remote set-head origin --auto` sets it).

**The rules** are declared under [`verify.affected`](../file-formats.md#config-keys) in
`config.yaml`:

```yaml
verify:
  affected:
    - paths: ["src/**", "tests/helpers/**"]
      tests: ["tests/unit/**"]
    - paths: ["docs/**", "*.md"]
      tests: []
```

A rule says that a change to its `paths` can affect only the checks it names. It names a test
selection with file filters when every filter matches one of its `tests` patterns; a plain
command and a selection without a filter are never named. A rule with `tests: []` names nothing:
a change to its paths runs only the checks no rule names. The patterns are those of `force_high`.

**What runs**, when something changed:

- every check no rule names;
- the checks of every rule whose `paths` match a changed file;
- a test selection whose own test file changed (the file's path contains a filter of it);
- every Vitest test file under [`verify.test_paths`](../file-formats.md#config-keys) (a name
  with `.test.` or `.spec.` before a JavaScript or TypeScript extension) that no canonical check
  names, run as `npx vitest run <file>`.

**Every check runs**, and the output says why, when the changed files cannot be read (no git, an
unknown ref, no merge base, no default branch), when a rule cannot be read (which `validate`
reports as `config-invalid-value`), when the project declares no rule, when a changed file
matches no rule's `paths`, and when `ivk/config.yaml`, `package.json` or a lockfile changed.
When nothing changed, nothing runs and the output says so.

```
$ ivk verify --affected
Affected run, not a full run: compared with origin/main (merge base 3c6ccf8f); 1 changed file
Changed: docs/guide.md
Ran 2 checks:
  cap: `plain-check` (no rule names it)
  tests no check names: `npx vitest run tests/lone.test.ts` (no check names this test file)
Not run, 1 check:
  cap: `npx vitest run tests/unit/a.test.ts -t "one"`
cap: passed
2 of 2 selected checks passed; 1 not run
```

The first line always says it is an affected run with the base it compared against. Each check
that ran says which changed path selected it (`selected by <path>`, `its test file <path>
changed`, `no rule names it`, or `every check runs`), and the checks left out are listed by
capability with their count. A capability none of whose checks ran is `not run`; the others are
`passed`, `failed` or `pending <change>` from the checks that ran, as in the full run. The summary is
`<passed> of <selected> selected checks passed; <n> not run`, never the full run's. It exits `1`
when a selected check failed and `0` otherwise. With a declared [test runner](#other-test-runners)
one more line says that its test files no check names are not found: only the names of Vitest test
files are known (a limit). `--json` prints `{ "affected": true, "ok", "base", "merge_base",
"changed", "every"?, "checks", "passed", "selected": [{ "capabilities", "command", "by" }],
"not_run": [{ "capabilities", "command" }], "not_found"?, "capabilities", "decisions"?, "failures",
"results"? }`.

With `--results <path>` the selected checks are answered from the test reports, as in the full
run ([`--results`](#reuse-test-reports-in-ci)), and the summary adds
`, <n> answered from the test results, <m> run`; the checks left out are still named as not
run, and the run still writes nothing. `--affected` with a change, `--red`, `--replay` or `--list`
exits `2`.

**When CI's full run fails.** In a pull request's run in GitHub Actions (`GITHUB_BASE_REF` set), when
the changed files against `origin/<base>` can be read, a project-wide run with a failed check adds one line per failed command before the summary:
`` `<command>`: an affected run from origin/<base> would have left it out ``, or `` …would have
run it (<why>) ``. `--json` adds `"affected_from_base": { "base", "left_out", "would_run" }`. So a
rule that leaves out a check CI then fails is seen in the run that fails it.

**In this repository**, a contributor's local done condition is `npm run build`,
`node bin/ivk.js validate`, `node bin/ivk.js verify --affected` and, on a change being built,
`node bin/ivk.js verify <change>`. The full suite and the full verify are CI's, and the pull
request lists what its local run left out. `tests/verify-affected/rules.test.ts` fails when a test
file a rule names reaches a path outside that rule's paths, or reads the repository.

## Reuse test reports in CI

Pass `--results <path>` to answer test selections from the suite's saved
results: a report file, or a folder containing reports. Two formats are read:

- the **JSON report** Vitest's and Jest's `json` reporter write: every `*.json` file
  directly inside the folder, and a single file given by any other name;
- **JUnit XML**, which most test runners in most languages can write: every `*.xml`
  file directly inside the folder, and a single `*.xml` file. It is read only when a
  [declared runner](#other-test-runners) has `report_format: junit`, so a project
  without one reads exactly what it read before. A test is a `<testcase>` with a
  `name`; it failed when it has a `<failure>` or `<error>`, was skipped when it has a
  `<skipped>`, and passed otherwise. Its file is the `file` attribute of the testcase,
  else of the nearest `<testsuite>` that has one; the `classname` is never read as a
  path and is not part of the name a pattern is matched against. A `<testsuite>` with
  an `<error>` or `<failure>` of its own is a file that failed to load. The reader is
  part of Intent Verification Kit: a prolog, comments, CDATA, the five predefined entities and
  character references are read; a DOCTYPE or broken XML makes the file not a report.

Other files in the folder are passed over. A missing path, a report folder with no
report, an invalid report or a change ID alongside `--results` gives exit `2`.

The CLI handles each distinct command as follows.

- a **test selection**, `npx vitest run` followed only by file filters and at most one
  `-t`/`--testNamePattern` pattern, in plain words, `'…'` or `"…"`, is answered from the
  reports. It selects the tests Vitest would: files whose path, relative to the project
  root, contains a filter (case-insensitively), and tests whose name (describe titles
  and title joined by ` > `) matches the pattern. It passes when a selected test passed
  and none failed. It fails when a selected test failed or a selected file failed to
  load, and when no selected test passed: `selects no test of the suite` (a renamed test
  or a removed file, which `vitest run` with `-t` would pass with exit `0`);
- a selection of a [declared runner](#other-test-runners), its `prefix` followed only
  by file filters and at most one of its `name_option`s with a pattern, is answered
  the same way, from the reports of the runner's `report_format` only (a Vitest
  selection from the JSON reports, a JUnit runner's from the XML reports). A selection
  with a file filter fails with `the test reports give no file for their tests` when
  a test in those reports has no file;
- any other command that mentions `vitest` or a declared runner's `name` (another
  option, a `:line` filter, a pipe, a variable, a glob, an invalid pattern) **cannot be
  placed**: it is not run, it fails with `cannot be placed: <reason>; it was not run`,
  and its capability is `failed` even when an open change touches it;
- every other command is run as without the option.

The reports are read after the other checks ran, so a check may write one. The run
also fails, with one line each on stderr, when a test is `in more than one test
report` (it ran twice) and when any test in the reports failed or a file failed to
load, as the test run itself would. A failing selection of a pending capability is
`pending`, as above. The summary line becomes `<passed> of <checks> checks passed,
<a> answered from the test results, <r> run`, and `--json` adds `"results": {
"reports", "tests", "answered", "run", "unplaceable", "duplicates", "failedTests" }`.
This repository's CI uses it; see [CI](../ci.md).

## Other test runners

Vitest is built in. Another test runner is declared in `config.yaml`, under
`verify.test_runners`; its checks then become test selections too: `verify
--results` answers them from the reports, and `verify <change>` and `archive` run them
with a report added and fail one that ran no test as `no tests`. Declared runners are
tried after Vitest, in order; the first whose `prefix` starts a command places it.

| Field | Required | Meaning |
|---|---|---|
| `name` | yes | One word. A command that has it as a word and does not start with `prefix` cannot be placed, as a command that mentions `vitest` and does not start with `npx vitest run`. |
| `prefix` | yes | The words a selection starts with, as `sh` splits them; no variable, glob or other character `sh` would expand. |
| `name_option` | no | The options that give a test-name pattern, written `-k x`, or `--grep=x` for a long option. `[]` (the default) reads no pattern: a check with one cannot be placed. |
| `name_match` | no | `regex` (the default): the pattern is a JavaScript regular expression tested against the test's name, as Vitest's `-t`. `substring`: the name contains the pattern, case-insensitively; a pattern with a space, a parenthesis, or the word `and`, `or` or `not` cannot be placed. |
| `report` | yes | Words added to a selection to make the runner write a report, with `{file}` where the report's path goes. |
| `report_format` | yes | `junit` or `json`: the format `report` writes. |

A selection of a declared runner is its `prefix` followed only by file filters and at
most one name option with its pattern; a filter is matched as a part of the test's
file path, case-insensitively, as Vitest's. Any other option, a `:line` filter, and,
for a declared runner, a filter with `::` (a pytest node id) cannot be placed. Name a
`name_option` only when the runner matches the pattern against the test's name alone,
as Vitest's `-t` does: pytest's `-k` also matches module, class and marker names, so
`verify --results` would select fewer tests than `verify <change>` runs. File filters
need reports that give each test's file.

A setting Intent Verification Kit cannot use is a broken project file (exit `2`) for `verify`,
`verify --results`, `verify <change>` and `archive`, before any check runs:
`test_runners` that is not a list, an entry that is not a map or has an unknown key, a
missing required field, an unknown `name_match` or `report_format`, a `report` without
`{file}`, a `prefix` `sh` would expand, `npx vitest run` as a prefix, and two entries
(or an entry and the built-in `vitest`) with the same `name` or `prefix`. A project-wide
`validate` reports the same message as the error `config-invalid-value`.

**Example: pytest.** pytest writes JUnit XML with `--junitxml` and needs no plugin.
Since pytest 6 its default `xunit2` family leaves the `file` attribute off each
testcase, so both the setting and the CI step ask for `xunit1`:

```yaml
verify:
  test_runners:
    - name: pytest
      prefix: python -m pytest
      report: [-o, junit_family=xunit1, "--junitxml={file}"]
      report_format: junit
```

A spec's checks are then `python -m pytest tests/test_auth.py` or `python -m pytest
tests/`. In CI, run the suite once, writing its report, then answer the checks from it:

```yaml
- run: python -m pytest -o junit_family=xunit1 --junitxml=test-results/pytest.xml
- if: ${{ !cancelled() }}
  run: npx ivk verify --results test-results
```

<!-- not-on-npm -->
`ivk` is not on npm yet, so `npx ivk` works in CI only when the project
[installs it from a packed file](../hooks.md#install-the-cli-in-a-project).

`verify --results` answers `python -m pytest tests/test_auth.py` from the tests whose
file is `tests/test_auth.py`; a test that failed anywhere in the report still fails
the run.

`verify` runs commands taken from the spec with your permissions: treat a spec like a
script.
