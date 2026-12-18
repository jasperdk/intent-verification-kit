# Spec delta: intent-first-workflow

## MODIFIED Criteria

### Criterion: One approval covers the intent
Serves: One approval covers the intent, The approval is tied to the canonical intent, The spec is never approved
The `intent` gate SHALL be open only while a person's approval, or where `risk-policy` hands the step over the policy, matches `change.yaml` and every file under the change's `intents/`, and the canonical items the change names are as they were. Nobody SHALL be asked to approve a spec, a design or a task list.

#### Scenario: The spec is edited after approval
- GIVEN an approved change
- WHEN its spec, design or task list is edited
- THEN the intent gate is still open
- CHECK: `npx vitest run tests/change/gates.test.ts tests/ci-guard.test.ts -t "intent: stays open after editing a spec, design.md and tasks.md|of an approved flow 2 change passes"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: The intent is edited after approval
- GIVEN an approved change
- WHEN an intent file or its risk is edited
- THEN the intent gate is closed as stale
- CHECK: `npx vitest run tests/change/gates.test.ts tests/commands/gate.test.ts -t "intent: stale after editing|flow 2: the intent gate, closed and open"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: What the approval covers
- GIVEN a change with an intent, a risk, a correction and listed capabilities
- WHEN each of them and an unrelated field is changed
- THEN the hash of the approval changes for the former and not for the latter
- CHECK: `npx vitest run tests/change/hashes.test.ts -t "changes approval|does not change approval|editing implementer or performers changes no hash"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Another change is archived first
- GIVEN an approved intent and the canonical intent it applies to
- WHEN an item the change names is altered there
- THEN the gate is closed and the reason names the item
- CHECK: `npx vitest run tests/change/gates.test.ts tests/close-in-one-pr/binding.test.ts -t "intent: canonical changed after editing the canonical intent|a named item altered by another archive closes the gate"`
- BASELINE: the binding has been by item since `close-in-one-pr`

#### Scenario: An unrelated archive
- GIVEN an approved delta
- WHEN another item of the canonical intent changes
- THEN the gate stays open
- CHECK: `npx vitest run tests/close-in-one-pr/binding.test.ts -t "an unrelated archive leaves the intent gate of a delta open"`
- BASELINE: the binding has been by item since `close-in-one-pr`

#### Scenario: Approving something other than the intent
- GIVEN an intent-driven change
- WHEN a person asks to approve its spec, design or tasks
- THEN it exits `2` and writes nothing
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "flow 2: approve x"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: The policy opens it
- GIVEN a project whose risk policy hands the intent step over at the change's class
- WHEN nobody approved the change
- THEN the intent gate is open by the policy, and stays closed at a class the policy leaves to a person
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: the intent rule per class"`
