# Change coverage

## Intent

A change can alter what a capability must do while the capability's spec stays as it was. Today `openintend verify` then runs the old spec's checks, they pass against code nobody touched, and `openintend archive` publishes an intent and a spec that contradict each other. In the first pilot of the adoption evals this happened in both runs of one task: the change made Sunday an opening day, the canonical spec still checked that Sunday is closed, `status` named `verify` as the next step, and the change was archived with no code written.

Success is that a passing `verify` on a change means every outcome and constraint the change adds or alters was checked by something written for that change. The owner reading a fidelity report can rely on "passed" next to a changed item, and an agent that follows `status` is led to write the spec before it verifies.

## Domain Context

- **Changed item:** an outcome or a constraint that a change's intent adds or modifies. For a capability without a canonical intent, every outcome and constraint of the change's `intent.md` is a changed item. For a delta, the changed items are those under `ADDED` and `MODIFIED`.
- **The change's own spec:** what the change carries under `specs/<capability>/`: a complete `spec.md`, or a `delta.md` whose `ADDED` and `MODIFIED` criteria and constraint checks are the change's own.
- **Covered:** a changed outcome is covered when at least one criterion of the change's own spec names it in its `Serves:` line. A changed constraint is covered when the change's own spec holds a constraint check for it.
- **Canonical spec:** the `spec.md` of a capability under `openintend/intents/`, written by an earlier archive.

## Outcomes

### Outcome: Verify refuses a change with an uncovered changed item
When a `flow: 2` change has a changed item that is not covered, `openintend verify <change>` refuses with exit code `1`. No check runs, and neither `fidelity.md` nor `verify.yaml` is written.

### Outcome: The refusal names what is missing
The refusal lists every uncovered changed item by capability, kind and name, and says where the spec for it belongs in the change.

### Outcome: Archive refuses the same change
`openintend archive <change>` refuses a change with an uncovered changed item in the same way, and publishes nothing.

### Outcome: Status names the spec as the next step
For a change whose intent is approved and that has an uncovered changed item, `openintend status <change>` names writing the spec as the implementer's next step, not `verify`.

## Constraints

### Constraint: Changes that alter no outcome or constraint are unaffected
A change whose intent adds and modifies no outcome and no constraint, such as one that only changes a spec, verifies and archives as it does today.

### Constraint: Unchanged items keep their canonical checks
Outcomes and constraints the change does not alter are still checked through the canonical spec, merged with the change's own, as today.

### Constraint: Existing records stay valid
Archived changes, their `verify.yaml` files and the ledger are read as before. Nothing already archived is checked again under this rule.

### Constraint: Changes without `flow: 2` are unaffected
The rule applies to `flow: 2` changes only.

## Out of Scope

Whether a covering criterion is a good test of its outcome: the rule sees that a criterion was written or rewritten for the changed item, not that its check would fail on wrong code. Outcomes and constraints that a change removes. Repairing capabilities that were archived with an intent and a spec that already disagree.

## Ethical Considerations

The people affected are owners who read "passed" as evidence. The harm this removes is a false record: a ledger line and a fidelity report that say a changed outcome was verified when nothing checked it. The cost is that an agent must restate a criterion even when it judges the old one still fits the new wording; that restatement is the agent putting its judgement on record, which the owner can then read.
