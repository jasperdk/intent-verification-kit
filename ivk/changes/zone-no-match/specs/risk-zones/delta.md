# Spec delta: risk-zones

## ADDED Criteria

### Criterion: A zone that matches nothing is the agent's step to go on
Serves: A zone may name a path that does not exist yet, A typo stays in sight
`ivk validate` SHALL report a `force_high` pattern that matches no file as the warning `force-high-no-match` naming the pattern, with the message it has today, and exit `0`. Its hint SHALL be the agent's step: go on, name the zone in the report or pull request, change nothing in `force_high` and add no file so that it matches. It SHALL NOT tell an agent to stop.

#### Scenario: A zone for a path that does not exist yet
- GIVEN a project whose `force_high` holds one pattern that matches a file and one that matches none
- WHEN `validate` runs, with and without `--json`
- THEN the second is the warning `force-high-no-match` naming the pattern, validate exits `0`, and its hint is the agent's step to go on and name the zone, and does not say that an agent stops
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "force_high: a zone that matches no file is the agent's step to go on"`

### Criterion: Every other config issue keeps the owner's step
Serves: Only the zone warning moves
`ivk validate` SHALL give `intent-exempt-no-match` and `force-high-invalid` the owner's step, which tells an agent to stop, as before this change.

#### Scenario: An exemption that matches nothing
- GIVEN a project with `require_intent: true` and an `intent_exempt` pattern that matches no file
- WHEN `validate` runs
- THEN the warning `intent-exempt-no-match` names the owner's step and says that an agent stops
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "intent_exempt: a pattern that matches no file stays the owner's step"`

### Criterion: The documentation shows the new step
Serves: A zone may name a path that does not exist yet
The issue-code table of `docs/commands/validate.md` SHALL show the new hint of `force-high-no-match`, and `docs/workflow.md` SHALL say that a zone may name a path that does not exist yet and that the agent goes on and names it.

#### Scenario: The pages say it
- GIVEN the documentation pages
- WHEN they are read
- THEN the table's hint for `force-high-no-match` is the agent's step to go on, and the zones section of the workflow page says a zone may protect a path before it exists
- CHECK: `npx vitest run tests/docs.test.ts -t "a zone that matches no file is documented as the agent's step to go on"`
