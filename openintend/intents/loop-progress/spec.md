# Spec: loop-progress

## Criteria

### Criterion: The same failing checks for the set number of rounds stop the loop
Serves: A loop that makes no progress hands back to the owner, The four exits stay
When the latest run at each of the last `loop.no_progress_rounds` rounds since the
owner's latest record failed the same checks on the same spec, and the latest run
still does, `openintend loop <change>` SHALL exit `0` with `stop (no progress: …)`,
name the checks that kept failing and the rounds, give `openintend approve <change>`
as the owner's next step and name `openintend block <change> --reason` as the agent's
way to say why. The `stop` it records SHALL have the reason `no-progress`.

#### Scenario: Three rounds with the same failing checks
- GIVEN an approved change whose latest run failed the same checks at three rounds
- WHEN the loop is asked again
- THEN it exits `0`, says `stop (no progress`, names each failing check, the rounds and `openintend block x --reason`, and records a stop with reason `no-progress`
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "loop stops for no progress after three rounds and names the checks"`

#### Scenario: Exactly at the limit and one short of it
- GIVEN rounds whose latest run failed the same checks, two of them and then three
- WHEN no progress is computed with a threshold of three
- THEN two rounds are not a stop and three are
- CHECK: `npx vitest run tests/loop/progress.test.ts -t "three rounds failing the same checks are no progress|two rounds failing the same checks are not yet"`

#### Scenario: A round without a run does not count
- GIVEN rounds recorded before any verify run existed
- WHEN no progress is computed
- THEN those rounds are not counted
- CHECK: `npx vitest run tests/loop/progress.test.ts -t "a round without a run does not count"`

#### Scenario: The number of rounds is a project setting
- GIVEN `loop.no_progress_rounds` set to `1`, and set to a value that is not a whole number above zero
- WHEN the loop is asked after one round with failing checks
- THEN with `1` it stops for no progress, and with the broken value it exits `2` naming the setting
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "loop.no_progress_rounds sets the number of rounds"`

### Criterion: A stop for no progress ends when the runs change or the owner approves
Serves: The stop ends when the runs change or the owner approves again
The stop SHALL stand while the latest run fails the same checks on the same spec, and
SHALL end when a later run passes or fails another set of checks, or when the owner
approves again; the rounds without progress are then counted from the next round.

#### Scenario: Another set of failing checks
- GIVEN a loop stopped for no progress
- WHEN a run fails another set of checks and the loop is asked
- THEN it continues, and the stop comes back only after the set number of rounds with that set
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run fails other checks"`

#### Scenario: A passing run
- GIVEN a loop stopped for no progress
- WHEN a run passes
- THEN the loop goes on to the archive
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run passes"`

#### Scenario: The owner approves again
- GIVEN a loop stopped for no progress
- WHEN the owner approves again
- THEN the loop continues and counts its rounds afresh
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when the owner approves again"`

#### Scenario: The same run asked again
- GIVEN a loop stopped for no progress
- WHEN the agent runs verify again with the same checks failing and asks the loop twice
- THEN the stop stands and is recorded once
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "the stop stands while the same checks fail"`

#### Scenario: The counting rule
- GIVEN rounds with another failing set, another spec, a passing run, and rounds before the owner's latest record
- WHEN no progress is computed
- THEN each of these ends the count
- CHECK: `npx vitest run tests/loop/progress.test.ts -t "another set of failing checks starts the count afresh|another spec starts the count afresh|a passing run is never no progress|rounds before the owner's latest record do not count|the latest run must still fail the same checks"`

### Criterion: A round records what was failing
Serves: A round records what was failing
Each round `openintend loop` records SHALL hold, when the latest run has check results,
`failing`, the checks that run did not pass (an empty list when it passed), and `spec`,
the hash of the spec it ran on. A check fails when its status is anything but `passed`.

#### Scenario: A round holds the failing checks and the spec
- GIVEN an approved change whose latest run failed one of its two checks
- WHEN the loop is asked
- THEN the recorded round holds the run, the one failing check and the spec hash of the run
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "loop records the failing checks and the spec in each round"`

