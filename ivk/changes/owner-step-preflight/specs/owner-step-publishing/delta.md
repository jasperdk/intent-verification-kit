# Spec delta: owner-step-publishing

## MODIFIED Criteria

### Criterion: A project without the setting is unchanged
Serves: A project without the setting behaves as before
Without a `publish` key every owner step, `--no-pr`, `validate` and `guard` SHALL print
and return what they do on the `github` route as the capability `decision-prompts` describes it.

#### Scenario: The github route and its fallbacks
- GIVEN projects without `publish:`
- WHEN the owner approves with `origin` and `gh`, without `origin`, and with `--no-pr`
- THEN the pull request is opened, or the commands are printed with the same reasons as before
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"`
- CHECK: `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote or with --no-pr the commands are printed"`
- BASELINE: these tests describe the route as it was before the setting existed

#### Scenario: Without gh
- GIVEN a project without `publish:`, with `origin` and without `gh`
- WHEN the owner approves
- THEN the step stops before it asks, as `decision-prompts` says
- CHECK: `npx vitest run tests/commands/publish-preflight.test.ts -t "preflight: without gh or its login the step stops before it asks"`

#### Scenario: validate and the guard
- GIVEN two projects without `publish:`, also one whose `config.yaml` cannot be read
- WHEN `validate` and `guard` run
- THEN neither says anything about publishing
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "without a publish key validate and guard say nothing about publishing"`
- BASELINE: nothing reads the key before this change; the check guards that its absence stays silent
