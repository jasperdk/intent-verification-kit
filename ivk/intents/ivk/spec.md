# Spec: openintend

## Criteria

### Criterion: Intent and spec live in the repository
Serves: Intent lives in the repository
Each capability's intent and spec SHALL be Markdown files under `openintend/intents/`, read by the same parser that checks them.

#### Scenario: A capability is described
- GIVEN this repository and a project with a capability
- WHEN its files are validated and one is outlined
- THEN the intent and the spec beside it are read and checked, and people and agents get the same outline
- CHECK: `npx vitest run tests/commands/validate.test.ts tests/commands/show.test.ts tests/self.test.ts -t "a new-format canonical intent and its spec are validated at the stored risk|a new-format capability: outcomes, constraints|own repository validates"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: Every change follows one workflow
Serves: Every change follows one workflow
A change SHALL go from intent through approval, spec and build, verify and, where asked, acceptance, to archive, which merges its intents and specs into the canonical ones.

#### Scenario: A change from start to finish
- GIVEN the handover example
- WHEN a change is taken from `new` to its archive, and a second one corrects it
- THEN each step leads to the next and the canonical files end as the two changes say
- CHECK: `npx vitest run tests/walkthrough.test.ts -t "the handover walkthrough: intent, spec, verify"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A change is archived
- GIVEN a verified change
- WHEN it is archived
- THEN the capability's canonical intent and spec are the merged ones and the change folder is in the archive
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a standard change archives: merged files published"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A delta is merged
- GIVEN a delta that adds an item to an existing capability
- WHEN it is applied
- THEN the canonical text has the new item and every earlier one unchanged
- CHECK: `npx vitest run tests/intent/section-delta.test.ts -t "adds, modifies and removes outcomes and constraints; untouched lines are byte-identical"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: A person's decisions are enforced by gates
Serves: A person's decisions are enforced by gates
No change SHALL be archived without a current approval of its intent nor, by default, at `high` risk with an unchecked row and no acceptance, and an edit to what was approved SHALL make the approval stale.

#### Scenario: Approval is missing
- GIVEN a change with no approval of its intent
- WHEN its gate is checked and it is archived
- THEN the gate is closed and says there is no approval, and the archive is refused
- CHECK: `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts -t "intent: no approval|without an approval is refused before anything runs"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Edited after approval
- GIVEN an approved intent
- WHEN it is edited
- THEN its gate is closed as stale
- CHECK: `npx vitest run tests/change/gates.test.ts -t "intent: stale after editing an intent file"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Something no check shows
- GIVEN a high-risk change with an unchecked row and no acceptance
- WHEN it is archived
- THEN it is refused
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "high with an unchecked row and no decision is refused"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

#### Scenario: An agent tries to decide
- GIVEN an agent's command that would record an approval, an acceptance or a verdict, and a pull request that adds one
- WHEN the hook and the guard judge them
- THEN both refuse
- CHECK: `npx vitest run tests/claude-hook.test.ts tests/ci-guard.test.ts -t "a shell command that records an approval is refused|a shell command that records an acceptance is refused|a shell command that records a verdict is refused|recording the intent approval of a flow 2 change is refused|recording an acceptance on a flow 2 change is refused|a verdict line is refused, and allowed"`
- BASELINE: the hook and the guard have refused these since `process-hooks`

#### Scenario: Any order of steps
- GIVEN any generated sequence of edits, approvals, runs and archives
- WHEN the gates are read after each step and an archive is tried
- THEN the gates are open or closed as the rules say, and an archive succeeds exactly when they allow it
- CHECK: `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/gate-order.test.ts tests/invariants/archive-sequences.test.ts`
- BASELINE: the generated tests have shown this since `generated-invariant-tests`

### Criterion: Every archived change is checked and recorded
Serves: Every archived change is checked and recorded, Failures are clear and leave nothing half-written
Archive SHALL publish only on passing checks and append one line, for human and agent implementers alike. A refused archive SHALL publish nothing and record no more than the run it made. A command outside a project or on a missing item SHALL say what is wrong and what to do next, one line each, and exit `2`.

#### Scenario: Archive of failing work
- GIVEN a change whose checks fail
- WHEN it is archived
- THEN it is refused, the run is recorded with the change, and the canonical files, the ledger and the archive are as they were
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "a check failing at archive time: exit 1|a high change whose checks fail is not archived"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Archive refused before its checks
- GIVEN a change that lacks its approval or whose target cannot be written
- WHEN it is archived
- THEN nothing is written at all
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "without an approval is refused before anything runs|is refused before anything runs"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: One line per archived change
- GIVEN an archived change
- WHEN its ledger is read and it is archived again
- THEN the ledger has one line for it, with what the agent did, and the owner's verdict later adds a line of its own
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts -t "one v 3 line|a second archive is a no-op|a later verdict is appended and wins"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: A human and an agent
- GIVEN an implementer recorded as `human` and one as an agent
- WHEN a change of each is archived
- THEN the same checks and the same line apply, and a person's name is refused
- CHECK: `npx vitest run tests/archive/archive.test.ts tests/archive/verified.test.ts -t "isPerformer accepts|isPerformer refuses|a performer named as a person is refused"`
- BASELINE: the earlier workflow has worked this way since `governed-walkthrough`

#### Scenario: A command that cannot run
- GIVEN a folder that is no project, and names that do not exist
- WHEN commands run there and on them
- THEN each prints what is wrong and what to do next, exits `2` and writes nothing
- CHECK: `npx vitest run tests/own-intents.test.ts -t "failure: "`
- BASELINE: the second line has been there since `fix-hints`; this change only adds the test that shows both

#### Scenario: A write that is interrupted
- GIVEN a record being written
- WHEN the process is killed or the write fails
- THEN the record is the old one or the new one, never part of either
- CHECK: `npx vitest run tests/atomic.test.ts -t "a write that fails half way|a process killed while writing leaves|every record writer in src writes through writeAtomic"`
- BASELINE: records have been written whole since `record-hardening`

### Criterion: What is asked scales with risk
Serves: What is asked scales with risk
By default, the risk class SHALL decide the elements an intent needs and whether a person accepts the result, so that a `low` change needs only Intent and one outcome or constraint.

#### Scenario: A low-risk change
- GIVEN an intent with only Intent and one constraint
- WHEN it is validated at `low`, `standard` and `high`
- THEN it passes at `low`, and the higher classes ask for more
- CHECK: `npx vitest run tests/intent/intent-file.test.ts -t "low with only|standard without Domain Context is missing-element|high requires all six"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Who accepts
- GIVEN changes of each class, with and without an unchecked row
- WHEN their acceptance is worked out
- THEN only a `high` one with something unchecked asks a person
- CHECK: `npx vitest run tests/change/gates.test.ts -t "accept: not asked below high risk|accept: not asked at high risk when every row is checked|accept: no acceptance, when a row is unchecked"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

### Criterion: The tool is built with itself
Serves: The tool is built with itself
Every capability after the seed SHALL be published by a change in this repository, and this repository SHALL pass its own commands.

#### Scenario: The repository checks itself
- GIVEN this repository
- WHEN its intents are validated and its ledger is checked against its canonical files
- THEN both pass
- CHECK: `npx vitest run tests/self.test.ts tests/docs.test.ts -t "own repository validates|ledger and canonical files pass ledger --check"`
- BASELINE: the repository has checked itself since its first archived change, and its ledger since `ledger-binding`

#### Scenario: Every capability came through a change
- GIVEN the canonical capabilities and the archive of this repository
- WHEN they are compared
- THEN each capability was published by an archived change that is on the ledger
- CHECK: `npx vitest run tests/own-intents.test.ts -t "built with itself: every canonical capability"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

