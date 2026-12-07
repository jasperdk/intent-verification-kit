# Design: ci-tests-once

## Approach

CI runs the suite once, and writes what every test did to a JSON report. Then
`openintend verify --results <path>` answers every canonical check that is a test
selection from those reports instead of starting it, runs every other check as today,
and fails the run when a check cannot be placed, when a selection matches no test, when
a test failed, or when a test appears in more than one report.

Today one CI job runs each selected test three times, not twice: the suite runs
`tests/commands/verify.test.ts`, whose test `project: this repository verifies` runs
the whole project `verify` (every canonical check), and then the job's own `verify`
step runs them again. The invariant tests run a further time inside the
`invariant-tests` check `node tests/invariants/support/budget.mjs`, which times its
own run of `tests/invariants`.

After the change:

| Step | Runs |
|---|---|
| `npm test -- --exclude 'tests/invariants/**'` | every test once, except the invariant tests; `this repository verifies` is skipped |
| `verify --results <dir>` | `budget.mjs` (the only other check), which runs the invariant tests once; then answers every selection from the reports in `<dir>` |

Both steps set `OPENINTEND_TEST_RESULTS=<dir>`. `vitest.config.ts` adds the `json`
reporter when that variable is set, writing one report per vitest run into `<dir>`, so
the suite and the run inside `budget.mjs` each leave a report. Locally the variable is
unset and nothing changes: `npm test` runs every test, `this repository verifies`
included, and `verify` runs every check.

## The CLI addition: `openintend verify --results <path>`

Only without a change. With a change it is a usage error (exit `2`). Without the option
nothing about `verify` changes.

`<path>` is a JSON test report (the format Vitest's and Jest's `json` reporters write)
or a folder, of which every `*.json` file directly inside is read. A path that does not
exist, a folder with no `.json` file, or a file that is not such a report is exit `2`.
The reports are read after the other checks have run, so a check may write one.

### Placing a check

Each distinct canonical command is one of:

- **Test selection**: `npx vitest run`, then file filters and at most one test-name
  pattern (`-t <p>`, `-t=<p>`, `--testNamePattern <p>`, `--testNamePattern=<p>`), as
  shell words. Words are split as `sh` would for plain words, `'…'` and `"…"`; a
  backslash escapes the next character outside single quotes. Answered from the
  reports.
- **Unplaceable**: any other command with a word `vitest`, or one that is shaped like a
  selection but holds something the CLI cannot read as such: another option, a file
  filter with `:<line>`, unquoted `|&;<>()$\`*?[]{}~#` or a newline, `$` or a backtick
  inside double quotes, or a pattern that is not a valid regular expression. Not run;
  it fails, and its capability is `failed` even when an open change touches it: a
  check that cannot be placed is never passed and never pending.
- **Other check**: anything else. Run as today, with the same time limit.

### Answering a selection

As Vitest selects, checked against Vitest 5 on every canonical check of this
repository:

- A test is in a file when the file's path, relative to the project root with `/`
  separators and lower-cased, contains a filter, lower-cased. No filter: every file.
- Its name is its describe titles and its title joined by ` > `. With a pattern, the
  name must match `new RegExp(pattern)`.

The check **passes** when at least one selected test passed and none failed. It
**fails** when a selected test failed, when a selected file failed to load (its report
entry has a message or is failed with no tests), or when no selected test passed
(`selects no test of the suite`). The tail lists the failed tests,
`<file> > <name>: failed`, up to 20 lines. Its `durationMs` is `0`.

A failing selection of a capability that an approved open `flow: 2` change touches is
`pending`, as a failing run is today.

### Across the reports

- A test (file and name) in more than one report ran twice: each is named on stderr,
  `<file> > <name>: in more than one test report`, and the run fails.
- A failed test, or a file that failed to load, fails the run whether or not a check
  selects it, as `npm test` would; each is named, `<file> > <name>: failed`.

### Output

The capability lines are as today. The summary becomes
`<p> of <n> checks passed, <a> answered from the test results, <r> run`. `--json` adds
`"results": { "reports", "tests", "answered", "run", "unplaceable", "duplicates",
"failedTests" }`.

## Modules

| File | What |
|---|---|
| `src/verify/selection.ts` | `placeCheck(command)`: `selection` (filters, pattern), `other` or `unplaceable` (reason); `selects(selection, file, name)`. Pure. |
| `src/verify/results.ts` | `readReports(root, path)` (throws `UsageError`); `answerSelection(...)`: a `CheckResult`; `duplicates`, `failedTests`. |
| `src/verify/verify.ts` | `verifyProject(root, runner, results?)` |
| `src/commands/verify.ts`, `src/cli.ts` | the `--results <path>` option and its output |
| `vitest.config.ts` | the `json` reporter when `OPENINTEND_TEST_RESULTS` is set |
| `tests/commands/verify.test.ts` | `this repository verifies` is skipped when `OPENINTEND_TEST_RESULTS` is set |
| `.github/workflows/ci.yml` | the steps above |
| `README.md`, `CLAUDE.md` | what CI runs; the option; the measured durations |

## Decisions

- **Which tests the suite step leaves out is written in `ci.yml`**, as
  `--exclude 'tests/invariants/**'`, the folder `budget.mjs` runs. `tests/ci.test.ts`
  holds the two together, and holds that `budget.mjs` is the only other canonical
  check, so a new script check makes someone decide whether it runs tests. If they
  drift, a selection of a test that ran nowhere fails (`selects no test`), and a test
  that ran twice fails the run.
- **The nested repository `verify` test is skipped in CI, not removed.** It answers
  the question the `verify --results` step answers, in the same job; locally it still
  runs, so the local rule is unchanged.
- **The verify step runs when the suite step failed** (`!cancelled()` and the build
  succeeded), so a failed test is named with the capability and command that select it.
- **Duplicates and failed tests are rules of `--results`, not of CI alone**, so another
  project using the option gets the same guarantees.

## Out of scope

Making tests faster; overlapping checks within a spec; the run `archive` makes;
answering selections of other test runners than Vitest.
