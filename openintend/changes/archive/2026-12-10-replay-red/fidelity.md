# Fidelity: replay-red

Verified: run 11 at 2026-12-10T14:48:01.070Z, 41 of 41 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| replay | outcome | A red run names the commit it was made at | A red run records its commit and whether the tree was clean | passed | yes |  |  |
| replay | outcome | The final checks are replayed against the code as it was at red | The present checks run against the code as it was at red | passed | yes |  |  |
| replay | outcome | A red that cannot be replayed is named, not guessed | A red that cannot be replayed is named with its reason | passed | yes |  |  |
| replay | outcome | The project says which files are the test side | The project names its test side and what to run first, The documents say how to replay and what a replay does not show | passed | yes |  |  |
| replay | outcome | CI replays a pull request's red runs | CI replays what a pull request adds | passed | yes |  |  |
| replay | outcome | The record shows it | A replay is recorded and shown per item | passed | yes |  |  |
| replay | outcome | The guard table shows what replay catches | The guard table shows CI catching both | passed | yes |  |  |
| replay | criterion | A red run records its commit and whether the tree was clean | A clean checkout, A changed or untracked file, Only the record of an earlier run is changed, Outside a git repository | passed | yes |  |  |
| replay | scenario | A clean checkout | `npx vitest run tests/verify/replay.test.ts -t "a red run names its commit and a clean tree"` | passed | yes | new | run 1, replayed |
| replay | scenario | A changed or untracked file | `npx vitest run tests/verify/replay.test.ts -t "a red run on a dirty tree says so"` | passed | yes | new | run 1, replayed |
| replay | scenario | Only the record of an earlier run is changed | `npx vitest run tests/verify/replay.test.ts -t "the record of an earlier run does not make the tree dirty"` | passed | yes | new | run 1, replayed |
| replay | scenario | Outside a git repository | `npx vitest run tests/verify/replay.test.ts -t "outside git a red run records neither"` | passed | yes | baseline | baseline |
| replay | criterion | The present checks run against the code as it was at red | The checks still fail on the old code, A test weakened after red, A baseline that fails on the old code, An error is not red in a replay either, Two red runs at two commits, A test file removed since red, Nothing seen red, Wrong usage | passed | yes |  |  |
| replay | scenario | The checks still fail on the old code | `npx vitest run tests/verify/replay.test.ts -t "replay passes when the new checks fail on the code at red"` | passed | yes | new | run 1, replayed |
| replay | scenario | A test weakened after red | `npx vitest run tests/verify/replay.test.ts -t "a check that passes on the code at red is named"` | passed | yes | new | run 1, replayed |
| replay | scenario | A baseline that fails on the old code | `npx vitest run tests/verify/replay.test.ts -t "a baseline that fails on the code at red is named"` | passed | yes | new | run 1, replayed |
| replay | scenario | An error is not red in a replay either | `npx vitest run tests/verify/replay.test.ts -t "an error on the code at red is not red"` | passed | yes | new | run 1, replayed |
| replay | scenario | Two red runs at two commits | `npx vitest run tests/verify/replay.test.ts -t "each item is replayed at its own red commit"` | passed | yes | new | run 1, replayed |
| replay | scenario | A test file removed since red | `npx vitest run tests/verify/replay.test.ts -t "a test file removed since red is not replayed"` | passed | yes | new | run 1, replayed |
| replay | scenario | Nothing seen red | `npx vitest run tests/verify/replay.test.ts -t "a replay without a red refuses and records nothing"` | passed | yes | new | run 1, replayed |
| replay | scenario | Wrong usage | `npx vitest run tests/verify/replay.test.ts -t "replay wrong usage exits 2"` | passed | yes | new | run 1, replayed |
| replay | criterion | A red that cannot be replayed is named with its reason | A dirty tree, no commit, an unknown commit, An item marked as not replayable, The mark needs a reason and a place, The mark leaves a red as it was | passed | yes |  |  |
| replay | scenario | A dirty tree, no commit, an unknown commit | `npx vitest run tests/verify/replay.test.ts -t "a red that cannot be replayed is named with its reason"` | passed | yes | new | run 1, replayed |
| replay | scenario | An item marked as not replayable | `npx vitest run tests/verify/replay.test.ts -t "an item marked REPLAY none is not replayed"` | passed | yes | new | run 1, replayed |
| replay | scenario | The mark needs a reason and a place | `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line needs a reason and an item"` | passed | yes | new | run 1, replayed |
| replay | scenario | The mark leaves a red as it was | `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line does not make a red stale"` | passed | yes | new | run 1, replayed |
| replay | criterion | The project names its test side and what to run first | No test side named, A value that cannot be used, The setup command, A project in a folder of its repository | passed | yes |  |  |
| replay | scenario | No test side named | `npx vitest run tests/verify/replay.test.ts -t "replay without a test side or git exits 2"` | passed | yes | new | run 1, replayed |
| replay | scenario | A value that cannot be used | `npx vitest run tests/verify/replay.test.ts -t "replay settings that cannot be used are errors"` | passed | yes | new | run 1, replayed |
| replay | scenario | The setup command | `npx vitest run tests/verify/replay.test.ts -t "the setup command runs in the temporary checkout"` | passed | yes | new | run 1, replayed |
| replay | scenario | A project in a folder of its repository | `npx vitest run tests/verify/replay.test.ts -t "a project below the root of its repository is replayed"` | passed | yes | new | run 1, replayed |
| replay | criterion | CI replays what a pull request adds | An open change with a new red run, A change archived on the branch, A red run the base branch has, A red run written without a commit, An archive whose red was taken out, A base that cannot be read, This repository | passed | yes |  |  |
| replay | scenario | An open change with a new red run | `npx vitest run tests/verify/replay.test.ts -t "since: a new red run of an open change is replayed"` | passed | yes | new | run 1, replayed |
| replay | scenario | A change archived on the branch | `npx vitest run tests/verify/replay.test.ts -t "since: a change archived on the branch is replayed"` | passed | yes | new | run 1, replayed |
| replay | scenario | A red run the base branch has | `npx vitest run tests/verify/replay.test.ts -t "since: a red run on the base branch is not replayed"` | passed | yes | new | run 1, replayed |
| replay | scenario | A red run written without a commit | `npx vitest run tests/verify/replay.test.ts -t "since: a new red run without a commit fails"` | passed | yes | new | run 1, replayed |
| replay | scenario | An archive whose red was taken out | `npx vitest run tests/verify/replay.test.ts -t "since: an archived change without its red fails"` | passed | yes | new | run 1, replayed |
| replay | scenario | A base that cannot be read | `npx vitest run tests/verify/replay.test.ts -t "since: an unknown ref exits 2"` | passed | yes | new | run 1, replayed |
| replay | scenario | This repository | `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"` | passed | yes | new | run 1, replayed |
| replay | criterion | A replay is recorded and shown per item | The record, The fidelity report, A malformed record, As JSON | passed | yes |  |  |
| replay | scenario | The record | `npx vitest run tests/verify/replay.test.ts -t "a replay is recorded per item"` | passed | yes | new | run 1, replayed |
| replay | scenario | The fidelity report | `npx vitest run tests/verify/replay.test.ts -t "fidelity says whether a red was replayed"` | passed | yes | new | run 1, replayed |
| replay | scenario | A malformed record | `npx vitest run tests/verify/replay.test.ts -t "a malformed replay or commit is refused"` | passed | yes | new | run 1, replayed |
| replay | scenario | As JSON | `npx vitest run tests/verify/replay.test.ts -t "replay prints JSON"` | passed | yes | new | run 1, replayed |
| replay | criterion | The guard table shows CI catching both | The replay column | passed | yes |  |  |
| replay | scenario | The replay column | `npx vitest run tests/evals/guards.test.ts -t "replay: G15 and G17 are caught in CI"` | passed | yes | new | run 1, replayed |
| replay | criterion | The documents say how to replay and what a replay does not show | The pages | passed | yes |  |  |
| replay | scenario | The pages | `npx vitest run tests/verify/replay-repository.test.ts -t "the documents say how to replay and its limits"` | passed | yes | new | run 1, replayed |
| replay | constraint | Replay leaves the checkout alone | `npx vitest run tests/verify/replay.test.ts -t "replay leaves the checkout alone"`, `npx vitest run tests/verify/replay.test.ts -t "an interrupted replay removes its checkout"` | passed | yes | new | run 1, replayed |
| replay | constraint | A replay is never a passing run | `npx vitest run tests/verify/replay.test.ts -t "a replay is never the passing run"` | passed | yes | new | run 1, replayed |
| replay | constraint | Without git or a test side, nothing changes | `npx vitest run tests/verify/replay.test.ts -t "without git or a test side a change goes from red to archive"` | passed | yes | baseline | baseline |
| replay | constraint | Archive requires a replay only when the project says so | `npx vitest run tests/verify/replay.test.ts -t "archive requires a replay only when the project says so"` | passed | yes | new | run 1, replayed |
| replay | constraint | Changes without flow 2 are unaffected | `npx vitest run tests/verify/replay.test.ts -t "a change without flow 2 is unaffected"` | passed | yes | baseline | baseline |
| replay | constraint | Existing records stay valid | `npx vitest run tests/verify/replay.test.ts -t "records without a commit are read as before"` | passed | yes | baseline | baseline |
| replay | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | yes | baseline | baseline |
| replay | assumption | The latest red run counts |  |  | yes |  |  |
| replay | assumption | A baseline is replayed where a red run held it |  |  | yes |  |  |
| replay | assumption | A replay with nothing to replay is a refusal, in CI it is not |  |  | yes |  |  |
| replay | assumption | A red run on the base branch without a commit is let through in CI |  |  | yes |  |  |
| replay | assumption | An archived change bound to red needs its red on record |  |  | yes |  |  |
| replay | assumption | A required replay needs a test side |  |  | yes |  |  |
| replay | assumption | A required replay is of the tests as they are, not of the product code |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- replay / scenario / Outside a git repository: a red run recorded neither before this change; the check shows that stays so outside git
- replay / constraint / Without git or a test side, nothing changes: such a project verified and archived before this change; the check shows it still does
- replay / constraint / Changes without flow 2 are unaffected: verify refuses such a change and its gates read its approvals as before this change; the check shows that stays so
- replay / constraint / Existing records stay valid: these files are read today; the check shows a red run without a commit stays valid
- replay / constraint / No new runtime dependency: the runtime dependencies were commander and yaml before this change; the check shows this change adds none

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/verify/replay.test.ts -t "a red run names its commit and a clean tree"` | passed | 0 | 1312 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a red run on a dirty tree says so"` | passed | 0 | 1801 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "the record of an earlier run does not make the tree dirty"` | passed | 0 | 3152 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "outside git a red run records neither"` | passed | 0 | 1166 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay passes when the new checks fail on the code at red"` | passed | 0 | 1866 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a check that passes on the code at red is named"` | passed | 0 | 1872 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a baseline that fails on the code at red is named"` | passed | 0 | 1828 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "an error on the code at red is not red"` | passed | 0 | 1849 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "each item is replayed at its own red commit"` | passed | 0 | 2886 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a test file removed since red is not replayed"` | passed | 0 | 1828 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a replay without a red refuses and records nothing"` | passed | 0 | 816 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay wrong usage exits 2"` | passed | 0 | 2265 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a red that cannot be replayed is named with its reason"` | passed | 0 | 2558 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "an item marked REPLAY none is not replayed"` | passed | 0 | 1588 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line needs a reason and an item"` | passed | 0 | 714 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line does not make a red stale"` | passed | 0 | 2186 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay without a test side or git exits 2"` | passed | 0 | 2459 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay settings that cannot be used are errors"` | passed | 0 | 824 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "the setup command runs in the temporary checkout"` | passed | 0 | 3863 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a project below the root of its repository is replayed"` | passed | 0 | 1820 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: a new red run of an open change is replayed"` | passed | 0 | 2445 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: a change archived on the branch is replayed"` | passed | 0 | 2927 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: a red run on the base branch is not replayed"` | passed | 0 | 1948 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: a new red run without a commit fails"` | passed | 0 | 1382 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: an archived change without its red fails"` | passed | 0 | 3069 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: an unknown ref exits 2"` | passed | 0 | 1363 ms | 1 |
| `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a replay is recorded per item"` | passed | 0 | 1855 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "fidelity says whether a red was replayed"` | passed | 0 | 4200 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a malformed replay or commit is refused"` | passed | 0 | 5360 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay prints JSON"` | passed | 0 | 2503 ms | 1 |
| `npx vitest run tests/evals/guards.test.ts -t "replay: G15 and G17 are caught in CI"` | passed | 0 | 3995 ms | 1 |
| `npx vitest run tests/verify/replay-repository.test.ts -t "the documents say how to replay and its limits"` | passed | 0 | 686 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay leaves the checkout alone"` | passed | 0 | 5384 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "an interrupted replay removes its checkout"` | passed | 0 | 4314 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a replay is never the passing run"` | passed | 0 | 3308 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "without git or a test side a change goes from red to archive"` | passed | 0 | 5700 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "archive requires a replay only when the project says so"` | passed | 0 | 13069 ms | 3 |
| `npx vitest run tests/verify/replay.test.ts -t "a change without flow 2 is unaffected"` | passed | 0 | 760 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "records without a commit are read as before"` | passed | 0 | 1675 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 612 ms | 1 |

## Dropped checks

None.

## Failures

None.