#### Scenario: Which checks failed
- GIVEN a run with a passed, a failed, a timed out and a no tests check, one of them twice
- WHEN its failing checks are read
- THEN they are the three that did not pass, once each, in run order, and a run without results has none known
- CHECK: `npx vitest run tests/loop/progress.test.ts -t "failing checks are those that did not pass, once each"`

#### Scenario: A file with failing and spec
- GIVEN a round with `failing` and `spec`, and one where `failing` is not a list of text
- WHEN `loop.yaml` is read
- THEN the first reads back as written and the second is a broken project file
- CHECK: `npx vitest run tests/loop/record.test.ts -t "a round may hold failing and spec"`

### Criterion: Status and the ledger show stops for no progress
Serves: The owner sees a loop that stopped for no progress, The four exits stay
`openintend status` SHALL show a stop for no progress on its `Loop:` line with the
rounds and the checks, `status --json` SHALL carry it as `loop.no_progress` and `loop
--json` as `no_progress`, and both SHALL give the same next step. The archive line
SHALL count the stops with reason `no-progress` as `no_progress_stops`, and
`openintend ledger` SHALL show it, or `-` for a line written before the count.

#### Scenario: Status and loop agree
- GIVEN a loop stopped for no progress
- WHEN `status`, `status --json` and `loop --json` are asked
- THEN all show the rounds and the checks, and the same next step with `stop: no-progress`
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "status shows a stop for no progress"`

#### Scenario: The ledger counts the stops
- GIVEN a change that stopped for no progress once and then passed
- WHEN it is archived and the ledger is read
- THEN its line holds `no_progress_stops: 1` and `ledger` shows `no-progress stops 1`
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "the archive line counts the stops for no progress"`

### Criterion: The agent is told the rule
Serves: The agent is told the rule
`openintend instructions loop` and the README SHALL say that the loop stops when the
same checks keep failing, when that stop ends, and that changing a check to get past
it is not a way out.

#### Scenario: Instructions and README
- GIVEN the built CLI and the README
- WHEN `instructions loop` is printed and the README's loop sections are read
- THEN both state the stop for no progress, its end, the setting and that changing a check is no way out
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "instructions loop states the rule|the README states the rule"`

### Criterion: The owner is asked about a loop stopped for no progress
Serves: A loop that makes no progress hands back to the owner, The stop ends when the runs change or the owner approves again
`openintend approve <change>` SHALL ask about a change whose loop stopped for no
progress, say why it stopped and that approving again counts the rounds anew.

#### Scenario: Approve answers the stop
- GIVEN a loop stopped for no progress
- WHEN the owner runs `approve`
- THEN the prompt names the stop and the checks, and after the approval the loop continues
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "approve asks about a loop stopped for no progress"`

## Constraint Checks

### Constraint: No progress is not a gate
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "gate, verify and archive do not read a stop for no progress"`

### Constraint: No progress is judged from recorded runs only
- CHECK: `npx vitest run tests/loop/progress.test.ts -t "only the recorded rounds and the latest run decide"`

### Constraint: The budget still holds
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "the budget still stops a loop whose failing checks change"`

### Constraint: Earlier records stay readable
- CHECK: `npx vitest run tests/loop/progress.test.ts -t "rounds recorded before failing was recorded never count"`
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "an earlier loop.yaml is read as before|a ledger line without the count shows it as unknown"`

### Constraint: No new step for a person in a loop that moves
- CHECK: `npx vitest run tests/commands/loop-progress.test.ts -t "a loop whose failing checks change asks the owner nothing"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"`

## Assumptions

### Assumption: A changed spec is movement
A round whose run checked another spec than the round before starts the count afresh.
The intent asks that an agent who changes the checks to get out of a stop leave that in
the record, not that the change be refused; the round's `spec` is that record, and the
loop rule says it is no way out.

### Assumption: A failed check is any status but passed
`failed`, `timed out` and `no tests` all count as failing: each is a check the run did
not pass, which is what the intent's "failing checks" means.

### Assumption: The setting is read when the loop is asked
`loop.no_progress_rounds` is read from `config.yaml` by `loop` and `status`, not copied
into `change.yaml`: the intent calls it a project setting, and copying it would put it
under the approval by hash.

### Assumption: The budget wins when both hold
When the budget is spent and the loop made no progress, the stop is `budget`: the
budget is the older exit, and either way the next step is the owner's approval.
