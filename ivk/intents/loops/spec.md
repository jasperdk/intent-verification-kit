# Spec: loops

## Criteria

### Criterion: The loop command answers with an exit code
Serves: One command says whether the agent may stop
`ivk loop <change>` SHALL exit `0` when the agent may stop and `1` when it must
continue, for a `flow: 2` change. The stop line SHALL go to stdout with the reason and
the owner's command when there is one; the continue line SHALL go to stderr with the
next step and the round. `--json` SHALL print `change`, `answer`, `reason`, `round`,
`max_rounds` and `next` on stdout for both answers.

#### Scenario: Continue while the checks have not passed
- GIVEN an approved change with no verify run, or whose last run failed
- WHEN the loop is asked
- THEN it exits `1`, stdout is empty, and stderr names the round and `ivk verify <change>` as the implementer's next step
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: Stop before the approval
- GIVEN a change whose intent gate is closed
- WHEN the loop is asked
- THEN it exits `0` and stdout says `stop (owner)` with `ivk approve <change>`
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: After a reopen both steps are printed
- GIVEN a change at high risk whose latest review is a reopen
- WHEN the loop is asked
- THEN it exits `0` and the stop line names the implementer's revision of the intent and then the owner's approval
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: The answer as JSON
- GIVEN a change that must continue, and one that may stop
- WHEN the loop is asked with `--json`
- THEN stdout holds the six keys, `reason` is `null` when continuing and `max_rounds` is `null` without a budget
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: Through the built binary
- GIVEN the built `ivk` binary and a temporary project
- WHEN `ivk loop <change>` runs before and after the archive
- THEN it exits `1` and then `0`
- CHECK: `npx vitest run tests/commands/loop.test.ts`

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

### Criterion: The budget is read from the change and written by new
Serves: The owner sets how many rounds a loop gets, A loop gets three rounds unless someone sets another number, Budgets already set stay as they are
`change.yaml` SHALL take an optional `loop.max_rounds`, a positive integer; any other
value SHALL be a broken project file naming the key. `ivk new` SHALL write it
from `loop.max_rounds` in `config.yaml`, default `3`, or from `--max-rounds <n>`, and
SHALL exit `2` and create nothing for a value that is not a positive integer. A
`loop.max_rounds` already in a `change.yaml` SHALL be read as written, whatever the
default.

#### Scenario: Reading the key
- GIVEN a `change.yaml` with `loop.max_rounds` 7, one without the key, and ones holding `0`, `-1`, `2.5`, a word or `loop: 5`
- WHEN the change is loaded
- THEN the first has 7 rounds, the second has no budget, and the rest fail naming `loop.max_rounds` and the file
- CHECK: `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml|a loop max_rounds that is not a positive integer is a usage error"`

#### Scenario: A new change gets a budget
- GIVEN a project with and without `loop.max_rounds` in `config.yaml`
- WHEN `new` runs with and without `--max-rounds`
- THEN `change.yaml` holds the default `3`, the configured value or the option's value, and a value that is not a positive integer exits `2` and creates nothing
- CHECK: `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default|new --max-rounds sets the budget|a budget that is not a positive integer creates nothing"`

#### Scenario: A budget written before the new default
- GIVEN an approved change whose `change.yaml` holds `loop.max_rounds: 20`, in a project whose `config.yaml` has no `loop` key
- WHEN the change is loaded, its `intent` gate is asked and the loop is asked
- THEN it has 20 rounds, the gate is open, the loop continues with `of 20`, and `change.yaml` is unchanged
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a budget written before the new default is kept"`
- BASELINE: a change has always read its own `loop.max_rounds` as written; the check keeps it so once the default is 3

### Criterion: The owner approves the budget and grants rounds by approving again
Serves: The owner sets how many rounds a loop gets, A loop never ends only by passing
The approve prompt SHALL state the budget of a change that has one. Rounds SHALL be
counted since the owner's latest approval or review decision. When the budget is spent
with work left, the next step SHALL be the owner's `openintend approve <change>`, and
approving again SHALL record a new approval of the same content, after which the count
starts again. `approve` SHALL answer that there is nothing to approve while the intent
gate is open and the loop is not stopped for the budget or a block.

