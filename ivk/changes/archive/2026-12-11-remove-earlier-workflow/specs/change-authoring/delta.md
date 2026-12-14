# Spec delta: change-authoring

## MODIFIED Criteria

### Criterion: Status says where a change stands
Serves: Status says where a change stands and what is next
`status <change>` SHALL show each gate with its state, the owner's latest decision and exactly one next step with whose it is.

#### Scenario: From approval to archive
- GIVEN an intent-driven change
- WHEN its status is read at each point from a first draft to its archive
- THEN one next step is named each time: the owner's for approval, the implementer's for the work and the archive
- CHECK: `npx vitest run tests/commands/status.test.ts -t "flow 2, standard: walked from approval to archive|flow 2: human output shows the three gates"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: The owner's decisions
- GIVEN a high-risk change with an unchecked row
- WHEN the owner accepts it, sends it back or revises its intent
- THEN status shows the decision and the step that follows from it
- CHECK: `npx vitest run tests/commands/status.test.ts -t "flow 2, high with an unchecked row: walked through"`
- BASELINE: the decision prompts have worked this way since `decision-prompts`

#### Scenario: The intent does not validate
- GIVEN a change whose intent or delta has errors
- WHEN its status is read
- THEN the next step is to fix them, before any approval
- CHECK: `npx vitest run tests/commands/status.test.ts -t "an intent with validation errors: fix them first|a delta that does not fit: fix it first|flow 2: validation errors come first"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: Never the wrong hands
- GIVEN every state a change can be in
- WHEN the next step is worked out
- THEN a step of the owner is never shown as the implementer's, nor the reverse
- CHECK: `npx vitest run tests/status.test.ts -t "s step is never reported as the implementer"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: An archived ID
- GIVEN an archived change
- WHEN its status is read
- THEN it says when it was archived and exits `0`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "an archived ID says when it was archived"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

### Criterion: Status lists open changes
Serves: Status lists open changes
`status` with no change SHALL list every open change with its risk and next step, or say there are none.

#### Scenario: Two open changes
- GIVEN two open changes at different points
- WHEN the changes are listed
- THEN both are there, sorted by ID, each with its risk and next step
- CHECK: `npx vitest run tests/commands/status.test.ts -t "the list form with two open changes, sorted by ID|the list form with one open change"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: No open change
- GIVEN a project with no open change
- WHEN the changes are listed
- THEN it says there are none
- CHECK: `npx vitest run tests/commands/status.test.ts -t "the list form with no open changes"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: One that cannot be read
- GIVEN two open changes, one with a broken record
- WHEN the changes are listed
- THEN the other is still listed
- CHECK: `npx vitest run tests/commands/status.test.ts -t "does not stop the list"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

### Criterion: Agents can read every answer
Serves: Agents can read every answer
`status`, `instructions` and `show` SHALL support `--json` with a stable key order, and all four commands SHALL exit `2` outside a project or for an unknown change, capability or artefact.

#### Scenario: Status as JSON
- GIVEN an open change
- WHEN its status is read as JSON
- THEN the document parses and holds the gates and the next step with its command and whose it is
- CHECK: `npx vitest run tests/commands/status.test.ts -t "flow 2: --json has change, risk, flow, gates|the built binary prints status as JSON"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: Instructions and outlines as JSON
- GIVEN an artefact, a capability and a change
- WHEN each is asked for as JSON
- THEN the keys are in a fixed order
- CHECK: `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts -t "json prints the instructions object with keys in order|--json for a capability|--json for a change|a new-format capability as JSON|a flow 2 change as JSON"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: An unknown artefact
- GIVEN a name that is no artefact
- WHEN its instructions are asked for
- THEN it exits `2` and lists the artefacts it knows
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "an unknown artefact is a usage error that lists the artefacts"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: Outside a project, or a name that is not there
- GIVEN a folder with no project, or a change or capability that does not exist
- WHEN `new`, `status`, `instructions` or `show` runs
- THEN it exits `2`
- CHECK: `npx vitest run tests/commands/new.test.ts tests/commands/status.test.ts tests/commands/instructions.test.ts tests/commands/show.test.ts -t "outside a project exits 2|outside a project is a usage error|an unknown ID and a folder outside a project exit 2|an unknown name is a usage error"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

## REMOVED Assumptions

### Assumption: Status of a change of the earlier workflow
Such a change is refused, as `governed-workflow` says, so it has no next steps.
