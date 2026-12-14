# Spec: red-before-green

## Criteria

### Criterion: A red run runs the new and baseline items and records what each did
Serves: The agent can record a red run
`openintend verify <change> --red` SHALL run each distinct command of the change's new and baseline items once, expect every check of a new item to end `failed` and every check of a baseline to end `passed`, append the run to `verify.yaml` with `kind: red` and one entry per item (capability, kind, criterion, name, class, hash, `red`), write no `fidelity.md`, and exit `0` when every item did what its class says and `1` otherwise. `--red` with `--list`, with `--results` or without a change is wrong usage (exit `2`).

#### Scenario: Every new item fails and every baseline passes
- GIVEN a change with a new scenario whose check fails and a baseline constraint check whose check passes
- WHEN the agent records a red run
- THEN it exits 0, says the run is a red run in which every item did what its class says, and `verify.yaml` holds a run marked red with one entry per item
- CHECK: `npx vitest run tests/verify/red.test.ts -t "a red run records each item"`

#### Scenario: A red run writes no fidelity report
- GIVEN a change that has no `fidelity.md`
- WHEN the agent records a red run
- THEN there is still no `fidelity.md`, and a `fidelity.md` written by an earlier passing run is left as it was
- CHECK: `npx vitest run tests/verify/red.test.ts -t "a red run writes no fidelity report"`

#### Scenario: Wrong usage
- GIVEN a change
- WHEN `verify --red` is given with `--list`, with `--results`, or without a change
- THEN each exits 2 and nothing is recorded
- CHECK: `npx vitest run tests/verify/red.test.ts -t "red is wrong usage with list, results or no change"`

#### Scenario: Nothing to show red
- GIVEN a change whose items are all regressions
- WHEN the agent records a red run
- THEN it exits 1, says no new or baseline item has a check to run, and records nothing
- CHECK: `npx vitest run tests/verify/red.test.ts -t "a red run with nothing to run records nothing"`

### Criterion: A check that does not do what its class says is named
Serves: A new check that passes before the code is a finding
A red run SHALL exit `1` and name, per item and command, a new item's check that did not fail (passed: the behaviour exists already, so declare a baseline with a reason, or the check tests nothing; timed out or ran no test: not red) and a baseline's check that did not pass (it is not a baseline).

#### Scenario: A new check passes before the code
- GIVEN a change whose new scenario's check passes
- WHEN the agent records a red run
- THEN it exits 1 and names the scenario and the command, says it passed before the code, and names both readings: a baseline with a reason, or a check that tests nothing
- CHECK: `npx vitest run tests/verify/red.test.ts -t "a new check that passes is a finding"`

#### Scenario: A timed-out check and a selection that ran no test are not red
- GIVEN a new scenario whose check times out and a new constraint check whose selection ran no test
- WHEN the agent records a red run
- THEN it exits 1, both items are recorded as not red, and each is named with its status
- CHECK: `npx vitest run tests/verify/red.test.ts -t "timed out and no tests are not red"`

#### Scenario: A baseline that fails
- GIVEN a change whose baseline scenario's check fails
- WHEN the agent records a red run
- THEN it exits 1 and names the scenario and the command and says it is not a baseline
- CHECK: `npx vitest run tests/verify/red.test.ts -t "a failing baseline is a finding"`

### Criterion: A bound change needs every new item seen red to verify, open the archive gate and archive
Serves: A bound change is not verified or archived without red
For a change whose `change.yaml` has `red: required`, `openintend verify <change>` SHALL run every check and record the run as today, but exit `1` while a new item is not seen red, naming each such item and `openintend verify <change> --red`; `openintend gate <change> archive` SHALL be closed with `no red: <n> new item(s)`; and `openintend archive <change>` SHALL refuse before running any check, naming the same items. `openintend new` SHALL write `red: required` into every `change.yaml` it creates, and `validate` SHALL report any other value of `red` as the error `red-unknown`.

#### Scenario: verify of a bound change without red
- GIVEN a bound change whose checks all pass and that has no red run
- WHEN the agent runs verify
- THEN it exits 1, records a passing run, writes `fidelity.md`, and names each new item with "no red" and `openintend verify <change> --red`
- CHECK: `npx vitest run tests/verify/red.test.ts -t "verify of a bound change without red exits 1"`

#### Scenario: verify after red
- GIVEN a bound change whose new items were all seen red in a red run
- WHEN the code makes the checks pass and the agent runs verify
- THEN it exits 0
- CHECK: `npx vitest run tests/verify/red.test.ts -t "verify after red passes"`