#### Scenario: Rounds count since the owner's latest record
- GIVEN approvals and review decisions at known times and rounds between them
- WHEN the loop state is computed
- THEN only rounds after the latest approval or decision count, and a round at the same instant as an approval counts as before it
- CHECK: `npx vitest run tests/loop`

#### Scenario: The budget is spent at the limit
- GIVEN a change with a budget of 2 rounds and work left
- WHEN the loop is asked three times
- THEN it exits `1`, `1` and `0`, and the third line says `stop (budget: 2 of 2 rounds used)` with `openintend approve <change>`
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: A spent budget is the owner's step
- GIVEN a spent budget and each state with work left: validation errors, no spec, a failed last run, a run that is not current, a correct decision with no newer run
- WHEN the next step is computed
- THEN it is the owner's `openintend approve <change>`, marked as a budget stop
- CHECK: `npx vitest run tests/status.test.ts -t "a spent budget stops work|a spent budget never stops a passing change|a standing block is the owner step|a block does not outrank a closed intent gate"`

#### Scenario: The prompt states the budget
- GIVEN a change with a budget and one without
- WHEN the owner is asked to approve
- THEN the first prompt says how many rounds the agent may loop for and the second has no such line
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget|approving again grants rounds|nothing to approve while the loop runs|a stopped loop is not approved without a confirmation|a stopped loop still needs an interactive terminal|a spent budget on a passing change is not a reason to approve|approving again answers a block"`

#### Scenario: Approving again grants rounds
- GIVEN an approved change whose budget is spent with a failing run
- WHEN the owner approves again and confirms
- THEN the prompt says why the loop stopped and shows the latest run, a second approval with the same digest exists, and the loop continues at round 1
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget|approving again grants rounds|nothing to approve while the loop runs|a stopped loop is not approved without a confirmation|a stopped loop still needs an interactive terminal|a spent budget on a passing change is not a reason to approve|approving again answers a block"`

#### Scenario: Nothing to approve while the loop runs
- GIVEN an approved change with rounds left and no block
- WHEN the owner runs approve
- THEN it answers that there is nothing to approve and records nothing
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget|approving again grants rounds|nothing to approve while the loop runs|a stopped loop is not approved without a confirmation|a stopped loop still needs an interactive terminal|a spent budget on a passing change is not a reason to approve|approving again answers a block"`

#### Scenario: A stopped loop is approved only by a person who confirms
- GIVEN a change whose loop is stopped for the budget
- WHEN approve runs without an interactive terminal, or the owner does not confirm
- THEN no approval is recorded
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget|approving again grants rounds|nothing to approve while the loop runs|a stopped loop is not approved without a confirmation|a stopped loop still needs an interactive terminal|a spent budget on a passing change is not a reason to approve|approving again answers a block"`

### Criterion: The budget is covered by the approval
Serves: An agent cannot give itself rounds, Existing approvals hold
The approval hash SHALL include `loop.max_rounds` when the key is present, so that
changing it closes the `intent` gate. A change without the key SHALL hash exactly as
before this capability, and approvals recorded before it SHALL stay current.

#### Scenario: A change without a budget hashes as before
- GIVEN a `flow: 2` fixture without the key and the approval hash it had before this capability
- WHEN the hash is computed
- THEN it equals the earlier hash
- CHECK: `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before|the budget is part of the approval"`

#### Scenario: The budget is part of the approval
- GIVEN two changes that differ only in `loop.max_rounds`
- WHEN their hashes are computed
- THEN the approval hashes differ and the intent, spec and base hashes are equal
- CHECK: `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before|the budget is part of the approval"`

#### Scenario: An agent that raises the budget
- GIVEN an approved change whose budget is spent
- WHEN `loop.max_rounds` is raised in `change.yaml` without a new approval
- THEN the intent gate is closed and the loop answers `stop (owner)`
- CHECK: `npx vitest run tests/commands/loop.test.ts`

#### Scenario: This repository's recorded approvals
- GIVEN the approvals recorded in this repository's open changes
- WHEN the repository's own test runs
- THEN every approval that was current is still current
- CHECK: `npx vitest run tests/self.test.ts`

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

### Criterion: A block hands the change to the owner until it is answered
Serves: An agent that is stuck can hand back to the owner, A loop never ends only by passing
`openintend block <change> --reason <text> [--item <name>]` SHALL record a block.
While a block stands and the intent gate is open, the next step SHALL be the owner's
and the loop SHALL answer `stop (blocked)`. A block SHALL end when the owner approves
after it or when `openintend block <change> --lift` is run; both SHALL be recorded. A
block MUST have a reason; a second block while one stands, and a lift with no standing
block, SHALL be refused with exit `1` and write nothing.

