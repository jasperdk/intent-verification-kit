# Spec delta: approved-archive

## ADDED Criteria

### Criterion: An archive the archive command refuses is a finding
Serves: What the archive command refuses, the guard fails, Approved work passes as before, Doubt is a finding
For every change a pull request archives or queues, the guard SHALL decide on the bench, with the code `archive` uses, whether `archive` would refuse it, and SHALL fail, with or without the label, naming the change and each refusal. A queued change SHALL be judged as `archive --queue` judges it, so a missing acceptance the archive job waits for SHALL be no finding. Refusals that depend on running the checks, the state of the agent's working tree or the time SHALL be left out.

#### Scenario: A refusal that is no gate
- GIVEN approved changes whose archive `archive` refuses on the base branch for what they correct, for their decision records or for their items, each once archived in a pull request and once queued
- WHEN the guard judges each pull request, without and with the label
- THEN each fails both times and names the change and the refusal
- CHECK: `npx vitest run tests/guard/archive-refusals.test.ts -t "a refusal of archive that is no gate is a finding"`

#### Scenario: What only the agent's machine knows
- GIVEN approved changes archived and queued as `archive` makes them, whose checks ran on the agent's machine
- WHEN the guard judges the pull requests
- THEN it reports nothing: it runs no check and reads neither the working tree nor the clock of the agent's machine
- BASELINE: these archives passed before and must go on passing
- CHECK: `npx vitest run tests/guard/archive-refusals.test.ts -t "refusals of the agent's machine are left alone"`

#### Scenario: A queued change that waits for the acceptance
- GIVEN an approved high-risk change queued as `archive --queue` queues it while the owner's acceptance is still asked
- WHEN the guard judges the pull request
- THEN it reports nothing: the archive job waits for the acceptance
- BASELINE: such a queued change passed before and must go on passing
- CHECK: `npx vitest run tests/guard/archive-refusals.test.ts -t "a queued change that waits for the acceptance passes"`

#### Scenario: The guard page
- GIVEN the documentation of the guard
- WHEN it is read
- THEN rule K says that an archive `archive` would refuse is a finding and which refusals are left out, and rule N says that the facts are compared both ways and when they cannot be worked out
- CHECK: `npx vitest run tests/guard/docs.test.ts -t "guard-line-facts"`
