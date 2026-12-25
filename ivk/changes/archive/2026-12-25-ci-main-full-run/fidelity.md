# Fidelity: ci-main-full-run

Verified: run 2 at 2026-12-25T03:31:26.597Z, 64 of 64 checks passed
Removed: 1 item(s), in the rows marked removed

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| ci | outcome | No test runs twice in one CI run | CI runs each test once, A selection selects what Vitest would | passed |  |  |  |
| ci | outcome | CI still fails when a canonical check would fail | A selection selects what Vitest would, A failing check fails the run and is named | passed |  |  |  |
| ci | outcome | A check that selects no test fails CI | A selection that matches no test fails | passed |  |  |  |
| ci | outcome | The time saved is visible | The documents say what CI runs | passed |  |  |  |
| ci | outcome | A pull request that changes no code skips the suite | The changed paths decide the class, A skipped run still checks what reads ivk/ | passed |  |  |  |
| ci | outcome | The tests that read ivk/ are chosen by a rule | The tests that read ivk/ are found by one rule, The page states the figures of a narrow run | passed | yes |  |  |
| ci | outcome | The required checks still report | The required jobs run on every pull request | passed |  |  |  |
| ci | outcome | The run says what it skipped | The run names its class and what it skipped | passed |  |  |  |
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
| ci | scenario | The time saved | `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed |  | regression | regression |
| ci | criterion | The changed paths decide the class | An approval is an owner record, A new intent draft is a draft, Any edit of a change with an open gate is code, A change opened by policy is code, An edit of a change with a closed gate is a draft, An edit that opens a gate is code, A gate is read from the commit as committed, A gate that cannot be read is code, An approval together with an edit is code, Everything else is code, A rewritten ledger line is code, A push to main is always code, An unknown commit before the push is code, A replaced run on main is covered by a later full run | passed | yes |  |  |
| ci | scenario | An approval is an owner record | `npx vitest run tests/ci-scope.test.ts -t "an approval is an owner record"` | passed |  | regression | regression |
| ci | scenario | A new intent draft is a draft | `npx vitest run tests/ci-scope.test.ts -t "a new intent draft is a draft"` | passed |  | regression | regression |
| ci | scenario | Any edit of a change with an open gate is code | `npx vitest run tests/ci-scope.test.ts -t "any edit of a change with an open gate is code"` | passed |  | regression | regression |
| ci | scenario | A change opened by policy is code | `npx vitest run tests/ci-scope.test.ts -t "a change opened by policy is code"` | passed |  | regression | regression |
| ci | scenario | An edit of a change with a closed gate is a draft | `npx vitest run tests/ci-scope.test.ts -t "an edit of a change with a closed gate is a draft"` | passed |  | regression | regression |
| ci | scenario | An edit that opens a gate is code | `npx vitest run tests/ci-scope.test.ts -t "an edit that opens a gate is code"` | passed |  | regression | regression |
| ci | scenario | A gate is read from the commit as committed | `npx vitest run tests/ci-scope.test.ts -t "a gate is read from the commit, not as git exports it"` | passed |  | regression | regression |
| ci | scenario | A gate that cannot be read is code | `npx vitest run tests/ci-scope.test.ts -t "a gate that cannot be read is code"` | passed |  | regression | regression |
| ci | scenario | An approval together with an edit is code | `npx vitest run tests/ci-scope.test.ts -t "an approval together with an edit is code"` | passed |  | regression | regression |
| ci | scenario | Everything else is code | `npx vitest run tests/ci-scope.test.ts -t "everything else is code"` | passed |  | regression | regression |
| ci | scenario | A rewritten ledger line is code | `npx vitest run tests/ci-scope.test.ts -t "a rewritten ledger line is code"` | passed |  | regression | regression |
| ci | scenario | A push to main is always code | `npx vitest run tests/ci-scope.test.ts -t "a push to main is always code"` | passed | yes | new | run 1 |
| ci | scenario | An unknown commit before the push is code | `npx vitest run tests/ci-scope.test.ts -t "an unknown commit before the push is code"` | passed | yes | new | run 1 |
| ci | scenario | A replaced run on main is covered by a later full run | `npx vitest run tests/ci-scope.test.ts -t "a replaced run on main is covered by a later full run"` | passed | yes | new | run 1 |
| ci | criterion | A skipped run still checks what reads ivk/ | The workflow's steps per class | passed |  |  |  |
| ci | scenario | The workflow's steps per class | `npx vitest run tests/ci.test.ts -t "the verify job runs the steps of its class"` | passed |  | regression | regression |
| ci | criterion | The tests that read ivk/ are found by one rule | A test that reads the root without the rule, A test that reads only outside ivk/ is left out, A test that can read ivk/ is selected, This repository's narrow run | passed | yes |  |  |
| ci | scenario | A test that reads the root without the rule | `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"` | passed |  | regression | regression |
| ci | scenario | A test that reads only outside ivk/ is left out | `npx vitest run tests/ci-scope.test.ts -t "a test that reads only outside ivk/ is left out"` | passed | yes | new | run 1 |
| ci | scenario | A test that can read ivk/ is selected | `npx vitest run tests/ci-scope.test.ts -t "a test that can read ivk/ is selected"` | passed | yes | new | run 1 |
| ci | scenario | This repository's narrow run | `npx vitest run tests/ci-scope.test.ts -t "the narrow run leaves out the tests that read nothing under ivk/"` | passed | yes | new | run 1 |
| ci | criterion | The required jobs run on every pull request | No path filter, A pull request that changes no code reports every required check, The time saved | passed |  |  |  |
| ci | scenario | No path filter | `npx vitest run tests/ci.test.ts -t "the required jobs start on every pull request"` | passed |  | regression | regression |
| ci | scenario | A pull request that changes no code reports every required check | `npx vitest run tests/ci.test.ts -t "a required check reports for a pull request that changes no code"` | passed |  | regression | regression |
| ci | scenario | The time saved | `npx vitest run tests/ci.test.ts -t "the page states the time an owner record saves"` | passed |  | regression | regression |
| ci | criterion | The run names its class and what it skipped | An owner record's notice, Code names its path | passed |  |  |  |
| ci | scenario | An owner record's notice | `npx vitest run tests/ci-scope.test.ts -t "the notice names the class and what was skipped"` | passed |  | regression | regression |
| ci | scenario | Code names its path | `npx vitest run tests/ci-scope.test.ts -t "code names the path that made it code"` | passed |  | regression | regression |
| ci | criterion | The class comes from the base branch and doubt runs everything | The pull request's copy is not run, A failed decision runs everything, A pull request cannot make itself count as changing no code, No merge base | passed |  |  |  |
| ci | scenario | The pull request's copy is not run | `npx vitest run tests/ci.test.ts -t "the class is decided by the base branch's script"` | passed |  | regression | regression |
| ci | scenario | A failed decision runs everything | `npx vitest run tests/ci.test.ts -t "a failed decision runs everything"` | passed |  | regression | regression |
| ci | scenario | A pull request cannot make itself count as changing no code | `npx vitest run tests/ci-scope.test.ts -t "a pull request cannot make itself count as changing no code"` | passed |  | regression | regression |
| ci | scenario | No merge base | `npx vitest run tests/ci-scope.test.ts -t "unreadable paths are code"` | passed |  | regression | regression |
| ci | criterion | A skipped run answers no canonical check and says so | Nothing is answered | passed |  |  |  |
| ci | scenario | Nothing is answered | `npx vitest run tests/ci-scope.test.ts -t "a skipped run answers no canonical check"` | passed |  | regression | regression |
| ci | criterion | The page states the figures of a narrow run | The figures | passed | yes |  |  |
| ci | scenario | The figures | `npx vitest run tests/ci.test.ts -t "the page states the test files and time of a narrow run"` | passed | yes | new | run 1 |
| ci | constraint | The CLI behaves as before for its users | Without the option verify is unchanged | passed |  |  |  |
| ci | constraint | Pending capabilities do not fail CI | Pending capabilities stay pending | passed |  |  |  |
| ci | constraint | No check is skipped unseen | A check that cannot be placed fails, A skipped run answers no canonical check and says so | passed |  |  |  |
| ci | constraint | The local rule is unchanged | The local rule holds | passed |  |  |  |
| ci | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| ci | constraint | The documents say what CI does | The documents say what CI runs | passed |  |  |  |
| ci | constraint | The archive job is unchanged | `npx vitest run tests/ci-scope.test.ts -t "a queued change is code"` | passed | yes | regression | regression |
| ci | constraint | Only the owner changes the workflow | `npx vitest run tests/ci-scope.test.ts -t "the workflow and the deciding script are zones"` | passed |  | regression | regression |
| ci | assumption | The invariant tests are run by their budget check, not by the suite step |  |  |  |  |  |
| ci | assumption | The nested repository verify test is skipped in CI |  |  |  |  |  |
| ci | assumption | Every failed test fails a run with --results |  |  |  |  |  |
| ci | assumption | Durations on 18 December 2026 |  |  |  |  |  |
| ci | assumption | Replay and the review check stay as they are |  |  |  |  |  |
| ci | assumption | Only an open intent gate reaches a canonical result |  |  |  |  |  |
| ci | assumption | Reading the gates costs seconds |  |  |  |  |  |
| ci | assumption | The rule reads the text of the test files |  |  | yes |  |  |
| ci | assumption | The built program is code |  |  | yes |  |  |
| ci | assumption | The workflow is not changed |  |  | yes |  |  |
| ci | assumption | The "before" figures |  |  | yes |  |  |
| ci | scenario | A push to main is decided against main before the push | `npx vitest run tests/ci-scope.test.ts -t "a push to main is decided against main before the push"` | removed | yes |  |  |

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