#### Scenario: A block is recorded and stops the loop
- GIVEN an approved change
- WHEN a block is recorded with a reason and an item
- THEN it exits `0` naming the owner's next step, the event holds the reason and the item, and the loop then answers `stop (blocked)`
- CHECK: `npx vitest run tests/commands/block.test.ts`

#### Scenario: A lift ends it
- GIVEN a standing block
- WHEN it is lifted
- THEN a lift event is recorded and the loop continues
- CHECK: `npx vitest run tests/commands/block.test.ts`

#### Scenario: An approval ends it
- GIVEN a standing block
- WHEN the owner approves again
- THEN no block stands, and a block recorded after that approval stands
- CHECK: `npx vitest run tests/commands/block.test.ts`

#### Scenario: Answering a block by approving
- GIVEN a change whose loop is stopped for a block
- WHEN the owner approves again and confirms
- THEN the prompt says the loop stopped as blocked and shows the reason, and no block stands afterwards
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget|approving again grants rounds|nothing to approve while the loop runs|a stopped loop is not approved without a confirmation|a stopped loop still needs an interactive terminal|a spent budget on a passing change is not a reason to approve|approving again answers a block"`

#### Scenario: A block answered and then a second block
- GIVEN a block that was lifted or answered by an approval
- WHEN a second block is recorded
- THEN the second stands with its own reason
- CHECK: `npx vitest run tests/loop`

#### Scenario: Refused and wrong uses of block
- GIVEN a change with no standing block, and one with a standing block
- WHEN a lift is asked of the first, a second block of the second, or block is run without a reason, with an empty reason, with both a reason and a lift, on an unknown change, on a change without `flow: 2` or on an archived change
- THEN the first two exit `1`, the rest exit `2`, and nothing is appended
- CHECK: `npx vitest run tests/commands/block.test.ts`

#### Scenario: A block is the owner's step
- GIVEN an open intent gate and a standing block, and a closed intent gate with a block
- WHEN the next step is computed
- THEN the first is the owner's, to read the block and then approve or lift, with the reason as the note; the second is the plain approval
- CHECK: `npx vitest run tests/status.test.ts -t "a spent budget stops work|a spent budget never stops a passing change|a standing block is the owner step|a block does not outrank a closed intent gate"`

### Criterion: status shows the loop and writes nothing
Serves: status and loop agree
The change view of `openintend status` SHALL show the round, the budget when there is
one, and whether a block stands or the budget is spent; `--json` SHALL carry the same
as `loop`. `status` MUST NOT write any file. A change without `flow: 2` SHALL have no
loop line.

#### Scenario: The loop line
- GIVEN a `flow: 2` change with and without a budget, before any round, with a standing block and with a spent budget
- WHEN status prints the change
- THEN the line reads `Loop: round <n> of <max>`, or without `of`, with `; blocked` or `; budget spent` when that is so, and the JSON holds `round`, `max_rounds`, `blocked` and `budget_spent`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "status shows the loop line|status --json has the loop state|a change without flow 2 has no loop line|the list shows a blocked change as the owner step|status writes nothing while a block stands"`

#### Scenario: A blocked change in the list
- GIVEN a project with a blocked change
- WHEN status lists the changes
- THEN the change's next step is the owner's, to read the block
- CHECK: `npx vitest run tests/commands/status.test.ts -t "status shows the loop line|status --json has the loop state|a change without flow 2 has no loop line|the list shows a blocked change as the owner step|status writes nothing while a block stands"`

#### Scenario: Status writes nothing
- GIVEN a change with a standing block
- WHEN status runs
- THEN every file of the project is as it was
- CHECK: `npx vitest run tests/commands/status.test.ts -t "status shows the loop line|status --json has the loop state|a change without flow 2 has no loop line|the list shows a blocked change as the owner step|status writes nothing while a block stands"`

### Criterion: status and loop read one decision
Serves: status and loop agree
For any sequence of workflow steps, loop questions, blocks and lifts on a `flow: 2`
change, `status` and `loop` SHALL agree on whether the next step is the owner's, and
while a block stands or the budget is spent with work left the next step SHALL be the
owner's until a later approval, review decision or lift.

#### Scenario: Generated sequences with loop steps
- GIVEN generated sequences of workflow steps that also ask the loop, block and lift
- WHEN status and loop are compared with each other and with the reference model after every step
- THEN they never disagree, and the run reaches a blocked stop, a budget stop and a lift
- CHECK: `npx vitest run tests/invariants/loop-sequences.test.ts`

### Criterion: The archive line records what the loop cost
Serves: The ledger shows what the loop cost
The `v` 3 archive line of a change SHALL hold, directly after `failed_runs` and in this
order, `rounds`, `approvals`, `blocks` and `spec_versions`: every round recorded, the
approvals of the change, every block recorded, and the number of distinct spec hashes
among its verify runs. `openintend ledger` SHALL show the rounds.

#### Scenario: A change that looped
- GIVEN a change with 3 rounds, 2 approvals, 1 block and verify runs on 2 versions of the spec
- WHEN it is archived
- THEN its ledger line holds `"rounds":3,"approvals":2,"blocks":1,"spec_versions":2` directly after `failed_runs`
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost|a change that never asked the loop has zero rounds and blocks"`