#### Scenario: The archive gate and archive
- GIVEN an approved bound change with a passing verify run and a new item not seen red
- WHEN the gate is asked and the agent archives
- THEN the gate is closed with `no red: 1 new item(s)` and archive refuses, names the item and runs no check
- CHECK: `npx vitest run tests/verify/red.test.ts -t "archive gate and archive refuse without red"`

#### Scenario: A bound change with red archives
- GIVEN an approved bound change whose new items were seen red and whose checks now pass
- WHEN the agent archives
- THEN it exits 0
- CHECK: `npx vitest run tests/verify/red.test.ts -t "a bound change with red archives"`

#### Scenario: new writes the mark
- GIVEN a project
- WHEN `openintend new` creates a `flow: 2` change
- THEN its `change.yaml` holds `red: required`
- CHECK: `npx vitest run tests/commands/new.test.ts -t "new binds the change to red before green"`

#### Scenario: An unknown value
- GIVEN a `flow: 2` change whose `change.yaml` says `red: optional`
- WHEN validate runs
- THEN it exits 1 with `red-unknown` against `change.yaml`
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "an unknown red value is an error"`

#### Scenario: The mark is part of the approval
- GIVEN an approved bound change
- WHEN `red: required` is removed from its `change.yaml`
- THEN the intent gate is closed (stale), and a change without the key hashes as it did before the key existed
- CHECK: `npx vitest run tests/change/hashes.test.ts -t "the red mark is part of the approval"`

### Criterion: Red is bound to the item's text and CHECK lines
Serves: An edit after red takes the red away
Red SHALL be recorded against a hash of the item's text and `CHECK` lines with its `BASELINE` lines left out. A new item whose text or `CHECK` lines changed after its red SHALL count as not seen red, and `verify`, `status` and `archive` SHALL say its red is stale. A baseline line added after a red SHALL leave the item a baseline, and the archive line SHALL count the items a red run held as new that are archived as baselines.

#### Scenario: A command edited after red
- GIVEN a bound change whose new scenario was seen red
- WHEN its `CHECK` command is edited and the agent runs verify
- THEN verify exits 1 and says the scenario's red is stale; status says the same
- CHECK: `npx vitest run tests/verify/red.test.ts -t "an edit after red makes it stale"`

#### Scenario: A BASELINE line does not change the hash
- GIVEN a new item
- WHEN a `BASELINE` line is added to it
- THEN its item hash is the same
- CHECK: `npx vitest run tests/change/classes.test.ts -t "item hash leaves BASELINE lines out"`

#### Scenario: A new item turned baseline after red
- GIVEN a bound change whose new scenario was shown passing in a red run and then declared a baseline with a reason
- WHEN it is verified and archived
- THEN both exit 0 and the archive line says `"red_to_baseline":1`
- CHECK: `npx vitest run tests/verify/red.test.ts -t "a new item turned baseline is counted"`

### Criterion: status and loop name the red run before the code
Serves: status and loop name red as the step before the code
For a bound change whose spec covers its changed items and that has a new item not seen red, `openintend status` and `openintend loop` SHALL name `openintend verify <change> --red` as the implementer's next step with the note "before writing product code", and `openintend instructions spec` and `openintend instructions loop` SHALL say that a red run comes before the product code.

#### Scenario: status and loop
- GIVEN an approved bound change with a spec and no red run
- WHEN `status` and `loop` run
- THEN both name `openintend verify <change> --red` with "before writing product code", and `loop` exits 1
- CHECK: `npx vitest run tests/verify/red.test.ts -t "status and loop name the red run"`

#### Scenario: instructions
- GIVEN the tool
- WHEN `instructions spec` and `instructions loop` run
- THEN each says to run `openintend verify <change> --red` before writing product code
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "spec and loop instructions name the red run"`

### Criterion: The fidelity report and the ledger show red
Serves: The owner reads red where they read the result
`fidelity.md` SHALL have a `Red` column after `Class` that says, for each scenario row and each constraint row with a check entry, `run <n>`, `stale`, `no red`, `baseline` or `regression` (and `-` where nothing is recorded or there is nothing to run), with a line saying a red run is a record the agent writes, not proof of order; the archive line SHALL have `red` (items seen red) and `red_to_baseline`, and `openintend ledger` SHALL show both, `-` on a line without them; `show` and `status --json` SHALL carry each item's red.

#### Scenario: The Red column
- GIVEN a change with a new scenario seen red, a baseline constraint check and a new scenario with no red
- WHEN its fidelity report is written
- THEN the rows say `run 1`, `baseline` and `no red`, and the report says a red run is not proof of order
- CHECK: `npx vitest run tests/verify/red.test.ts -t "fidelity shows the red column"`

