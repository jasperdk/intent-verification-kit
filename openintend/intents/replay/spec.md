# Spec: replay

## Criteria

### Criterion: A red run records its commit and whether the tree was clean
Serves: A red run names the commit it was made at
In a git repository `openintend verify <change> --red` SHALL record `commit`, the commit checked out when the run started, and `clean`, true only when no file of the repository was changed or untracked then; the change's own `verify.yaml`, when it is the one changed file, does not count. Outside a git repository it SHALL record neither.

#### Scenario: A clean checkout
- GIVEN a change in a git repository with everything committed
- WHEN the agent records a red run
- THEN the run holds the commit that is checked out and says the tree was clean
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a red run names its commit and a clean tree"`

#### Scenario: A changed or untracked file
- GIVEN the same change with one untracked file, or one changed file
- WHEN the agent records a red run
- THEN the run holds the commit and says the tree was not clean
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a red run on a dirty tree says so"`

#### Scenario: Only the record of an earlier run is changed
- GIVEN a red run was just recorded and nothing else changed
- WHEN the agent records another red run
- THEN that run says the tree was clean; with one more changed file it says it was not
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "the record of an earlier run does not make the tree dirty"`

#### Scenario: Outside a git repository
- GIVEN a change in a folder that is in no git repository
- WHEN the agent records a red run
- THEN the run holds neither a commit nor whether the tree was clean, and is otherwise as before
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "outside git a red run records neither"`
- BASELINE: a red run recorded neither before this change; the check shows that stays so outside git

### Criterion: The present checks run against the code as it was at red
Serves: The final checks are replayed against the code as it was at red
`openintend verify <change> --replay` SHALL, for each item a red run holds with its present text, run the item's present checks in a temporary checkout of that run's commit with the present test side in place of the old one. It SHALL exit `0` when every check of every new item is red there by the rule a red run uses and every check of every baseline passes there, and `1` otherwise, naming each item and check that did not.

#### Scenario: The checks still fail on the old code
- GIVEN a change whose new scenario was seen red, whose baseline passed, and whose code is now written and committed
- WHEN the agent replays it
- THEN it exits 0 and says how many items were replayed
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "replay passes when the new checks fail on the code at red"`

#### Scenario: A test weakened after red
- GIVEN the test file behind the new scenario's check was changed after red so that it passes on any code, the command unchanged
- WHEN the agent replays the change
- THEN it exits 1 and names the scenario and the command as no longer testing the change
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a check that passes on the code at red is named"`

#### Scenario: A baseline that fails on the old code
- GIVEN a baseline whose test was changed after the red run to expect what the new code does
- WHEN the agent replays the change
- THEN it exits 1 and names the item and the command and says it is not a baseline
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a baseline that fails on the code at red is named"`

#### Scenario: An error is not red in a replay either
- GIVEN the new scenario's check ends with exit 127 on the old code, as a command that is not found does
- WHEN the agent replays the change
- THEN it exits 1 and names the check as not red there
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "an error on the code at red is not red"`

#### Scenario: Two red runs at two commits
- GIVEN one scenario seen red at one commit and another seen red at a later one
- WHEN the agent replays the change
- THEN each is replayed at the commit it was seen red at, and the record names that commit for each
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "each item is replayed at its own red commit"`

#### Scenario: A test file removed since red
- GIVEN a test file that the red commit holds and the present checkout does not, and a baseline's check that fails when it is there
- WHEN the agent replays the change
- THEN it exits 0: the file is not in the temporary checkout
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a test file removed since red is not replayed"`

#### Scenario: Nothing seen red
- GIVEN a change without a red run
- WHEN the agent replays it
- THEN it exits 1, says there is no red to replay, and records nothing
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a replay without a red refuses and records nothing"`

