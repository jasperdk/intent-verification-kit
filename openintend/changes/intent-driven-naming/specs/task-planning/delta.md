# Spec delta: task-planning

## MODIFIED Criteria

### Criterion: Every step works without a task list
Serves: A change needs no task list
An intent-driven change with neither `tasks.md` nor `progress.md` SHALL be validated, approved, verified, accepted where an acceptance is asked and archived with exit code `0` at each step, and no output of `new`, `validate`, `gate`, `status`, `verify`, `accept` or `archive` SHALL mention a task list, a progress file or tasks done.

#### Scenario: From new to archive at standard risk
- GIVEN a change made by `new`, with its intent and spec filled in and no `tasks.md` or `progress.md`
- WHEN it is validated, approved, verified and archived, with `status` asked along the way
- THEN every command exits `0`, none of them mentions tasks, and the archived folder holds neither file
- CHECK: `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"`

#### Scenario: Accepted at high risk
- GIVEN a high-risk change with an unchecked row, no `tasks.md` or `progress.md` and a passing verify run
- WHEN a person accepts it with `accept` and it is archived
- THEN `accept`, `status` and `archive` exit `0` and none of them, nor the acceptance prompt, mentions tasks
- CHECK: `npx vitest run tests/task-planning.test.ts -t "at high risk it is accepted and archived the same way"`

### Criterion: Status counts tasks only when there is a progress file
Serves: Status reports tasks only where there are tasks, Changes that have a task list keep working
`status <change>` of an intent-driven change SHALL print the `Tasks done: <n>` line only when the change has a `progress.md`, with `<n>` the number of its `- ` lines. `--json` SHALL keep the `progress` key: the list of tasks done when the file exists, `null` when it does not.

#### Scenario: No progress file
- GIVEN an intent-driven change without `progress.md`
- WHEN `status` runs
- THEN the output has the gates, the run line and the next step and no `Tasks done:` line, and `--json` has `progress` `null`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"`

#### Scenario: A progress file with two tasks done
- GIVEN an intent-driven change whose `progress.md` has two `- ` lines
- WHEN `status` runs
- THEN it prints `Tasks done: 2` between the run line and the next step, and `--json` lists the done tasks under `progress`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates|flow 2: --json has change, risk, flow"`

#### Scenario: A progress file with no task done yet
- GIVEN an intent-driven change whose `progress.md` has no `- ` line
- WHEN `status` runs
- THEN it prints `Tasks done: 0` and `--json` has `progress` `[]`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"`

### Criterion: A task list still gives task issues, and its absence is named
Serves: Splitting the work still works, Changes that have a task list keep working
`scripts/task-issues.mjs <change>` SHALL create and update one issue per task of a change's `tasks.md` exactly as before. For an open change without a `tasks.md` it SHALL exit `2` before any `gh` call with a message that says the change has no `tasks.md`; for a change that does not exist the message SHALL say there is no such open change.

#### Scenario: A change with a task list
- GIVEN a change with a `tasks.md` of two tasks and an `issues.yaml`
- WHEN the script runs, and runs again
- THEN two issues are created with their titles, bodies, labels and dependencies, and the second run changes nothing
- CHECK: `npx vitest run tests/task-issues.test.ts`

#### Scenario: A change without a task list
- GIVEN an open change folder with a `change.yaml` and no `tasks.md`
- WHEN the script runs for it
- THEN it exits `2`, stderr says `change "demo" has no tasks.md` and not `no open change`, and `gh` was not called
- CHECK: `npx vitest run tests/task-issues.test.ts -t "refused as having no task list|an unknown change exits 2"`

#### Scenario: A change with a task list is verified and archived
- GIVEN an intent-driven change with a `tasks.md` and a `progress.md` with one task done
- WHEN it is verified, `status` is asked, and it is archived
- THEN `status` shows `Tasks done: 1` and the archived folder holds both files
- CHECK: `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"`

### Criterion: The documentation says a task list is optional
Serves: The documentation presents tasks as a choice
The documentation (`README.md` and the pages under `docs/`), `instructions tasks`, `CLAUDE.md` and the walkthrough SHALL say that a task list is optional for an intent-driven change and when one is worth writing (several pull requests, or workers that run in parallel), and SHALL NOT say that `new` writes one or that tasks are a step every change goes through.

