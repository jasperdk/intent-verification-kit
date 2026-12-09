# Fidelity: strict-config

Verified: run 1 at 2026-12-09T12:18:02.931Z, 12 of 12 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| project-config | outcome | An unknown key is reported | An unknown key is a warning with its line | passed | yes |  |
| project-config | outcome | A wrong value is reported before a command needs it | A wrong value of a read key is an error with the command's message | passed | yes |  |
| project-config | outcome | A key that is designed but not read says so | A not-read key that is set is a warning | passed | yes |  |
| project-config | outcome | The keys that only describe the project are accepted | version and project are accepted | passed | yes |  |
| project-config | outcome | The README lists every key | The README has one table of every key | passed | yes |  |
| project-config | criterion | An unknown key is a warning with its line | Misspelled keys at each level, A key far from every known key | passed | yes |  |
| project-config | scenario | Misspelled keys at each level | `npx vitest run tests/commands/validate.test.ts -t "config: unknown keys"` | passed | yes | new |
| project-config | scenario | A key far from every known key | `npx vitest run tests/config.test.ts -t "unknown key without a suggestion"` | passed | yes | new |
| project-config | criterion | A wrong value of a read key is an error with the command's message | A bad value under verify and loop, A bad default_risk stops the project-wide run | passed | yes |  |
| project-config | scenario | A bad value under verify and loop | `npx vitest run tests/commands/validate.test.ts -t "config: a wrong value"` | passed | yes | new |
| project-config | scenario | A bad default_risk stops the project-wide run | `npx vitest run tests/commands/validate.test.ts -t "config: a bad default_risk"` | passed | yes | new |
| project-config | criterion | A not-read key that is set is a warning | A not-read key in the table, force_high is read on main | passed | yes |  |
| project-config | scenario | A not-read key in the table | `npx vitest run tests/config.test.ts -t "not-read key"` | passed | yes | new |
| project-config | scenario | force_high is read on main | `npx vitest run tests/config.test.ts -t "force_high is a read key"` | passed | yes | new |
| project-config | criterion | version and project are accepted | Describing keys | passed | yes |  |
| project-config | scenario | Describing keys | `npx vitest run tests/commands/validate.test.ts -t "config: version and project"` | passed | yes | new |
| project-config | criterion | The README has one table of every key | The table | passed | yes |  |
| project-config | scenario | The table | `npx vitest run tests/readme.test.ts -t "config keys in one table"` | passed | yes | new |
| project-config | criterion | A config valid today gets no error and means the same | Valid configs, validate and the readers agree | passed | yes |  |
| project-config | scenario | Valid configs | `npx vitest run tests/config.test.ts -t "valid configs"` | passed | yes | new |
| project-config | scenario | validate and the readers agree | `npx vitest run tests/config.test.ts -t "agree with the readers"` | passed | yes | new |
| project-config | criterion | Only a project-wide validate reports the config | validate with a path and other commands | passed | yes |  |
| project-config | scenario | validate with a path and other commands | `npx vitest run tests/commands/validate.test.ts -t "config: only a project-wide validate"` | passed | yes | new |
| project-config | constraint | A valid config stays valid and means the same | An unknown key is a warning with its line, A config valid today gets no error and means the same | passed | yes |  |
| project-config | constraint | validate and the commands agree | A wrong value of a read key is an error with the command's message, A config valid today gets no error and means the same | passed | yes |  |
| project-config | constraint | Only validate reports | Only a project-wide validate reports the config | passed | yes |  |
| project-config | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | yes | new |
| project-config | assumption | force_high is a read key |  |  | yes |  |
| project-config | assumption | A value that is not a map counts against its key |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/commands/validate.test.ts -t "config: unknown keys"` | passed | 0 | 2309 ms | 1 |
| `npx vitest run tests/config.test.ts -t "unknown key without a suggestion"` | passed | 0 | 2403 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "config: a wrong value"` | passed | 0 | 2455 ms | 5 |
| `npx vitest run tests/commands/validate.test.ts -t "config: a bad default_risk"` | passed | 0 | 1623 ms | 1 |
| `npx vitest run tests/config.test.ts -t "not-read key"` | passed | 0 | 1981 ms | 1 |
| `npx vitest run tests/config.test.ts -t "force_high is a read key"` | passed | 0 | 2020 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "config: version and project"` | passed | 0 | 2803 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "config keys in one table"` | passed | 0 | 2752 ms | 1 |
| `npx vitest run tests/config.test.ts -t "valid configs"` | passed | 0 | 3112 ms | 4 |
| `npx vitest run tests/config.test.ts -t "agree with the readers"` | passed | 0 | 2218 ms | 6 |
| `npx vitest run tests/commands/validate.test.ts -t "config: only a project-wide validate"` | passed | 0 | 2337 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 1793 ms | 1 |

## Dropped checks

None.

## Failures

None.
