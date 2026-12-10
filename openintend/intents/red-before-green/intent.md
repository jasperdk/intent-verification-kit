# Red before green

## Intent

A check counts today when it exits `0`, and nothing shows that it could ever have failed. Three limits in the README follow from that: a command that matches no test exits `0` and passes; the agent can write the code first and fit a check to it afterwards; and in a loop a failing check can be edited until it passes, with only `spec_versions` in the ledger hinting at it. The guard table names these failures (`evals/GUARDS.md`, rows G12 to G16) and says that no layer catches them. Acceptance-test-driven development answers them with one rule: a check of new behaviour is seen failing before the code exists, then seen passing. Published evidence points the same way: acceptance tests derived before the code raised the accuracy of coding agents (TDDev, ASE'26), while telling an agent to do TDD without anything enforcing it raised regressions (TDAD, 2026). So the rule belongs in `verify`, not only in an instruction.

`scenario-classes` already says which items of a change are new, which are baselines and which are regressions. Success is that a change opened under this rule cannot verify or archive until every new item's checks have been seen failing for the text they have now, that a check which passes before the code is named as a finding instead of counted as evidence, that editing a check after it was seen failing takes its red away, and that the owner reads, in the fidelity report and the ledger, which items were shown red and which were not. Nothing here asks a person for anything new.

## Domain Context

- **Item:** a scenario of a criterion, or the checks listed for one constraint under Constraint Checks, in the merged spec of a capability a change touches (as in `scenario-classes`).
- **Class:** `new`, `baseline` or `regression`, as `scenario-classes` defines them.
- **Red run:** a run of a change's checks recorded in `verify.yaml` that expects every check of each new item to fail and every check of each baseline to pass. It is not a passing run, whatever its result.
- **Red:** a check of a new item that ended `failed` in a red run. A check that timed out, or a test selection that ran no test, is not red.
- **Seen red:** a new item whose every check was red in one red run, recorded against a hash of the item's present text and `CHECK` lines (`BASELINE` lines left out).
- **Stale red:** a red recorded for an item whose text or `CHECK` lines have changed since; the item counts as not seen red.
- **Bound change:** a `flow: 2` change opened after this rule exists, marked as bound in its `change.yaml` when it is created. The mark is part of what the intent approval covers: removing or changing it on an approved change closes the intent gate.

## Outcomes

### Outcome: The agent can record a red run
`openintend verify <change> --red` runs the checks of the change's new items and expects each to fail, and runs the checks of its baselines and expects each to pass. It appends the run to `verify.yaml`, marked as a red run, with what each item did. It exits `0` when every item did what its class says, and `1` otherwise.

### Outcome: A new check that passes before the code is a finding
When a check of a new item does not fail in a red run, the red run names the item and the check and says what it means: either the behaviour exists already, so the item is declared a baseline with a reason, or the check tests nothing, such as a mistyped test name or a missing assertion. A baseline whose check fails in a red run is named the same way: it is not a baseline.

### Outcome: A bound change is not verified or archived without red
For a bound change, `openintend verify <change>` still runs every check and records the run, but exits `1` while a new item is not seen red, and names each such item and the command to run. `openintend gate <change> archive` is not open and `openintend archive <change>` refuses, naming the same items, until every new item is seen red.

### Outcome: An edit after red takes the red away
When a new item's text or `CHECK` lines change after it was seen red, it is not seen red any more, and `verify`, `status` and `archive` say so. Once the code passes, a check cannot be shown failing again, so the agent either reverts the edit or declares the item a baseline with a reason, which the owner reads. The archive line counts the items that were classed new in a red run and archived as baselines.

### Outcome: status and loop name red as the step before the code
For a bound change whose spec covers its changed items and that has a new item not seen red, `openintend status` and `openintend loop` name `openintend verify <change> --red` as the implementer's next step, with the words "before writing product code". `openintend instructions spec` and `openintend instructions loop` say the same.

### Outcome: The owner reads red where they read the result
The fidelity report has a `Red` column that says, for each scenario row and each constraint row with a check entry, the red run in which it was seen red, or `baseline`, `regression` or `no red`. The archive line of a change says how many items were seen red, and `openintend ledger` shows that number.

### Outcome: The guard table shows what the rule catches
The rows of `evals/GUARDS.md` for the failures this rule stops in a bound change show the CLI catching them, each performed by the guard tests, and the rows it does not stop stay as they are.

### Outcome: A correcting change shows the fault
A bound change that names an archived change in `corrects` has at least one new item that is seen red: the reproduction, a check that failed before the correction. A baseline or a regression is never the reproduction, and neither is an item with no command to run. A new item without red is already refused; what this adds is that a correcting change with no new item to show red is refused too. `openintend verify <change>` still runs every check and records the run, but exits `1`; `openintend gate <change> archive` is not open; and `openintend archive <change>` refuses before it runs a check. Each says that the change corrects `<id>` and has no check that failed before the correction.

### Outcome: A correction that only removes needs no reproduction
A correcting change that only takes something out, such as an over-reach, has nothing to show red. It verifies and archives without a reproduction when its spec removes at least one scenario or constraint check, every one that is left is unchanged from the canonical spec, and its intent adds or modifies no outcome or constraint. `openintend verify <change>` says that the correction only removes and that no reproduction was asked.

### Outcome: The agent starts with the reproduction
For a bound correcting change whose intent is approved, `openintend status` and `openintend loop` name the scenario that reproduces the fault as the first thing to write, before the code, until the change has a new item with a command to run, or only removes. `openintend instructions spec` says the same, and says that a reproduction which passes on the present code is wrong, or the behaviour was never broken, and is not to be declared a baseline to get past the rule.

## Constraints

### Constraint: Regressions and baselines never need a failing run
Only new items need red. A regression is not run by a red run. An item whose only check is `CHECK: none (<reason>)` has nothing to run and needs no red.

### Constraint: A red run is never a passing run
A red run is never the run that `accept`, `gate <change> archive` or `archive` look for, `archive` never publishes on one, and the comparisons of dropped checks and fewer tests between runs leave red runs out. A red run writes no `fidelity.md` that a reader could take for a passing report.

### Constraint: Unbound changes behave as before
Changes without `flow: 2`, and `flow: 2` changes opened before this rule exists, validate, verify, gate and archive with the same exit codes as before. On an unbound change `verify --red` may be run and is recorded and shown, but nothing requires it.

### Constraint: The rule binds at every risk
A bound change needs red at `low`, `standard` and `high` risk alike.

### Constraint: Existing records stay valid
Archived changes, their `verify.yaml` and `fidelity.md` files, canonical specs and ledger lines are read as before. A run recorded before red runs existed is a run that is not red, and a ledger line written before the red count existed shows the count as unknown, not as zero.

### Constraint: No new step for a person
Nothing is added that a person has to run, approve or tick, at any risk class. Missing red, a stale red or a baseline declared after a red does not open or require an acceptance.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

### Constraint: Only bound correcting changes are asked for a reproduction
A change without `corrects`, and a change not bound to red before green, verify, gate and archive with the same exit codes and messages as before.

### Constraint: A correction of the spec alone is bound too
A correcting change that touches only a spec, such as one that corrects an assumption, needs a reproduction under the same rule as one that changes an intent.

## Out of Scope

Proving that red was recorded before the code was written: `verify.yaml` is a file an agent can write, like every other record here, and a red run written by hand is not detected (#214 replays red and green in a clean checkout). Seeing that the test file behind a check was weakened after its red run while the command stayed the same: the hash covers the spec's text and commands, not the files they run (#214). Telling a failing assertion from a crash, a missing module or a syntax error: any `failed` status counts as red here (#215). Judging whether a scenario is a good test of its outcome, whether the item seen red in a correcting change is the fault the archived change had, or whether a baseline's reason is true. Faults that are not corrections of an archived change. Deciding whether the spec or the code was wrong. Requiring red for regressions, or replaying red in CI. Having the CI guard watch `verify.yaml` for removed red runs.

## Ethical Considerations

The people affected are owners who read a passing `verify`, a fidelity report or a ledger line as evidence that new behaviour was built and checked, and anyone who later relies on the software because those records said so. The harm this reduces is a green result that could never have been red: a check that tests nothing, or one written to fit the code, read as proof. The harm to avoid is a record that claims more than it is. A red run is a record an agent writes, not proof of the order things happened in, and the README and the report must say so. A rule that is cheap to satisfy with a crash, or that pushes agents to label every awkward item a baseline, would also mislead; that is why a crash still counts as red only until #215, why baselines need a reason the owner reads, and why the ledger counts the items that turned into baselines after a red. The ledger names no person, so the counts cannot be used to rate one.