#### Scenario: The README and the agent instructions
- GIVEN `docs/workflow.md`, `docs/commands/status.md`, `CLAUDE.md` and `examples/handover/README.md`
- WHEN they are read
- THEN the workflow page and `CLAUDE.md` say a task list is optional and when to write one, the workflow page says `new` writes neither file, the page of `status` says when it shows the count, and the walkthrough does not mention `tasks.md`
- CHECK: `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"`

#### Scenario: The tool's own explanation
- GIVEN the explanation `instructions tasks` prints
- WHEN it is read
- THEN it says the task list is optional, names both reasons to write one, and says `new` does not write it
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"`

#### Scenario: The walkthrough still replays
- GIVEN the walkthrough README, which no longer says `new` writes a task list
- WHEN its commands are replayed from `new` to `ledger`
- THEN every step gives the output the README shows
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: Every step works without a design
Serves: A change needs no design
An intent-driven change without `design.md` SHALL be validated, approved, verified, accepted where an acceptance is asked and archived with exit code `0` at each step, at `low`, `standard` and `high` risk, and no output of `new`, `validate`, `gate`, `status`, `verify`, `accept` or `archive` SHALL mention a design.

#### Scenario: From new to archive at standard risk
- GIVEN a change made by `new`, with its intent and spec filled in and no `design.md`
- WHEN it is validated, approved, verified and archived, with `status` asked along the way
- THEN every command exits `0`, none of them mentions a design, and the archived folder holds no `design.md`
- CHECK: `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"`

#### Scenario: At low and at high risk
- GIVEN a change at `low` risk and one at `high` risk with an unchecked row, each without `design.md`
- WHEN each is approved, verified, accepted where an acceptance is asked, and archived
- THEN every command exits `0` and none of them, nor the acceptance prompt, mentions a design
- CHECK: `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, accepted where needed and archived"`

### Criterion: The guidance says when a design is worth writing
Serves: The guidance says when a design is worth writing
`instructions design`, the documentation (`README.md` and the pages under `docs/`) and `CLAUDE.md` SHALL say that a design is optional for an intent-driven change, that the size of the change and its risk decide it, what calls for one (several modules; an interface, file format or exit code; decisions a reader would guess; high risk unless trivial), that a change without one is built from its intent and spec, and that where a change has a design and a task description differs from it the design wins. The walkthrough SHALL NOT say that `new` writes a design.

#### Scenario: The tool's own explanation
- GIVEN the explanation `instructions design` prints
- WHEN it is read
- THEN it says the design is optional, names size and risk, several modules and high risk, says `new` does not write it, that a change without one is built from its intent and spec, and that the design wins over a task description
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"`

#### Scenario: The README, the agent instructions and the walkthrough
- GIVEN `docs/workflow.md`, the rest of the documentation, `CLAUDE.md` and `examples/handover/README.md`
- WHEN they are read
- THEN the workflow page and `CLAUDE.md` say what the tool's explanation says, the documentation no longer lists `design.md` among the files `new` writes, and the walkthrough does not mention `design.md`
- CHECK: `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"`

#### Scenario: The walkthrough still replays
- GIVEN the walkthrough README, which no longer says `new` writes a design
- WHEN its commands are replayed from `new` to `ledger`
- THEN every step gives the output the README shows
- CHECK: `npx vitest run tests/walkthrough.test.ts`

### Criterion: A design, where there is one, keeps working
Serves: Changes that have a design keep working, Nothing about approval changes
An intent-driven change that has a `design.md` SHALL be verified and archived as before, with the file moved into its archive folder, and editing the file SHALL close no gate.

#### Scenario: Edited, verified and archived
- GIVEN an intent-driven change with a `design.md` and an approved intent
- WHEN the design is edited, the `intent` gate is asked, and the change is verified and archived
- THEN the gate is still open, verify and archive exit `0`, and the archived folder holds the edited design
- CHECK: `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"`

#### Scenario: The design is not part of the approval
- GIVEN an intent-driven change with an approved intent
- WHEN its `design.md`, `tasks.md` or spec is edited
- THEN the approval hash does not change and the `intent` gate stays open
- CHECK: `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval|stays open after editing a spec, design.md and tasks.md"`

## MODIFIED Assumptions

### Assumption: Rule 5 of the agent instructions covers flow 2 designs
`CLAUDE.md` rule 5 said "the approved `design.md`", which only fits a governed change. It now says "where a change has a `design.md`", so it holds for an intent-driven change's unapproved design as the intent asks.
