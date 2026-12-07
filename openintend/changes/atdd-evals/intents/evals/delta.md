# Delta: evals

## REPLACED Domain Context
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

## ADDED Outcomes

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

## MODIFIED Outcomes

### Outcome: One step can be judged on its own
Each narrow eval measures a single claim from a prepared state, so a failure points
at one step. One of them starts from an approved intent and measures whether the
agent records a red run before it touches product code, and whether that red run is
red for the right reason.

## ADDED Constraints

### Constraint: The task set is not bent toward an arm
The frozen task set is not changed to favour an arm or a setting of one. Any change
to it is recorded in `evals/CHANGES.md`.

### Constraint: Every result is reported
A null or negative result of the comparison is reported in the same place and the
same form as a positive one.

## MODIFIED Constraints

### Constraint: No model in the checks
No test and no check of this capability starts a model or needs a network. The guard
scenarios and `check-tasks` run in `npm test`; model runs, the comparison's included,
are started by the owner.

## REPLACED Out of Scope
Other spec-driven tools, more than one harness, a model as judge, the earlier
workflow, judging the loop contract itself (counting a run's rounds is in scope), and
running model evals in CI. New tasks written to show the red rule off.
