# Fidelity: fixture-dev-null

Verified: run 3 at 2026-12-26T04:15:34.241Z, 41 of 41 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| harness-choice | outcome | A project names its harnesses | The choice is a list in config.yaml | passed |  |  |  |
| harness-choice | outcome | Only chosen harnesses are acted on | Only chosen harnesses are installed, reported and noted, Hooks status names the choice | passed |  |  |  |
| harness-choice | outcome | No choice means what a project has today | No choice is the adapters' default | passed |  |  |  |
| harness-choice | outcome | A file two harnesses share is written once | A shared file is written once | passed |  |  |  |
| harness-choice | outcome | The documentation says how to choose | The documentation describes the choice | passed |  |  |  |
| harness-choice | outcome | A fixture's settings are its own | A fixture's config is not the project's | passed |  |  |  |
| harness-choice | outcome | A shell write inside the temporary folder passes | Only a shell write inside the temporary folder passes | passed | yes |  |  |
| harness-choice | outcome | The documentation says what a test may do | The documentation says what a test may do | passed | yes |  |  |
| harness-choice | criterion | The choice is a list in config.yaml | The named adapter is the one acted on, A name the package has no adapter for, A value that is not a list of names, A choice the commands cannot read | passed |  |  |  |
| harness-choice | scenario | The named adapter is the one acted on | `npx vitest run tests/hooks/harness-choice.test.ts -t "the adapters named in config.yaml are the ones acted on"` | passed |  | regression | regression |
| harness-choice | scenario | A name the package has no adapter for | `npx vitest run tests/hooks/harness-choice.test.ts -t "validate reports a name the package has no adapter for"` | passed |  | regression | regression |
| harness-choice | scenario | A value that is not a list of names | `npx vitest run tests/hooks/harness-choice.test.ts -t "validate refuses a value that is not a list of names"` | passed |  | regression | regression |
| harness-choice | scenario | A choice the commands cannot read | `npx vitest run tests/hooks/harness-choice.test.ts -t "a command that acts on the choice refuses one it cannot read and writes nothing"` | passed |  | regression | regression |
| harness-choice | criterion | Only chosen harnesses are installed, reported and noted | Hooks status, Skills, Validate's hook warnings, Init's notes | passed |  |  |  |
| harness-choice | scenario | Hooks status | `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status lists the hooks of chosen harnesses only"` | passed |  | regression | regression |
| harness-choice | scenario | Skills | `npx vitest run tests/hooks/harness-choice.test.ts -t "skills install and status cover chosen harnesses only"` | passed |  | regression | regression |
| harness-choice | scenario | Validate's hook warnings | `npx vitest run tests/hooks/harness-choice.test.ts -t "validate warns about the hooks of chosen harnesses only"` | passed |  | regression | regression |
| harness-choice | scenario | Init's notes | `npx vitest run tests/hooks/harness-choice.test.ts -t "init notes only the instruction files of chosen harnesses"` | passed |  | regression | regression |
| harness-choice | criterion | Hooks status names the choice | A project that chose Claude Code | passed |  |  |  |
| harness-choice | scenario | A project that chose Claude Code | `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status names the chosen harnesses and what the others rely on"` | passed |  | regression | regression |
| harness-choice | criterion | No choice is the adapters' default | The adapters say what the default is, An empty list, What a project without a choice gets | passed |  |  |  |
| harness-choice | scenario | The adapters say what the default is | `npx vitest run tests/hooks/harness-choice.test.ts -t "the default comes from the adapters"` | passed |  | regression | regression |
| harness-choice | scenario | An empty list | `npx vitest run tests/hooks/harness-choice.test.ts -t "an empty list is no choice"` | passed |  | regression | regression |
| harness-choice | scenario | What a project without a choice gets | `npx vitest run tests/hooks/harness-choice.test.ts -t "without a choice the hooks, skill and notes are those of today"` | passed |  | regression | regression |
| harness-choice | criterion | A shared file is written once | A shared hook file, A shared skill file, Two harnesses that disagree on a shared file | passed |  |  |  |
| harness-choice | scenario | A shared hook file | `npx vitest run tests/hooks/harness-choice.test.ts -t "a hook file two chosen harnesses share holds the hooks of both"` | passed |  | regression | regression |
| harness-choice | scenario | A shared skill file | `npx vitest run tests/hooks/harness-choice.test.ts -t "a skill file two chosen harnesses share is written once and listed once"` | passed |  | regression | regression |
| harness-choice | scenario | Two harnesses that disagree on a shared file | `npx vitest run tests/hooks/harness-choice.test.ts -t "two chosen harnesses that disagree on a shared skill file are refused and nothing is written"` | passed |  | regression | regression |
| harness-choice | criterion | The hooks refuse dropping a harness | An edit that drops a harness, An edit the hook cannot read | passed |  |  |  |
| harness-choice | scenario | An edit that drops a harness | `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook refuses an edit that drops a chosen harness"` | passed |  | regression | regression |
| harness-choice | scenario | An edit the hook cannot read | `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook fails closed on a config.yaml edit it cannot read"` | passed |  | regression | regression |
| harness-choice | criterion | The guard reports dropping a harness | A branch that drops a harness | passed |  |  |  |
| harness-choice | scenario | A branch that drops a harness | `npx vitest run tests/hooks/harness-choice.test.ts -t "the guard reports a branch that drops a chosen harness"` | passed |  | regression | regression |
| harness-choice | criterion | Harness files stay protected | Claude Code's settings after Claude Code is no longer chosen | passed |  |  |  |
| harness-choice | scenario | Claude Code's settings after Claude Code is no longer chosen | `npx vitest run tests/hooks/harness-choice.test.ts -t "the files of a harness that is not chosen stay protected"` | passed |  | regression | regression |
| harness-choice | criterion | Install never deletes | A harness taken out of the choice | passed |  |  |  |
| harness-choice | scenario | A harness taken out of the choice | `npx vitest run tests/hooks/harness-choice.test.ts -t "install leaves the files of a harness that is no longer chosen"` | passed |  | regression | regression |
| harness-choice | criterion | The documentation describes the choice | The pages | passed |  |  |  |
| harness-choice | scenario | The pages | `npx vitest run tests/hooks/harness-choice.test.ts -t "the hooks page, the command pages and the file formats describe the choice"` | passed |  | regression | regression |
| harness-choice | criterion | A fixture's config is not the project's | A fixture with weaker settings | passed |  |  |  |
| harness-choice | scenario | A fixture with weaker settings | `npx vitest run tests/hooks/harness-choice.test.ts -t "a fixture's config.yaml is not the project's"` | passed |  | regression | regression |
| harness-choice | criterion | Only a shell write inside the temporary folder passes | Writes inside the temporary folder, Writes outside it keep today's refusal, The project's file reached from inside the temporary folder, A link or move earlier on the same command line, The null device beside a fixture write | passed | yes |  |  |
| harness-choice | scenario | Writes inside the temporary folder | `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml inside the temporary folder passes"` | passed |  | regression | regression |
| harness-choice | scenario | Writes outside it keep today's refusal | `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml outside the temporary folder keeps today's refusal"` | passed |  | regression | regression |
| harness-choice | scenario | The project's file reached from inside the temporary folder | `npx vitest run tests/hooks/harness-choice.test.ts -t "the project's config.yaml reached from inside the temporary folder is refused"` | passed |  | regression | regression |
| harness-choice | scenario | A link or move earlier on the same command line | `npx vitest run tests/hooks/harness-choice.test.ts -t "a link or move earlier on the same command line keeps the fixture case refused"` | passed |  | regression | regression |
| harness-choice | scenario | The null device beside a fixture write | `npx vitest run tests/hooks/harness-choice.test.ts -t "a redirect to or from /dev/null beside a fixture write passes"` | passed | yes | new | run 1 |
| harness-choice | criterion | The documentation says what a test may do | The pages say it | passed | yes |  |  |
| harness-choice | scenario | The pages say it | `npx vitest run tests/docs.test.ts -t "the hooks page and the README say what a test may write in a fixture's config.yaml"` | passed | yes | new | run 1 |
| harness-choice | constraint | Dropping a harness is never quiet | The hooks refuse dropping a harness, The guard reports dropping a harness, Harness files stay protected | passed |  |  |  |
| harness-choice | constraint | Nothing under src/ names a harness | No choice is the adapters' default, `npx vitest run tests/loop/no-harness.test.ts -t "no file under src/ names a harness or reads its environment"` | passed |  | regression | regression |
| harness-choice | constraint | Install never deletes | Install never deletes | passed |  |  |  |
| harness-choice | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies: the runtime dependencies are commander and yaml only"` | passed |  | regression | regression |
| harness-choice | constraint | Nothing else that main refuses passes | `npx vitest run tests/hooks/harness-choice.test.ts -t "no shell write outside the temporary-folder case that the default branch refuses passes"` | passed |  | regression | regression |
| harness-choice | assumption | An empty list is no choice |  |  |  |  |  |
| harness-choice | assumption | The hooks status line appears only with a choice |  |  |  |  |  |
| harness-choice | assumption | The guard finding is the owner's to waive |  |  |  |  |  |
| harness-choice | assumption | Shell writes to config.yaml are refused |  |  |  |  |  |
| harness-choice | assumption | Unknown names count when judging a drop |  |  |  |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Follows are fixed stages of one run | project | current | `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: harness-choice#R12 "Only a shell write inside the temporary folder passes"
- Revises criterion: harness-choice#R13 "The documentation says what a test may do"

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the adapters named in config.yaml are the ones acted on"` | passed | 0 | 5087 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "validate reports a name the package has no adapter for"` | passed | 0 | 5495 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "validate refuses a value that is not a list of names"` | passed | 0 | 6571 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a command that acts on the choice refuses one it cannot read and writes nothing"` | passed | 0 | 6003 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status lists the hooks of chosen harnesses only"` | passed | 0 | 4670 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "skills install and status cover chosen harnesses only"` | passed | 0 | 5702 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "validate warns about the hooks of chosen harnesses only"` | passed | 0 | 5275 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "init notes only the instruction files of chosen harnesses"` | passed | 0 | 4899 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "hooks status names the chosen harnesses and what the others rely on"` | passed | 0 | 5286 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the default comes from the adapters"` | passed | 0 | 4031 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "an empty list is no choice"` | passed | 0 | 6293 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "without a choice the hooks, skill and notes are those of today"` | passed | 0 | 6308 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a hook file two chosen harnesses share holds the hooks of both"` | passed | 0 | 4240 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a skill file two chosen harnesses share is written once and listed once"` | passed | 0 | 4351 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "two chosen harnesses that disagree on a shared skill file are refused and nothing is written"` | passed | 0 | 4206 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook refuses an edit that drops a chosen harness"` | passed | 0 | 3658 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the hook fails closed on a config.yaml edit it cannot read"` | passed | 0 | 3701 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the guard reports a branch that drops a chosen harness"` | passed | 0 | 4136 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the files of a harness that is not chosen stay protected"` | passed | 0 | 4120 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "install leaves the files of a harness that is no longer chosen"` | passed | 0 | 5943 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the hooks page, the command pages and the file formats describe the choice"` | passed | 0 | 3439 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a fixture's config.yaml is not the project's"` | passed | 0 | 6667 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml inside the temporary folder passes"` | passed | 0 | 4321 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml outside the temporary folder keeps today's refusal"` | passed | 0 | 4340 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "the project's config.yaml reached from inside the temporary folder is refused"` | passed | 0 | 4263 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a link or move earlier on the same command line keeps the fixture case refused"` | passed | 0 | 6287 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "a redirect to or from /dev/null beside a fixture write passes"` | passed | 0 | 4785 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the hooks page and the README say what a test may write in a fixture's config.yaml"` | passed | 0 | 3197 ms | 1 |
| `npx vitest run tests/loop/no-harness.test.ts -t "no file under src/ names a harness or reads its environment"` | passed | 0 | 1913 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies: the runtime dependencies are commander and yaml only"` | passed | 0 | 1885 ms | 1 |
| `npx vitest run tests/hooks/harness-choice.test.ts -t "no shell write outside the temporary-folder case that the default branch refuses passes"` | passed | 0 | 4896 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 4003 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4043 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 2730 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3816 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6463 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3167 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4582 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3016 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4510 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2704 ms | 1 |

## Dropped checks

None.

## Failures

None.