#### Scenario: A step done by hand is listed
- GIVEN this repository's instructions for agents
- WHEN they are read
- THEN they say that what was done differently is listed in the pull request
- CHECK: `npx vitest run tests/own-intents.test.ts -t "built with itself: the instructions ask for a list"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Criterion: Every usage error exits 2
Serves: Wrong usage exits 2 for every command
`ivk` SHALL exit `2` for no command, an unknown command, an unknown option, a missing or extra argument and an option without its value, SHALL give the error object under `--json`, and SHALL exit `0` for `--help` and `--version`.

#### Scenario: A typo in loop is not keep working
- GIVEN a project with an open change
- WHEN `ivk loop <change> --josn` and `ivk loop` with no change run
- THEN each exits `2`, never `1`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: loop typo exits 2"`

#### Scenario: Each kind of parser error
- GIVEN a project
- WHEN `ivk`, `ivk frob`, `ivk gate`, `ivk gate a b c d`, `ivk show --bogus` and `ivk new x --risk` run
- THEN each exits `2` with a message saying what is wrong
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: parser errors exit 2"`

#### Scenario: JSON, help and version
- GIVEN a project
- WHEN `ivk status --json --bogus`, `ivk loop --help` and `ivk --version` run
- THEN the first exits `2` with an `error` object on stdout, and the others exit `0`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: json help version"`