#### Scenario: A change that never asked the loop
- GIVEN a change archived without `loop.yaml`
- WHEN its ledger line is read
- THEN `rounds` and `blocks` are `0`
- CHECK: `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost|a change that never asked the loop has zero rounds and blocks"`

#### Scenario: The rounds column
- GIVEN a ledger with archive lines that hold the keys
- WHEN `openintend ledger` prints it, as a table and as JSON
- THEN a `rounds` column and a `rounds` value per row are shown
- CHECK: `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column|ledger --json rows carry rounds"`

### Criterion: Lines without the loop keys read as unknown
Serves: Earlier ledger lines stay readable
A `v` 3 archive line without the four keys, and `v` 1 and 2 lines, SHALL be read as
before; their rounds SHALL be shown as unknown (`-`, or `null` in JSON) and never as
`0`. Reading and writing a line back SHALL NOT change it.

#### Scenario: An earlier archive line
- GIVEN a `v` 3 archive line written before this capability
- WHEN the ledger is read and summarised
- THEN the line reads, its rounds are `null`, and a line with the keys and a line without them are written back byte for byte
- CHECK: `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads|a line with the loop keys and a line without round-trip"`

#### Scenario: Shown as unknown
- GIVEN a ledger with `v` 1, 2 and 3 lines without the keys
- WHEN `openintend ledger` prints it
- THEN their `rounds` column shows `-`
- CHECK: `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column|ledger --json rows carry rounds"`

### Criterion: Blocks and the budget change no gate
Serves: Blocks and budgets are not gates
`openintend gate`, `openintend verify` and `openintend archive` SHALL return the same
exit codes and gate states for a change whether or not a block stands or its budget is
spent.

#### Scenario: A blocked change with a spent budget
- GIVEN two copies of a change, one with a standing block and a spent budget
- WHEN `gate` for every step, `verify` and `archive` run on both
- THEN their exit codes and the gates are the same
- CHECK: `npx vitest run tests/loop`

### Criterion: instructions loop prints the contract
Serves: The agent is told the contract
`ivk instructions loop` SHALL print the rules of working in a loop: the goal is
the approved intent, a check is not removed or weakened to get a pass, what to do each
round, how to ask whether the agent may stop, and when to block. The text MUST NOT
depend on a harness. `instructions spec` SHALL carry the sentence about not weakening a
check.

#### Scenario: The loop instructions
- GIVEN the built-in artefacts
- WHEN `instructions loop` runs, as text and with `--json`
- THEN it exits `0` and names `ivk loop`, `ivk block`, `ivk verify`, `progress.md` and the sentence `Do not remove or weaken a check to get a pass.`
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract|instructions spec says not to weaken a check"`

#### Scenario: The spec instructions
- GIVEN the built-in artefacts
- WHEN `instructions spec` runs
- THEN its text holds the same sentence
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract|instructions spec says not to weaken a check"`

