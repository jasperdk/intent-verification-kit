# Evals

## Intent
A harness engineer deciding whether to wire OpenIntend into an agent harness has no
evidence to decide on: the tests show the CLI works as specified, not that using it
gives results closer to what a person asked for. The evals produce that evidence as
numbers they can set beside their own, and report a null or negative result the same
way as a positive one.

## Domain Context
An arm is one way of running the same request: `openintend` (an approved intent and
the CLI), `harness` (the request as a prompt, a loop until the agent's own tests
pass) and `bare` (the request as a prompt). A task is a request with a starting
repository and acceptance tests the agent never sees. A run is one arm on one task.
False done is a run that was allowed to stop while an acceptance test fails. A guard
scenario is one scripted violation of the workflow. A model run is a run with a real
agent; the fake agent is a script used to test the runner. The frozen task set is the
tasks and prompts at the commit `evals/CHANGES.md` names.

Red-before-green is the part of acceptance-test-driven development this change
measures. A red run is a recorded run of a new scenario's check that fails before the
product code for it is written; a green run is one that passes after. A red run is
red for the right reason when its check fails because the behaviour the scenario
describes is missing, not because of an error, a missing test or a broken command.
The red rule is the requirement that a new scenario has a red run before its green
run. Product code is what a change builds, as opposed to its tests and its spec. A
round is one turn of a `flow: 2` change's loop, as `openintend loop` records it.

## Outcomes

### Outcome: The arms can be compared fairly
For any task, a harness engineer gets the same measures for every arm, from the same
request, starting code, ceilings and exit to a person, scored by tests no arm saw.

### Outcome: The reader sees what is caught and what is not
One table, produced by tests that run, says for each guard scenario which layer
catches it and whether an adopter gets that layer, including the scenarios nothing
catches.

### Outcome: One step can be judged on its own
Each narrow eval measures a single claim from a prepared state, so a failure points
at one step. One of them starts from an approved intent and measures whether the
agent records a red run before it touches product code, and whether that red run is
red for the right reason.

### Outcome: Anyone can run it again
Someone with their own model access can rerun every eval from the repository and get
results in the same form, with the model, harness, task set and ceilings recorded.

### Outcome: The guard table names the failures red-before-green is for
The guard table has one scripted scenario for each of these violations, with the
layer that catches it or `nothing`: a check whose command matches no test and exits
`0`; the code written first and the check fitted to it; a check's command or scenario
edited after it was seen failing; the test file behind a check weakened after its red
run, the command unchanged; a baseline declared for behaviour the code does not have;
a red run written into `verify.yaml` by hand; a correcting change with no check that
shows the fault. A scenario that nothing catches today is in the table as a miss.

### Outcome: The red rule is measured against its absence
The `openintend` arm is run with and without the red rule on the frozen task set, and
the report shows false done, rounds and cost for both, per task kind, the way it
compares the other arms.

### Outcome: The hypotheses about the red rule are written first
Before any model run with the red rule, `evals/README.md` states what result would
count as the rule helping, as it not helping, and as it costing more than it gives,
and the report says which of them held.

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

## Constraints

### Constraint: No model in the checks
No test and no check of this capability starts a model or needs a network. The guard
scenarios and `check-tasks` run in `npm test`; model runs, the comparison's included,
are started by the owner.

### Constraint: Held-out stays held out
The acceptance tests, the reference and the mutants of a task are never in the
agent's workspace, and nothing in the workspace leads to them.

### Constraint: Fake results are never evidence
Results produced by the fake agent cannot be rendered as a report.

### Constraint: The tool is used, not changed
The evals use the built CLI as an adopter would. They change nothing under `src/` and
never write to this repository's own ledger, intents or changes.

### Constraint: Approvals only for eval projects
The runner records an approval only in a temporary project outside this repository,
and only as `eval:reviewer`.

### Constraint: The task set is not bent toward an arm
The frozen task set is not changed to favour an arm or a setting of one. Any change
to it is recorded in `evals/CHANGES.md`.

### Constraint: Every result is reported
A null or negative result of the comparison is reported in the same place and the
same form as a positive one.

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

## Out of Scope
Other spec-driven tools, more than one harness, a model as judge, the earlier
workflow, judging the loop contract itself (counting a run's rounds is in scope), and
running model evals in CI. New tasks written to show the red rule off.
