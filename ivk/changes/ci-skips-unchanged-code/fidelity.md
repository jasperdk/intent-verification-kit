# Fidelity: ci-skips-unchanged-code

Verified: run 5 at 2026-12-21T23:05:38.120Z, 58 of 58 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| ci | outcome | No test runs twice in one CI run | CI runs each test once, A selection selects what Vitest would | passed |  |  |  |
| ci | outcome | CI still fails when a canonical check would fail | A selection selects what Vitest would, A failing check fails the run and is named | passed |  |  |  |
| ci | outcome | A check that selects no test fails CI | A selection that matches no test fails | passed |  |  |  |
| ci | outcome | The time saved is visible | The documents say what CI runs | passed |  |  |  |
| ci | outcome | A pull request that changes no code skips the suite | The changed paths decide the class, A skipped run still checks what reads ivk/ | passed | yes |  |  |
| ci | outcome | The tests that read ivk/ are chosen by a rule | The tests that read ivk/ are found by one rule | passed | yes |  |  |
| ci | outcome | The required checks still report | The required jobs run on every pull request | passed | yes |  |  |
| ci | outcome | The run says what it skipped | The run names its class and what it skipped | passed | yes |  |  |
| ci | outcome | Doubt runs everything | The changed paths decide the class, The class comes from the base branch and doubt runs everything | passed | yes |  |  |
| ci | criterion | CI runs each test once | The workflow runs each test in one place, The replay is a job of its own, A selection is answered and not run, A test in two reports fails the run | passed |  |  |  |
| ci | scenario | The workflow runs each test in one place | `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed |  | regression | regression |
| ci | scenario | The replay is a job of its own | `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"`, `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed |  | regression | regression |
| ci | scenario | A selection is answered and not run | `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed |  | regression | regression |
| ci | scenario | A test in two reports fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed |  | regression | regression |
| ci | criterion | A selection selects what Vitest would | Commands are read as shell words, The selection agrees with Vitest | passed |  |  |  |
| ci | scenario | Commands are read as shell words | `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed |  | regression | regression |
| ci | scenario | The selection agrees with Vitest | `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed |  | regression | regression |
| ci | criterion | A failing check fails the run and is named | A selected test failed, A selected file failed to load, An other check fails or times out, A failed test no check selects, The verify step runs after a failed suite | passed |  |  |  |
| ci | scenario | A selected test failed | `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed |  | regression | regression |
| ci | scenario | A selected file failed to load | `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed |  | regression | regression |
| ci | scenario | An other check fails or times out | `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed |  | regression | regression |
| ci | scenario | A failed test no check selects | `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed |  | regression | regression |
| ci | scenario | The verify step runs after a failed suite | `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed |  | regression | regression |
| ci | criterion | A selection that matches no test fails | A renamed test, Only skipped tests | passed |  |  |  |
| ci | scenario | A renamed test | `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed |  | regression | regression |
| ci | scenario | Only skipped tests | `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed |  | regression | regression |
| ci | criterion | A check that cannot be placed fails | Unreadable vitest commands, An unplaceable check fails the run | passed |  |  |  |
| ci | scenario | Unreadable vitest commands | `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed |  | regression | regression |
| ci | scenario | An unplaceable check fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed |  | regression | regression |
| ci | criterion | Pending capabilities stay pending | A pending selection | passed |  |  |  |
| ci | scenario | A pending selection | `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed |  | regression | regression |
| ci | criterion | Without the option verify is unchanged | Project and change verify as before, The option only without a change | passed |  |  |  |
| ci | scenario | Project and change verify as before | `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed |  | regression | regression |
| ci | scenario | The option only without a change | `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed |  | regression | regression |
| ci | criterion | The local rule holds | The local configuration | passed |  |  |  |
| ci | scenario | The local configuration | `npx vitest run tests/ci.test.ts -t "the local rule"` | passed |  | regression | regression |
| ci | criterion | The documents say what CI runs | The documents, The time saved | passed |  |  |  |
| ci | scenario | The documents | `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed |  | regression | regression |
| ci | scenario | The time saved | `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed |  | regression | run 3 |
| ci | criterion | The changed paths decide the class | An approval is an owner record, A new intent draft is a draft, Any edit of a change with an open gate is code, A change opened by policy is code, An edit of a change with a closed gate is a draft, An edit that opens a gate is code, A gate is read from the commit as committed, A gate that cannot be read is code, An approval together with an edit is code, Everything else is code, A rewritten ledger line is code, A push to main is decided against main before the push, An unknown commit before the push is code | passed | yes |  |  |
| ci | scenario | An approval is an owner record | `npx vitest run tests/ci-scope.test.ts -t "an approval is an owner record"` | passed | yes | new | run 3 |
| ci | scenario | A new intent draft is a draft | `npx vitest run tests/ci-scope.test.ts -t "a new intent draft is a draft"` | passed | yes | new | run 3 |
| ci | scenario | Any edit of a change with an open gate is code | `npx vitest run tests/ci-scope.test.ts -t "any edit of a change with an open gate is code"` | passed | yes | new | run 3 |
| ci | scenario | A change opened by policy is code | `npx vitest run tests/ci-scope.test.ts -t "a change opened by policy is code"` | passed | yes | new | run 3 |
| ci | scenario | An edit of a change with a closed gate is a draft | `npx vitest run tests/ci-scope.test.ts -t "an edit of a change with a closed gate is a draft"` | passed | yes | new | run 3 |
| ci | scenario | An edit that opens a gate is code | `npx vitest run tests/ci-scope.test.ts -t "an edit that opens a gate is code"` | passed | yes | new | run 3 |
| ci | scenario | A gate is read from the commit as committed | `npx vitest run tests/ci-scope.test.ts -t "a gate is read from the commit, not as git exports it"` | passed | yes | new | run 4 |
| ci | scenario | A gate that cannot be read is code | `npx vitest run tests/ci-scope.test.ts -t "a gate that cannot be read is code"` | passed | yes | new | run 3 |
| ci | scenario | An approval together with an edit is code | `npx vitest run tests/ci-scope.test.ts -t "an approval together with an edit is code"` | passed | yes | new | run 3 |
| ci | scenario | Everything else is code | `npx vitest run tests/ci-scope.test.ts -t "everything else is code"` | passed | yes | new | run 3 |
| ci | scenario | A rewritten ledger line is code | `npx vitest run tests/ci-scope.test.ts -t "a rewritten ledger line is code"` | passed | yes | new | run 3 |
| ci | scenario | A push to main is decided against main before the push | `npx vitest run tests/ci-scope.test.ts -t "a push to main is decided against main before the push"` | passed | yes | new | run 3 |
| ci | scenario | An unknown commit before the push is code | `npx vitest run tests/ci-scope.test.ts -t "an unknown commit before the push is code"` | passed | yes | new | run 3 |
| ci | criterion | A skipped run still checks what reads ivk/ | The workflow's steps per class | passed | yes |  |  |
| ci | scenario | The workflow's steps per class | `npx vitest run tests/ci.test.ts -t "the verify job runs the steps of its class"` | passed | yes | new | run 3 |
| ci | criterion | The tests that read ivk/ are found by one rule | A test that reads the root without the rule | passed | yes |  |  |
| ci | scenario | A test that reads the root without the rule | `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"` | passed | yes | new | run 3 |
| ci | criterion | The required jobs run on every pull request | No path filter, A pull request that changes no code reports every required check, The time saved | passed | yes |  |  |
| ci | scenario | No path filter | `npx vitest run tests/ci.test.ts -t "the required jobs start on every pull request"` | passed | yes | baseline | baseline |
| ci | scenario | A pull request that changes no code reports every required check | `npx vitest run tests/ci.test.ts -t "a required check reports for a pull request that changes no code"` | passed | yes | new | run 3 |
| ci | scenario | The time saved | `npx vitest run tests/ci.test.ts -t "the page states the time an owner record saves"` | passed | yes | new | run 3 |
| ci | criterion | The run names its class and what it skipped | An owner record's notice, Code names its path | passed | yes |  |  |
| ci | scenario | An owner record's notice | `npx vitest run tests/ci-scope.test.ts -t "the notice names the class and what was skipped"` | passed | yes | new | run 3 |
| ci | scenario | Code names its path | `npx vitest run tests/ci-scope.test.ts -t "code names the path that made it code"` | passed | yes | new | run 3 |
| ci | criterion | The class comes from the base branch and doubt runs everything | The pull request's copy is not run, A failed decision runs everything, A pull request cannot make itself count as changing no code, No merge base | passed | yes |  |  |
| ci | scenario | The pull request's copy is not run | `npx vitest run tests/ci.test.ts -t "the class is decided by the base branch's script"` | passed | yes | new | run 3 |
| ci | scenario | A failed decision runs everything | `npx vitest run tests/ci.test.ts -t "a failed decision runs everything"` | passed | yes | new | run 3 |
| ci | scenario | A pull request cannot make itself count as changing no code | `npx vitest run tests/ci-scope.test.ts -t "a pull request cannot make itself count as changing no code"` | passed | yes | new | run 3 |
| ci | scenario | No merge base | `npx vitest run tests/ci-scope.test.ts -t "unreadable paths are code"` | passed | yes | new | run 3 |
| ci | criterion | A skipped run answers no canonical check and says so | Nothing is answered | passed | yes |  |  |
| ci | scenario | Nothing is answered | `npx vitest run tests/ci-scope.test.ts -t "a skipped run answers no canonical check"` | passed | yes | new | run 3 |
| ci | constraint | The CLI behaves as before for its users | Without the option verify is unchanged | passed |  |  |  |
| ci | constraint | Pending capabilities do not fail CI | Pending capabilities stay pending | passed |  |  |  |
| ci | constraint | No check is skipped unseen | A check that cannot be placed fails, A skipped run answers no canonical check and says so | passed | yes |  |  |
| ci | constraint | The local rule is unchanged | The local rule holds | passed |  |  |  |
| ci | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| ci | constraint | The documents say what CI does | The documents say what CI runs | passed |  |  |  |
| ci | constraint | The archive job is unchanged | `npx vitest run tests/ci-scope.test.ts -t "a queued change is code"` | passed | yes | new | run 3 |
| ci | constraint | Only the owner changes the workflow | `npx vitest run tests/ci-scope.test.ts -t "the workflow and the deciding script are zones"` | passed | yes | new | run 3 |
| ci | assumption | The invariant tests are run by their budget check, not by the suite step |  |  |  |  |  |
| ci | assumption | The nested repository verify test is skipped in CI |  |  |  |  |  |
| ci | assumption | Every failed test fails a run with --results |  |  |  |  |  |
| ci | assumption | Durations on 18 December 2026 |  |  | yes |  |  |
| ci | assumption | Replay and the review check stay as they are |  |  | yes |  |  |
| ci | assumption | Only an open intent gate reaches a canonical result |  |  | yes |  |  |
| ci | assumption | Reading the gates costs seconds |  |  | yes |  |  |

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

