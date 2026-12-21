# Spec delta: process-hooks

## ADDED Criteria

### Criterion: The override names the criteria it strands
Serves: The override names the spec it leaves behind
Before it asks, `ivk override` SHALL name each spec criterion of the change that serves an outcome or constraint the edit removes or renames, and the pull request it opens SHALL say the same.

#### Scenario: An outcome a criterion serves is removed
- GIVEN an intent-driven change whose spec has a criterion serving an outcome
- WHEN the owner's override removes that outcome
- THEN the override names the criterion before it asks, and writes no spec file
- CHECK: `npx vitest run tests/commands/override.test.ts -t "names the spec criteria an edit leaves without their outcome"`
