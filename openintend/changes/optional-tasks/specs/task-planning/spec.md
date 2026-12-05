# Spec: task-planning

## Criteria

### Criterion: Every step works without a task list
Serves: A change needs no task list
An intent-first change with neither `tasks.md` nor `progress.md` SHALL be validated, approved, verified, reviewed at `high` risk and archived with exit code `0` at each step, and no output of `new`, `validate`, `gate`, `status`, `verify`, `review` or `archive` SHALL mention a task list, a progress file or tasks done.

#### Scenario: From new to archive at standard risk
- GIVEN a change made by `new`, with its intent and spec filled in and no `tasks.md` or `progress.md`
- WHEN it is validated, approved, verified and archived, with `status` asked along the way
- THEN every command exits `0`, none of them mentions tasks, and the archived folder holds neither file
- CHECK: `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"`

#### Scenario: Reviewed at high risk
- GIVEN a high-risk change with no `tasks.md` or `progress.md` and a passing verify run
- WHEN a person accepts it with `review` and it is archived
- THEN `review`, `status` and `archive` exit `0` and none of them, nor the review prompt, mentions tasks
- CHECK: `npx vitest run tests/task-planning.test.ts -t "at high risk it is reviewed and archived the same way"`

### Criterion: New writes no task list
Serves: A new change starts without one
`new` SHALL create `change.yaml`, `design.md` and one intent or delta template per capability, SHALL NOT create `tasks.md` or `progress.md`, and SHALL list exactly the files it created. `instructions tasks` SHALL still print the task list's explanation and template.

#### Scenario: The files of a new change
- GIVEN a project
- WHEN `new` creates a change with one capability
- THEN the change folder holds `change.yaml`, `design.md` and the intent template, no `tasks.md` and no `progress.md`, and stdout lists those three paths
- CHECK: `npx vitest run tests/commands/new.test.ts -t "six element headings|stdout lists the created paths"`

#### Scenario: The template on request
- GIVEN a project
- WHEN `instructions tasks` runs
- THEN it exits `0` and prints the purpose, the rules and the template with a `## 1. <task title>` section
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template|tasks says a task list is optional"`

### Criterion: Status counts tasks only when there is a progress file
Serves: Status reports tasks only where there are tasks, Changes that have a task list keep working
`status <change>` of an intent-first change SHALL print the `Tasks done: <n>` line only when the change has a `progress.md`, with `<n>` the number of its `- ` lines. `--json` SHALL keep the `progress` key: the list of tasks done when the file exists, `null` when it does not.

#### Scenario: No progress file
- GIVEN an intent-first change without `progress.md`
- WHEN `status` runs
- THEN the output has the gates, the run line and the next step and no `Tasks done:` line, and `--json` has `progress` `null`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"`

#### Scenario: A progress file with two tasks done
- GIVEN an intent-first change whose `progress.md` has two `- ` lines
- WHEN `status` runs
- THEN it prints `Tasks done: 2` between the run line and the next step, and `--json` lists the done tasks under `progress`
- CHECK: `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates|flow 2: --json has change, risk, flow"`

#### Scenario: A progress file with no task done yet
- GIVEN an intent-first change whose `progress.md` has no `- ` line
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
- GIVEN an intent-first change with a `tasks.md` and a `progress.md` with one task done
- WHEN it is verified, `status` is asked, and it is archived
- THEN `status` shows `Tasks done: 1` and the archived folder holds both files
- CHECK: `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"`

### Criterion: A governed change reads as before
Serves: Governed changes are unaffected
For a change without `flow: 2`, `status` SHALL print `Tasks done: <n>` whether or not `progress.md` exists, with `progress` a list in `--json`, and the step digests, the `tasks` gate and the plan approval SHALL be computed as before.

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

### Criterion: The documentation says a task list is optional
Serves: The documentation presents tasks as a choice
The README, `instructions tasks`, `CLAUDE.md` and the walkthrough SHALL say that a task list is optional for an intent-first change and when one is worth writing (several pull requests, or workers that run in parallel), and SHALL NOT say that `new` writes one or that tasks are a step every change goes through.

#### Scenario: The README and the agent instructions
- GIVEN `README.md`, `CLAUDE.md` and `examples/handover/README.md`
- WHEN they are read
- THEN the README and `CLAUDE.md` say a task list is optional and when to write one, the README says `new` writes neither file and when `status` shows the count, and the walkthrough does not mention `tasks.md`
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

## Constraint Checks

### Constraint: Nothing about approval changes
- CHECK: `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts`

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts`

## Assumptions

### Assumption: The JSON key stays and holds null
The intent says `status` says nothing about tasks done when there is no progress file. In `--json` the `progress` key is kept, so the set of keys does not depend on the change, and holds `null`; an empty list would read as "no task done".

### Assumption: An empty progress file still counts
A `progress.md` that exists but has no `- ` line shows `Tasks done: 0`. The file is the sign that the change was split into tasks; none of them is done yet.

### Assumption: Governed status always shows the count
For a change without `flow: 2` the `Tasks done:` line and the `progress` list are shown even without a `progress.md`, because the intent requires its commands to be exactly as they were.

### Assumption: New has no option for a task list
The intent says a new change holds no task list. `new` gets no `--tasks` option: the agent that splits the work creates `tasks.md` from the template `instructions tasks` prints.

### Assumption: The progress file has no template
`new` was the only writer of the `progress.md` template, so the template is removed. `instructions tasks` and the task list template say what a progress line looks like: `- <n>. <task title>`.

### Assumption: The missing task list is a usage error
`scripts/task-issues.mjs` keeps exit code `2` for a change without a `tasks.md`; only the message changes. A change that does not exist is still `no open change`, now without `with a tasks.md`.

### Assumption: Open changes of this repository are left as they are
The `tasks.md` and `progress.md` of the changes already open here stay. This change's own templates, written by `new` before it changed, are deleted: it was done in one pull request and never split.
