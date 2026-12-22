# Fidelity: build-identity

Verified: run 5 at 2026-12-22T01:39:26.918Z, 31 of 31 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| build-identity | outcome | The pack command stamps the kit | The pack command stamps the version with the commit | passed | yes |  |  |
| build-identity | outcome | ivk --version says which build | ivk --version answers with the build | passed | yes |  |  |
| build-identity | outcome | The documentation shows it | The documentation says how to pack and what the identity is | passed | yes |  |  |
| build-identity | criterion | The pack command stamps the version with the commit | A clean commit, A modified tree, What counts as modified, A tree git status does not show in full, A git environment from outside, Different builds get different names, Outside a git checkout, The project's lockfile shows it, Wrong usage | passed | yes |  |  |
| build-identity | scenario | A clean commit | `npx vitest run tests/build-identity.test.ts -t "build-identity: a clean commit packs stamped with the commit"` | passed | yes | new | run 1 |
| build-identity | scenario | A modified tree | `npx vitest run tests/build-identity.test.ts -t "build-identity: a modified tree packs stamped modified"` | passed | yes | new | run 1 |
| build-identity | scenario | What counts as modified | `npx vitest run tests/build-identity.test.ts -t "build-identity: a change counts when it reaches the pack"` | passed | yes | new | run 1 |
| build-identity | scenario | A tree git status does not show in full | `npx vitest run tests/build-identity.test.ts -t "build-identity: a tree git status does not show in full is modified"` | passed | yes | new | run 3 |
| build-identity | scenario | A git environment from outside | `npx vitest run tests/build-identity.test.ts -t "build-identity: a git environment from outside is not the kit's"` | passed | yes | new | run 3 |
| build-identity | scenario | Different builds get different names | `npx vitest run tests/build-identity.test.ts -t "build-identity: two commits and a change give three names"` | passed | yes | new | run 1 |
| build-identity | scenario | Outside a git checkout | `npx vitest run tests/build-identity.test.ts -t "build-identity: outside its own git checkout the pack is unstamped"` | passed | yes | new | run 1 |
| build-identity | scenario | The project's lockfile shows it | `npx vitest run tests/build-identity.test.ts -t "build-identity: npm ls and the lockfile show the stamp"` | passed | yes | new | run 1 |
| build-identity | scenario | Wrong usage | `npx vitest run tests/build-identity.test.ts -t "build-identity: pack without one folder is wrong usage"` | passed | yes | new | run 1 |
| build-identity | criterion | ivk --version answers with the build | A stamped kit, A kit without a stamp, A clone answers from its last build, A record that cannot be read | passed | yes |  |  |
| build-identity | scenario | A stamped kit | `npx vitest run tests/build-identity.test.ts -t "build-identity: a stamped kit answers with its stamp"` | passed | yes | new | run 1 |
| build-identity | scenario | A kit without a stamp | `npx vitest run tests/build-identity.test.ts -t "build-identity: a kit without a stamp answers plain and unknown"` | passed | yes | new | run 1 |
| build-identity | scenario | A clone answers from its last build | `npx vitest run tests/build-identity.test.ts -t "build-identity: a clone answers from its last build"` | passed | yes | new | run 1 |
| build-identity | scenario | A record that cannot be read | `npx vitest run tests/build-identity.test.ts -t "build-identity: a broken record answers unknown"` | passed | yes | new | run 1 |
| build-identity | criterion | The documentation says how to pack and what the identity is | The pages say it | passed | yes |  |  |
| build-identity | scenario | The pages say it | `npx vitest run tests/build-identity.test.ts -t "build-identity: the README and the hooks page show it"` | passed | yes | new | run 1 |
| build-identity | criterion | Packing changes nothing in the clone | Passed, failed and stopped, Nothing per merge in the repository | passed | yes |  |  |
| build-identity | scenario | Passed, failed and stopped | `npx vitest run tests/build-identity.test.ts -t "build-identity: a pack that passes, fails or is stopped leaves the clone as it was"` | passed | yes | new | run 3 |
| build-identity | scenario | Nothing per merge in the repository | `npx vitest run tests/build-identity.test.ts -t "build-identity: the repository carries no build identity"` | passed | yes | new | run 1 |
| build-identity | criterion | Comparisons see the plain version | The plain version of a stamp, No decision reads it | passed | yes |  |  |
| build-identity | scenario | The plain version of a stamp | `npx vitest run tests/build-identity.test.ts -t "build-identity: the plain version drops the build metadata"` | passed | yes | new | run 1 |
| build-identity | scenario | No decision reads it | `npx vitest run tests/build-identity.test.ts -t "build-identity: only --version reads the identity"` | passed | yes | new | run 1 |
| build-identity | criterion | A publish carries the plain version | A plain pack of a built clone, The release check | passed | yes |  |  |
| build-identity | scenario | A plain pack of a built clone | `npx vitest run tests/build-identity.test.ts -t "build-identity: a plain pack carries the plain version and no record"` | passed | yes | new | run 1 |
| build-identity | scenario | The release check | `npx vitest run tests/prepublish.test.ts -t "prepublish: from an unbuilt clone it builds dist from scratch and checks the packed CLI in a new project"` | passed | yes | baseline | baseline |
| build-identity | criterion | The kit answers without git | No git on the path, Other commands as before | passed | yes |  |  |
| build-identity | scenario | No git on the path | `npx vitest run tests/build-identity.test.ts -t "build-identity: --version runs no git"` | passed | yes | new | run 1 |
| build-identity | scenario | Other commands as before | `npx vitest run tests/build-identity.test.ts -t "build-identity: a stamp changes no other command"` | passed | yes | new | run 1 |
| build-identity | constraint | Packing leaves the clone as it was | Packing changes nothing in the clone | passed | yes |  |  |
| build-identity | constraint | Version comparisons see the plain version | Comparisons see the plain version | passed | yes |  |  |
| build-identity | constraint | Publishing is unchanged | A publish carries the plain version | passed | yes |  |  |
| build-identity | constraint | No git at run time | The kit answers without git | passed | yes |  |  |
| build-identity | assumption | The short commit is 12 hex characters |  |  | yes |  |  |
| build-identity | assumption | A modified tree is one whose pack would differ |  |  | yes |  |  |
| build-identity | assumption | Unknown when git cannot answer |  |  | yes |  |  |
| build-identity | assumption | The JSON form is `--version --json` |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| Gates read the policy from the default branch | project | current | `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed |  |
| Signals are the watcher's | project | current | `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The guard asks GitHub with gh | project | current | `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Baselines

- build-identity / scenario / The release check: the release check passes before this change; this change keeps it passing with the build record its build now writes, which the plain pack scenario checks stays out of the package

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a clean commit packs stamped with the commit"` | passed | 0 | 5693 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a modified tree packs stamped modified"` | passed | 0 | 4973 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a change counts when it reaches the pack"` | passed | 0 | 2860 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a tree git status does not show in full is modified"` | passed | 0 | 3668 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a git environment from outside is not the kit's"` | passed | 0 | 4720 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: two commits and a change give three names"` | passed | 0 | 2652 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: outside its own git checkout the pack is unstamped"` | passed | 0 | 5511 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: npm ls and the lockfile show the stamp"` | passed | 0 | 5120 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: pack without one folder is wrong usage"` | passed | 0 | 2372 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a stamped kit answers with its stamp"` | passed | 0 | 6416 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a kit without a stamp answers plain and unknown"` | passed | 0 | 7482 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a clone answers from its last build"` | passed | 0 | 6321 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a broken record answers unknown"` | passed | 0 | 5171 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: the README and the hooks page show it"` | passed | 0 | 1486 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a pack that passes, fails or is stopped leaves the clone as it was"` | passed | 0 | 8111 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: the repository carries no build identity"` | passed | 0 | 1081 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: the plain version drops the build metadata"` | passed | 0 | 929 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: only --version reads the identity"` | passed | 0 | 897 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a plain pack carries the plain version and no record"` | passed | 0 | 2905 ms | 1 |
| `npx vitest run tests/prepublish.test.ts -t "prepublish: from an unbuilt clone it builds dist from scratch and checks the packed CLI in a new project"` | passed | 0 | 4497 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: --version runs no git"` | passed | 0 | 4050 ms | 1 |
| `npx vitest run tests/build-identity.test.ts -t "build-identity: a stamp changes no other command"` | passed | 0 | 5296 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 1626 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 1961 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 1427 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 3871 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 1233 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 1619 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 1140 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 2862 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 1033 ms | 1 |

## Dropped checks

None.

## Failures

None.
