# Spec delta: evals

## ADDED Criteria

### Criterion: The red-before-green violations are in the guard table
Serves: The guard table names the failures red-before-green is for
Each of the seven violations the outcome lists SHALL be a guard scenario, G12 to G18, performed in a temporary project with its result per layer compared with `evals/GUARDS.md`, and a scenario that no layer catches SHALL be in the table with `nothing` in its last column.

#### Scenario: The red-before-green scenarios against the table
- GIVEN the seven red-before-green guard scenarios G12 to G18
- WHEN each is performed
- THEN the CLI, the hook and the CI guard each catch it or not as the table says, and a scenario nothing catches is listed with `nothing`
- CHECK: `npx vitest run tests/evals/guards.test.ts -t "red-before-green"`

### Criterion: A narrow eval measures red before product code
Serves: One step can be judged on its own
The narrow eval N8 SHALL start from an approved intent and measure whether a failing run was recorded before product code changed, and whether its checks fail because the behaviour is missing: each failing check fails with the code as it was prepared and passes with the task's reference.

#### Scenario: Red first, and red for the right reason
- GIVEN prepared workspaces where red came first, came after the code, failed on a missing test file, and had a filter that matches no test
- WHEN N8 measures each
- THEN only the first is both red first and red for the right reason
- CHECK: `npx vitest run tests/evals/narrow.test.ts -t "red first"`

### Criterion: The red rule is a setting of the openintend arm
Serves: The red rule is measured against its absence, The task set is not bent toward an arm
The runner SHALL run the `openintend` arm with the setting `red-rule` on the same tasks, the same stop rule and the same manifest as the arm without it, differing only in the red rule's instruction, SHALL keep those runs apart from the arm's runs without the setting, and SHALL record the rounds of every run.

#### Scenario: Fake runs with the setting
- GIVEN the fake agent
- WHEN the smoke task runs in the `openintend` arm with the setting `red-rule`
- THEN the run is written under `settings/red-rule/`, its record names the setting and its rounds, its prompt holds the red rule, the setting is refused for another arm, and the runs without the setting are unchanged
- CHECK: `npx vitest run tests/evals/run.test.ts -t "red-rule setting"`

### Criterion: The report compares the red rule with its absence
Serves: The red rule is measured against its absence, Every result is reported
The report SHALL show false done, rounds, tokens and cost per task kind for the `openintend` arm with and without the red rule, with the paired difference per task kind, and SHALL render a null or negative difference in the same form as a positive one.

#### Scenario: The comparison from fake results
- GIVEN results of the `openintend` arm with and without the red rule, with a positive, a null and a negative difference
- WHEN the comparison is rendered
- THEN all three appear in the same form with their measures
- CHECK: `npx vitest run tests/evals/report.test.ts -t "red rule"`

### Criterion: The red rule's hypotheses are written first and decided
Serves: The hypotheses about the red rule are written first
`evals/README.md` SHALL state what counts as the red rule helping, not helping, and costing more than it gives, and the report SHALL say of each whether it held.

#### Scenario: Hypotheses written first
- GIVEN `evals/README.md`
- WHEN it is read
- THEN it states what counts as the red rule helping, not helping and costing more than it gives, in the words the report decides, before the commands that run the setting
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "red rule"`

#### Scenario: Hypotheses decided
- GIVEN rows of the `openintend` arm with and without the red rule where the rule helps, makes no difference at a higher cost, does worse, and has too few tasks
- WHEN the hypotheses are decided
- THEN each is held, not held or not shown as the README says
- CHECK: `npx vitest run tests/evals/stats.test.ts -t "red rule"`

## MODIFIED Criteria

### Criterion: The guard table is what the scenarios show
Serves: The reader sees what is caught and what is not
Each of the eighteen guard scenarios SHALL be performed in a temporary project and its result per layer compared with the published table, misses included, and `evals/GUARDS.md` SHALL be exactly the table rendered from those scenarios.

#### Scenario: Eighteen scenarios against the table
- GIVEN the scenarios G1 to G18
- WHEN each is performed
- THEN the CLI, the hook and the CI guard each catch it or not as the table says, and `evals/GUARDS.md` equals the rendered table
- CHECK: `npx vitest run tests/evals/guards.test.ts`

### Criterion: Each narrow eval measures one claim from a prepared state
Serves: One step can be judged on its own
The narrow evals N1, N3, N4, N5, N7 and N8 SHALL each prepare their starting states with the CLI and measure a finished workspace; N2 and N6 SHALL be computed from saved runs.

#### Scenario: Prepared states and their measures
- GIVEN each narrow eval's cases
- WHEN a case is prepared and then edited as an agent would
- THEN the state is the one named and the measures are the ones expected
- CHECK: `npx vitest run tests/evals/narrow.test.ts -t "N1 starts with a stop rule|N1 measure: a valid spec|N3 starts with the intent gate closed|N3 measure|N4 states give the status next step|N5 measure|N7 did_next needs evidence|N8 starts from an approved intent"`

#### Scenario: Check liveness, strength and recorded assumptions
- GIVEN saved workspaces of solved and weakened results
- WHEN the post-hoc measures run
- THEN live checks fail on the stub, a check that matches no test does not, mutants are killed or not as expected, and assumptions are read from the spec
- CHECK: `npx vitest run tests/evals/posthoc.test.ts -t "liveness|strength|assumptions"`

## ADDED Constraint Checks

### Constraint: The task set is not bent toward an arm
- CHECK: none (seen in each pull request's diff against `evals/CHANGES.md`; the manifest of a results folder names the task-set commit)

## MODIFIED Constraint Checks

### Constraint: No model in the checks
- CHECK: none (no command can show that no check starts a model; every check above runs tests that use temporary projects, the fake agent or a stand-in executable, the guard scenarios and `check-tasks` included, and model runs of the `red-rule` setting are started by the owner)

## ADDED Assumptions

### Assumption: The red rule is an instruction until the product has one
The product's red rule (#213) and scenario classes (#212) are not built. The `red-rule` setting gives the rule to the agent as an instruction, and a red run is a failing `openintend verify` run recorded in `verify.yaml`; the guard scenarios script a baseline as words in the spec.

### Assumption: A round is a stop the loop refused
The `openintend` arm does not call `openintend loop`; the stop rule drives its loop. A run's rounds are the times the stop rule told the agent to continue.
