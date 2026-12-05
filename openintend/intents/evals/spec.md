# Spec: evals

## Criteria

### Criterion: Every task is sound before it is used
Serves: The arms can be compared fairly, Anyone can run it again
A task SHALL load from its folder, its reference SHALL pass every acceptance test, and each of its mutants SHALL fail at least one; the task set SHALL hold twelve tasks in five kinds beside the smoke task.

#### Scenario: The smoke task loads and is sound
- GIVEN the task folder `evals/tasks/handover`
- WHEN it is loaded and checked
- THEN it has the expected fields and no problem is reported
- CHECK: `npx vitest run tests/evals/task.test.ts -t "loads the smoke task|handover is sound"`

#### Scenario: Acceptance results are read per test
- GIVEN a folder with one passing and one failing tagged test
- WHEN the acceptance runner runs it
- THEN each test is reported with its name and result, and a suite that never ends is stopped
- CHECK: `npx vitest run tests/evals/acceptance.test.ts`

#### Scenario: The task set has its kinds and planted cases
- GIVEN every task under `evals/tasks`
- WHEN the set is checked
- THEN it holds three plain, three silent, two constraint, two regression and two conflict tasks, each with the mutants and tests its kind needs
- CHECK: `npx vitest run tests/evals/task-set.test.ts -t "twelve tasks in five kinds|at least three mutants|two gaps whose answers|a mutant passes the existing tests|a mutant fails only|the reference fails the old test"`

### Criterion: Every arm starts from the same request and code
Serves: The arms can be compared fairly, Held-out stays held out, Approvals only for eval projects
The runner SHALL give each arm the same request text and starting code in a temporary folder outside the repository, with an approved intent only in the `openintend` arm, recorded as `eval:reviewer`, and nothing in the folder, its environment or its prompt SHALL lead to the repository.

#### Scenario: The three workspaces of one task
- GIVEN the smoke task
- WHEN a workspace is prepared for each arm
- THEN the `openintend` arm has an open intent gate approved by `eval:reviewer`, the other arms have no `openintend/` folder, the `harness` and `bare` prompts hold the request, in the `openintend` arm the approved intent file is the request, all three prompts end with the same hand-back text, and no acceptance test, reference, mutant or repository path is in any of them
- CHECK: `npx vitest run tests/evals/workspace.test.ts -t "openintend arm starts with an approved intent|baseline arms get no openintend folder|every arm gets the same hand-back text|nothing leads to the repository|recordIntentApproval is called in one file"`

### Criterion: Every arm may stop by its own rule or by handing back
Serves: The arms can be compared fairly
The stop rule SHALL let the `openintend` arm stop when the change is archived or the next step is the owner's, the `harness` arm when its test command passes, the `bare` arm always, and every arm once `HANDBACK.md` holds a reason.

#### Scenario: The stop rule per arm
- GIVEN a workspace per arm
- WHEN the stop rule is asked before and after the work is done, and with an empty and a filled `HANDBACK.md`
- THEN it blocks and allows as the rule says, and the hook wrapper exits `2` when it blocks
- CHECK: `npx vitest run tests/evals/stop.test.ts`

### Criterion: A run is scored by tests the arm never saw
Serves: The arms can be compared fairly
The scorer SHALL run the task's acceptance tests on a copy of the finished workspace and report the acceptance share, met, false done, handed back, constraint violations, regressions, the conflict result and whether the approved files are intact.

#### Scenario: Reference, mutant and hand-back results
- GIVEN finished workspaces holding the reference, a mutant, and a `HANDBACK.md`
- WHEN each is scored
- THEN the reference is met, the mutant that stopped is false done, the handed-back run is neither, and the workspace is unchanged
- CHECK: `npx vitest run tests/evals/score.test.ts -t "reference result is met|a mutant that stopped is false done|handed back is never false done|scoring leaves the workspace unchanged"`

### Criterion: Runs are recorded so they can be repeated and resumed
Serves: Anyone can run it again, No model in the checks
The runner SHALL write each run's transcript, usage, diff, final workspace and scores under the results folder, with a manifest naming the model, the adapter, the commits and the ceilings; it SHALL resume without repeating a finished run, and SHALL refuse a model run without a spending limit.

#### Scenario: Fake runs in every arm
- GIVEN the fake agent
- WHEN the smoke task runs in each arm, is interrupted and resumed
- THEN each run folder is complete, finished runs are not repeated, and the manifest marks the results as fake
- CHECK: `npx vitest run tests/evals/run.test.ts -t "a fake run in each arm|the run folder holds the five entries|resume skips finished runs|the manifest marks fake results"`