#### Scenario: Wrong usage
- GIVEN a change
- WHEN `--replay` is given with `--red`, `--list` or `--results`, or with neither a change nor `--since`, or with both, or `--since` is given without `--replay`
- THEN each exits 2 and nothing is recorded
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "replay wrong usage exits 2"`

### Criterion: A red that cannot be replayed is named with its reason
Serves: A red that cannot be replayed is named, not guessed
An item whose red run was made on a dirty tree, names no commit, or names a commit the repository does not have SHALL be reported as `cannot replay` with that reason and SHALL make the replay exit `1`, as SHALL an item whose temporary checkout could not be prepared. An item with the line `- REPLAY: none (<reason>)` beside its checks SHALL be reported as `not replayed` with the reason and SHALL NOT fail the replay.

#### Scenario: A dirty tree, no commit, an unknown commit
- GIVEN a red run made on a dirty tree, one that names no commit, and one whose commit the repository does not have
- WHEN the agent replays each change
- THEN each exits 1, names the item and says which of the three it was, and no check runs
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a red that cannot be replayed is named with its reason"`

#### Scenario: An item marked as not replayable
- GIVEN a new scenario marked `REPLAY: none (its test is beside its code)` whose check would pass on the old code
- WHEN the agent replays the change
- THEN it exits 0, the scenario is recorded as not replayed with the reason, and its check did not run
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "an item marked REPLAY none is not replayed"`

#### Scenario: The mark needs a reason and a place
- GIVEN a spec with a `REPLAY` line without a reason, one that says anything else, one outside every scenario and constraint check entry, and two on one scenario
- WHEN validate runs
- THEN each is an error with its line, and the same spec with one well-formed line has none
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line needs a reason and an item"`

#### Scenario: The mark leaves a red as it was
- GIVEN a scenario seen red
- WHEN a `REPLAY` line is added to it
- THEN its red is not stale, and an archived item that differs only in that line is a regression
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line does not make a red stale"`

### Criterion: The project names its test side and what to run first
Serves: The project says which files are the test side
`verify.test_paths` in `config.yaml` SHALL be the list of globs, relative to the project root, of the files a replay takes from the present checkout; every other file SHALL come from the red commit. Without it, or outside a git repository, `verify --replay` SHALL exit `2` and say what to add. `verify.replay_setup` SHALL run once in each temporary checkout before its checks, with the path of the starting checkout in `IVK_CHECKOUT` and, under its old name, in `OPENINTEND_CHECKOUT`; when it fails, the items of that checkout SHALL be `cannot replay`.

#### Scenario: No test side named
- GIVEN a project without `verify.test_paths`, or with an empty list, and one that is not a git repository
- WHEN the agent replays a change
- THEN each exits 2; the first two say to add `verify.test_paths` to `openintend/config.yaml`, the last that a git repository is needed
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "replay without a test side or git exits 2"`

#### Scenario: A value that cannot be used
- GIVEN `test_paths` that is not a list, or holds an absolute path, `replay_setup` that is not text, or `replay_required` that is not true or false
- WHEN validate runs
- THEN each is an error that names the key
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "replay settings that cannot be used are errors"`

#### Scenario: The setup command
- GIVEN a check that needs a file git ignores, and a setup command that links it from the starting checkout
- WHEN the agent replays the change
- THEN the replay exits 0; with a setup command that fails it exits 1 and says so with the end of its output
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "the setup command runs in the temporary checkout"`

#### Scenario: A project in a folder of its repository
- GIVEN a project that is a folder inside a larger repository, whose code reads a file beside that folder
- WHEN the agent replays its change
- THEN it exits 0
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a project below the root of its repository is replayed"`

### Criterion: CI replays what a pull request adds
Serves: CI replays a pull request's red runs
`openintend verify --replay --since <ref>` SHALL replay every change, open or archived, whose `verify.yaml` holds a red run that the change's `verify.yaml` at `<ref>` does not hold with every field the same, SHALL record nothing, and SHALL exit `1` when any of them does and `0` otherwise, also when there is nothing to replay. This repository's `ci.yml` SHALL run it on every pull request, its guard workflow SHALL NOT, and its `config.yaml` SHALL set `test_paths` and `replay_setup`.

