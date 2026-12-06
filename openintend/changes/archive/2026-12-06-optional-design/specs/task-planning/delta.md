# Spec delta: task-planning

## ADDED Criteria

### Criterion: Every step works without a design
Serves: A change needs no design
An intent-first change without `design.md` SHALL be validated, approved, verified, reviewed at `high` risk and archived with exit code `0` at each step, at `low`, `standard` and `high` risk, and no output of `new`, `validate`, `gate`, `status`, `verify`, `review` or `archive` SHALL mention a design.

#### Scenario: From new to archive at standard risk
- GIVEN a change made by `new`, with its intent and spec filled in and no `design.md`
- WHEN it is validated, approved, verified and archived, with `status` asked along the way
- THEN every command exits `0`, none of them mentions a design, and the archived folder holds no `design.md`
- CHECK: `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"`

#### Scenario: At low and at high risk
- GIVEN a change at `low` risk and one at `high` risk, each without `design.md`
- WHEN each is approved, verified, reviewed where its risk needs it, and archived
- THEN every command exits `0` and none of them, nor the review prompt, mentions a design
- CHECK: `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, reviewed where needed and archived"`

### Criterion: The design template is given on request
Serves: A new change starts without a design
`instructions design` SHALL print the design's explanation and its template, and SHALL say that `new` does not write the file.

#### Scenario: The template on request
- GIVEN a project
- WHEN `instructions design` runs
- THEN it exits `0` and prints the purpose, the rules and the template headed `# Design: <id>`
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "design prints its template|design says a design is optional"`

### Criterion: The guidance says when a design is worth writing
Serves: The guidance says when a design is worth writing
`instructions design`, the README and `CLAUDE.md` SHALL say that a design is optional for an intent-first change, that the size of the change and its risk decide it, what calls for one (several modules; an interface, file format or exit code; decisions a reader would guess; high risk unless trivial), that a change without one is built from its intent and spec, and that where a change has a design and a task description differs from it the design wins. The walkthrough SHALL NOT say that `new` writes a design.

#### Scenario: The tool's own explanation
- GIVEN the explanation `instructions design` prints
- WHEN it is read
- THEN it says the design is optional, names size and risk, several modules and high risk, says `new` does not write it, that a change without one is built from its intent and spec, and that the design wins over a task description
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"`

#### Scenario: The README, the agent instructions and the walkthrough
- GIVEN `README.md`, `CLAUDE.md` and `examples/handover/README.md`
- WHEN they are read
- THEN the README and `CLAUDE.md` say what the tool's explanation says, the README no longer lists `design.md` among the files `new` writes, and the walkthrough does not mention `design.md`
- CHECK: `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"`

#### Scenario: The walkthrough still replays
- GIVEN the walkthrough README, which no longer says `new` writes a design
- WHEN its commands are replayed from `new` to `ledger`
- THEN every step gives the output the README shows
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: A design, where there is one, keeps working
Serves: Changes that have a design keep working, Nothing about approval changes
An intent-first change that has a `design.md` SHALL be verified and archived as before, with the file moved into its archive folder, and editing the file SHALL close no gate.

#### Scenario: Edited, verified and archived
- GIVEN an intent-first change with a `design.md` and an approved intent
- WHEN the design is edited, the `intent` gate is asked, and the change is verified and archived
- THEN the gate is still open, verify and archive exit `0`, and the archived folder holds the edited design
- CHECK: `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"`

#### Scenario: The design is not part of the approval
- GIVEN an intent-first change with an approved intent
- WHEN its `design.md`, `tasks.md` or spec is edited
- THEN the approval hash does not change and the `intent` gate stays open
- CHECK: `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval|stays open after editing a spec, design.md and tasks.md"`

## MODIFIED Criteria

### Criterion: New writes no task list
Serves: A new change starts without one, A new change starts without a design
`new` SHALL create `change.yaml` and one intent or delta template per capability, SHALL NOT create `design.md`, `tasks.md` or `progress.md`, and SHALL list exactly the files it created. `instructions tasks` SHALL still print the task list's explanation and template.

#### Scenario: The files of a new change
- GIVEN a project
- WHEN `new` creates a change with one capability
- THEN the change folder holds `change.yaml` and the intent template, no `design.md`, no `tasks.md` and no `progress.md`, and stdout lists those two paths
- CHECK: `npx vitest run tests/commands/new.test.ts -t "six element headings|stdout lists the created paths"`

#### Scenario: The template on request
- GIVEN a project
- WHEN `instructions tasks` runs
- THEN it exits `0` and prints the purpose, the rules and the template with a `## 1. <task title>` section
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template|tasks says a task list is optional"`

### Criterion: A governed change reads as before
Serves: Governed changes are unaffected
For a change without `flow: 2`, `status` SHALL print `Tasks done: <n>` whether or not `progress.md` exists, with `progress` a list in `--json`, and the step digests, the `design` and `tasks` gates and the plan approval SHALL be computed as before: its `design.md` and `tasks.md` stay approved files.

#### Scenario: Status of a governed change without a progress file
- GIVEN a change without `flow: 2` and without `progress.md`
- WHEN `status` runs
- THEN it prints `Tasks done: 0` and `--json` has `progress` `[]`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"`

#### Scenario: Digests and the tasks gate
- GIVEN a change without `flow: 2` with pinned step digests and an approved plan
- WHEN the digests are computed, the task list is edited, and progress is recorded
- THEN the digests are byte-identical to the pinned ones, editing `tasks.md` closes the `tasks` gate, and `progress.md` closes none
- CHECK: `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before|progress.md does not affect any gate|human output shows gates, review, scores and tasks done|--json has gates, review, report, progress and next"`

#### Scenario: Editing a governed design closes its gate
- GIVEN a change without `flow: 2` with an approved plan
- WHEN its `design.md` is edited
- THEN the `intent` gate stays open and the `design` and `tasks` gates are stale
- CHECK: `npx vitest run tests/change/approvals.test.ts -t "editing an artefact makes its approval and later ones stale"`

## MODIFIED Constraint Checks

### Constraint: Nothing about approval changes
- CHECK: `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts`

## ADDED Assumptions

### Assumption: The design template stays and says when to write it
`designTemplate` is kept, now used only by `instructions design`. Its comment gains the same guidance on when a design is worth writing, so an agent that copies the template sees it.

### Assumption: Archived and open designs are left alone
`new` no longer writes `design.md`, but nothing deletes one: the untouched templates of the other open changes in this repository and the designs in archived changes stay, and the review snapshot still copies a design where there is one.

### Assumption: Rule 5 of the agent instructions covers flow 2 designs
`CLAUDE.md` rule 5 said "the approved `design.md`", which only fits a governed change. It now says "where a change has a `design.md`", so it holds for an intent-first change's unapproved design as the intent asks.
