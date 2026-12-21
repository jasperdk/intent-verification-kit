# Spec delta: risk-zones

## ADDED Criteria

### Criterion: A zone that matches nothing is the agent's step to go on
Serves: A zone may name a path that does not exist yet, A typo stays in sight
`ivk validate` SHALL report a `force_high` pattern that matches no file as the warning `force-high-no-match` naming the pattern, with the message it has today, and exit `0`. Its hint SHALL be the agent's step: go on, name the zone in the report or pull request, change nothing in `force_high`, create no file only to make the zone match, and know that a zone the pull request emptied is a guard finding for the owner. It SHALL NOT tell an agent to stop.

#### Scenario: A zone for a path that does not exist yet
- GIVEN a project whose `force_high` holds one pattern that matches a file and one that matches none
- WHEN `validate` runs, with and without `--json`
- THEN the second is the warning `force-high-no-match` naming the pattern, validate exits `0`, and its hint is the agent's step to go on and name the zone, and does not say that an agent stops
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "force_high: a zone that matches no file is the agent's step to go on"`

### Criterion: Emptying a zone is a finding
Serves: A pull request that empties a zone is a finding, A typo stays in sight
The guard SHALL report a finding for each zone that matches at least one file on the base and none on the head, naming the zone and the owner's label `owner-step`, whatever covering change the pull request has. Only the owner's label SHALL turn it into a notice. A zone that matches no file on the base SHALL be no such finding.

#### Scenario: The zoned file is removed or moved
- GIVEN a base whose single-file zone and folder zone each match files, and a covering change at `high` risk
- WHEN one pull request removes the single zoned file and another moves every file of the folder elsewhere
- THEN each is a finding naming the zone and the owner's label, and the guard fails
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "emptying a zone"`

#### Scenario: A zone that matched nothing before
- GIVEN a base with a zone that matches no file
- WHEN a pull request leaves it matching nothing
- THEN it is no finding
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "a zone empty on the base is not emptied"`

#### Scenario: The owner's label
- GIVEN the pull request that removes the single zoned file
- WHEN the guard runs with the owner's label
- THEN the finding is a notice and the guard passes
- CHECK: `npx vitest run tests/guard/zone-findings.test.ts -t "an emptied zone with the owner label"`

### Criterion: Every other config issue keeps the owner's step
Serves: Only the zone warning moves
`ivk validate` SHALL give `intent-exempt-no-match` and `force-high-invalid` the owner's step, which tells an agent to stop, as before this change.

#### Scenario: An exemption that matches nothing
- GIVEN a project with `require_intent: true` and an `intent_exempt` pattern that matches no file
- WHEN `validate` runs
- THEN the warning `intent-exempt-no-match` names the owner's step and says that an agent stops
- CHECK: `npx vitest run tests/commands/validate.test.ts -t "intent_exempt: a pattern that matches no file stays the owner's step"`
- BASELINE: validate already gives this warning the owner's step; this change keeps it so

### Criterion: The documentation shows the new step
Serves: A zone may name a path that does not exist yet, A pull request that empties a zone is a finding
The issue-code table of `docs/commands/validate.md` SHALL show the new hint of `force-high-no-match`; `docs/workflow.md` SHALL say that a zone may name a path that does not exist yet and that the agent goes on and names it; and `docs/commands/guard.md` SHALL describe the finding for an emptied zone and how the owner resolves it.

#### Scenario: The pages say it
- GIVEN the documentation pages
- WHEN they are read
- THEN the table's hint for `force-high-no-match` is the agent's step to go on, the zones section of the workflow page says a zone may protect a path before it exists, and the guard page names the emptied-zone finding and the owner's label
- CHECK: `npx vitest run tests/docs.test.ts -t "a zone that matches no file is documented as the agent's step to go on"`
