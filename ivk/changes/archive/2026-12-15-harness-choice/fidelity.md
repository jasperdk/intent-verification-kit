# Fidelity: harness-choice

Verified: run 4 at 2026-12-15T02:35:46.965Z, 23 of 23 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| harness-choice | outcome | A project names its harnesses | The choice is a list in config.yaml | passed | yes |  |  |
| harness-choice | outcome | Only chosen harnesses are acted on | Only chosen harnesses are installed, reported and noted, Hooks status names the choice | passed | yes |  |  |
| harness-choice | outcome | No choice means what a project has today | No choice is the adapters' default | passed | yes |  |  |
| harness-choice | outcome | A file two harnesses share is written once | A shared file is written once | passed | yes |  |  |
| harness-choice | outcome | The documentation says how to choose | The documentation describes the choice | passed | yes |  |  |
| harness-choice | criterion | The choice is a list in config.yaml | The named adapter is the one acted on, A name the package has no adapter for, A value that is not a list of names, A choice the commands cannot read | passed | yes |  |  |
| harness-choice | scenario | The named adapter is the one acted on | `npx vitest run tests/hooks/harness-choice.test.ts -t "the adapters named in config.yaml are the ones acted on"` | passed | yes | new | run 1 |
| harness-choice | scenario | A name the package has no adapter for | `npx vitest run tests/hooks/harness-choice.test.ts -t "validate reports a name the package has no adapter for"` | passed | yes | new | run 1 |
| harness-choice | scenario | A value that is not a list of names | `npx vitest run tests/hooks/harness-choice.test.ts -t "validate refuses a value that is not a list of names"` | passed | yes | new | run 1 |
| harness-choice | scenario | A choice the commands cannot read | `npx vitest run tests/hooks/harness-choice.test.ts -t "a command that acts on the choice refuses one it cannot read and writes nothing"` | passed | yes | new | run 1 |
| harness-choice | criterion | Only chosen harnesses are installed, reported and noted | Hooks status, Skills, Validate's hook warnings, Init's notes | passed | yes |  |  |
| harness-choice | scenario | Hooks status | `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status lists the hooks of chosen harnesses only"` | passed | yes | new | run 1 |
| harness-choice | scenario | Skills | `npx vitest run tests/hooks/harness-choice.test.ts -t "skills install and status cover chosen harnesses only"` | passed | yes | new | run 1 |
| harness-choice | scenario | Validate's hook warnings | `npx vitest run tests/hooks/harness-choice.test.ts -t "validate warns about the hooks of chosen harnesses only"` | passed | yes | new | run 1 |
| harness-choice | scenario | Init's notes | `npx vitest run tests/hooks/harness-choice.test.ts -t "init notes only the instruction files of chosen harnesses"` | passed | yes | new | run 1 |
| harness-choice | criterion | Hooks status names the choice | A project that chose Claude Code | passed | yes |  |  |
| harness-choice | scenario | A project that chose Claude Code | `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status names the chosen harnesses and what the others rely on"` | passed | yes | new | run 1 |
| harness-choice | criterion | No choice is the adapters' default | The adapters say what the default is, An empty list, What a project without a choice gets | passed | yes |  |  |
| harness-choice | scenario | The adapters say what the default is | `npx vitest run tests/hooks/harness-choice.test.ts -t "the default comes from the adapters"` | passed | yes | new | run 1 |
| harness-choice | scenario | An empty list | `npx vitest run tests/hooks/harness-choice.test.ts -t "an empty list is no choice"` | passed | yes | new | run 1 |
| harness-choice | scenario | What a project without a choice gets | `npx vitest run tests/hooks/harness-choice.test.ts -t "without a choice the hooks, skill and notes are those of today"` | passed | yes | baseline | baseline |
| harness-choice | criterion | A shared file is written once | A shared hook file, A shared skill file, Two harnesses that disagree on a shared file | passed | yes |  |  |
| harness-choice | scenario | A shared hook file | `npx vitest run tests/hooks/harness-choice.test.ts -t "a hook file two chosen harnesses share holds the hooks of both"` | passed | yes | new | run 1 |
| harness-choice | scenario | A shared skill file | `npx vitest run tests/hooks/harness-choice.test.ts -t "a skill file two chosen harnesses share is written once and listed once"` | passed | yes | new | run 1 |
| harness-choice | scenario | Two harnesses that disagree on a shared file | `npx vitest run tests/hooks/harness-choice.test.ts -t "two chosen harnesses that disagree on a shared skill file are refused and nothing is written"` | passed | yes | new | run 1 |
| harness-choice | criterion | The hooks refuse dropping a harness | An edit that drops a harness, An edit the hook cannot read | passed | yes |  |  |
| harness-choice | scenario | An edit that drops a harness | `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook refuses an edit that drops a chosen harness"` | passed | yes | new | run 1 |
| harness-choice | scenario | An edit the hook cannot read | `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook fails closed on a config.yaml edit it cannot read"` | passed | yes | new | run 1 |
| harness-choice | criterion | The guard reports dropping a harness | A branch that drops a harness | passed | yes |  |  |
| harness-choice | scenario | A branch that drops a harness | `npx vitest run tests/hooks/harness-choice.test.ts -t "the guard reports a branch that drops a chosen harness"` | passed | yes | new | run 1 |
| harness-choice | criterion | Harness files stay protected | Claude Code's settings after Claude Code is no longer chosen | passed | yes |  |  |
| harness-choice | scenario | Claude Code's settings after Claude Code is no longer chosen | `npx vitest run tests/hooks/harness-choice.test.ts -t "the files of a harness that is not chosen stay protected"` | passed | yes | baseline | baseline |
| harness-choice | criterion | Install never deletes | A harness taken out of the choice | passed | yes |  |  |
| harness-choice | scenario | A harness taken out of the choice | `npx vitest run tests/hooks/harness-choice.test.ts -t "install leaves the files of a harness that is no longer chosen"` | passed | yes | baseline | baseline |
| harness-choice | criterion | The documentation describes the choice | The pages | passed | yes |  |  |
| harness-choice | scenario | The pages | `npx vitest run tests/hooks/harness-choice.test.ts -t "the hooks page, the command pages and the file formats describe the choice"` | passed | yes | new | run 1 |
| harness-choice | constraint | Dropping a harness is never quiet | The hooks refuse dropping a harness, The guard reports dropping a harness, Harness files stay protected | passed | yes |  |  |
| harness-choice | constraint | Nothing under src/ names a harness | No choice is the adapters' default, `npx vitest run tests/loop/no-harness.test.ts -t "no file under src/ names a harness or reads its environment"` | passed | yes | baseline | baseline |
| harness-choice | constraint | Install never deletes | Install never deletes | passed | yes |  |  |
| harness-choice | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies: the runtime dependencies are commander and yaml only"` | passed | yes | baseline | baseline |
| harness-choice | assumption | An empty list is no choice |  |  | yes |  |  |
| harness-choice | assumption | The hooks status line appears only with a choice |  |  | yes |  |  |
| harness-choice | assumption | The guard finding is the owner's to waive |  |  | yes |  |  |
| harness-choice | assumption | Shell writes to config.yaml are refused |  |  | yes |  |  |
| harness-choice | assumption | Unknown names count when judging a drop |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- harness-choice / scenario / What a project without a choice gets: a project without a choice gets Claude Code's hooks, skill and notes today; this change must keep exactly that
- harness-choice / scenario / Claude Code's settings after Claude Code is no longer chosen: the hooks and the guard protect every shipped adapter's files today; the choice must not narrow that
- harness-choice / scenario / A harness taken out of the choice: install deletes no harness's files today; acting only on the chosen ones must keep that
- harness-choice / constraint / Nothing under src/ names a harness: no file under src/ names a harness today; the default and the names now come from the adapters and the config, and this keeps it so
- harness-choice / constraint / No new runtime dependency: the runtime dependencies are commander and yaml today; this change adds none

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the adapters named in config.yaml are the ones acted on"` | passed | 0 | 1269 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "validate reports a name the package has no adapter for"` | passed | 0 | 1017 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "validate refuses a value that is not a list of names"` | passed | 0 | 1317 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a command that acts on the choice refuses one it cannot read and writes nothing"` | passed | 0 | 1386 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status lists the hooks of chosen harnesses only"` | passed | 0 | 2576 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "skills install and status cover chosen harnesses only"` | passed | 0 | 2146 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "validate warns about the hooks of chosen harnesses only"` | passed | 0 | 3247 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "init notes only the instruction files of chosen harnesses"` | passed | 0 | 2419 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status names the chosen harnesses and what the others rely on"` | passed | 0 | 1891 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the default comes from the adapters"` | passed | 0 | 1406 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "an empty list is no choice"` | passed | 0 | 2227 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "without a choice the hooks, skill and notes are those of today"` | passed | 0 | 1517 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a hook file two chosen harnesses share holds the hooks of both"` | passed | 0 | 1077 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a skill file two chosen harnesses share is written once and listed once"` | passed | 0 | 1016 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "two chosen harnesses that disagree on a shared skill file are refused and nothing is written"` | passed | 0 | 1004 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook refuses an edit that drops a chosen harness"` | passed | 0 | 754 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook fails closed on a config.yaml edit it cannot read"` | passed | 0 | 755 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the guard reports a branch that drops a chosen harness"` | passed | 0 | 843 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the files of a harness that is not chosen stay protected"` | passed | 0 | 979 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "install leaves the files of a harness that is no longer chosen"` | passed | 0 | 1374 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the hooks page, the command pages and the file formats describe the choice"` | passed | 0 | 720 ms | 1 |
| `npx vitest run tests/loop/no-harness.test.ts -t "no file under src/ names a harness or reads its environment"` | passed | 0 | 700 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies: the runtime dependencies are commander and yaml only"` | passed | 0 | 676 ms | 1 |

## Dropped checks

None.

## Failures

None.