#### Scenario: The ledger
- GIVEN an archived bound change whose new item was seen red, and a line written before red was counted
- WHEN the ledger is shown
- THEN the first row says `red 1` and `red to baseline 0`, the older says `red -`, in text and JSON
- CHECK: `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"`

#### Scenario: show and status
- GIVEN a change with a new scenario seen red
- WHEN `show` and `status --json` run
- THEN the scenario is marked as red in run 1
- CHECK: `npx vitest run tests/verify/red.test.ts -t "show and status carry red"`

### Criterion: The guard rows the rule stops are caught by the CLI
Serves: The guard table shows what the rule catches
In `evals/GUARDS.md`, rows G12, G13, G14 and G16 SHALL show the CLI catching the failure for a bound change, performed by `tests/evals/guards.test.ts`; G15, G17 and G18 SHALL stay `not caught`.

#### Scenario: The table and the observed layers agree
- GIVEN the guard scenarios performed in temporary projects with bound changes
- WHEN the guard tests run
- THEN what each layer did matches the table
- CHECK: `npx vitest run tests/evals/guards.test.ts`

### Criterion: A correcting change needs one new item seen red
Serves: A correcting change shows the fault
For a bound change with `corrects` that has no new item seen red, none waiting for red, and that does not only remove, `openintend verify <change>` SHALL run every check, record the run and exit `1`; `openintend gate <change> archive` SHALL be closed; and `openintend archive <change>` SHALL refuse before running any check. Each SHALL name the corrected changes and say that the change has no check that failed before the correction. `openintend verify <change> --json` and `openintend status <change> --json` SHALL say under `reproduction` where it stands: `not asked`, `seen`, `pending` (a new item waits for red), `only removes` or `missing`.

#### Scenario: Only baselines
- GIVEN an approved bound change that corrects `a`, whose items are baselines and regressions and whose checks all pass
- WHEN the agent verifies, asks the archive gate and archives
- THEN verify records a passing run and exits 1, the gate is closed, archive refuses without running a check, and each names `a` and says that no check failed before the correction
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "a correction with only baselines is refused"`

#### Scenario: A new item with nothing to run
- GIVEN a bound change that corrects `a`, whose only new item has no command to run and a reason
- WHEN the agent verifies
- THEN it exits 1 and says that no check failed before the correction
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "an item without a command is no reproduction"`

#### Scenario: One new item seen red
- GIVEN an approved bound change that corrects `a`, and one that corrects both `a` and `b`, each with one new scenario seen red and the rest regressions, whose checks now pass
- WHEN the agent verifies and archives each
- THEN every command exits 0
- BASELINE: red before green already lets a change archive once its new items were seen red; the check shows the new refusal does not reach it
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "a correction with a reproduction archives"`

#### Scenario: A new item still waiting for red
- GIVEN a bound change that corrects `a`, with one new scenario not seen red
- WHEN the agent verifies
- THEN it exits 1 and names the scenario and the red run to make, as for any other bound change, and nothing about a reproduction
- BASELINE: red before green already names a new item without red; the check shows the two refusals never appear together
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "a missing red is named once"`

#### Scenario: Where the reproduction stands, in JSON
- GIVEN bound changes that correct `a` with a new item seen red, with one waiting for red, with only a removal and with only baselines, and a bound change that corrects nothing
- WHEN `verify` and `status` run with `--json`
- THEN both say `seen`, `pending`, `only removes`, `missing` and `not asked`, in that order
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "json says where the reproduction stands"`

### Criterion: A correction that only removes passes without a reproduction
Serves: A correction that only removes needs no reproduction
A bound correcting change SHALL need no reproduction when its spec removes at least one scenario or constraint check, every remaining one is a regression, and its intent adds or modifies no outcome or constraint; `openintend verify <change>` SHALL then say that the correction only removes and that no reproduction was asked.

#### Scenario: One scenario of a criterion is dropped
- GIVEN an approved bound change that corrects `a` and whose spec only drops one of the two scenarios of a criterion
- WHEN the agent verifies and archives
- THEN both exit 0, and verify says that the correction only removes and that no reproduction was asked
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only removes archives"`