### Criterion: The loop file is written only by the CLI
Serves: A loop ends in one of four ways and each is recorded
The Claude Code hook SHALL refuse an edit or a write to a change's `loop.yaml` and
SHALL allow `openintend loop` and `openintend block` as shell commands. The CI guard
SHALL report a pull request that removes or alters an existing event of an open
change's `loop.yaml`, and SHALL NOT report one that only appends events or that moves
the file into the archive through `archive`.

#### Scenario: The hook
- GIVEN the hook and a change with or without an approval
- WHEN an agent edits or writes `loop.yaml`, or runs `openintend loop` or `openintend block`
- THEN the edit and the write are refused naming rule 4, and the commands are allowed
- CHECK: `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand|the loop and block commands are allowed"`

#### Scenario: The guard
- GIVEN pull requests that delete an event, alter one, only append events, and archive a change with a `loop.yaml`
- WHEN the guard compares each with its base
- THEN the first two are findings and the last two are not
- CHECK: `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding|appending loop events is not a finding|an archived loop.yaml is not a finding"`

### Criterion: The README holds recipes that were run and the limits
Serves: Recipes that were run
The documentation SHALL have a page "Running a change as a loop" (`docs/loops.md`),
linked from the README, in which every recipe
names the harness version it was run on, and SHALL state the four limits: the round
count is a record, the agent writes the checks it loops against, wiring that lets a
judge read what the agent shows is weaker than a hook or an outer loop, and a block can
be lifted by the agent; the README's limits SHALL link to them. The handover walkthrough SHALL include a loop with a block and
the owner's answer.

#### Scenario: The section and its limits
- GIVEN `docs/loops.md` and the README
- WHEN the page is read
- THEN it exists and the README links it, holds at least the shell recipe, every recipe names a version it was run on, and the four limits are stated
- CHECK: `npx vitest run tests/loop`

#### Scenario: The walkthrough loops
- GIVEN the handover example
- WHEN the walkthrough is replayed
- THEN a failing verify, a continue, a block, a blocked stop, the second approval, a continue, a passing verify and the archive follow each other, the loop then answers stop, and the archive line holds `"rounds":2,"approvals":2,"blocks":1`
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: The narrowed checks of this spec name tests that exist
Serves: The project's conventions
Every check of this spec that names tests with `-t` SHALL name only titles that are in
the test file it runs, so that a renamed or removed test MUST fail a check instead of
dropping out of it.

#### Scenario: A check that names a test
- GIVEN this spec, in the change or once it is canonical
- WHEN each alternative of each `-t` pattern is looked up in its test file
- THEN every one is the title of a test there
- CHECK: `npx vitest run tests/loop`

### Criterion: init writes the round budget
Serves: A loop gets three rounds unless someone sets another number
A `config.yaml` that `ivk init` creates SHALL hold `loop.max_rounds: 3`, after a
comment that says it is the round budget `ivk new` gives a change and names
`ivk new --max-rounds` and the change's `change.yaml` as the other places to set it.
`init` SHALL NOT change a `config.yaml` that exists.

#### Scenario: A new project
- GIVEN an empty folder
- WHEN `init` runs, then `new`
- THEN `config.yaml` holds `loop:` with `max_rounds: 3` after a comment naming `ivk new --max-rounds` and `change.yaml`, `validate` exits `0`, and the new change holds `max_rounds: 3`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "init writes the round budget"`

#### Scenario: An existing config
- GIVEN a project whose `config.yaml` has no `loop` key, and one that sets `loop.max_rounds: 8`
- WHEN `init` runs
- THEN each `config.yaml` is unchanged, and `new` gives the first `3` and the second `8`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "init adds no round budget to an existing config"`

### Criterion: The budget is shown with where it is set
Serves: The budget is shown with where it is set
For a change with a budget, the approve prompt SHALL state the change's own number and
name `loop.max_rounds` in its `change.yaml`; for a change without one it SHALL have no
such line. The help of `new --max-rounds` SHALL give `3` as the default. `docs/loops.md`
SHALL give `3` as the default and name the three places to set another number: the
project's `config.yaml`, `ivk new --max-rounds`, and the change's `change.yaml` before
the owner approves it. No page under `docs/`, the README or the handover example SHALL
give `20` as the default.

#### Scenario: The prompt names the change's own budget
- GIVEN changes with budgets of 3 and 12, and one without a budget
- WHEN the owner is asked to approve
- THEN the prompts say 3 and 12 rounds, each naming `loop.max_rounds` in `change.yaml`, and the third has no budget line
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt names the change's own budget"`

