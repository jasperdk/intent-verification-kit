# Fidelity: publish-providers

Verified: run 6 at 2026-12-10T13:58:47.165Z, 30 of 30 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| owner-step-publishing | outcome | The publish route is a setting | publish.via chooses the route of an owner step | passed | yes |  |  |
| owner-step-publishing | outcome | A publish command gets the step as JSON on stdin | The publish command reads the step as JSON | passed | yes |  |  |
| owner-step-publishing | outcome | The outcome of a publish command is reported | The step reports how the publish command ended | passed | yes |  |  |
| owner-step-publishing | outcome | The setting is checked | validate checks the publish map | passed | yes |  |  |
| owner-step-publishing | outcome | An agent cannot change the route | The guard reports a changed route | passed | yes |  |  |
| owner-step-publishing | outcome | The README has a recipe for one other host | The documentation describes the routes | passed | yes |  |  |
| owner-step-publishing | criterion | publish.via chooses the route of an owner step | none prints the commands, command runs the publish command, github is what a project without the setting gets, --no-pr wins over every setting, A project outside git, A setting that cannot be used | passed | yes |  |  |
| owner-step-publishing | scenario | none prints the commands | `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | command runs the publish command | `npx vitest run tests/publish-providers.test.ts -t "publish.via command runs the publish command and nothing else publishes"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | github is what a project without the setting gets | `npx vitest run tests/publish-providers.test.ts -t "publish.via github opens the labelled pull request"` | passed | yes | baseline | baseline |
| owner-step-publishing | scenario | --no-pr wins over every setting | `npx vitest run tests/publish-providers.test.ts -t "the no-pr option prints the commands whatever the route is"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | A project outside git | `npx vitest run tests/publish-providers.test.ts -t "the command route works outside a git repository"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | A setting that cannot be used | `npx vitest run tests/publish-providers.test.ts -t "an unusable publish setting stops the step before it asks"` | passed | yes | new | run 2 |
| owner-step-publishing | criterion | The publish command reads the step as JSON | The payload of an approval, A change new to the default branch, Every owner step, A branch name already taken | passed | yes |  |  |
| owner-step-publishing | scenario | The payload of an approval | `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | A change new to the default branch | `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | Every owner step | `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | A branch name already taken | `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"` | passed | yes | new | run 2 |
| owner-step-publishing | criterion | The step reports how the publish command ended | The command fails, The program is not there, The command runs out of time, Long output | passed | yes |  |  |
| owner-step-publishing | scenario | The command fails | `npx vitest run tests/publish-providers.test.ts -t "a failing publish command is reported and the decision stands"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | The program is not there | `npx vitest run tests/publish-providers.test.ts -t "a missing publish program is reported"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | The command runs out of time | `npx vitest run tests/publish-providers.test.ts -t "a publish command past the time limit is stopped and reported"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | Long output | `npx vitest run tests/publish-providers.test.ts -t "the report shows the last 20 lines of output"` | passed | yes | new | run 2 |
| owner-step-publishing | criterion | validate checks the publish map | Values that are refused, Values that pass, The published schema agrees | passed | yes |  |  |
| owner-step-publishing | scenario | Values that are refused | `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | Values that pass | `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes and warns about an unknown key"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | The published schema agrees | `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"` | passed | yes | new | run 2 |
| owner-step-publishing | criterion | The guard reports a changed route | The setting changes, A file the command names, An npm script, Only the owner's label waives it, A config that cannot be read | passed | yes |  |  |
| owner-step-publishing | scenario | The setting changes | `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed publish route or command"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | A file the command names | `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed file the publish command names"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | An npm script | `npx vitest run tests/publish-providers.test.ts -t "guard names package.json when the publish command is an npm script"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | Only the owner's label waives it | `npx vitest run tests/publish-providers.test.ts -t "only the owner-step label waives a changed publish route"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | A config that cannot be read | `npx vitest run tests/publish-providers.test.ts -t "guard reports a head whose publish route cannot be read"` | passed | yes | new | run 2 |
| owner-step-publishing | criterion | The documentation describes the routes | README and the pages, The recipe works | passed | yes |  |  |
| owner-step-publishing | scenario | README and the pages | `npx vitest run tests/publish-providers.test.ts -t "the documentation describes the publish routes"` | passed | yes | new | run 2 |
| owner-step-publishing | scenario | The recipe works | `npx vitest run tests/publish-providers.test.ts -t "the GitLab recipe publishes an approval"` | passed | yes | new | run 2 |
| owner-step-publishing | criterion | Nothing is published before a person answered | No terminal, no answer, then an answer | passed | yes |  |  |
| owner-step-publishing | scenario | No terminal, no answer, then an answer | `npx vitest run tests/publish-providers.test.ts -t "the publish command runs only after a person answered"` | passed | yes | new | run 2 |
| owner-step-publishing | criterion | The record is written before the publish command runs | The command reads the records | passed | yes |  |  |
| owner-step-publishing | scenario | The command reads the records | `npx vitest run tests/publish-providers.test.ts -t "a publish command sees the records already written"` | passed | yes | new | run 2 |
| owner-step-publishing | criterion | A project without the setting is unchanged | The github route and its fallbacks, validate and the guard | passed | yes |  |  |
| owner-step-publishing | scenario | The github route and its fallbacks | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`, `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed | yes | baseline | baseline |
| owner-step-publishing | scenario | validate and the guard | `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"` | passed | yes | baseline | baseline |
| owner-step-publishing | constraint | Publishing only after a person answered | Nothing is published before a person answered | passed | yes |  |  |
| owner-step-publishing | constraint | A project without the setting behaves as before | A project without the setting is unchanged | passed | yes |  |  |
| owner-step-publishing | constraint | The owner's label stays unforgeable | The guard reports a changed route | passed | yes |  |  |
| owner-step-publishing | constraint | Records are written before publishing | The record is written before the publish command runs | passed | yes |  |  |
| owner-step-publishing | constraint | No new runtime dependency | `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed | yes | baseline | baseline |
| owner-step-publishing | assumption | A setting the step cannot use is refused before asking |  |  | yes |  |  |
| owner-step-publishing | assumption | The command is the one read when the step starts |  |  | yes |  |  |
| owner-step-publishing | assumption | The files are those the github route would commit |  |  | yes |  |  |
| owner-step-publishing | assumption | The command route reads git and changes nothing in it |  |  | yes |  |  |
| owner-step-publishing | assumption | The guard compares the keys as written |  |  | yes |  |  |
| owner-step-publishing | assumption | An empty value is refused |  |  | yes |  |  |
| owner-step-publishing | assumption | The README names the setting and the page holds the detail |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing.

## Baselines

- owner-step-publishing / scenario / github is what a project without the setting gets: this is the only route before this change; the check guards that naming it keeps it
- owner-step-publishing / scenario / The github route and its fallbacks: these tests describe the route as it was before the setting existed
- owner-step-publishing / scenario / validate and the guard: nothing reads the key before this change; the check guards that its absence stays silent
- owner-step-publishing / constraint / No new runtime dependency: the two dependencies are the ones the project has; this change adds none

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands"` | passed | 0 | 2539 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via command runs the publish command and nothing else publishes"` | passed | 0 | 1127 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "publish.via github opens the labelled pull request"` | passed | 0 | 1313 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the no-pr option prints the commands whatever the route is"` | passed | 0 | 1183 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the command route works outside a git repository"` | passed | 0 | 828 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "an unusable publish setting stops the step before it asks"` | passed | 0 | 1227 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the payload of an approval matches the github route"` | passed | 0 | 1480 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the payload of a change new to the default branch names its approved files"` | passed | 0 | 1161 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "each owner step names itself and its changes in the payload"` | passed | 0 | 3567 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the branch name in the payload is one not taken"` | passed | 0 | 2500 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a failing publish command is reported and the decision stands"` | passed | 0 | 2430 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a missing publish program is reported"` | passed | 0 | 1996 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a publish command past the time limit is stopped and reported"` | passed | 0 | 3842 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the report shows the last 20 lines of output"` | passed | 0 | 2245 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"` | passed | 0 | 1252 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes and warns about an unknown key"` | passed | 0 | 1225 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"` | passed | 0 | 1059 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed publish route or command"` | passed | 0 | 986 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a changed file the publish command names"` | passed | 0 | 1080 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard names package.json when the publish command is an npm script"` | passed | 0 | 1000 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "only the owner-step label waives a changed publish route"` | passed | 0 | 1039 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "guard reports a head whose publish route cannot be read"` | passed | 0 | 1007 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the documentation describes the publish routes"` | passed | 0 | 1094 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the GitLab recipe publishes an approval"` | passed | 0 | 2158 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "the publish command runs only after a person answered"` | passed | 0 | 1597 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "a publish command sees the records already written"` | passed | 0 | 2538 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 1637 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed | 0 | 2173 ms | 1 |
| `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"` | passed | 0 | 854 ms | 1 |
| `npx vitest run tests/event-commands.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 824 ms | 1 |

## Dropped checks

None.

## Failures

None.
