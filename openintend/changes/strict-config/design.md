# Design: strict-config

## Approach

**One table of keys.** `src/project.ts` gets `CONFIG_KEYS`: each known key as a dotted
path, with its kind (`read`, `not-read` or `describes`), its default and, for a read
key, the function that checks its value. The value checks of `defaultRisk`,
`verifyTimeoutMs`, `loopMaxRounds` and `loopNoProgressRounds` move into small
functions that take the parsed value and throw the `UsageError` they throw today; the
readers call them, and so does `validate`. That is how the constraint "validate and
the commands agree" holds: there is one check per key, not two.

**`configReport(root)`.** A new function beside `hookReports` in
`src/commands/validate.ts` (or `src/config.ts` if it grows) parses the config with
`parseDocument` and a `LineCounter` from `yaml`, which is already a dependency, so each
issue carries the line of its key. It walks the top-level map and the `verify:` and
`loop:` maps and returns one `FileReport` for `openintend/config.yaml` with
`risk: null`, or none when there is nothing to report. `runValidate` adds it only when
no `path` is given, as it does for the hook reports.

**A bad `default_risk` does not stop the project-wide run.** Today `validateFiles`
calls `defaultRisk(root)` before it looks at any file, so `default_risk: hgh` throws a
`UsageError` and `validate` exits `2` with one line on stderr, before any report. In a
project-wide run `runValidate` therefore builds the config report first. When that
report has a `config-invalid-value` error on `default_risk`, `runValidate` passes
`validateFiles` a fallback default risk of `standard` (a new optional parameter), and
`validateFiles` uses it instead of calling `defaultRisk(root)`. Files that would use
the project default are then checked at `standard`, and the run reports the config
error with its line, in the human output and in `--json`, and exits `1`. `--risk`
still overrides the default as it does today. `validate <path>` does not build the
config report and passes no fallback, so it still exits `2` on a bad `default_risk`,
as the constraint "Only validate reports" requires.

**Issue codes.**

| Code | Level | When |
|---|---|---|
| `config-unknown-key` | warning | A key that is not in `CONFIG_KEYS`; names the nearest known key at the same level when one is within edit distance 2 |
| `config-invalid-value` | error | A read key whose check throws; the message is the check's |
| `config-not-read` | warning | A `not-read` key that is set (`force_high` on `main`) |
| `config-unknown-version` | warning | `version` set to anything but `1` |

`verify: <number>` is the short form of `verify.timeout_seconds` and is checked as
such. A top-level value that is not a map, and a config that does not parse, are left
to the commands as today.

**README.** The `config.yaml` section becomes a table of every known key; the four
codes join the `validate` code table; the "Not built yet" line on `force_high` says
that `validate` warns about it.

## Coordination with risk-zones

`risk-zones` (#310) makes `force_high` read and adds its own `validate` checks. If it
is on `main` first, `force_high` enters `CONFIG_KEYS` as a read key whose check is
risk-zones' and `config-not-read` has no key on `main`. If this change is first,
risk-zones moves `force_high` from `not-read` to `read`.

## Out of scope

New settings, inherited intents, layered configs, and reporting a config that does
not parse or is not a map.