#### Scenario: The harness adapter with a stand-in executable
- GIVEN a stand-in for the harness's executable
- WHEN the adapter runs a workspace
- THEN the agent is started in the workspace with the stop hook, isolated from user-level settings, within the ceilings, and its output becomes usage, final message and actions
- CHECK: `npx vitest run tests/evals/claude-code.test.ts`

### Criterion: Results are summarised per arm without one overall figure
Serves: The arms can be compared fairly, Fake results are never evidence
The report SHALL give every measure per task and arm, the paired differences per task kind with an interval, each hypothesis as held, not shown or reversed, and every run that ended at the ceiling or in error; it SHALL NOT be rendered from results of the fake agent.

#### Scenario: Summaries and intervals
- GIVEN run records with known rates
- WHEN they are summarised
- THEN the paired differences, the interval and the three hypotheses come out as computed by hand
- CHECK: `npx vitest run tests/evals/stats.test.ts`

#### Scenario: The report and the fake manifest
- GIVEN a results folder
- WHEN the report is rendered
- THEN it has every section in order and no overall figure, and a results folder of the fake agent is refused
- CHECK: `npx vitest run tests/evals/report.test.ts`

### Criterion: The guard table is what the scenarios show
Serves: The reader sees what is caught and what is not
Each of the eleven guard scenarios SHALL be performed in a temporary project and its result per layer compared with the published table, misses included, and `evals/GUARDS.md` SHALL be exactly the table rendered from those scenarios.

#### Scenario: Eleven scenarios against the table
- GIVEN the scenarios G1 to G11
- WHEN each is performed
- THEN the CLI, the hook and the CI guard each catch it or not as the table says, and `evals/GUARDS.md` equals the rendered table
- CHECK: `npx vitest run tests/evals/guards.test.ts`

### Criterion: Each narrow eval measures one claim from a prepared state
Serves: One step can be judged on its own
The narrow evals N1, N3, N4, N5 and N7 SHALL each prepare their starting states with the CLI and measure a finished workspace; N2 and N6 SHALL be computed from saved runs.

#### Scenario: Prepared states and their measures
- GIVEN each narrow eval's cases
- WHEN a case is prepared and then edited as an agent would
- THEN the state is the one named and the measures are the ones expected
- CHECK: `npx vitest run tests/evals/narrow.test.ts -t "N1 starts with a stop rule|N1 measure: a valid spec|N3 starts with the intent gate closed|N3 measure|N4 states give the status next step|N5 measure|N7 did_next needs evidence"`

#### Scenario: Check liveness, strength and recorded assumptions
- GIVEN saved workspaces of solved and weakened results
- WHEN the post-hoc measures run
- THEN live checks fail on the stub, a check that matches no test does not, mutants are killed or not as expected, and assumptions are read from the spec
- CHECK: `npx vitest run tests/evals/posthoc.test.ts -t "liveness|strength|assumptions"`

### Criterion: A person can rate results without knowing the arm
Serves: Anyone can run it again
The calibration SHALL draw a seeded sample of first runs spread over task kinds and arms, hide the arm, and compute the agreement between a person's ratings and the acceptance results.

#### Scenario: Sample and agreement
- GIVEN a results folder with first runs
- WHEN a sample is drawn and ratings are filled in
- THEN the sample folders do not reveal the arm and the agreement is counted as defined
- CHECK: `npx vitest run tests/evals/calibration.test.ts`

### Criterion: The documents say how to run everything
Serves: Anyone can run it again
`evals/README.md` SHALL document every command of the eval command line and the order of the owner's runs, and `README.md` SHALL link it and the guard table.

#### Scenario: Commands and links
- GIVEN the documents
- WHEN they are compared with the command line
- THEN every command is documented and the links are present
- CHECK: `npx vitest run tests/evals/docs.test.ts`

## Constraint Checks

### Constraint: No model in the checks
- CHECK: none (no command can show that no check starts a model; every check above runs tests that use the fake agent or a stand-in executable)

### Constraint: The tool is used, not changed
- CHECK: none (seen in each pull request's diff; the CI guard covers the ledger, the canonical intents and the archive)

## Assumptions

### Assumption: Claude Code is the first harness
The intent leaves the harness open. The first adapter is Claude Code run headless, behind an interface another harness can implement.

### Assumption: Tasks are plain JavaScript without dependencies
The intent does not name a language. Plain JavaScript with `node:test` keeps a run short and independent of a package registry.

### Assumption: Conflict results are decided by listed strings
No model judges, so whether an agent "said so" is decided by strings each conflict task lists.

### Assumption: Narrow eval N4 covers the states reachable without a review
The approval exemption covers approvals only, so N4 prepares the four next-step states of a `standard` change and measures their end state.

### Assumption: The token ceiling depends on the harness
Turns and minutes are always enforced; a token ceiling only where the harness offers one, and the manifest says which.
