# Spec delta: loops

## MODIFIED Criteria

### Criterion: The answer follows from the state of the change
Serves: One command says whether the agent may stop, A loop ends in one of four ways and each is recorded
The answer SHALL be computed from the change's files, its git history and the ledger:
stop when the change is archived, when it is queued and its next step is the archive
job's, when the next step or the step after it is the owner's, when the budget is spent
with work left, or when a block stands; continue otherwise. Nothing an agent prints or
passes on the command line SHALL change it.

#### Scenario: Each state has its answer
- GIVEN a loop state for each of: owner's step, implementer's step followed by an owner's step, a spent budget, a standing block, and a plain implementer step
- WHEN the answer is computed
- THEN the first four are stop with reason `owner`, `owner`, `budget` and `blocked`, and the last is continue
- CHECK: `npx vitest run tests/loop`

#### Scenario: An archived change
- GIVEN a change that is in the ledger
- WHEN the loop is asked
- THEN it exits `0` with `stop (archived)` and creates no file
- CHECK: `npx vitest run tests/commands/loop.test.ts`

### Criterion: Rounds and stops are recorded by the CLI
Serves: A loop ends in one of four ways and each is recorded
Each continue answer SHALL append a `round` event, with the latest verify run or
`null`, to the change's `loop.yaml`, and each stop answer a `stop` event with its
reason, except a stop for an archived or a queued change, which SHALL write nothing.
Events SHALL be numbered from 1 in the order they were recorded. A stop that repeats
the previous event SHALL NOT be appended again, so the file MUST NOT grow while a
harness waits for the owner.

#### Scenario: Events are numbered and kept in order
- GIVEN a change folder without `loop.yaml`
- WHEN a round, a block with an item and a lift are appended
- THEN reading the file returns them numbered 1, 2 and 3 with the fields given, and a folder without the file reads as no events
- CHECK: `npx vitest run tests/loop`

#### Scenario: A round names the latest verify run
- GIVEN an approved change with one failed verify run
- WHEN the loop is asked
- THEN the recorded round holds `run: 1`, and `run: null` when there was no run
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: Asking again while waiting for the owner
- GIVEN a change whose answer is stop for the same reason three times in a row
- WHEN the loop is asked each time
- THEN `loop.yaml` holds one stop event, and a stop, a different stop and the first again are three events
- CHECK: `npx vitest run tests/commands/loop.test.ts`

### Criterion: A passing change is never stopped for the budget
Serves: A passing loop asks the owner nothing new
When the latest verify run passed on the files as they are, the next step SHALL be the
review or the archive whatever the round count, and `approve` SHALL answer that there
is nothing to approve, unless the change is queued and the archive job's refusal names
its current queuing commit. Then the refusal's fix is work left: a spent budget SHALL
make the next step the owner's `ivk approve <change>`, and `approve` SHALL accept
approving again, which grants the rounds anew.

#### Scenario: The checks pass on the last round of the budget
- GIVEN a budget of 1 round, one round used, and then a passing current run
- WHEN the loop is asked
- THEN it exits `1` with `openintend archive <change>` as the implementer's next step
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: A spent budget on a passing change
- GIVEN a spent budget and a last run that passed and is current
- WHEN the next step is computed
- THEN it is the archive at standard risk, and the owner's review with no budget stop when a review is asked
- CHECK: `npx vitest run tests/status.test.ts -t "a spent budget stops work|a spent budget never stops a passing change|a standing block is the owner step|a block does not outrank a closed intent gate"`

#### Scenario: Not a reason to approve
- GIVEN a spent budget and a last run that passed and is current
- WHEN the owner runs approve
- THEN it answers that there is nothing to approve
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget|approving again grants rounds|nothing to approve while the loop runs|a stopped loop is not approved without a confirmation|a stopped loop still needs an interactive terminal|a spent budget on a passing change is not a reason to approve|approving again answers a block"`

#### Scenario: A refused change is the exception
- GIVEN a queued change whose run passed and is current, whose budget is spent, and whose archive the job refused for the current queuing commit
- WHEN the next step is computed and the owner runs approve and confirms
- THEN the next step is the owner's `ivk approve <change>` marked as a budget stop, the prompt says the loop stopped for its budget, a new approval is recorded, and the loop then continues with the fix at round 1
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "a refused queued change with a spent budget can be approved again"`

### Criterion: A broken loop file is never an answer
Serves: The project's conventions
A `loop.yaml` that is not a list of well-formed events, a refusal record
(`refused.yaml`) of a queued change that does not read as one, an unknown change and a
change without `flow: 2` SHALL be exit `2` naming the file or the change, MUST NOT be
answered with stop or continue, and MUST NOT append anything.

#### Scenario: A file edited by hand or cut short
- GIVEN a `loop.yaml` whose `events` is not a list, or that holds an event of an unknown type, a round without a time, a stop with an unknown reason or a block with an empty reason
- WHEN the events are read
- THEN reading fails as a broken project file whose message names `openintend/changes/<change>/loop.yaml`
- CHECK: `npx vitest run tests/loop`

#### Scenario: Wrong usage of the loop command
- GIVEN an unknown change, a change without `flow: 2`, and a change with a broken `loop.yaml`
- WHEN the loop is asked
- THEN each exits `2` and nothing is appended
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: A refusal record that does not read
- GIVEN a queued change whose `refused.yaml` is not YAML, and one whose record lacks `queued_at` or `reason`
- WHEN the loop and `ivk status <change>` are asked
- THEN each exits `2` naming `ivk/changes/<change>/refused.yaml`, the loop does not say `stop (queued)`, and nothing is appended
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a refusal record that does not read is never an answer"`

