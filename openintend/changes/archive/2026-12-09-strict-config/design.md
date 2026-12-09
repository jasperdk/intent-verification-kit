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

**A bad `default_risk` does not stop the project-wide run.** `validateFiles` reads the
project default in three places: directly (`validate.ts`, before any file), through
`loadChange` for a `change.yaml` without `risk:` (`load.ts`), and through `storedRisk`
for a `capability.yaml` without `risk` (`merged.ts`). Each calls `defaultRisk(root)`,
so `default_risk: hgh` throws a `UsageError` and `validate` exits `2` with one line on
stderr and no report. A fallback threaded through all three would touch `loadChange`
and `storedRisk`, which every other command uses as well. So in a project-wide run
`runValidate` builds the config report first. If that report has a
`config-invalid-value` error on `default_risk`, `runValidate` returns at once:
it prints the config report alone, in the human output and in `--json`, and exits `1`.
It does not call `validateFiles`, so nothing reads the default. The summary line adds
`intent files not checked: fix default_risk first`, and `--json` adds
`"skipped": "default_risk"`. This holds with `--risk` as well, because `loadChange` and
`storedRisk` read the default whatever `--risk` says. Other config errors
(`verify.timeout_seconds` and the `loop.*` keys) are not read by `validate`, so they
are reported alongside the file reports as usual. `validate <path>`, `loadChange`,
`storedRisk` and every other command stay unchanged, so `validate <path>` still exits
`2` on a bad `default_risk`, as the constraint "Only validate reports" requires.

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
