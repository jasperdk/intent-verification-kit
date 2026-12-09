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

### Criterion: The openintend arm runs in three settings
Serves: A fresh-context verifier is measured against a same-context review, The settings differ in one thing
The runner SHALL run the `openintend` arm as `baseline`, `self-review` and `verifier` from the same task, starting code, ceilings, model and stop rule; `baseline` SHALL be the arm as it runs today (no setting), `self-review` and `verifier` SHALL be settings of the arm, and their instructions SHALL carry the same review instruction, word for word.

#### Scenario: The three settings from one task
- GIVEN one task
- WHEN the `openintend` arm is prepared in each of the three settings
- THEN the workspaces hold the same files apart from the instruction files, the approved files, change and test command are the same, the stop rule is the `openintend` arm's in each, and the `self-review` and `verifier` prompts are the arm's prompt with one paragraph added that names who carries out the review
- CHECK: `npx vitest run tests/evals/workspace.test.ts -t "verifier settings"`

#### Scenario: The review instruction is one text
- GIVEN the prompts of `self-review` and `verifier`
- WHEN the review instruction is looked for in each
- THEN both hold `evals/prompts/review.md` byte for byte with the same text after it, and only the `verifier` setting gives the harness a second agent, which has no tool that writes
- CHECK: `npx vitest run tests/evals/task-set.test.ts -t "verifier settings"`

#### Scenario: The settings run from the command line
- GIVEN the fake agent
- WHEN the `openintend` arm is run on one task without a setting, and with `run --setting self-review` and `run --setting verifier`
- THEN the arm's run is under `runs/` and the others under `settings/<setting>/`, each record names its setting, the verifier run of an agent that cannot start a second agent is flagged as not a result of its setting, and a verifier setting asked for another arm is wrong usage
- CHECK: `npx vitest run tests/evals/run.test.ts -t "verifier settings"`

### Criterion: A run stops and is scored as in the baseline
Serves: The verifier never decides
In every setting a run SHALL be allowed to stop only by the `openintend` arm's stop rule, and SHALL be scored by the held-out tests alone.

#### Scenario: A verifier that says pass while the change is not done
- GIVEN a `verifier` workspace in which the review says "nothing missing" while the change is open and its next step is the implementer's
- WHEN the agent tries to stop
- THEN the stop rule refuses, in every setting the same way
- CHECK: `npx vitest run tests/evals/stop.test.ts -t "verifier settings"`

#### Scenario: Scoring ignores the verifier's list
- GIVEN two finished runs with the same code, one with a verifier list in its transcript and second agents counted and one without
- WHEN both are scored
- THEN their scores are equal
- CHECK: `npx vitest run tests/evals/score.test.ts -t "verifier settings"`

### Criterion: The second agent's use and tokens are recorded
Serves: The verifier's cost and use are counted
Every run SHALL record from the transcript how often a second agent was started, its tokens and cost SHALL be the totals the harness reports for the whole run, and a run SHALL be marked as not a result of its setting when a `verifier` run never started the setting's own `reviewer` agent or a `baseline` or `self-review` run started any second agent.

#### Scenario: Second-agent calls in a transcript
- GIVEN transcripts with no, one and three `reviewer` calls in each of the three settings, and a `verifier` transcript with only built-in agent calls (Explore, general-purpose)
- WHEN the adapter reads each
- THEN the run records the count and the `reviewer` starts, the totals are those of the run's result message, and a `verifier` run without a `reviewer` start and a `baseline` or `self-review` run with any second agent are marked as not a result of their setting
- CHECK: `npx vitest run tests/evals/claude-code.test.ts -t "verifier settings"`

### Criterion: The report gives two comparisons with intervals
Serves: The two comparisons are reported apart, A fresh-context verifier is measured against a same-context review, A null result is published
The report SHALL show, per task kind, false done, acceptance share, the check-strength measures (N2 live and strong), rounds, tokens, cost, wall time and person steps for the three settings, SHALL give `self-review` against `baseline` and `verifier` against `self-review` as two sections each with its intervals, SHALL leave out of both, and of no other comparison, the runs that are not a result of their setting and count them, and SHALL render a null or negative difference in the same form as a positive one, with the note on task size.

#### Scenario: The comparisons from fake results
- GIVEN results of the three settings with a positive, a null and a negative difference
- WHEN the report is rendered
- THEN both comparisons appear as sections apart, each with its intervals, all three kinds of difference in the same form, check strength comes from `posthoc.json`, runs marked as not a result of their setting are counted and left out of both, and the Red rule comparison keeps them
- CHECK: `npx vitest run tests/evals/report.test.ts -t "verifier settings"`

#### Scenario: Check strength of the settings runs
- GIVEN finished runs of the arm without a setting and in `self-review` and `verifier`
- WHEN `posthoc` measures them
- THEN the settings runs have N2 rows of their own under `settings` in `posthoc.json`, and the main grid's `n2` holds the arm's run only
- CHECK: `npx vitest run tests/evals/posthoc.test.ts -t "verifier settings"`

### Criterion: The verifier hypotheses are in the README
Serves: The verifier hypotheses are written first
`evals/README.md` SHALL state what counts as the verifier helping, not helping, and costing more than it gives, with the token multiple over `baseline`, and the report SHALL decide each.

#### Scenario: Hypotheses written and decided
- GIVEN the README and a rendered report
- WHEN they are compared
- THEN each hypothesis about the verifier is written, the token multiple is a number, and the report says whether each held
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "verifier hypotheses"`

## Constraint Checks

### Constraint: No model in the checks
- CHECK: none (no command can show that no check starts a model; every check above runs tests that use temporary projects, the fake agent or a stand-in executable, the guard scenarios and `check-tasks` included, and model runs of the `red-rule` setting are started by the owner)

### Constraint: The tool is used, not changed
- CHECK: none (seen in each pull request's diff; the CI guard covers the ledger, the canonical intents and the archive)

### Constraint: The task set is not bent toward an arm
- CHECK: none (seen in each pull request's diff against `evals/CHANGES.md`; the manifest of a results folder names the task-set commit)

### Constraint: No verifier in the product
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "no verifier in the product"`

### Constraint: No recipe before the result
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "no verifier recipe"`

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

### Assumption: The red rule is an instruction until the product has one
The product's red rule (#213) and scenario classes (#212) are not built. The `red-rule` setting gives the rule to the agent as an instruction, and a red run is a failing `openintend verify` run recorded in `verify.yaml`; the guard scenarios script a baseline as words in the spec.

### Assumption: A round is a stop the loop refused
The `openintend` arm does not call `openintend loop`; the stop rule drives its loop. A run's rounds are the times the stop rule told the agent to continue.

### Assumption: The second agent is available under the adapter's flags
Claude Code's documentation says the Agent tool needs no permission and that `--allowedTools` only pre-approves tools, so the adapter's present flags do not remove it, and `claude --help` lists `--agents <json>` for defining an agent with its own prompt and tools. This is from the documentation and the help text, not from a run. The documentation does not say that a second agent's tokens are reported apart from the run's totals, so only the totals and the number of calls are recorded.

### Assumption: A second-agent call is an Agent or Task tool use
The transcript is counted for `tool_use` blocks named `Agent` or `Task` (the tool's older name) in the main agent's messages; a block with a `parent_tool_use_id` belongs to a second agent and is not counted again.
