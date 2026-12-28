# Fidelity: ci-cost

Verified: run 6 at 2026-12-28T07:10:03.518Z, 28 of 28 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| ci-cost | outcome | The suite takes less, with no test checking less | The corpus of shell commands is judged once per build, harness by harness, A start of the CLI loads only the command it runs, The page states the saving from real runs | passed | yes |  |  |
| ci-cost | outcome | Tests that take long take less | A run's summary names the ten test files that took longest, The corpus of shell commands is judged once per build, harness by harness, A start of the CLI loads only the command it runs | passed | yes |  |  |
| ci-cost | outcome | The saving is stated from real runs | The page states the saving from real runs | passed | yes |  |  |
| ci-cost | outcome | A workflow saving reaches the owner as a patch | A workflow saving is named for the owner, not made | passed | yes |  |  |
| ci-cost | criterion | A run's summary names the ten test files that took longest | Exactly ten files, and eleven, Fewer than ten files, Only where a summary is asked for, A run of the suite | passed | yes |  |  |
| ci-cost | scenario | Exactly ten files, and eleven | `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: the summary lists the ten test files that took longest"` | passed | yes | new | run 2, not replayed: what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there |
| ci-cost | scenario | Fewer than ten files | `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: a run of fewer than ten files lists them all"` | passed | yes | new | run 2, not replayed: what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there |
| ci-cost | scenario | Only where a summary is asked for | `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: the summary is written only where the run names a summary file"` | passed | yes | new | run 2, not replayed: what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there |
| ci-cost | scenario | A run of the suite | `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: a run of the suite writes the summary"` | passed | yes | new | run 2, replayed |
| ci-cost | criterion | The corpus of shell commands is judged once per build, harness by harness | The same answers, One judgement by the present rules | passed | yes |  |  |
| ci-cost | scenario | The same answers | `npx vitest run tests/ci-cost/corpus.test.ts -t "ci-cost: judging harness by harness gives the answers of one judge"` | passed | yes | new | run 2, not replayed: what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there |
| ci-cost | scenario | One judgement by the present rules | `npx vitest run tests/ci-cost/corpus.test.ts -t "ci-cost: the present rules judge the corpus once for the tests that read it"` | passed | yes | new | run 2, not replayed: what this change builds is beside its test, under `tests/`: the judge, its helper and the summary are test code, which a replay takes from the present commit, so on the code at red the new code is already there |
| ci-cost | criterion | A start of the CLI loads only the command it runs | Version and help, One command, Code that cannot load | passed | yes |  |  |
| ci-cost | scenario | Version and help | `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: --version and --help load the code of no command"` | passed | yes | new | run 4 |
| ci-cost | scenario | One command | `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: a command loads the code of no other command"` | passed | yes | new | run 4 |
| ci-cost | scenario | Code that cannot load | `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: a hook whose command cannot load refuses the call, exit 2"` | passed | yes | baseline | baseline |
| ci-cost | criterion | The page states the saving from real runs | Before and after, The runs with the changed tests | passed | yes |  |  |
| ci-cost | scenario | Before and after | `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page states the saving from real runs, the job minutes first"` | passed | yes | new | run 5 |
| ci-cost | scenario | The runs with the changed tests | `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page names three pull request runs with their times"` | passed | yes | new | run 5 |
| ci-cost | criterion | A workflow saving is named for the owner, not made | The patch is named | passed | yes |  |  |
| ci-cost | scenario | The patch is named | `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page names the workflow patch for the owner and its effect on job minutes"` | passed | yes | new | run 5 |
| ci-cost | constraint | A changed test checks what it checked | The corpus of shell commands is judged once per build, harness by harness | passed | yes |  |  |
| ci-cost | constraint | Every check keeps what it holds | `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: the suite is every test file and no run is made narrower"`, `npx vitest run tests/ci.test.ts -t "the required jobs start on every pull request"` | passed | yes | baseline | baseline |
| ci-cost | constraint | Minutes decide, on the standard runner | `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: every job runs on the standard runner and the suite is not split over jobs"` | passed | yes | baseline | baseline |
| ci-cost | constraint | It fits beside ci-main-full-run | `npx vitest run tests/ci-scope.test.ts -t "a test that can read ivk/ is selected"`, `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"` | passed | yes | baseline | baseline |
| ci-cost | constraint | No new dependency | `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: no dependency is added"` | passed | yes | baseline | baseline |
| ci-cost | assumption | The summary is written by the test run itself |  |  | yes |  |  |
| ci-cost | assumption | The runs the page names are those with the changed tests |  |  | yes |  |  |
| ci-cost | assumption | Faster means less repeated work |  |  | yes |  |  |
| ci-cost | assumption | The CLI's start is part of what the tests take |  |  | yes |  |  |
| ci-cost | assumption | Side by side within one job is not a split over jobs |  |  | yes |  |  |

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

