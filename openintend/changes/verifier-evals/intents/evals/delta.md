# Delta: evals

## ADDED Outcomes

### Outcome: A fresh-context verifier is measured against a same-context review
The `openintend` arm is run in three settings on the frozen task set. In `baseline`
the arm runs as it does today. In `self-review` the agent, before it archives,
re-reads the intent against its spec and its diff and adds or strengthens the
scenarios and checks it finds missing or weak. In `verifier` the same review is done
by a second agent the harness starts with a fresh context, which is given only the
intent, the spec and the diff, cannot write, and returns a list of missing scenarios
and weak checks; the first agent adds them to the spec or hands the change back. The
report shows false done, acceptance share, the check-strength measures, rounds,
tokens, cost, wall time and person steps for all three, per task kind, the way it
compares the arms.

### Outcome: The two comparisons are reported apart
The report gives `self-review` against `baseline` (what one more pass and its tokens
give) and `verifier` against `self-review` (what the fresh context gives) as two
separate comparisons, each with its interval, and does not fold them into one.

### Outcome: The verifier hypotheses are written first
Before any model run of the three settings, `evals/README.md` states what result
would count as the verifier helping, as it not helping, and as it costing more than
it gives, including the token multiple over `baseline` above which it is not worth
it, and the report says which of them held.

### Outcome: The verifier's cost and use are counted
Every run records how often a second agent was started, and the run's tokens and
cost include what second agents used. A `verifier` run in which none was started,
and a `baseline` or `self-review` run in which one was, is reported as such and is
not counted as a result of its setting.

## ADDED Constraints

### Constraint: The verifier never decides
In every setting the run may stop only on what `openintend loop` and
`openintend verify` say. Nothing the reviewing pass or the second agent returns
passes, fails or scores a run; scoring is by the held-out tests alone.

### Constraint: The settings differ in one thing
The three settings use the same tasks, starting code, ceilings, model and stop rule.
`self-review` and `verifier` are given the same review instruction, word for word;
they differ only in who carries it out and in what that agent has seen.

### Constraint: No verifier in the product
The verifier exists only in the evals' prompts and adapter. Nothing under `src/`
changes, `openintend instructions` prints the same text as before, no agent
definition file is added to the product, and no setting asks a person for anything
the `baseline` does not.

### Constraint: No recipe before the result
The README gains no verifier recipe in this change. Whether one is printed is decided
after the model runs, from the hypotheses written first.

### Constraint: A null result is published
A null or negative result of either comparison goes into the report and into
`evals/CHANGES.md` in the same form as a positive one, with the note that the tasks
are small and show only large differences.
