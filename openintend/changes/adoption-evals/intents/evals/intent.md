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
agent; the fake agent is a script used to test the runner.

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
at one step.

### Outcome: Anyone can run it again
Someone with their own model access can rerun every eval from the repository and get
results in the same form, with the model, harness, task set and ceilings recorded.

## Constraints

### Constraint: No model in the checks
No test and no check of this capability starts a model or needs a network.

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

## Out of Scope
Other spec-driven tools, more than one harness, a model as judge, the earlier
workflow, the loop contract, and running model evals in CI.
