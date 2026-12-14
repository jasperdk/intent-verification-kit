# Design: results-formats

Not approved. Where this differs from the approved intent, the intent wins.

## Approach

Turn the Vitest-only reading of a check into a table of runners. The built-in Vitest
runner becomes the first entry of that table, built from constants, so a project
without a setting goes through the same code with the same values. Report reading
gets a second format, JUnit XML, read by a small reader in the source that produces
the same `Reports` structure the JSON reader produces today; everything after reading
(`answerSelection`, `duplicateTests`, `failedTests`) is unchanged.

## The runner setting

```yaml
verify:
  timeout_seconds: 600
  test_runners:
    - name: pytest                     # the word that marks a command as meant for this runner
      prefix: python -m pytest         # the words a selection starts with
      name_option: []                  # options that give the name pattern; [] when none
      report: [-o, junit_family=xunit1, --junitxml={file}]   # words appended to write a report to {file}
      report_format: junit             # junit | json
```

- `name` (required): a word. A command that has `name` as a word and does not start
  with `prefix` is unplaceable, as a command mentioning `vitest` is today. *My call:*
  this keeps today's "mentions vitest" rule as the general rule.
- `prefix` (required): words, split as `sh` would. A selection is `prefix` followed
  only by file filters and at most one name option with its value, as today.
- `name_option` (default `[]`): each option may be written `-k x`, or `-k=x` for a
  long option, as `-t`/`--testNamePattern` today.
- `name_match` (default `regex`): `regex` tests the pattern against the test's name as
  a JavaScript regular expression, as Vitest's `-t`; `substring` tests that the name
  contains it, case-insensitively. *My call:* only these two; a pattern with spaces,
  `and`, `or` or `not` under `substring` is unplaceable. Only the test's name is
  matched, never its file, class or markers.

The pytest example declares no name option and selects by file only. pytest's `-k`
also matches a test's module, class and marker names, so `-k auth` selects every test
in `test_auth.py`. Matching only the name, `verify --results` would select fewer tests
than `verify <change>` runs and could fail a check that passes there. That fails
closed, but the two modes would disagree on one check. The README says so: a runner's
name option belongs in its setting only when the runner matches the pattern against
the test's name alone, as Vitest's `-t` does. *My call:* pytest node ids
(`tests/test_auth.py::test_login`) are not read; a filter with `::` is unplaceable.
- `report` (required): words appended to the command, with `{file}` replaced by the
  report's path in a temporary folder outside the project, as `withReport` does for
  Vitest. *My call:* required, so every declared runner gets the `no tests` rule in
  `verify <change>`.
- `report_format` (required): the format `report` writes.

The pytest example needs `-o junit_family=xunit1`. Since pytest 6.0 the default
family is `xunit2`, which leaves the `file` and `line` attributes off `<testcase>`.
Without `file`, `verify --results` cannot answer the most common selection,
`python -m pytest tests/test_auth.py`; see the file rule under JUnit XML. `verify
<change>` would still pass it, because there the runner applies the filter itself.
The README's example therefore writes `xunit1` twice: in `report` and in the CI step
that writes the suite's reports (`python -m pytest -o junit_family=xunit1
--junitxml=<dir>/pytest.xml`). It also says, for any runner, that file filters
need a report that gives each test's file.

The built-in entry is `{ name: vitest, prefix: npx vitest run, name_option: [-t,
--testNamePattern], name_match: regex, report: [--reporter=default, --reporter=json,
"--outputFile.json={file}"], report_format: json }`. Entries in `test_runners` are
tried after it, in order; the first whose `prefix` matches places the command. *My
call:* a declared entry whose `prefix` is the built-in one is a broken project file,
so the built-in cannot be shadowed.

Broken project file (exit `2`, before any check runs): `test_runners` not a list, an
entry not a map, a missing required field, an unknown `name_match` or
`report_format`, a `report` without `{file}`, a `prefix` that `sh` would expand, two
entries with the same `name` or `prefix`. The short form `verify: <seconds>` has no
runners.

## JUnit XML

Read with a small reader in `src/verify/junit.ts`, no dependency. It accepts the XML
a test runner writes: a prolog, comments, CDATA, the five predefined entities and
numeric character references, `<testsuites>` or a single `<testsuite>` at the root,
nested `<testsuite>`. Anything else (a DOCTYPE, an unclosed element) makes the file
"not a test report", exit `2`, as an unreadable JSON report is today.

- A test is a `<testcase>`. Its status is `failed` with a `<failure>` or `<error>`
  child, `skipped` with a `<skipped>` child, otherwise `passed`.
- Its file is the `file` attribute of the `<testcase>`, else of the nearest
  `<testsuite>` that has one, relative to the project root with `/`. *My call:* the
  `classname` is never turned into a path. A test without a file matches only a
  selection without file filters; a selection with a filter over reports whose
  tests have no file fails with `the test reports give no file for their tests`.
- Its name is the `name` attribute. *My call:* the `classname` is not part of the
  name; Vitest's own JUnit reporter already writes `describe > title` there.
- A `<testsuite>` with an `<error>` or `<failure>` child of its own (a collection
  error) is a file that failed to load, its file as above.

In a results folder, `*.json` is read as JSON and `*.xml` as JUnit XML; any other
file is ignored, as today. *My call:* by extension, not by sniffing content, so the
rule is one line in the README.

## Files

| File | Change |
|---|---|
| `src/project.ts` | Read and check `verify.test_runners`; return the runner table |
| `src/verify/selection.ts` | `placeCheck(command, runners)`; `selects` uses the runner's `name_match` |
| `src/verify/junit.ts` | New: the JUnit XML reader into `Reports` |
| `src/verify/results.ts` | Read `*.xml` through `junit.ts`; folder listing; message for a test without a file |
| `src/verify/evidence.ts` | `withReport` and `testsInReport` per runner and format |
| `src/verify/verify.ts` | Pass the runner table to placement and reading |
| `README.md` | Formats, the setting, a pytest example (config entry and CI step) |
| `tests/verify/` | Tests for the above; the existing Vitest tests stay unchanged and pass |

## Interactions

- **`strict-config` (#251, open):** it lists every known config key. Whichever change
  is built second adds `verify.test_runners` to that table and lets `validate` report
  a broken entry with the same message the commands give.
- **`check-evidence` (canonical):** its "Test selection" now covers a declared
  runner's selections; nothing in its outcomes changes.
- **`ci` (canonical):** this repository's CI is unchanged; it uses only the built-in
  runner.

## Out of scope

Everything the intent lists, and: reading the runner from a report instead of from
`config.yaml`; a per-check override of the runner; `{file}` anywhere but in `report`.