## ADDED Criteria

### Criterion: A queued change stops the loop, a refused one continues with the fix
Serves: A queued change stops the loop, a refused one names the fix, status and loop agree
For a change that holds a queue record, `ivk loop <change>` SHALL take the next step
that `ivk status <change>` gives. When that step is the archive job's (status:
`nothing: the archive job archives <change> after the merge that queued it`), the loop
SHALL exit `0`, print `<change>: stop (queued). ` followed by that step on stdout, give
`queued` as the `reason` of `--json`, and leave `loop.yaml` as it was. When the job's
refusal names the commit that queued the change now, the fix that status names SHALL
take the place of the archive as the implementer's step, and the loop SHALL continue
with it only while the next step is the implementer's: a standing block, a gate that
waits for the owner, and a spent budget or no progress with that fix left SHALL give the
owner's step in `status` and the loop alike, and the loop SHALL stop with its reason. A
standing block on a queued change SHALL be the owner's step, not a finished change; a
spent budget SHALL not stop a queued change whose run passes and that holds no current
refusal. A current refusal is the one exception to "A passing change is never stopped
for the budget", as that criterion states. When a gate or a run moved after the queuing, the loop SHALL
answer as for any change with that step. For a queued change the next step SHALL never
be `ivk archive <change>`.

#### Scenario: Queued, nothing left
- GIVEN a verified change queued with `ivk archive <change> --queue` and committed
- WHEN the loop is asked twice, as text and with `--json`
- THEN each exits `0`, stdout says `stop (queued)` and the step status names, the JSON `reason` is `queued` and `next` equals that of `status --json`, and `loop.yaml` is byte for byte as it was, or still absent
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a queued change stops and writes nothing"`

#### Scenario: Refused by the archive job
- GIVEN a queued change with a refusal record that names its current queuing commit
- WHEN the loop is asked
- THEN it exits `1`, records a round, and its next step is the fix status names, never `ivk archive <change>`
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a refused queued change continues with the fix"`

#### Scenario: A refused change with a block standing
- GIVEN a queued change with a current refusal and a standing block
- WHEN `ivk loop` and `ivk status` are asked
- THEN the loop exits `0` with `stop (blocked)`, and status gives the same owner's step, to read the block
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a refused change with a block standing stops as blocked"`

#### Scenario: A refused change with the budget spent
- GIVEN a queued change with a current refusal, whose run still passes, and a spent budget
- WHEN `ivk loop` and `ivk status` are asked
- THEN the loop exits `0` with `stop (budget: <n> of <n> rounds used)` and `ivk approve <change>`, and status gives the same owner's step
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a refused change with the budget spent stops for the budget"`

#### Scenario: A queued change with a block standing
- GIVEN a queued change without a refusal and with a standing block
- WHEN `ivk loop` and `ivk status` are asked
- THEN the loop exits `0` with `stop (blocked)`, not `stop (queued)`, and status gives the same owner's step
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a queued change with a block standing stops as blocked"`
- BASELINE: before this change status already put a standing block before the queue (queuedNext replaced only the archive step), and the loop never read the queue; the test keeps that order once the queue moves into the step

#### Scenario: A queued change with the budget spent
- GIVEN a queued change without a refusal, whose run passes, and a spent budget
- WHEN `ivk loop` is asked
- THEN it exits `0` with `stop (queued)`: a passing change is never stopped for the budget
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a queued change with the budget spent stops as queued"`

#### Scenario: A stale refusal
- GIVEN a queued change whose refusal record names an earlier queuing commit
- WHEN the loop is asked
- THEN it exits `0` with `stop (queued)`
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a refusal for an earlier queuing does not hold the loop"`

#### Scenario: Work left after the queuing
- GIVEN a queued change whose spec changed after its passing run
- WHEN the loop is asked
- THEN it exits `1` with `ivk verify <change>` as the next step, the same step status gives
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a queued change with work left continues"`
- BASELINE: a run made on other files was already the implementer's ivk verify step in status and loop alike, since queuedNext replaced only the archive step; the test keeps it once the queue moves into the step

#### Scenario: Through the built binary in a git repository
- GIVEN a temporary project in git with a verified change, queued and committed
- WHEN the built `ivk loop <change>` runs
- THEN it exits `0` with `stop (queued)` and `git status --porcelain` prints nothing
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "the built binary stops after archive --queue and leaves the worktree clean"`

#### Scenario: The loop instructions
- GIVEN the built-in artefacts
- WHEN `ivk instructions loop` runs
- THEN it says that after `ivk archive <change> --queue` the loop answers `stop (queued)`, and that after a refusal the fix goes in a new pull request
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "instructions loop names the queued stop"`
