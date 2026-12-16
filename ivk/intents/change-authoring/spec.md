# Spec: change-authoring

## Criteria

### Criterion: New scaffolds a change
Serves: A change can be started with one command
`new <id>` SHALL create `change.yaml` with `flow: 2` and, for each capability named, a delta template when its canonical intent is in the intent-driven format and a complete intent template otherwise.

#### Scenario: A new capability
- GIVEN a project without the capability `reports`
- WHEN a change is started that names it
- THEN the change holds an intent template for it with the six headings of the intent-driven format
- CHECK: `npx vitest run tests/commands/new.test.ts -t "a new capability gets an intent template"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: An existing capability
- GIVEN a canonical capability in the intent-driven format, and one in the old format
- WHEN a change is started that names them
- THEN the first gets a delta template and the second a complete intent template
- CHECK: `npx vitest run tests/commands/new.test.ts -t "a new-format capability gets a delta template|an old-format capability gets a complete intent"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: Risk and implementer
- GIVEN a risk and an implementer given on the command line
- WHEN the change is created
- THEN its record has both, `flow: 2` and no approvals; without them it has the project's default risk and a human implementer
- CHECK: `npx vitest run tests/commands/new.test.ts -t "risk and implementer are recorded with an empty approvals list|change.yaml has flow 2 right after risk|defaults are the project default risk"`
- BASELINE: the commands have worked this way since `intent-first`

#### Scenario: The same capability twice, and a nested one
- GIVEN a capability named twice, and one with a slash in its name
- WHEN the change is created
- THEN the first is created once and the second in nested folders
- CHECK: `npx vitest run tests/commands/new.test.ts -t "the same capability twice is created once|a nested capability creates nested folders"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: Filled in and valid
- GIVEN a change made by `new`
- WHEN its template is filled in
- THEN it validates
- CHECK: `npx vitest run tests/commands/new.test.ts -t "the intent template passes validate at low|the delta template passes validate at low"`
- BASELINE: the commands have worked this way since `intent-first`

### Criterion: New never overwrites
Serves: Starting never overwrites
`new` SHALL refuse an ID that is open, archived or not valid, and write nothing then.

#### Scenario: The ID was archived before
- GIVEN an ID with a line in the ledger or a folder in the archive
- WHEN a change is started with it
- THEN it exits `1`, says the ID was used, and creates nothing
- CHECK: `npx vitest run tests/commands/new.test.ts -t "an ID in the ledger|an ID with an archive folder but no ledger event|an archive folder of a longer ID does not count"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: The ID is open
- GIVEN an open change
- WHEN a change is started with its ID
- THEN it exits `1` and the open change is unchanged
- CHECK: `npx vitest run tests/commands/new.test.ts -t "an open change ID"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: Names that are not valid
- GIVEN an ID with spaces or a leading dot, or a reserved capability name
- WHEN a change is started with it
- THEN it exits `2` and writes nothing
- CHECK: `npx vitest run tests/commands/new.test.ts -t "is a usage error and writes nothing"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

### Criterion: A fresh change is not yet valid
Serves: A fresh change is not yet valid
The tool's own templates, as `new` writes them, SHALL fail `validate` until they are filled in.

#### Scenario: Validating straight after `new`
- GIVEN a change just created with one new capability, or with a delta
- WHEN it is validated
- THEN the empty template is reported as errors, at every risk
- CHECK: `npx vitest run tests/commands/new.test.ts -t "a new capability fails validate with empty required elements|fails validate as delta-empty|a high-risk new capability fails validate too"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: A project's own template
- GIVEN a project template that leaves out a required section
- WHEN a change written from it is validated
- THEN it is refused as any other text would be
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"`
- BASELINE: a project template has been validated this way since `project-guidance`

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

### Criterion: Instructions come from the tool
Serves: Instructions come from the tool, Guidance lives in the code
`instructions <artefact>` SHALL print what the artefact is for, what a good one contains, the rules applied to it and its template, from the tool itself.

#### Scenario: Asking about a delta
- GIVEN any project
- WHEN the instructions of `delta` are asked for
- THEN the output names every operation and shows its template
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "delta names every operation and every delta issue code"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: Every artefact
- GIVEN any project
- WHEN the instructions of each artefact are asked for
- THEN each is explained with its template, and the intent and delta templates are the ones `new` writes
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "prints its template|the intent and delta templates are the ones|the artefacts include spec|instructions loop prints the contract|elicit tells the agent"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: No copies in the project
- GIVEN a project made by `init` with a change made by `new`
- WHEN its files are listed
- THEN no template and no instructions of the tool were copied into it
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders|the built-in templates as project templates are valid"`
- BASELINE: the guidance has been part of the CLI since `deltas-and-authoring`