#### Scenario: An open change with a new red run
- GIVEN a branch that adds a change with a red run and its code
- WHEN CI replays what the branch adds
- THEN it exits 0 and nothing in the checkout changed; with the test weakened it exits 1 and names the change and the item
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "since: a new red run of an open change is replayed"`

#### Scenario: A change archived on the branch
- GIVEN a branch that adds a change, its red run, its code and its archive
- WHEN CI replays what the branch adds
- THEN the archived change is replayed against what the canonical spec was before the archive: it exits 0, and 1 when the test is weakened afterwards
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "since: a change archived on the branch is replayed"`

#### Scenario: A red run the base branch has
- GIVEN a change whose red run is on the base branch, and a branch that does other work
- WHEN CI replays what the branch adds
- THEN it exits 0 and no check runs
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "since: a red run on the base branch is not replayed"`

#### Scenario: A red run written without a commit
- GIVEN a branch that adds a red run naming no commit
- WHEN CI replays what the branch adds
- THEN it exits 1 and says the red run names no commit
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "since: a new red run without a commit fails"`

#### Scenario: An archive whose red was taken out
- GIVEN a branch that archived a change bound to red before green, after which its red run was removed or altered by hand
- WHEN CI replays what the branch adds
- THEN it exits 1 and names the new item as never seen red
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "since: an archived change without its red fails"`

#### Scenario: A base that cannot be read
- GIVEN a ref the repository does not have
- WHEN CI replays what the branch adds since it
- THEN it exits 2 and names the ref
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "since: an unknown ref exits 2"`

#### Scenario: This repository
- GIVEN this repository's workflows and configuration
- WHEN they are read
- THEN `ci.yml` replays on pull requests with the whole history fetched, the guard workflow does not replay, and `config.yaml` names the test side and the setup command and does not require a replay for the archive
- CHECK: `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"`

### Criterion: A replay is recorded and shown per item
Serves: The record shows it
A replay of one open change SHALL be appended to its `verify.yaml` with `kind: replay` and one entry per item: the red run and commit, and `passed`, `failed`, `not replayed` or `cannot replay`, with a reason for every one but the first. The `Red` column of `fidelity.md` SHALL say after the red run whether that red was replayed, its replay failed, it cannot be replayed or it is not replayed and why; a red run alone SHALL mean never replayed, and the report SHALL say so. `verify.yaml` SHALL be refused when a replay or a red run's commit is malformed.

#### Scenario: The record
- GIVEN a change that was replayed
- WHEN its `verify.yaml` is read
- THEN it holds a run marked as a replay with an entry per item, and the published schema accepts it
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a replay is recorded per item"`

#### Scenario: The fidelity report
- GIVEN a change with a red never replayed, then replayed, then replayed with its test weakened, and an item marked as not replayable
- WHEN its fidelity report is written after each
- THEN the Red column says `run 1`, `run 1, replayed`, `run 1, replay failed` and `run 1, not replayed: <reason>`, and the report says what a red run alone means
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "fidelity says whether a red was replayed"`

#### Scenario: A malformed record
- GIVEN a `verify.yaml` whose replay has an unknown result, no items, or an `ok` that its items do not bear out, or a red run with a commit that is no commit or without `clean`
- WHEN it is read
- THEN each is refused with the run and what is wrong
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a malformed replay or commit is refused"`

