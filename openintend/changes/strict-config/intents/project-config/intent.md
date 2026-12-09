# Project config

## Intent

`openintend/config.yaml` holds a project's settings, but nothing checks it as a whole.
Each command reads the one key it needs and ignores everything else without a word. A
person who writes `max_round` instead of `max_rounds` gets the default and no hint, a
wrong value is found only when the command that reads it happens to run, and keys that
look like settings but do nothing (`force_high` in this repository) give no sign of it.

This capability makes the config checkable: `openintend validate` reports every key
no command reads and every value a command would refuse, with its line, before any
command trips over it. Success is that a mistake in `config.yaml` is found the first
time anyone runs `validate`, and that the README lists every key in one place.

## Domain Context

- **Config:** `openintend/config.yaml`, the file whose presence makes a folder an
  OpenIntend project.
- **Key:** a name in the config, at the top level or under `verify:` or `loop:`,
  written here as a dotted path (`loop.max_rounds`).
- **Known key:** a key this version of OpenIntend defines. On `main` today:
  `version`, `project`, `default_risk`, `verify.timeout_seconds`, `loop.max_rounds`,
  `loop.no_progress_rounds` and `force_high`.
- **Read key:** a known key that a command reads: `default_risk`,
  `verify.timeout_seconds`, `loop.max_rounds` and `loop.no_progress_rounds`.
- **Unknown key:** a key that is not a known key.
- **Not-read key:** a known key that is designed but that no command of this version
  reads. On `main` today that is `force_high`.

## Outcomes

### Outcome: An unknown key is reported
`openintend validate` reports each unknown key of the config, at the top level or
under `verify:` or `loop:`, as a warning with the key and its line. *My call:* a
warning, not an error, so that a config written for a newer version still works with
an older one. *My call:* when an unknown key is spelled close to a known key at the
same level, the message names that key (`did you mean "max_rounds"?`).

### Outcome: A wrong value is reported before a command needs it
`openintend validate` reports each read key whose value the command that reads it
would refuse as an error with the key's line, and with the message that command gives
today. `validate` then exits `1`, as it does for any error.

### Outcome: A key that is designed but not read says so
`openintend validate` reports each not-read key that the config sets as a warning
that this version does not read it. *My call:* `force_high` is the only such key on
`main`; when the `risk-zones` change makes a command read it, it becomes a read key,
its value is checked by that change's rules, and this warning no longer applies to it.
Whichever of the two changes is built second makes them agree.

### Outcome: The keys that only describe the project are accepted
`version` and `project` are known keys that no command reads and that are not
reported as not read. *My call:* `version` must be `1`, the only version there is;
another value is reported as a warning. `project` is a label for people and may hold
any text.

### Outcome: The README lists every key
`README.md` has one table of every known key: what it does, its default and the
values it accepts, and which command reads it. It no longer lists `force_high` as
ignored without also saying that `validate` warns about it.

## Constraints

### Constraint: A valid config stays valid and means the same
A config that no command refuses today is not reported with an error, and every
command reads the same settings from it as before. New reports for such a config are
warnings only. *My call:* the short form `verify: <seconds>`, which `verify` accepts
today, stays valid.

### Constraint: validate and the commands agree
A value `validate` accepts is one the command that reads it accepts, and a value
`validate` reports as an error is one that command refuses, with the same message.

### Constraint: Only validate reports
The config is checked by a project-wide `openintend validate` (no `path`), with its
issues reported against `openintend/config.yaml` like any other file's, in the human
output and in `--json`. *My call:* every other command, and `validate` with a `path`,
behaves as it does today and prints nothing new about the config.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

New settings. Building `force_high`, which the `risk-zones` change does. Inherited
intents, which have no key on `main` and so are unknown keys if written. A user-level
or organisation-level config layered under the project's. Changing what a command does
with a config that does not parse.
