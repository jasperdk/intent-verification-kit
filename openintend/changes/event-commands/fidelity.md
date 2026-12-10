# Fidelity: event-commands

Verified: run 4 at 2026-12-09T20:28:59.571Z, 33 of 33 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| event-commands | outcome | A project can name commands per event | Each step fires its event after it has recorded its result | passed | yes |  |  |
| event-commands | outcome | The command gets the event as JSON on stdin | The payload is the event as JSON on stdin | passed | yes |  |  |
| event-commands | outcome | A failing event command never changes the step | A failing event command is a warning | passed | yes |  |  |
| event-commands | outcome | Each command has the time limit of a check | An event command has the time limit of a check | passed | yes |  |  |
| event-commands | outcome | The JSON output of a step lists its event commands | verify and archive list the event commands in JSON | passed | yes |  |  |
| event-commands | outcome | The map is checked | validate checks the on map | passed | yes |  |  |
| event-commands | outcome | An agent cannot add a command to an owner event | The guard reports owner-event commands and the files they name | passed | yes |  |  |
| event-commands | outcome | The README documents event commands | The documentation describes event commands | passed | yes |  |  |
| event-commands | criterion | Each step fires its event after it has recorded its result | verified runs a list in order from the project root, One command written as text, A failing run, a red run and a project-wide verify fire nothing, block fires blocked and a lift fires nothing, archive fires archived and undo fires nothing, approve fires approved, approve --all fires once per approved change, accept fires accepted | passed | yes |  |  |
| event-commands | scenario | verified runs a list in order from the project root | `npx vitest run tests/event-commands.test.ts -t "verified runs each command in order from the project root"` | passed | yes | new | - |
| event-commands | scenario | One command written as text | `npx vitest run tests/event-commands.test.ts -t "a single command written as text runs"` | passed | yes | new | - |
| event-commands | scenario | A failing run, a red run and a project-wide verify fire nothing | `npx vitest run tests/event-commands.test.ts -t "a failing run, a red run and a project-wide verify fire nothing"` | passed | yes | new | - |
| event-commands | scenario | block fires blocked and a lift fires nothing | `npx vitest run tests/event-commands.test.ts -t "block fires blocked and a lift or a refused block fires nothing"` | passed | yes | new | - |
| event-commands | scenario | archive fires archived and undo fires nothing | `npx vitest run tests/event-commands.test.ts -t "archive fires archived and undo or a second archive fires nothing"` | passed | yes | new | - |
| event-commands | scenario | approve fires approved | `npx vitest run tests/event-commands.test.ts -t "approve fires approved once"` | passed | yes | new | - |
| event-commands | scenario | approve --all fires once per approved change | `npx vitest run tests/event-commands.test.ts -t "approve --all fires approved once per approved change"` | passed | yes | new | - |
| event-commands | scenario | accept fires accepted | `npx vitest run tests/event-commands.test.ts -t "accept fires accepted once"` | passed | yes | new | - |
| event-commands | criterion | The payload is the event as JSON on stdin | The verified payload, The blocked payload, The archived payload, The approved and accepted payloads | passed | yes |  |  |
| event-commands | scenario | The verified payload | `npx vitest run tests/event-commands.test.ts -t "the verified payload carries the run's counts"` | passed | yes | new | - |
| event-commands | scenario | The blocked payload | `npx vitest run tests/event-commands.test.ts -t "the blocked payload carries the reason"` | passed | yes | new | - |
| event-commands | scenario | The archived payload | `npx vitest run tests/event-commands.test.ts -t "the archived payload carries the ledger line"` | passed | yes | new | - |
| event-commands | scenario | The approved and accepted payloads | `npx vitest run tests/event-commands.test.ts -t "approve fires approved once"`, `npx vitest run tests/event-commands.test.ts -t "accept fires accepted once"` | passed | yes | new | - |
| event-commands | criterion | A failing event command is a warning | A failing command is a warning and the next still runs, A command that does not exist, A succeeding command prints nothing, The warning keeps the last 20 lines, A config the step cannot read | passed | yes |  |  |
| event-commands | scenario | A failing command is a warning and the next still runs | `npx vitest run tests/event-commands.test.ts -t "a failing command is a warning and the next still runs"` | passed | yes | new | - |
| event-commands | scenario | A command that does not exist | `npx vitest run tests/event-commands.test.ts -t "a missing program is a warning"` | passed | yes | new | - |
| event-commands | scenario | A succeeding command prints nothing | `npx vitest run tests/event-commands.test.ts -t "a succeeding command prints nothing"` | passed | yes | new | - |
| event-commands | scenario | The warning keeps the last 20 lines | `npx vitest run tests/event-commands.test.ts -t "the warning keeps the last 20 lines of output"` | passed | yes | new | - |
| event-commands | scenario | A config the step cannot read | `npx vitest run tests/event-commands.test.ts -t "an on map the step cannot read is one warning"` | passed | yes | new | - |
| event-commands | criterion | An event command has the time limit of a check | A command past the limit is stopped, A command within the limit passes | passed | yes |  |  |
| event-commands | scenario | A command past the limit is stopped | `npx vitest run tests/event-commands.test.ts -t "a command past the time limit is stopped with what it started"` | passed | yes | new | - |
| event-commands | scenario | A command within the limit passes | `npx vitest run tests/event-commands.test.ts -t "a command within the time limit passes"` | passed | yes | new | - |
| event-commands | criterion | verify and archive list the event commands in JSON | verify --json lists each command, archive --json lists each command | passed | yes |  |  |
| event-commands | scenario | verify --json lists each command | `npx vitest run tests/event-commands.test.ts -t "verify --json lists the event commands that ran"` | passed | yes | new | - |
| event-commands | scenario | archive --json lists each command | `npx vitest run tests/event-commands.test.ts -t "archive --json lists the event commands that ran"` | passed | yes | new | - |
| event-commands | criterion | validate checks the on map | An unknown event key, Values that are not commands, Valid maps | passed | yes |  |  |
| event-commands | scenario | An unknown event key | `npx vitest run tests/event-commands.test.ts -t "validate reports an unknown event as an error with its line"` | passed | yes | new | - |
| event-commands | scenario | Values that are not commands | `npx vitest run tests/event-commands.test.ts -t "validate reports a value that is not a command"` | passed | yes | new | - |
| event-commands | scenario | Valid maps | `npx vitest run tests/event-commands.test.ts -t "validate accepts commands and lists"` | passed | yes | new | - |
| event-commands | criterion | The guard reports owner-event commands and the files they name | An added or changed owner-event command, Removed, reordered and agent-event commands, A file an owner-event command names, An npm script, Only the owner's label waives it | passed | yes |  |  |
| event-commands | scenario | An added or changed owner-event command | `npx vitest run tests/event-commands.test.ts -t "guard reports an added or changed owner-event command"` | passed | yes | new | - |
| event-commands | scenario | Removed, reordered and agent-event commands | `npx vitest run tests/event-commands.test.ts -t "guard passes removed and reordered commands and agent events"` | passed | yes | new | - |
| event-commands | scenario | A file an owner-event command names | `npx vitest run tests/event-commands.test.ts -t "guard reports a changed file an owner-event command names"` | passed | yes | new | - |
| event-commands | scenario | An npm script | `npx vitest run tests/event-commands.test.ts -t "guard names package.json for an npm script"` | passed | yes | new | - |
| event-commands | scenario | Only the owner's label waives it | `npx vitest run tests/event-commands.test.ts -t "only the owner-step label waives an owner-event finding"` | passed | yes | new | - |
| event-commands | criterion | A project without an on map is unchanged | No on map | passed | yes |  |  |
| event-commands | scenario | No on map | `npx vitest run tests/event-commands.test.ts -t "without an on map nothing changes"` | passed | yes | new | - |
| event-commands | criterion | The command runs as the step's runner | The step's environment | passed | yes |  |  |
| event-commands | scenario | The step's environment | `npx vitest run tests/event-commands.test.ts -t "an event command runs in the step's environment"` | passed | yes | new | - |
| event-commands | criterion | The record is written before the event fires | Commands read the records | passed | yes |  |  |
| event-commands | scenario | Commands read the records | `npx vitest run tests/event-commands.test.ts -t "an event command sees the step's records"` | passed | yes | new | - |
| event-commands | criterion | The documentation describes event commands | README and the config page | passed | yes |  |  |
| event-commands | scenario | README and the config page | `npx vitest run tests/event-commands.test.ts -t "the documentation describes event commands"` | passed | yes | new | - |
| event-commands | constraint | A project without an on map behaves as before | A project without an on map is unchanged | passed | yes |  |  |
| event-commands | constraint | Event commands run with the runner's permissions | The command runs as the step's runner, The documentation describes event commands | passed | yes |  |  |
| event-commands | constraint | Never an agent-settable bypass | The guard reports owner-event commands and the files they name | passed | yes |  |  |
| event-commands | constraint | Records are written before events fire | The record is written before the event fires | passed | yes |  |  |
| event-commands | constraint | No new runtime dependency | `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed | yes | new | - |
| event-commands | assumption | The payload's risk is the change's declared risk |  |  | yes |  |  |
| event-commands | assumption | The events key appears only with an on map |  |  | yes |  |  |
| event-commands | assumption | An unknown event key is an error, not a warning |  |  | yes |  |  |
| event-commands | assumption | The ledger line is given as JSON |  |  | yes |  |  |
| event-commands | assumption | A refused or broken on map at step time is one warning |  |  | yes |  |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/event-commands.test.ts -t "verified runs each command in order from the project root"` | passed | 0 | 978 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a single command written as text runs"` | passed | 0 | 800 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a failing run, a red run and a project-wide verify fire nothing"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "block fires blocked and a lift or a refused block fires nothing"` | passed | 0 | 957 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "archive fires archived and undo or a second archive fires nothing"` | passed | 0 | 1071 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "approve fires approved once"` | passed | 0 | 848 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "approve --all fires approved once per approved change"` | passed | 0 | 1025 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "accept fires accepted once"` | passed | 0 | 872 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the verified payload carries the run's counts"` | passed | 0 | 827 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the blocked payload carries the reason"` | passed | 0 | 813 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the archived payload carries the ledger line"` | passed | 0 | 850 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a failing command is a warning and the next still runs"` | passed | 0 | 962 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a missing program is a warning"` | passed | 0 | 915 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a succeeding command prints nothing"` | passed | 0 | 859 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the warning keeps the last 20 lines of output"` | passed | 0 | 1019 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "an on map the step cannot read is one warning"` | passed | 0 | 805 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a command past the time limit is stopped with what it started"` | passed | 0 | 5841 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "a command within the time limit passes"` | passed | 0 | 1378 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "verify --json lists the event commands that ran"` | passed | 0 | 1117 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "archive --json lists the event commands that ran"` | passed | 0 | 880 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "validate reports an unknown event as an error with its line"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "validate reports a value that is not a command"` | passed | 0 | 725 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "validate accepts commands and lists"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "guard reports an added or changed owner-event command"` | passed | 0 | 801 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "guard passes removed and reordered commands and agent events"` | passed | 0 | 796 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "guard reports a changed file an owner-event command names"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "guard names package.json for an npm script"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "only the owner-step label waives an owner-event finding"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "without an on map nothing changes"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "an event command runs in the step's environment"` | passed | 0 | 840 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "an event command sees the step's records"` | passed | 0 | 1125 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the documentation describes event commands"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 694 ms | 1 |

## Dropped checks

None.

## Failures

None.