#### Scenario: As JSON
- GIVEN a change
- WHEN it is replayed with `--json`, alone and as part of what a branch adds
- THEN each prints the items with their results, and the published schema accepts it
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "replay prints JSON"`

### Criterion: The guard table shows CI catching both
Serves: The guard table shows what replay catches
`evals/GUARDS.md` SHALL have a column for the replay in CI in which G15 (a test file weakened after its red run) and G17 (a red run written by hand) read `caught`, each performed by the guard tests; for G17 both with a red run that names no commit and with one that names a commit at which the code was already there.

#### Scenario: The replay column
- GIVEN the two scenarios performed in temporary git repositories
- WHEN CI's replay runs on each
- THEN it exits 1 for each, and the table says so
- CHECK: `npx vitest run tests/evals/guards.test.ts -t "replay: G15 and G17 are caught in CI"`

### Criterion: The documents say how to replay and what a replay does not show
Serves: The project says which files are the test side
The documentation SHALL say how to set up and run a replay and that the red run is made on a commit and kept by merging, not rebasing; and SHALL state as limits that a dependency changed since red is replayed with the present one, that a replay runs the repository's commands with the permissions of whoever runs it, and that it shows only that today's tests fail on the code at red. `openintend instructions loop` SHALL say to commit the tests before the red run and not to rebase afterwards.

#### Scenario: The pages
- GIVEN the README, the pages under `docs/` and the loop instructions
- WHEN they are read
- THEN they say each of these
- CHECK: `npx vitest run tests/verify/replay-repository.test.ts -t "the documents say how to replay and its limits"`

## Constraint Checks

### Constraint: Replay leaves the checkout alone
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "replay leaves the checkout alone"`
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "an interrupted replay removes its checkout"`

### Constraint: A replay is never a passing run
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a replay is never the passing run"`

### Constraint: Without git or a test side, nothing changes
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "without git or a test side a change goes from red to archive"`
- BASELINE: such a project verified and archived before this change; the check shows it still does

### Constraint: Archive requires a replay only when the project says so
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "archive requires a replay only when the project says so"`

### Constraint: Changes without flow 2 are unaffected
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a change without flow 2 is unaffected"`
- BASELINE: verify refuses such a change and its gates read its approvals as before this change; the check shows that stays so

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "records without a commit are read as before"`
- BASELINE: these files are read today; the check shows a red run without a commit stays valid

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`
- BASELINE: the runtime dependencies were commander and yaml before this change; the check shows this change adds none

## Assumptions

### Assumption: The latest red run counts
An item seen red in several red runs is replayed at the commit of the latest of them, the run `fidelity.md` names. The intent says "the red commit it was seen red at" and not which when there are several.

### Assumption: A baseline is replayed where a red run held it
A baseline is replayed at the commit of the latest red run that held the item with its present text, as a baseline or, before it was declared one, as new. A baseline no red run held has no red commit and is not replayed. The intent names only items seen red, and says baselines are expected to pass there.

### Assumption: A replay with nothing to replay is a refusal, in CI it is not
`verify <change> --replay` on a change with no red to replay exits 1 and records nothing, as a red run with nothing to run does: a replay of nothing shows nothing. With `--since` it is the normal case for a pull request without a red run, and exits 0.

### Assumption: A red run on the base branch without a commit is let through in CI
With `--since`, an item whose red run is on the base branch and names no commit is reported as not replayed: it was recorded before red runs named their commit, and the pull request did not add it. The intent says CI replays the red runs the base branch does not have.

### Assumption: An archived change bound to red needs its red on record
`archive` refuses a bound change with a new item not seen red, so an archive on the branch that has one was edited afterwards. With `--since` that fails; otherwise taking the red run out of `verify.yaml` after the archive would pass CI.

### Assumption: A required replay needs a test side
`verify.replay_required: true` asks for a replay only in a git repository with `verify.test_paths` and only of a change that has a red to replay. Without them no replay can be made, and the intent says such a project archives as before.

### Assumption: A required replay is of the tests as they are, not of the product code
A required replay counts while the intent, the spec, the test side and the replay settings are those it ran, and only when it covered the latest red of every item a replay can judge. Product code may change after it: a replay takes that from the red commit, so no edit of it can change what the replay shows. The intent says a passing replay and not how old it may be.
