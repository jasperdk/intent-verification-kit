# Spec delta: task-planning

## MODIFIED Criteria

### Criterion: Every step works without a task list
Serves: A change needs no task list
An intent-first change with neither `tasks.md` nor `progress.md` SHALL be validated, approved, verified, accepted where an acceptance is asked and archived with exit code `0` at each step, and no output of `new`, `validate`, `gate`, `status`, `verify`, `accept` or `archive` SHALL mention a task list, a progress file or tasks done.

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

### Criterion: Every step works without a design
Serves: A change needs no design
An intent-first change without `design.md` SHALL be validated, approved, verified, accepted where an acceptance is asked and archived with exit code `0` at each step, at `low`, `standard` and `high` risk, and no output of `new`, `validate`, `gate`, `status`, `verify`, `accept` or `archive` SHALL mention a design.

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

## MODIFIED Constraint Checks

### Constraint: Nothing about approval changes
- CHECK: `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts`
