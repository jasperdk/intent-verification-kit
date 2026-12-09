# `openintend verify [change] [--json] [--results <path>]`, `openintend verify <change> --list [--json]`, `openintend verify <change> --red [--json]`

| What do you want to check? | Command | Where to read the result |
|---|---|---|
| The change you are building | `openintend verify shift-handover` | The change’s `fidelity.md` and `verify.yaml` |
| The published specs across the project | `openintend verify` | A summary in the terminal, grouped by capability |
| The published specs using existing CI reports | `openintend verify --results ./test-results` | The same summary, including how many checks the reports answered |
| Which checks a change would run, without running them | `openintend verify shift-handover --list` | The terminal; nothing is written |
| That the new checks fail before the code exists | `openintend verify shift-handover --red` | The terminal and `verify.yaml`; no `fidelity.md` |

## Verify an open change

The CLI checks the files before it runs any commands.

1. A change without `flow: 2` is refused (`"<id>" is not an intent-first change: use
   "openintend fidelity <id>"`), exit `1`.
2. A capability with an intent but no spec is refused (`<capability> has an intent but
   no spec: write openintend/changes/<id>/specs/<capability>/spec.md`), exit `1`.
   So is an outcome or a constraint that the change adds or modifies and that the
   change's own spec does not cover, one line per item: `<capability>: outcome
   "<name>" is changed by <id> but no criterion of the change's own spec serves it`
   or `<capability>: constraint "<name>" is changed by <id> but the change's own spec
   has no criterion that serves it and no constraint check for it`, each followed by where the spec belongs. No
   command is run and nothing is written. See [Change coverage](../intents-and-specs.md#change-coverage).
3. The change's intents and specs are validated as `validate` does. An error exits `1`
   with the issues listed; **no command is run** and nothing is written.
4. Every distinct `CHECK` command of the merged spec of every capability the change
   touches runs once, one at a time, from the project root, through the shell. For a
   change that uses deltas that is the whole merged spec, so a regression in a
   criterion the change did not touch is caught. Each command has a time limit,
   `verify.timeout_seconds` in `config.yaml` (default 600); a value that is not a
   positive number is exit `2`, before anything runs.

A check **passes** when its command exits `0`. It is `failed` on any other exit and
`timed out` when it is stopped at the time limit or prints more than 16 MiB. A check
that OpenIntend reads as a **test selection** (`npx vitest run [filter…] [-t
<pattern>]`, the shape `--results` reads below) is run with Vitest's json reporter
added (`--reporter=default --reporter=json "--outputFile.json=<file>"`, the file in a
temporary folder outside the project), and the number of tests that ran (passed or
failed; skipped, pending and todo did not run) is recorded. A selection that exits
`0` having run no test is **`no tests`**, which does not pass: a `-t` pattern that
matches nothing, or a renamed test, no longer counts as a green check. A selection
whose report cannot be read is judged by its exit code alone and its count is not
known; every other command, including one that mentions vitest in another shape, is
run as written and judged by its exit code, as before. A check
that is stopped is stopped together with every process it started (the process tree
on Windows, the process group elsewhere), so a hung test runner or server is not left
running.

It then writes `fidelity.md` and appends the run to `verify.yaml`; see
[The fidelity report and `verify.yaml`](../file-formats.md#the-fidelity-report-and-verifyyaml). It exits
`0` only when validation has no error, at least one check ran and every check passed:

```
$ openintend verify shift-handover
shift-handover: run 1, 2 of 2 checks passed; wrote openintend/changes/shift-handover/fidelity.md
```

For a change with `red: required` it also exits `1` while a new item is not
[seen red](../intents-and-specs.md#red-before-green), after recording the run and writing `fidelity.md`: stderr
names each such item (`<capability> > <item>: new, no red on record`, or `…: new, its
red is stale: …`) and `openintend verify <change> --red`. The run itself is recorded as
what its checks did. Otherwise it exits `1` and prints each failed command with the end of its output
(``` `<command>`: no tests ``` for a selection that ran no test, followed by `ran no
test: the selection exited 0 without running one`), or `no check ran`. `--json` prints
`{ "change", "ok", "run", "rows", "failures", "issues", "removed", "dropped",
"fewer_tests" }`: `run` is the run as recorded, with its `results`; `removed` is a list
of `{ "capability", "kind", "item", "checks", "scenarios"? }`, `dropped` of `{
"command", "run", "status" }` and `fewer_tests` of `{ "command", "run", "before",
"after" }`, as in [the fidelity report](../file-formats.md#the-fidelity-report-and-verifyyaml).
`missing_red` lists the new items not seen red of a bound change, each `{ "capability",
"kind", "criterion", "name", "red" }` with `red` `no red` or `stale`; it is empty
otherwise.

## Record a red run: `--red`

`openintend verify <change> --red` is the step before the code (see
[Red before green](../intents-and-specs.md#red-before-green)). It refuses and validates exactly as `verify`
does, then runs each distinct command of the change's `new` and `baseline` items once:
regressions and items whose only check is `none` are not run. Each check of a new item
is expected to end `failed`; each check of a baseline to end `passed`. It appends the
run to `verify.yaml` with `kind: red` and one entry per item, and writes no
`fidelity.md`.

```
$ openintend verify shift-handover --red
shift-handover: run 1 is a red run; 2 of 2 items did what their class says
```

It exits `0` when every item did what its class says and `1` otherwise, with one line
per item and command that did not:

```
shift-handover > One task open, one done: new, but `<command>` passed before the code: the behaviour exists already (declare a baseline with a reason) or the check tests nothing
shift-handover > Read only: baseline, but `<command>` failed: it is not a baseline
```

A new check that timed out says `timed out: a check that timed out is not red`, and a
selection that ran no test `ran no test: the check tests nothing`. A change with no new
or baseline item that has a check is refused (exit `1`) and nothing is recorded.
`--red` with `--list`, with `--results`, or without a change exits `2`. `--json` prints
`{ "change", "ok", "run", "red": { "run", "items" }, "findings", "issues" }`. It works
the same way on a change without `red: required`; nothing there requires it.

## List a change's checks

`openintend verify <change> --list` prints the check list of a change: every distinct
check command of the merged spec of each capability it touches, in the order `verify`
runs them, each with the scenarios (and their criterion) and constraint checks it
serves. It runs nothing, writes no file, records no run and leaves the loop untouched;
it reads only the specs, so a broken `verify.yaml` does not stop it. It exits `0`.

```
$ openintend verify shift-handover --list
shift-handover: 2 checks, listed and not run
`npx vitest run tests/handover.test.ts -t "one done, one open"`
  shift-handover: scenario One task done, one open (criterion The note lists outstanding tasks)
`npx vitest run tests/handover.test.ts -t "does not write"`
  shift-handover: constraint Read only
```

A spec without a command prints `<id>: no checks`. `--json` prints `{ "change",
"checks": [{ "command", "items": [{ "capability", "kind", "item", "criterion"? }] }]
}`, `kind` being `scenario` or `constraint`. A change without `flow: 2` is refused as
`verify` refuses it (exit `1`); `--list` without a change, or with `--results`, exits
`2`.

## Read a project-wide result

With no change ID, `verify` looks for drift from the canonical specs in
`openintend/intents/`. It runs each distinct command once with the same time
limit as a change check. It prints the results without writing files. CI runs
this check on pull requests and on `main`.

| Capability status | How to read it |
|---|---|
| `passed` | Every check in the published spec passed. |
| `failed` | At least one check failed and no approved open change covers the capability. Read the command and its output on stderr. |
| `pending <change>[, <change>]` | A check failed, and an open `flow: 2` change with an approved intent touches this capability. Its code and its updated spec can reach the default branch at different times. The CLI names the change and allows the project check to succeed. |
| `skipped (old format)`, `skipped (no spec)` or `skipped (no check)` | The capability still uses the old intent format, has no published spec, or has no check command. |

The summary prints `<passed> of <checks> checks passed`. Read it alongside
the exit code. A successful project run can include pending capabilities.

It exits `1` only when a capability is `failed`. When nothing ran (a new project, or
only skipped capabilities) it prints `Nothing to verify.` and exits `0`: the rule that
at least one check must run applies to a change, not to the project. `--json` prints
`{ "ok", "checks", "capabilities", "failures" }`.

## Reuse test reports in CI

Pass `--results <path>` to answer test selections from the suite's saved
results. Use a Vitest or Jest JSON report, or a folder containing reports. The
CLI reads every `*.json` file directly inside that folder. A missing path, an
empty report folder, an invalid report or a change ID alongside `--results`
gives exit `2`.

The CLI handles each distinct command as follows.

- a **test selection**, `npx vitest run` followed only by file filters and at most one
  `-t`/`--testNamePattern` pattern, in plain words, `'…'` or `"…"`, is answered from the
  reports. It selects the tests Vitest would: files whose path, relative to the project
  root, contains a filter (case-insensitively), and tests whose name (describe titles
  and title joined by ` > `) matches the pattern. It passes when a selected test passed
  and none failed. It fails when a selected test failed or a selected file failed to
  load, and when no selected test passed: `selects no test of the suite` (a renamed test
  or a removed file, which `vitest run` with `-t` would pass with exit `0`);
- any other command that mentions `vitest` (another option, a `:line` filter, a pipe,
  a variable, a glob, an invalid pattern) **cannot be placed**: it is not run, it fails
  with `cannot be placed: <reason>; it was not run`, and its capability is `failed`
  even when an open change touches it;
- every other command is run as without the option.

The reports are read after the other checks ran, so a check may write one. The run
also fails, with one line each on stderr, when a test is `in more than one test
report` (it ran twice) and when any test in the reports failed or a file failed to
load, as the test run itself would. A failing selection of a pending capability is
`pending`, as above. The summary line becomes `<passed> of <checks> checks passed,
<a> answered from the test results, <r> run`, and `--json` adds `"results": {
"reports", "tests", "answered", "run", "unplaceable", "duplicates", "failedTests" }`.
This repository's CI uses it; see [CI](../ci.md).

`verify` runs commands taken from the spec with your permissions: treat a spec like a
script.
