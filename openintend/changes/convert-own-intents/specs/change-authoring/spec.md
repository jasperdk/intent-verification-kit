# Spec: change-authoring

## Criteria

### Criterion: New scaffolds a change and never overwrites
Serves: A change can be started with one command, Starting never overwrites, A fresh change is not yet valid, Read or scaffold only
`new <id>` SHALL create `change.yaml` with `flow: 2` and one intent or delta template per capability, SHALL refuse an open, archived or invalid ID and write nothing then, and its templates SHALL fail `validate` until filled in.

#### Scenario: A new capability
- GIVEN a project without the capability `billing`
- WHEN `new add-billing --capability billing` runs
- THEN the change holds its `change.yaml` with `flow: 2` and an intent template for `billing`
- CHECK: `npx vitest run tests/commands/new.test.ts`
- BASELINE: new has written these files since the intent-first workflow

#### Scenario: The ID was archived before
- GIVEN an ID with an archive line in the ledger
- WHEN `new` runs with that ID
- THEN it exits `1` and nothing is written
- CHECK: `npx vitest run tests/commands/new.test.ts`
- BASELINE: new has refused archived IDs since change authoring was added

#### Scenario: Validating straight after new
- GIVEN a change just made by `new`
- WHEN `validate` runs
- THEN it reports the empty elements as errors
- CHECK: `npx vitest run tests/commands/new.test.ts`
- BASELINE: templates have failed validate since change authoring was added

### Criterion: Status names where a change stands and the next step
Serves: Status says where a change stands and what is next, Status lists open changes
`status <change>` SHALL show the gates, the owner's latest decision and exactly one next step with whose it is, and `status` alone SHALL list every open change with its risk and next step.

#### Scenario: Intent not approved
- GIVEN an intent-first change with a valid intent and no approval
- WHEN `status` runs for it
- THEN the next step is the owner's approval
- CHECK: `npx vitest run tests/commands/status.test.ts tests/status.test.ts`
- BASELINE: status has named the next step since change authoring was added

#### Scenario: Two open changes
- GIVEN two open changes
- WHEN `status` runs without a change
- THEN both are listed with their risk and next step
- CHECK: `npx vitest run tests/commands/status.test.ts`
- BASELINE: status has listed open changes since change authoring was added

### Criterion: Instructions and outlines come from the tool
Serves: Instructions come from the tool, An intent can be seen in outline, Guidance lives in the code
`instructions <artefact>` SHALL print the artefact's purpose, rules and template from the CLI, and `show` SHALL outline a capability or a change with added, modified and removed items marked.

#### Scenario: Asking about a delta
- GIVEN a project
- WHEN `instructions delta` runs
- THEN it prints what a delta is for, its rules and its template
- CHECK: `npx vitest run tests/commands/instructions.test.ts`
- BASELINE: instructions have come from the CLI since change authoring was added

#### Scenario: Outline of a change with a delta
- GIVEN a change whose delta modifies one outcome
- WHEN `show` runs for the change
- THEN the outline marks that outcome as modified
- CHECK: `npx vitest run tests/commands/show.test.ts tests/outline.test.ts`
- BASELINE: show has marked changed items since change authoring was added

### Criterion: Every answer can be read as JSON
Serves: Agents can read every answer
`status`, `instructions` and `show` SHALL support `--json` with a stable key order, and all four commands SHALL exit `2` outside a project or for an unknown change, capability or artefact.

#### Scenario: An unknown artefact
- GIVEN a project
- WHEN `instructions nonsense` runs
- THEN it exits `2` and names the artefacts it knows
- CHECK: `npx vitest run tests/commands/instructions.test.ts tests/commands/status.test.ts tests/commands/show.test.ts`
- BASELINE: the usage errors are unchanged since change authoring was added

## Constraint Checks

### Constraint: Plain files and existing dependencies
- CHECK: none (the runtime dependencies are checked under the root capability's Minimal dependencies)

### Constraint: Runtime
- CHECK: none (the Node version is declared in package.json engines and enforced by CI's Node version)

## Assumptions

### Assumption: File-level checks in the draft
This draft points each scenario at the test files that cover it. The build narrows each check with `-t` and carries over the remaining scenarios of the old canonical intent.
