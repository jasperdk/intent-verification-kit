# Scenario classes

## Intent

A spec holds scenarios and constraint checks, and `openintend verify` treats them all alike: each has a command, and the command has to exit `0`. The fidelity report says of an item only whether it is `Changed`. That hides a difference the owner and the agent both need. A scenario for behaviour that is new should have been able to fail before the code existed. A scenario that describes what the code already does can never fail, and a passing check on it shows nothing about the change. A scenario untouched since the last archive only has to keep passing. Today a reader of "passed" cannot tell which of the three they are looking at, and an agent that points a new scenario at an old test is not asked to say so.

Success is that every scenario and constraint check of a change carries one of three classes, that the agent has to state a reason when it claims the behaviour already exists, and that the owner sees the classes and the reasons where they already read the result. The classes change nothing about what `verify` and `archive` accept; they are the ground a later rule about failing runs can stand on, and they let a capability that is archived for the first time adopt the tests it already has.

## Domain Context

- **Item:** a scenario of a criterion, or the checks listed for one constraint under Constraint Checks, in the merged spec of a capability a change touches.
- **Canonical spec:** the `spec.md` of a capability under `openintend/intents/`, written by an earlier archive.
- **Regression:** an item whose text and `CHECK` lines are the same as in the canonical spec.
- **Baseline:** an item that is not a regression and that the agent declares to describe behaviour the code already has, with a reason.
- **New:** an item that is neither a regression nor a baseline.
- **Class:** one of `new`, `baseline` or `regression`.

## Outcomes

### Outcome: Every item of a change has a class
For each scenario and each constraint check of the merged spec of a `flow: 2` change, Intent Verification Kit can say whether it is new, a baseline or a regression, and it is exactly one of them.

### Outcome: A baseline is declared in the spec with a reason
The agent marks an item as a baseline in the spec itself, beside its checks, and gives the reason the behaviour already exists. A baseline without a reason, and a baseline claimed for an item that is unchanged from the canonical spec, are reported by `openintend validate` as errors with the line they are on.

### Outcome: The owner sees the class where they read the result
The fidelity report shows the class of every scenario and constraint row and the reason of every baseline. `openintend show` and `openintend status --json` carry the class too.

### Outcome: The ledger counts the baselines of a change
The archive line of a change says how many of the items it added or modified were baselines, and `openintend ledger` shows that number.

### Outcome: A capability archived for the first time can adopt existing tests
For a capability with no canonical spec, an item whose check points at a test that already passes can be declared a baseline, so that existing behaviour is taken in as what it is and not presented as newly built.

## Constraints

### Constraint: Classes change no gate
What `verify`, `review`, `gate` and `archive` accept or refuse is the same as before. A change verifies and archives with any mix of classes.

### Constraint: A spec without a baseline behaves as before
A spec that declares no baseline validates, verifies and archives with the same exit codes and the same checks run as before this change.

### Constraint: Existing records stay valid
Archived changes, their `verify.yaml` and `fidelity.md` files, canonical specs and ledger lines are read as before. A ledger line written before the count existed shows the count as unknown, not as zero.

### Constraint: Changes without `flow: 2` are unaffected
The classes apply to `flow: 2` changes only.

### Constraint: No new step for a person
Nothing is added that a person has to run, approve or tick, at any risk class.

## Out of Scope

Requiring that a new item's check was seen failing before it passes; that is a later change, which builds on these classes. Judging whether a baseline's reason is true, or whether the code in fact behaved that way before. Asking for a review because a change has baselines. Classes for criteria, outcomes or assumptions: only items that have checks are classed.

## Ethical Considerations

The people affected are owners who read a fidelity report or a ledger line as evidence of what a change did. The harm this reduces is a flattering record: existing behaviour counted as work the change delivered, and a check that could never have failed read as proof. The harm to avoid is the opposite one: "baseline" becoming an easy label that excuses a weak check. That is why a baseline needs a stated reason, why the reason is shown where the owner reads the result, and why the ledger counts baselines per change. The ledger names no person, so the count cannot be used to rate one.
