# Spec: project-config

## Criteria

### Criterion: An unknown key is a warning with its line
Serves: An unknown key is reported, A valid config stays valid and means the same
A project-wide `openintend validate` SHALL report each key of `openintend/config.yaml`
that is not a known key, at the top level or under a `verify:` or `loop:` map, as the
warning `config-unknown-key` with the key as a dotted path and its line. When a known
key at the same level is within edit distance 2 of it, the message SHALL name that key.

#### Scenario: Misspelled keys at each level
- GIVEN a config with `defualt_risk`, `verify.timeout_second` and `loop.max_round` set to valid-looking values
- WHEN `validate` runs on the project
- THEN each is a warning `config-unknown-key` on `openintend/config.yaml` with the line of the key, naming `default_risk`, `timeout_seconds` and `max_rounds`, and validate exits `0`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "config: unknown keys"`

#### Scenario: A key far from every known key
- GIVEN a config with a top-level key `inherits` and a known-key table
- WHEN the config is checked
- THEN the warning names the key and suggests nothing
- CHECK: `npx vitest run tests/config.test.ts -t "unknown key without a suggestion"`

### Criterion: A wrong value of a read key is an error with the command's message
Serves: A wrong value is reported before a command needs it, validate and the commands agree
A project-wide `openintend validate` SHALL report each read key whose value the command
that reads it refuses as the error `config-invalid-value` with the key's line and the
message that command gives, and SHALL exit `1`.

#### Scenario: A bad value under verify and loop
- GIVEN configs with `verify.timeout_seconds: 0`, `verify: soon`, `loop.max_rounds: 2.5`, `loop.no_progress_rounds: "x"` and `loop: 5`
- WHEN `validate` runs on the project
- THEN each is an error `config-invalid-value` on the line of the key whose message is the one `verify`, `new` or `loop` gives for it, the intent files are still reported, and validate exits `1`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "config: a wrong value"`

#### Scenario: A bad default_risk stops the project-wide run
- GIVEN a config with `default_risk: hgh` and an open change without `risk:`
- WHEN `validate` runs on the project, with and without `--json` and `--risk low`
- THEN only the config report is printed, with the error `config-invalid-value`, the summary says the intent files were not checked, `--json` has `"skipped": "default_risk"`, and validate exits `1`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "config: a bad default_risk"`

### Criterion: A not-read key that is set is a warning
Serves: A key that is designed but not read says so
A project-wide `openintend validate` SHALL report each not-read key that the config
sets as the warning `config-not-read`, saying that this version does not read it. A
read key SHALL never get that warning.

#### Scenario: A not-read key in the table
- GIVEN a known-key table with a not-read key and a config that sets it
- WHEN the config is checked
- THEN it is a warning `config-not-read` on the key's line saying this version does not read it
- CHECK: `npx vitest run tests/config.test.ts -t "not-read key"`

#### Scenario: force_high is read on main
- GIVEN this version's known-key table and a config with valid `force_high` zones
- WHEN `validate` runs on the project
- THEN `force_high` is a read key and nothing about it is reported but the zone checks
- CHECK: `npx vitest run tests/config.test.ts -t "force_high is a read key"`

### Criterion: version and project are accepted
Serves: The keys that only describe the project are accepted
`openintend validate` SHALL accept `project` with any value and `version: 1` without a
report, and SHALL report any other `version` as the warning `config-unknown-version`.

#### Scenario: Describing keys
- GIVEN configs with `project: any text`, `version: 1` and `version: 2`
- WHEN `validate` runs on the project
- THEN only `version: 2` is reported, as a warning `config-unknown-version`, and validate exits `0`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "config: version and project"`

### Criterion: The README has one table of every key
Serves: The README lists every key
`README.md` SHALL have one table of every known key with what it does, its default and
accepted values, and the command that reads it, SHALL list the four `config-*` codes
among the `validate` codes, and SHALL no longer call a config key ignored.

#### Scenario: The table
- GIVEN the README and the known-key table
- WHEN the README is read
- THEN its config table has a row for every known key, the `validate` table lists `config-unknown-key`, `config-invalid-value`, `config-not-read` and `config-unknown-version`, and the not-built list does not say a key is ignored
- CHECK: `npx vitest run tests/readme.test.ts -t "config keys in one table"`

### Criterion: A config valid today gets no error and means the same
Serves: A valid config stays valid and means the same, validate and the commands agree
For a config that no command refuses, `validate` SHALL report no error and every
command SHALL read the same settings as before, including the short form
`verify: <seconds>`. For each read key, `validate` SHALL report an error exactly when
the reading command refuses the value, with the same message.

#### Scenario: Valid configs
- GIVEN configs with no keys, every read key at a valid value, `verify: 30`, `verify:` empty, `loop:` empty and `force_high: []`
- WHEN `validate` runs and the settings are read
- THEN there is no error, and the settings are the values written or their defaults
- CHECK: `npx vitest run tests/config.test.ts -t "valid configs"`

#### Scenario: validate and the readers agree
- GIVEN valid and invalid values for each read key
- WHEN the config is checked and the reader of the key is called
- THEN the check reports `config-invalid-value` exactly when the reader throws, with the reader's message
- CHECK: `npx vitest run tests/config.test.ts -t "agree with the readers"`

### Criterion: Only a project-wide validate reports the config
Serves: Only validate reports
The config SHALL be checked only by `openintend validate` without a `path`. Other
commands and `validate <path>` SHALL behave as before; `validate <path>` SHALL still
exit `2` on a bad `default_risk`.

#### Scenario: validate with a path and other commands
- GIVEN a config with an unknown key, and one with `default_risk: hgh`
- WHEN `validate <path>`, `status` and `gate` run
- THEN none mentions the unknown key, and `validate <path>` exits `2` on the bad default risk with the message it gives today
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "config: only a project-wide validate"`

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/scripts.test.ts -t "dependencies"`

## Assumptions

### Assumption: force_high is a read key
The intent names `force_high` as the only not-read key on `main` and says whichever of
`strict-config` and `risk-zones` is built second makes them agree. `risk-zones` was on
`main` first, so `force_high` is a read key whose checks are `risk-zones`' own
(`force-high-invalid`, `force-high-no-match`), reported in the same `config.yaml`
report, and no key is not-read on `main`. The `config-not-read` warning is built and
checked with a table that holds a not-read key.

### Assumption: A value that is not a map counts against its key
`loop: 5` is refused by `new` and `loop` with "loop: ... must be a map", so `validate`
reports it as `config-invalid-value` on `loop`, once for each reader that refuses it.