#### Scenario: The documentation says so
- GIVEN the README and the command documentation
- WHEN they are read
- THEN they say that every usage error, the parser's included, exits `2`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: usage exit documented"`

### Criterion: A run leaves the temp folder as it found it
Serves: No temporary folder is left behind
Each command, script and eval runner entry that creates anything under the system temp
folder SHALL remove it before its process ends, on every way out: exit `0`, `1` and `2`,
a thrown error, SIGINT and SIGTERM. A signal SHALL still end the process non-zero at once,
also while it waits for a check, and its detached watcher SHALL remove what it held as it
ends. Every name it chooses there SHALL begin with one of ivk's own
prefixes, kept in one list, each `ivk-` and a word. The only folder left on purpose is
an owner step's copy of the owner's files, named `ivk-before-`, which is not in the list,
and whose path the step prints. An eval workspace the system will not let go of after
retries is left for the sweep, and the runner prints its path.
The tests run each process with `TMPDIR` pointed at a new, empty folder and read that
folder after the process has ended.

#### Scenario: The guard, every way out
- GIVEN a repository whose pull request the guard passes, one it fails, one that moves an item, and a call with a wrong argument
- WHEN `ivk guard` runs on each with `TMPDIR` pointed at an empty folder
- THEN it exits `0`, `1` and `2` as before, and the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: guard passes, fails, moves an item and is misused, and leaves nothing"`

#### Scenario: Verify, every way out
- GIVEN a change whose checks pass, one whose check fails, a test-report folder to read and a call with a wrong argument
- WHEN `ivk verify`, `ivk verify --results` and `ivk verify --replay` run on them with `TMPDIR` pointed at an empty folder
- THEN each exits as before, and the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: verify passes, fails, reads reports, replays and is misused, and leaves nothing"`
- BASELINE: #625 moved verify's report folders onto src/temp.ts (one root, one watcher: the item also counts 1 watcher for 71 checks), and a replay's tree had its own watcher before; this change adds the sweep and the touch, which the sweep items check

#### Scenario: A thrown error
- GIVEN a command made to throw after it created its temporary folder
- WHEN it runs with `TMPDIR` pointed at an empty folder
- THEN it ends with the error and the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a thrown error after the folder was made leaves nothing"`
- BASELINE: #625 (src/temp.ts) made a process remove its root at exit, also after an uncaught error; this change keeps that and adds the sweep, which other items check

#### Scenario: Interrupted
- GIVEN `ivk verify` and `ivk guard`, each stopped by a check or a `git` call that waits
- WHEN SIGINT is sent to one run and SIGTERM to another while it waits
- THEN each process ends non-zero, and the `TMPDIR` folder is empty once it has ended
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"`