## Baselines

- ci-cost / scenario / Code that cannot load: on the default branch a build whose command code cannot load fails this way; the check keeps it so when the code is loaded later
- ci-cost / constraint / Every check keeps what it holds: the default branch runs every test file, CI's test step is as the first check reads it, and the required jobs start on every pull request; the checks keep it so
- ci-cost / constraint / Minutes decide, on the standard runner: every job runs on the standard runner and one job runs the suite on the default branch; the check keeps it so
- ci-cost / constraint / It fits beside ci-main-full-run: the rule of ci-main-full-run selects every test file that can read ivk/ or reaches the repository's root on the default branch; it still does with the test files this change adds
- ci-cost / constraint / No new dependency: the dependencies are those of the default branch; the check pins the runtime and the development ones

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: the summary lists the ten test files that took longest"` | passed | 0 | 1939 ms | 1 |
| `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: a run of fewer than ten files lists them all"` | passed | 0 | 2283 ms | 1 |
| `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: the summary is written only where the run names a summary file"` | passed | 0 | 1923 ms | 1 |
| `npx vitest run tests/ci-cost/summary.test.ts -t "ci-cost: a run of the suite writes the summary"` | passed | 0 | 6030 ms | 1 |
| `npx vitest run tests/ci-cost/corpus.test.ts -t "ci-cost: judging harness by harness gives the answers of one judge"` | passed | 0 | 34979 ms | 1 |
| `npx vitest run tests/ci-cost/corpus.test.ts -t "ci-cost: the present rules judge the corpus once for the tests that read it"` | passed | 0 | 2107 ms | 1 |
| `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: --version and --help load the code of no command"` | passed | 0 | 2377 ms | 1 |
| `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: a command loads the code of no other command"` | passed | 0 | 6080 ms | 1 |
| `npx vitest run tests/ci-cost/start.test.ts -t "ci-cost: a hook whose command cannot load refuses the call, exit 2"` | passed | 0 | 2549 ms | 1 |
| `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page states the saving from real runs, the job minutes first"` | passed | 0 | 1994 ms | 1 |
| `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page names three pull request runs with their times"` | passed | 0 | 1954 ms | 1 |
| `npx vitest run tests/ci-cost/page.test.ts -t "ci-cost: the page names the workflow patch for the owner and its effect on job minutes"` | passed | 0 | 1764 ms | 1 |
| `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: the suite is every test file and no run is made narrower"` | passed | 0 | 1965 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the required jobs start on every pull request"` | passed | 0 | 2178 ms | 1 |
| `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: every job runs on the standard runner and the suite is not split over jobs"` | passed | 0 | 2023 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a test that can read ivk/ is selected"` | passed | 0 | 2296 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"` | passed | 0 | 5640 ms | 1 |
| `npx vitest run tests/ci-cost/constraints.test.ts -t "ci-cost: no dependency is added"` | passed | 0 | 1969 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 4049 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 3958 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 2806 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3622 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 5984 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3087 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4169 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3145 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4905 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 3123 ms | 1 |

## Dropped checks

None.

## Failures

None.