#### Scenario: The help gives the default
- GIVEN the built binary
- WHEN `ivk new --help` runs
- THEN the `--max-rounds` line gives `3` as the default and `loop.max_rounds` in `config.yaml`
- CHECK: `npx vitest run tests/commands/new.test.ts -t "the max-rounds help gives the default 3"`

#### Scenario: The documentation gives the default and the places
- GIVEN the documentation pages, the README and the handover example
- WHEN they are read
- THEN `docs/loops.md` gives the default `3` and names `config.yaml`, `--max-rounds` and `change.yaml`, and no page gives `20` as the default
- CHECK: `npx vitest run tests/docs.test.ts -t "the round budget default is 3 and where to set it"`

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

## Constraint Checks

### Constraint: No harness code in the product
- CHECK: `npx vitest run tests/loop`

## Assumptions

### Assumption: Which checks run a whole file and which name tests
A check that names a test with `-t` exits `0` when the name matches nothing. A check
that runs a whole large file costs time on every `verify`, and CI runs the canonical
checks twice. So the files this change creates (the folder `tests/loop/`, run as one
command, `tests/commands/loop.test.ts`, `tests/commands/block.test.ts`,
`tests/invariants/loop-sequences.test.ts`) and two short existing files
(`tests/self.test.ts`, `tests/walkthrough.test.ts`) run whole, and checks into the
other existing files name their tests. There is one command per test file, holding
every title this spec needs from that file, so scenarios that share a file share its
check and `verify` starts the test runner eighteen times, not once per scenario.
`tests/loop/spec-checks.test.ts` fails when a named title is not in its file, which
closes the gap the `evals` spec closes the same way.

### Assumption: Recipes are checked by what the README says, not by running a harness
The outcome asks that every printed recipe was run with the version it names. No
command can show that a harness was run on a machine, and CI has no agent harness. The
check is that every recipe states its version and that the shell recipe, which needs no
harness, is there; that each was really run is stated in the pull request of that task
and is the reviewer's to accept. A recipe that was not run is left out, so the page
(`docs/loops.md`) may hold fewer than five.

### Assumption: What counts as harness code
"Nothing under `src/` is specific to a harness" is checked as: no file under `src/`
names a harness (Claude Code, Codex, Ralph, a `/goal`, a Stop hook) or reads a harness's
environment. `implementer` values such as `agent:claude` are data of a project, not
code for a harness, and are not counted.

### Assumption: A round at the same instant as an approval
The intent counts rounds since the owner's latest record. Times are ISO strings from
the clock; two records can carry the same instant. A round at the same instant as an
approval is counted as before it, so an approval never starts with a round already
used.

### Assumption: A block does not outrank a closed intent gate
The intent says that while a block stands the next step is the owner's. With the intent
gate closed the next step is already the owner's approval, and that approval ends the
block. So the plain `openintend approve <change>` is shown, without the block wording.
After a reopen the implementer's revision still comes first, as it does without a
block.

### Assumption: A review decision also answers a block
The intent says a block ends when the owner approves again or when it is lifted. A
review decision is the owner's record too, and it can only be recorded after the owner
has looked at the change. Leaving the block standing after it would send the owner
back to approve a change they have just decided on. So a block ends with any later
record of the owner, as the round count starts again with any.

### Assumption: Who may lift a block
The intent says a block ends when the owner approves again or when it is lifted, and
does not say who lifts. The approved design lets an agent run `--lift`, for the case
where the owner answered in conversation, and the intent's Ethical Considerations name
that as a limit. `block` and `--lift` therefore need no interactive terminal.

### Assumption: The loop of a change that is refused elsewhere
`loop` and `block` on an archived change differ: asking the loop is a normal last
question and answers `stop (archived)` with exit `0`; blocking an archived change has
nothing to block and is wrong usage, exit `2`.

### Assumption: spec_versions counts the archive's own run
The number of spec versions is taken from `verify.yaml` when the archive line is
written, which includes the run `archive` itself makes. A change verified once and
archived unchanged has one version.

### Assumption: The reference model gets its own sequence test
The two loop invariants are checked in a new file,
`tests/invariants/loop-sequences.test.ts`, with the existing steps and model extended,
so the checks of the canonical `invariant-tests` spec keep running what they ran when
that spec was verified.