#### Scenario: Killed
- GIVEN `ivk verify --replay` waiting in a check inside its verify tree
- WHEN the process is killed with SIGKILL
- THEN the detached watcher removes the tree within a few seconds, and nothing else of the run is left in the `TMPDIR` folder
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: a verify killed with SIGKILL is cleaned up by its watcher"`
- BASELINE: a replay's tree has had its detached watcher since verify --replay was built, and #625 gave the process root one; this change keeps both

#### Scenario: Owner steps
- GIVEN an owner step that publishes, one that is refused, and one that cannot put the owner's files back
- WHEN each runs with `TMPDIR` pointed at an empty folder and a fake `git` and `gh`
- THEN after the first two the folder is empty, and after the third it holds only the `ivk-before-` folder whose path the step printed
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: owner steps leave nothing but the copy they print"`
- BASELINE: #625 moved the owner step onto src/temp.ts and kept only the printed ivk-before- copy; this change keeps that copy out of the sweep, which the owner's-copy item checks

#### Scenario: The scripts
- GIVEN `scripts/archive-job.mjs` on a queued change it archives and one it refuses, and `scripts/prepublish.mjs` stopped by a failing step
- WHEN each runs with `TMPDIR` pointed at an empty folder
- THEN the folder is empty afterwards
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the archive job and prepublish leave nothing"`

#### Scenario: The eval runner, every entry point
- GIVEN the eval runner's `check-tasks`, `guards`, a `run` with the fake adapter that is scored, its `posthoc`, a `narrow` run with the fake adapter, and a run with the claude-code adapter against a stub `claude` command
- WHEN each runs with `TMPDIR` pointed at an empty folder
- THEN the folder is empty afterwards: the workspaces, the shared tools, the scoring and check folders and the adapter's home are gone
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every eval runner entry point leaves nothing"`
- BASELINE: #625 moved every eval runner entry point onto src/temp.ts; this change renames their folders to ivk- (checked by the every-creator item) and adds the sweep

#### Scenario: An eval run interrupted
- GIVEN a `run` with the fake adapter whose agent waits inside its workspace
- WHEN SIGINT is sent to one run and SIGTERM to another
- THEN each ends non-zero, and the workspace and the shared tools are gone from the `TMPDIR` folder
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval run stopped by SIGINT or SIGTERM leaves nothing"`
- BASELINE: #625 put the eval workspace and the shared tools in the process root, whose watcher removes them when the runner is ended by a signal

#### Scenario: An eval workspace that cannot be removed
- GIVEN a run whose workspace removal fails with `EBUSY` on every retry
- WHEN the run ends
- THEN the run is still recorded, the workspace is the only thing left in the `TMPDIR` folder, and the runner prints its path
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: an eval workspace that cannot be removed is named"`

#### Scenario: Every creator is covered and named ivk-
- GIVEN the files under `src/`, `adapters/`, `scripts/` and `evals/src/`
- WHEN they are searched for code that creates under the system temp folder
- THEN each such file is in the list the tests above cover, and every name it chooses there begins with a prefix from ivk's list, which does not hold `ivk-before-`, so a new creator fails until it is tested
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: every file that creates under the temp folder is covered and names it ivk-"`

#### Scenario: The documentation states the promise and its limit
- GIVEN the README and the documentation pages
- WHEN they are read
- THEN they say that a run removes what it created in the temp folder, name the owner step's copy as the one folder left on purpose and never swept, say that a process killed with SIGKILL, a machine that stops, or an eval workspace the system will not let go of can leave `ivk-` folders until the next sweep, and say what the sweep takes and when it runs
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: the documentation states the promise and its limit"`