- ci / scenario / No path filter: neither workflow has a path filter and the three jobs start on every pull request today; this change keeps that while it skips steps inside `verify`

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | 0 | 4914 ms | 1 |
| `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"` | passed | 0 | 5995 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed | 0 | 7651 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed | 0 | 6155 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed | 0 | 4256 ms | 35 |
| `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed | 0 | 51919 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed | 0 | 7318 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed | 0 | 5319 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed | 0 | 7870 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed | 0 | 6464 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed | 0 | 5843 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed | 0 | 5759 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed | 0 | 4787 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed | 0 | 3969 ms | 18 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed | 0 | 5968 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed | 0 | 5800 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed | 0 | 14439 ms | 27 |
| `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed | 0 | 5525 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the local rule"` | passed | 0 | 4304 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed | 0 | 4410 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed | 0 | 6199 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an approval is an owner record"` | passed | 0 | 7925 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a new intent draft is a draft"` | passed | 0 | 5913 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "any edit of a change with an open gate is code"` | passed | 0 | 7931 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a change opened by policy is code"` | passed | 0 | 5573 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an edit of a change with a closed gate is a draft"` | passed | 0 | 6787 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an edit that opens a gate is code"` | passed | 0 | 6788 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a gate is read from the commit, not as git exports it"` | passed | 0 | 16513 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a gate that cannot be read is code"` | passed | 0 | 6011 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an approval together with an edit is code"` | passed | 0 | 4427 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "everything else is code"` | passed | 0 | 18525 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a rewritten ledger line is code"` | passed | 0 | 4582 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a push to main is decided against main before the push"` | passed | 0 | 5884 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an unknown commit before the push is code"` | passed | 0 | 6693 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the verify job runs the steps of its class"` | passed | 0 | 4922 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"` | passed | 0 | 6133 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the required jobs start on every pull request"` | passed | 0 | 4799 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "a required check reports for a pull request that changes no code"` | passed | 0 | 4310 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the page states the time an owner record saves"` | passed | 0 | 4255 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "the notice names the class and what was skipped"` | passed | 0 | 7215 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "code names the path that made it code"` | passed | 0 | 5787 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the class is decided by the base branch's script"` | passed | 0 | 3461 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "a failed decision runs everything"` | passed | 0 | 7134 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a pull request cannot make itself count as changing no code"` | passed | 0 | 17004 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "unreadable paths are code"` | passed | 0 | 8939 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a skipped run answers no canonical check"` | passed | 0 | 8846 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 6510 ms | 2 |
| `npx vitest run tests/ci-scope.test.ts -t "a queued change is code"` | passed | 0 | 8057 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "the workflow and the deciding script are zones"` | passed | 0 | 5994 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 11558 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 15254 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 11287 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 18442 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 7154 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 10050 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 6468 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 12282 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 6857 ms | 1 |

## Dropped checks

None.

## Failures

None.
