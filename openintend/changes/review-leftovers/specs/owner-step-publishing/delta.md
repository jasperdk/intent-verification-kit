# Spec delta: owner-step-publishing

## ADDED Criteria

### Criterion: An owner step stops on an unknown publish key
Serves: The setting is checked
With a key under `publish:` other than `via` and `command`, an owner step SHALL exit `2`
with the message `validate` gives for it, before it asks anything, and SHALL record and
publish nothing. `--no-pr` SHALL record the decision all the same.

#### Scenario: A misspelled key stops the step
- GIVEN projects with an `origin` and a logged-in `gh`, one with `vai: none` under `publish:`, one with `comand: ./publish` beside `via: none`, and one with a key that resembles neither name
- WHEN the owner approves
- THEN each exits `2` naming the key, the first two with the name that was probably meant, nothing was asked or recorded, and no branch or pull request was made
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "an unknown publish key stops the step before it asks"`

#### Scenario: A decision can still be recorded
- GIVEN the same projects
- WHEN the owner approves with `--no-pr`
- THEN the approval is recorded and the commands are printed
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "with an unknown publish key the no-pr option still records"`
- BASELINE: `--no-pr` does not read the setting today; the check guards that it stays so

## MODIFIED Criteria

### Criterion: validate checks the publish map
Serves: The setting is checked
A project-wide `validate` SHALL report as an error with its line a `publish.via` that is
not `github`, `none` or `command`, `via: command` without a `publish.command`, a
`publish.command` that is not a non-empty string, a `publish:` that is not a map, and a
key under `publish:` that is neither `via` nor `command`.

#### Scenario: Values that are refused
- GIVEN configs with `via: gitlab`, `via:` left empty, `via: command` alone, `command: ""`, `command: 5`, a `command` list, and `publish: github`
- WHEN `validate` runs
- THEN each gives exactly one error, on the line of the key it is about
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "validate reports an unusable publish setting with its line"`

#### Scenario: A key that is not known
- GIVEN configs with `vai: none`, `comand: x` and `remote: x` under `publish:`, and one with an unknown key under `verify:`
- WHEN `validate` runs
- THEN each of the first three is one error on the key's line, the first two suggesting `via` and `command`, and `validate` exits `1`; the key under `verify:` is still a warning and `validate` exits `0`
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "validate reports an unknown publish key as an error"`

#### Scenario: Values that pass
- GIVEN configs with each of the three routes, a `command` kept beside `via: none`, and an empty `publish:`
- WHEN `validate` runs
- THEN none gives an issue
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "validate accepts the three routes"`
- BASELINE: these values have passed since `publish-providers`

#### Scenario: The published schema agrees
- GIVEN the configs above that concern `publish:`
- WHEN each is checked against the JSON Schema of `config.yaml`
- THEN the schema accepts those `validate` accepts and refuses those it refuses
- CHECK: `npx vitest run tests/publish-providers.test.ts -t "the config schema agrees with validate about publish"`
- BASELINE: the schema already refuses an unknown key under `publish:`; the check now holds `validate` to it
