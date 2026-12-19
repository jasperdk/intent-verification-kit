# Spec delta: loops

## MODIFIED Criteria

### Criterion: The budget is read from the change and written by new
Serves: The owner sets how many rounds a loop gets, A loop gets three rounds unless someone sets another number, Budgets already set stay as they are
`change.yaml` SHALL take an optional `loop.max_rounds`, a positive integer; any other
value SHALL be a broken project file naming the key. `ivk new` SHALL write it
from `loop.max_rounds` in `config.yaml`, default `3`, or from `--max-rounds <n>`, and
SHALL exit `2` and create nothing for a value that is not a positive integer. A
`loop.max_rounds` already in a `change.yaml` SHALL be read as written, whatever the
default.

#### Scenario: Reading the key
- GIVEN a `change.yaml` with `loop.max_rounds` 7, one without the key, and ones holding `0`, `-1`, `2.5`, a word or `loop: 5`
- WHEN the change is loaded
- THEN the first has 7 rounds, the second has no budget, and the rest fail naming `loop.max_rounds` and the file
- CHECK: `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml|a loop max_rounds that is not a positive integer is a usage error"`

#### Scenario: A new change gets a budget
- GIVEN a project with and without `loop.max_rounds` in `config.yaml`
- WHEN `new` runs with and without `--max-rounds`
- THEN `change.yaml` holds the default `3`, the configured value or the option's value, and a value that is not a positive integer exits `2` and creates nothing
- CHECK: `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default|new --max-rounds sets the budget|a budget that is not a positive integer creates nothing"`

#### Scenario: A budget written before the new default
- GIVEN an approved change whose `change.yaml` holds `loop.max_rounds: 20`, in a project whose `config.yaml` has no `loop` key
- WHEN the change is loaded, its `intent` gate is asked and the loop is asked
- THEN it has 20 rounds, the gate is open, the loop continues with `of 20`, and `change.yaml` is unchanged
- CHECK: `npx vitest run tests/commands/loop.test.ts -t "a budget written before the new default is kept"`
- BASELINE: a change has always read its own `loop.max_rounds` as written; the check keeps it so once the default is 3

## ADDED Criteria

### Criterion: init writes the round budget
Serves: A loop gets three rounds unless someone sets another number
A `config.yaml` that `ivk init` creates SHALL hold `loop.max_rounds: 3`, after a
comment that says it is the round budget `ivk new` gives a change and names
`ivk new --max-rounds` and the change's `change.yaml` as the other places to set it.
`init` SHALL NOT change a `config.yaml` that exists.

#### Scenario: A new project
- GIVEN an empty folder
- WHEN `init` runs, then `new`
- THEN `config.yaml` holds `loop:` with `max_rounds: 3` after a comment naming `ivk new --max-rounds` and `change.yaml`, `validate` exits `0`, and the new change holds `max_rounds: 3`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "init writes the round budget"`

#### Scenario: An existing config
- GIVEN a project whose `config.yaml` has no `loop` key, and one that sets `loop.max_rounds: 8`
- WHEN `init` runs
- THEN each `config.yaml` is unchanged, and `new` gives the first `3` and the second `8`
- CHECK: `npx vitest run tests/commands/init.test.ts -t "init adds no round budget to an existing config"`

### Criterion: The budget is shown with where it is set
Serves: The budget is shown with where it is set
For a change with a budget, the approve prompt SHALL state the change's own number and
name `loop.max_rounds` in its `change.yaml`; for a change without one it SHALL have no
such line. The help of `new --max-rounds` SHALL give `3` as the default. `docs/loops.md`
SHALL give `3` as the default and name the three places to set another number: the
project's `config.yaml`, `ivk new --max-rounds`, and the change's `change.yaml` before
the owner approves it. No page under `docs/`, the README or the handover example SHALL
give `20` as the default.

#### Scenario: The prompt names the change's own budget
- GIVEN changes with budgets of 3 and 12, and one without a budget
- WHEN the owner is asked to approve
- THEN the prompts say 3 and 12 rounds, each naming `loop.max_rounds` in `change.yaml`, and the third has no budget line
- CHECK: `npx vitest run tests/commands/approve.test.ts -t "the prompt names the change's own budget"`

#### Scenario: The help gives the default
- GIVEN the built binary
- WHEN `ivk new --help` runs
- THEN the `--max-rounds` line gives `3` as the default and `loop.max_rounds` in `config.yaml`
- CHECK: `npx vitest run tests/commands/new.test.ts -t "the max-rounds help gives the default 3"`

#### Scenario: The documentation gives the default and the places
- GIVEN the documentation pages, the README and the handover example
- WHEN they are read
- THEN `docs/loops.md` gives the default `3` and names `config.yaml`, `--max-rounds` and `change.yaml`, and no page gives `20` as the default
- CHECK: `npx vitest run tests/docs.test.ts -t "the round budget default is 3 and where to set it"`
