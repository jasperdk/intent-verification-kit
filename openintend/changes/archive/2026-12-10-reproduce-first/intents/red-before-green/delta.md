# Delta: red-before-green

## ADDED Outcomes

### Outcome: A correcting change shows the fault
A bound change that names an archived change in `corrects` has at least one new item that is seen red: the reproduction, a check that failed before the correction. A baseline or a regression is never the reproduction, and neither is an item with no command to run. A new item without red is already refused; what this adds is that a correcting change with no new item to show red is refused too. `openintend verify <change>` still runs every check and records the run, but exits `1`; `openintend gate <change> archive` is not open; and `openintend archive <change>` refuses before it runs a check. Each says that the change corrects `<id>` and has no check that failed before the correction.

### Outcome: A correction that only removes needs no reproduction
A correcting change that only takes something out, such as an over-reach, has nothing to show red. It verifies and archives without a reproduction when its spec removes at least one scenario or constraint check, every one that is left is unchanged from the canonical spec, and its intent adds or modifies no outcome or constraint. `openintend verify <change>` says that the correction only removes and that no reproduction was asked.

### Outcome: The agent starts with the reproduction
For a bound correcting change whose intent is approved, `openintend status` and `openintend loop` name the scenario that reproduces the fault as the first thing to write, before the code, until the change has a new item with a command to run, or only removes. `openintend instructions spec` says the same, and says that a reproduction which passes on the present code is wrong, or the behaviour was never broken, and is not to be declared a baseline to get past the rule.

## ADDED Constraints

### Constraint: Only bound correcting changes are asked for a reproduction
A change without `corrects`, and a change not bound to red before green, verify, gate and archive with the same exit codes and messages as before.

### Constraint: A correction of the spec alone is bound too
A correcting change that touches only a spec, such as one that corrects an assumption, needs a reproduction under the same rule as one that changes an intent.

## REPLACED Out of Scope

Proving that red was recorded before the code was written: `verify.yaml` is a file an agent can write, like every other record here, and a red run written by hand is not detected (#214 replays red and green in a clean checkout). Seeing that the test file behind a check was weakened after its red run while the command stayed the same: the hash covers the spec's text and commands, not the files they run (#214). Telling a failing assertion from a crash, a missing module or a syntax error: any `failed` status counts as red here (#215). Judging whether a scenario is a good test of its outcome, whether the item seen red in a correcting change is the fault the archived change had, or whether a baseline's reason is true. Faults that are not corrections of an archived change. Deciding whether the spec or the code was wrong. Requiring red for regressions, or replaying red in CI. Having the CI guard watch `verify.yaml` for removed red runs.