- Revises criterion: ci#R10 "The changed paths decide the class"
- Revises criterion: ci#R12 "The tests that read ivk/ are found by one rule"

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | 0 | 3242 ms | 1 |
| `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"` | passed | 0 | 2668 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed | 0 | 3628 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed | 0 | 2685 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed | 0 | 2234 ms | 35 |
| `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed | 0 | 23433 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed | 0 | 3080 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed | 0 | 2207 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed | 0 | 2735 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed | 0 | 2601 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed | 0 | 2071 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed | 0 | 2795 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed | 0 | 2078 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed | 0 | 1928 ms | 18 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed | 0 | 2718 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed | 0 | 2677 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed | 0 | 7348 ms | 28 |
| `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed | 0 | 2658 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the local rule"` | passed | 0 | 2492 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed | 0 | 2241 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed | 0 | 2378 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an approval is an owner record"` | passed | 0 | 9184 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a new intent draft is a draft"` | passed | 0 | 5968 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "any edit of a change with an open gate is code"` | passed | 0 | 3986 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a change opened by policy is code"` | passed | 0 | 3083 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an edit of a change with a closed gate is a draft"` | passed | 0 | 5893 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an edit that opens a gate is code"` | passed | 0 | 2704 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a gate is read from the commit, not as git exports it"` | passed | 0 | 6515 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a gate that cannot be read is code"` | passed | 0 | 3180 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an approval together with an edit is code"` | passed | 0 | 2705 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "everything else is code"` | passed | 0 | 10109 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a rewritten ledger line is code"` | passed | 0 | 3078 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a push to main is always code"` | passed | 0 | 9901 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "an unknown commit before the push is code"` | passed | 0 | 3328 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a replaced run on main is covered by a later full run"` | passed | 0 | 2458 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the verify job runs the steps of its class"` | passed | 0 | 2435 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "every test that reads the repository is selected"` | passed | 0 | 5530 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a test that reads only outside ivk/ is left out"` | passed | 0 | 2311 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a test that can read ivk/ is selected"` | passed | 0 | 2211 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "the narrow run leaves out the tests that read nothing under ivk/"` | passed | 0 | 5278 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the required jobs start on every pull request"` | passed | 0 | 2175 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "a required check reports for a pull request that changes no code"` | passed | 0 | 2238 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the page states the time an owner record saves"` | passed | 0 | 2294 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "the notice names the class and what was skipped"` | passed | 0 | 8513 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "code names the path that made it code"` | passed | 0 | 2589 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the class is decided by the base branch's script"` | passed | 0 | 2175 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "a failed decision runs everything"` | passed | 0 | 3335 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a pull request cannot make itself count as changing no code"` | passed | 0 | 4704 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "unreadable paths are code"` | passed | 0 | 2734 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "a skipped run answers no canonical check"` | passed | 0 | 5432 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the page states the test files and time of a narrow run"` | passed | 0 | 2114 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 1762 ms | 2 |
| `npx vitest run tests/ci-scope.test.ts -t "a queued change is code"` | passed | 0 | 2802 ms | 1 |
| `npx vitest run tests/ci-scope.test.ts -t "the workflow and the deciding script are zones"` | passed | 0 | 2460 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 5166 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 4155 ms | 1 |
| `npx vitest run tests/archive/workflow.test.ts -t "every follow tests and archives without the credential"` | passed | 0 | 2899 ms | 1 |
| `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"` | passed | 0 | 3862 ms | 1 |
| `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"` | passed | 0 | 6902 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 3232 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 4369 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 3105 ms | 1 |
| `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"` | passed | 0 | 4482 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 2858 ms | 1 |

## Dropped checks

None.

## Failures

None.