### Criterion: An intent can be seen in outline
Serves: An intent can be seen in outline
`show` SHALL print the outline of a canonical capability, or of each merged intent of a change with added, modified and removed items marked.

#### Scenario: A capability
- GIVEN a canonical capability of either format
- WHEN its outline is shown
- THEN the names are there in file order: outcomes, constraints, then criteria with what they serve and their scenarios, or the old format's criteria and constraints
- CHECK: `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a capability: its name, then an unmarked outline|a new-format capability: outcomes, constraints, then criteria|outcomes, constraints, then criteria with what they serve|lists criteria with their scenarios, then constraints"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: A scenario under the wrong criterion
- GIVEN an intent in which a scenario sits under a criterion it does not belong to
- WHEN the outline is shown
- THEN the scenario is indented under that criterion, where a reader can see it
- CHECK: `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a misplaced scenario is shown under the criterion it sits in|a misplaced scenario is listed under the criterion it sits in"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: Outline of a change with a delta
- GIVEN a change whose delta adds, modifies and removes items
- WHEN its outline is shown
- THEN added items are marked `+`, modified ones `~`, removed ones `-`, and the rest are unmarked
- CHECK: `npx vitest run tests/commands/show.test.ts tests/outline.test.ts -t "a change with a delta: markers|a modified criterion is marked|a flow 2 change with deltas marks what it adds|a flow 2 change removing a constraint marks it removed|added, modified and removed outcomes"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

#### Scenario: One name for two things
- GIVEN a name that is both a change and a capability
- WHEN it is shown
- THEN the change is shown and the output says so
- CHECK: `npx vitest run tests/commands/show.test.ts -t "a name that is both a change and a capability shows the change"`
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

### Criterion: New writes a rule-set template for a rule set
Serves: A rule set starts from a rule-set template
`ivk new <id> --capability rules` and `--capability rules/<context>` SHALL write an intent with only a title, `## Intent` and `## Constraints`; it SHALL fail `ivk validate` unfilled and pass once its intent and one constraint are written, with no `rule-set-section` error.

#### Scenario: The project rule set
- GIVEN a project with no rule set
- WHEN `ivk new rs --capability rules --no-guide` runs, then `validate` before and after the template is filled in
- THEN the intent has no section but `## Intent` and `## Constraints`, the first `validate` exits `1` without `rule-set-section`, and the second exits `0`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: project rule-set template"`

#### Scenario: A context's rule set
- GIVEN a project with a context `shifts`
- WHEN `ivk new rs --capability rules/shifts --no-guide` runs and the template is filled in
- THEN `validate` exits `0`
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: context rule-set template"`

#### Scenario: The interview asks only what a rule set has
- GIVEN a terminal
- WHEN `ivk new rs --capability rules` runs
- THEN it asks for the intent and the rules, and for no Domain Context, outcome, Out of Scope or Ethical Considerations
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: rule-set interview"`

#### Scenario: The documentation names the command
- GIVEN the rules documentation and a project README written without a purpose
- WHEN they are read
- THEN each names `ivk new <id> --capability rules` as the way to start a rule set
- CHECK: `npx vitest run tests/newcomer-fixes.test.ts -t "newcomer-fixes: rule-set start documented"`

## Constraint Checks

### Constraint: Read or scaffold only
- CHECK: `npx vitest run tests/commands/instructions.test.ts tests/commands/show.test.ts tests/commands/status.test.ts -t "writes nothing"`
- CHECK: `npx vitest run tests/commands/new.test.ts -t "stdout lists the created paths"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

### Constraint: Plain files and existing dependencies
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`
- BASELINE: the authoring commands have worked this way since `deltas-and-authoring`

### Constraint: Runtime
- CHECK: `npx vitest run tests/own-intents.test.ts -t "package: an ES module for Node 26 or later"`
- BASELINE: the behaviour is older than this change, which only adds the test that shows it

## Assumptions

### Assumption: Existing tests, declared as baselines
Every item describes behaviour the code already has, so every one is a baseline. The statements no test showed are checked by `tests/own-intents.test.ts`, which this change adds; no product code changes.

