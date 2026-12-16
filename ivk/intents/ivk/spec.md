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
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch|publish: without a remote, without gh"`
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "publish.via none records and prints the commands|publish.via command runs the publish command and nothing else publishes"`
- BASELINE: state has been in plain files since the seed, and the publish route a setting since `publish-providers`; only the sentence was out of date

### Constraint: Agent-drivable
- CHECK: `npx vitest run tests/own-intents.test.ts -t "read commands: "`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

## Assumptions

### Assumption: Existing tests, declared as baselines
Every item describes behaviour the code already has, so every one is a baseline. The statements no test showed are checked by `tests/own-intents.test.ts`, which this change adds; no product code changes.

### Assumption: Building with the tool is shown by its traces
No command can show that a command was used from the change after the one that introduced it. The checks show what that leaves behind: each capability published by an archived change that is on the ledger, the ledger in step with the canonical files, and the rule that a deviation is listed.