### Criterion: ivk sweeps its own old leftovers
Serves: No temporary folder is left behind
At the start of each command, script and eval runner entry that creates a temporary
folder, before it creates one, ivk SHALL remove entries directly under the system temp
folder whose name begins with a prefix from its list, that are owned by the current user
(where the system reports no owner, the user's own temp folder counts as theirs) and
whose own modification time is more than 24 hours old. It SHALL not follow a link: a link
with such a name is left alone, and nothing a link inside a folder points at is removed.
A run that holds a folder SHALL touch it at least once an hour. The sweep SHALL look at
no more than 1,000 entries and stop after 500 milliseconds, leaving the rest for the
next run; it SHALL ignore what it cannot remove and SHALL not change the command's exit
code, output or error output. Hooks SHALL not sweep.

#### Scenario: An old leftover is removed
- GIVEN an `ivk-guard-` folder in the `TMPDIR` folder, owned by the user, last modified two days ago
- WHEN `ivk guard` runs
- THEN the folder is gone, and the guard's exit code and output are those of a run without it
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: an old ivk folder is removed"`

#### Scenario: A fresh folder and a long run are kept
- GIVEN an `ivk-guard-` folder last modified an hour ago, and a verify run that holds its tree for more than an hour with the clock moved on
- WHEN another command sweeps after a day has passed for the first and while the second still runs
- THEN the fresh folder stays, and the running verify's tree stays because the run touched it within the hour
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a fresh folder and the folder of a long run are kept"`

#### Scenario: Another user's or another name is kept
- GIVEN old entries owned by another user with an ivk prefix, and old entries of the user named `openintend-base-…`, `ivk-head-…` (a test's) and `my-tool-…`
- WHEN the sweep runs
- THEN all of them stay
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: another user's entry and another prefix are kept"`

#### Scenario: A link is not followed
- GIVEN an old link named `ivk-guard-…` that points at a folder outside the temp folder, and an old `ivk-guard-` folder holding a link to another folder
- WHEN the sweep runs
- THEN the first link and what it points at stay, the second folder is removed, and the folder its link pointed at and its files stay
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a link is not followed"`

#### Scenario: The owner's copy is kept
- GIVEN an `ivk-before-` folder an owner step left a week ago
- WHEN the sweep runs
- THEN the folder and the files in it stay
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: the owner step's copy is never swept"`

#### Scenario: A sweep that cannot remove something
- GIVEN an old ivk folder that cannot be removed, and more old ivk folders than the sweep looks at in one run
- WHEN `ivk verify` runs
- THEN it exits, prints and writes to error output as a run without them does, the sweep stops within its count and time, and the folders it did not reach are removed by later runs
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: a failure to remove and a full temp folder do not change the command"`

#### Scenario: Hooks and read commands do not sweep
- GIVEN an old ivk folder
- WHEN a hook call and `ivk status` run
- THEN the folder is still there
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "sweep: hooks and commands that create no temp folder do not sweep"`

## Constraint Checks

### Constraint: No OpenSpec dependency
- CHECK: `npx vitest run tests/own-intents.test.ts -t "package: OpenSpec is no dependency"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: Platform
- CHECK: `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

### Constraint: Minimal dependencies
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts tests/own-intents.test.ts -t "runtime dependencies are commander and yaml|package: an ES module for Node 26 or later"`
- BASELINE: the runtime dependencies have been these two since the seed

### Constraint: Plain files only
- CHECK: `npx vitest run tests/own-intents.test.ts -t "plain files: no source opens"`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch|publish: without a remote or with --no-pr"`
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands|publish.via command runs the publish command and nothing else publishes"`
- BASELINE: state has been in plain files since the seed, and the publish route a setting since `publish-providers`; only a test title changed

### Constraint: Agent-drivable
- CHECK: `npx vitest run tests/own-intents.test.ts -t "read commands: "`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

## Assumptions

### Assumption: Existing tests, declared as baselines
Every item describes behaviour the code already has, so every one is a baseline. The statements no test showed are checked by `tests/own-intents.test.ts`, which this change adds; no product code changes.

### Assumption: Building with the tool is shown by its traces
No command can show that a command was used from the change after the one that introduced it. The checks show what that leaves behind: each capability published by an archived change that is on the ledger, the ledger in step with the canonical files, and the rule that a deviation is listed.
