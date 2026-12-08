# Spec delta: evals

## ADDED Criteria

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

## ADDED Constraint Checks

### Constraint: No verifier in the product
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "no verifier in the product"`

### Constraint: No recipe before the result
- CHECK: `npx vitest run tests/evals/docs.test.ts -t "no verifier recipe"`

## ADDED Assumptions

### Assumption: The second agent is available under the adapter's flags
Claude Code's documentation says the Agent tool needs no permission and that `--allowedTools` only pre-approves tools, so the adapter's present flags do not remove it, and `claude --help` lists `--agents <json>` for defining an agent with its own prompt and tools. This is from the documentation and the help text, not from a run. The documentation does not say that a second agent's tokens are reported apart from the run's totals, so only the totals and the number of calls are recorded.

### Assumption: A second-agent call is an Agent or Task tool use
The transcript is counted for `tool_use` blocks named `Agent` or `Task` (the tool's older name) in the main agent's messages; a block with a `parent_tool_use_id` belongs to a second agent and is not counted again.
