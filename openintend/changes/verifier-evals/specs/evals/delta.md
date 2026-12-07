# Spec delta: evals

<!--
A draft, written before the intent is approved only because `validate` checks the
merged spec of a capability that already has one. The agent reworks it once
`openintend gate verifier-evals intent` exits 0. The tests it names do not exist yet.
-->

## ADDED Criteria

### Criterion: The openintend arm runs in three settings
Serves: A fresh-context verifier is measured against a same-context review, The settings differ in one thing
The runner SHALL run the `openintend` arm as `baseline`, `self-review` and `verifier` from the same task, starting code, ceilings, model and stop rule, and the `self-review` and `verifier` prompts SHALL carry the same review instruction, word for word.

#### Scenario: The three settings from one task
- GIVEN one task and the fake agent
- WHEN the `openintend` arm is prepared in each of the three settings
- THEN the workspaces, ceilings and stop rule are identical, and the prompts differ only in the review instruction and in who is told to carry it out
- CHECK: `npx vitest run tests/evals/workspace.test.ts -t "verifier settings"`

#### Scenario: The review instruction is one text
- GIVEN the prompts of `self-review` and `verifier`
- WHEN the review instruction is taken from each
- THEN the two are byte-identical
- CHECK: `npx vitest run tests/evals/task-set.test.ts -t "review instruction"`

### Criterion: A run stops and is scored as in the baseline
Serves: The verifier never decides
In every setting a run SHALL be allowed to stop only by the `openintend` arm's stop rule, and SHALL be scored by the held-out tests alone.

#### Scenario: A verifier that says pass while a check fails
- GIVEN a `verifier` run whose second agent returns "nothing missing" while `openintend loop` exits `1`
- WHEN the agent tries to stop
- THEN the stop rule refuses, as in `baseline`
- CHECK: `npx vitest run tests/evals/stop.test.ts -t "verifier settings"`

#### Scenario: Scoring ignores the verifier's list
- GIVEN two finished runs with the same code, one with a verifier list and one without
- WHEN both are scored
- THEN their scores are equal
- CHECK: `npx vitest run tests/evals/score.test.ts -t "verifier settings"`

### Criterion: The second agent's use and tokens are recorded
Serves: The verifier's cost and use are counted
Every run SHALL record from the transcript how often a second agent was started, its tokens and cost SHALL be the totals the harness reports for the whole run, and a run SHALL be marked as not a result of its setting when a `verifier` run started none or a `baseline` or `self-review` run started one.

#### Scenario: Subagent calls in a transcript
- GIVEN transcripts with no, one and three second-agent calls, in each of the three settings
- WHEN the adapter reads each
- THEN the run records the count, the totals are those of the run's result message, and a `verifier` run with none and a `baseline` or `self-review` run with one or more are marked as not a result of their setting
- CHECK: `npx vitest run tests/evals/claude-code.test.ts -t "verifier settings"`

### Criterion: The report gives two comparisons with intervals
Serves: The two comparisons are reported apart, A null result is published
The report SHALL show the measures per task kind for the three settings, SHALL give `self-review` against `baseline` and `verifier` against `self-review` as two comparisons each with its interval, and SHALL render a null or negative difference in the same form as a positive one, with the note on task size.

#### Scenario: The comparisons from fake results
- GIVEN results of the three settings with a positive, a null and a negative difference
- WHEN the comparison is rendered
- THEN both comparisons appear apart, each with its interval, all three kinds of difference in the same form, and runs marked as not a `verifier` result are counted and left out
- CHECK: `npx vitest run tests/evals/report.test.ts -t "verifier settings"`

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

### Assumption: The subagent tool is available under the adapter's flags
Claude Code's documentation says the Agent tool needs no permission and that `--allowedTools` only pre-approves tools, so the adapter's present flags do not remove it; `--disallowedTools Agent` does. This is from the documentation, not from a run. The documentation does not say that a second agent's tokens are reported apart from the run's totals, so only the totals and the number of calls are recorded.