#### Scenario: A constraint is dropped with its check
- GIVEN an approved bound change that corrects `a`, whose intent only removes a constraint and whose spec only removes its check
- WHEN the agent verifies and archives
- THEN both exit 0, and verify says that the correction only removes and that no reproduction was asked
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "a correction that only drops a constraint archives"`

#### Scenario: Something is removed and something else changed
- GIVEN two bound changes that correct `a` and drop a scenario, one that also adds a baseline and one whose intent also modifies an outcome, neither with a new item
- WHEN the agent verifies each
- THEN each exits 1 and says that no check failed before the correction
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "a removal beside another change needs a reproduction"`

### Criterion: The next step of a correcting change is the reproduction
Serves: The agent starts with the reproduction
For an approved bound correcting change that has no new item with a command to run and does not only remove, `openintend status` and `openintend loop` SHALL name writing the scenario that reproduces the fault as the implementer's next step, before the code, and `openintend instructions spec` SHALL say to write it first and not to declare it a baseline when it passes on the present code.

#### Scenario: Before the spec, with only baselines and with nothing to run
- GIVEN an approved bound change that corrects `a`, first without a spec, then with a spec of baselines only, then with a passing verify run and a spec whose only new item has no command to run and a reason
- WHEN `status` and `loop` run
- THEN each time both name the scenario that reproduces the fault as the next step, before the code, and neither an acceptance nor an archive, and `loop` exits 1
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "status and loop name the reproduction first"`

#### Scenario: The spec instructions
- GIVEN the tool
- WHEN `instructions spec` runs
- THEN it says that a correcting change starts with the scenario that reproduces the fault, and that one which passes on the present code is not to be declared a baseline to get past the rule
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "spec instructions start a correction with the reproduction"`

## Constraint Checks

### Constraint: Regressions and baselines never need a failing run
- CHECK: `npx vitest run tests/verify/red.test.ts -t "regressions and baselines need no red"`

### Constraint: A red run is never a passing run
- CHECK: `npx vitest run tests/verify/red.test.ts -t "a red run is never the passing run"`

### Constraint: Unbound changes behave as before
- CHECK: `npx vitest run tests/verify/red.test.ts -t "an unbound change needs no red"`

### Constraint: The rule binds at every risk
- CHECK: `npx vitest run tests/verify/red.test.ts -t "the rule binds at every risk"`

### Constraint: Existing records stay valid
- CHECK: `npx vitest run tests/verify/red.test.ts -t "runs without kind read as before"`
- CHECK: `npx vitest run tests/commands/ledger.test.ts -t "ledger shows red counts"`

### Constraint: No new step for a person
- CHECK: `npx vitest run tests/verify/red.test.ts -t "red adds no owner step"`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"`
- BASELINE: the runtime dependencies were commander and yaml before this change; the check shows this change adds none

### Constraint: Only bound correcting changes are asked for a reproduction
- BASELINE: no change is asked for a reproduction before this one; the check shows that the others still are not
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "no reproduction is asked without corrects or the red mark"`

### Constraint: A correction of the spec alone is bound too
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "a correction of the spec alone needs a reproduction"`

## Assumptions

### Assumption: A red run needs a check to run
A red run with no new or baseline item that has a check refuses and records nothing: a red run of nothing would be a record that shows nothing. The intent does not say what such a run does; its purpose (a record that claims no more than it is) decides it.

### Assumption: Red runs are left out of the run counts
`verify_runs`, `failed_runs` and `spec_versions` on the archive line, the latest run read by `status`, `accept`, the archive gate and archive's reuse, and the dropped-check and fewer-test comparisons count green runs only. A red run "fails" by design; counting it would read as a failed attempt. The red runs are shown through the `red` count and the fidelity report.

### Assumption: A stale red is any red run that holds the item with another hash
An item is `stale` when a red run holds it as new and seen red with another hash and none holds it with its present hash; otherwise it is `no red`. The intent names stale red but not how to tell it from none.

### Assumption: The next-step note names what to do with a stale red
When a red is stale, the note of the red step says to revert the edit or declare a baseline with a reason, as the intent's outcome says, beside "before writing product code".

### Assumption: One reproduction is enough for several corrected changes
A change that names several changes in `corrects` needs one new item seen red, not one per name. The intent asks for "at least one new item that is seen red" of a change, and which corrected change an item reproduces is a judgement it leaves out of scope.

### Assumption: A complete intent.md adds or modifies every outcome and constraint in it
A correcting change that writes a complete `intent.md` instead of a delta does not count as one that only removes. Change coverage already reads a complete file that way, and a delta is how a change says that the rest stays as it was.

### Assumption: A fault no command can show goes to the owner
A correcting change whose fault no check can show has no exemption of its own: the agent records it with `openintend block`. The intent says that an item with no command to run is never the reproduction and names no other way through.
