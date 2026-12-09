# Spec: openintend

## Criteria

### Criterion: Intent and spec live in the repository and change through one workflow
Serves: Intent lives in the repository, Every change follows one workflow, Plain files only
Each capability's intent and spec SHALL be Markdown files under `openintend/intents/`, and a change SHALL reach them only by `archive`, which merges its intents and specs.

#### Scenario: A change is archived
- GIVEN a verified change whose delta adds an outcome to an existing capability
- WHEN the change is archived
- THEN the canonical intent holds the new outcome and the change folder is in the archive
- CHECK: `npx vitest run tests/archive/verified.test.ts`
- BASELINE: archive has merged intents and specs since intent-first

### Criterion: Gates enforce the owner's decisions and scale with risk
Serves: A person's decisions are enforced by gates, What is asked scales with risk
No change SHALL be archived without a current approval of its intent, nor at `high` with an unchecked row without an acceptance, and a `low` intent with Intent and one outcome SHALL validate.

#### Scenario: Approval is missing
- GIVEN a change with no approval of its intent
- WHEN the intent gate is checked
- THEN it exits `1` and says no approval
- CHECK: `npx vitest run tests/commands/gate.test.ts`
- BASELINE: the intent gate has worked this way since intent-first

#### Scenario: A low-risk change
- GIVEN a `low` intent with only Intent and one outcome
- WHEN it is validated
- THEN it passes
- CHECK: `npx vitest run tests/intent/intent-file.test.ts`
- BASELINE: the low-risk requirements have been unchanged since intent-first

### Criterion: Every archived change is checked and in the ledger
Serves: Every archived change is checked and recorded, Failures are clear and leave nothing half-written
Archive SHALL publish only on passing checks, append one ledger line, and on any failure write nothing; a command outside a project SHALL print one line and exit `2`.

#### Scenario: Archive without a passing run
- GIVEN a change whose checks fail
- WHEN archive is attempted
- THEN it is refused and nothing is written
- CHECK: `npx vitest run tests/archive/verified.test.ts tests/atomic.test.ts`
- BASELINE: archive has refused failing work since intent-first

### Criterion: The tool is built with itself
Serves: The tool is built with itself
This repository SHALL validate and verify with its own commands.

#### Scenario: The repository checks itself
- GIVEN this repository
- WHEN `validate` and `verify` run in it
- THEN both exit `0`
- CHECK: `npx vitest run tests/self.test.ts`
- BASELINE: the repository has checked itself since the first archived change

### Criterion: Every read command can answer in JSON
Serves: Agent-drivable
Every read command SHALL have a `--json` form with deterministic output.

#### Scenario: Status as JSON
- GIVEN a project with an open change
- WHEN `status --json` runs twice
- THEN both outputs are the same JSON document
- CHECK: `npx vitest run tests/commands/status.test.ts tests/cli.test.ts`
- BASELINE: read commands have had --json since change authoring was added

## Constraint Checks

### Constraint: No OpenSpec dependency
- CHECK: `node -e "const p=require('./package.json');const d={...p.dependencies,...p.devDependencies};process.exit(Object.keys(d).some(n=>/openspec/i.test(n))?1:0)"`
- BASELINE: the package has never depended on OpenSpec

### Constraint: Platform
- CHECK: `node -e "const p=require('./package.json');process.exit(p.type==='module'&&/26/.test(p.engines.node)&&p.bin?0:1)"`
- BASELINE: the package has been ESM on Node 26 since the seed

### Constraint: Minimal dependencies
- CHECK: `node -e "const p=require('./package.json');process.exit(Object.keys(p.dependencies).sort().join()==='commander,yaml'?0:1)"`
- BASELINE: the runtime dependencies have been commander and yaml since the seed

## Assumptions

### Assumption: File-level checks in the draft
This draft points each scenario at the test files that cover it. The build narrows each check with `-t`, and turns the package checks into test selections if check-evidence asks for them.
