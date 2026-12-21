# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The override names where intent and spec disagree
Serves: The override names the spec it leaves behind
Before it asks, `ivk override` SHALL name each spec criterion of the change that serves an outcome or constraint the edit removes or renames, and each outcome or constraint the edit adds that no criterion serves, and the pull request it opens SHALL say the same and that the owner pushes the agent's spec edit.

#### Scenario: An outcome a criterion serves is removed
- GIVEN an intent-driven change whose spec has a criterion serving an outcome
- WHEN the owner's override removes that outcome
- THEN the override names the criterion before it asks, and writes no spec file
- CHECK: `npx vitest run tests/commands/override.test.ts -t "names the spec criteria an edit leaves without their outcome"`

#### Scenario: An added outcome no criterion serves
- GIVEN the same change
- WHEN the owner's override adds an outcome
- THEN the override names the new outcome as served by no criterion before it asks
- CHECK: `npx vitest run tests/commands/override.test.ts -t "names an added outcome no criterion serves"`
