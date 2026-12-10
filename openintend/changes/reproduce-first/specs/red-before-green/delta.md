# Delta: red-before-green

## ADDED Criteria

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

## ADDED Constraint Checks

### Constraint: Only bound correcting changes are asked for a reproduction
- BASELINE: no change is asked for a reproduction before this one; the check shows that the others still are not
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "no reproduction is asked without corrects or the red mark"`

### Constraint: A correction of the spec alone is bound too
- CHECK: `npx vitest run tests/verify/reproduction.test.ts -t "a correction of the spec alone needs a reproduction"`

## ADDED Assumptions

### Assumption: One reproduction is enough for several corrected changes
A change that names several changes in `corrects` needs one new item seen red, not one per name. The intent asks for "at least one new item that is seen red" of a change, and which corrected change an item reproduces is a judgement it leaves out of scope.

### Assumption: A complete intent.md adds or modifies every outcome and constraint in it
A correcting change that writes a complete `intent.md` instead of a delta does not count as one that only removes. Change coverage already reads a complete file that way, and a delta is how a change says that the rest stays as it was.

### Assumption: A fault no command can show goes to the owner
A correcting change whose fault no check can show has no exemption of its own: the agent records it with `openintend block`. The intent says that an item with no command to run is never the reproduction and names no other way through.
