# Spec delta: guided-intent

## MODIFIED Criteria

### Criterion: Without a terminal nothing changes
Serves: Without a terminal nothing changes, The dialogue can be skipped
The dialogue SHALL run only when standard input and standard output are both a
terminal and `--no-guide` is absent. Otherwise `new` SHALL write the same files and
output as before. A capability that takes a delta SHALL get the delta template and
no questions.

#### Scenario: When to guide
- GIVEN each combination of the two streams being a terminal and `--no-guide`
- WHEN it is decided whether to guide
- THEN only both terminals without `--no-guide` guide
- CHECK: `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"`

#### Scenario: A script runs new
- GIVEN `openintend new` run with input that is not a terminal
- WHEN it finishes
- THEN its files and output equal those of `new` before this change, and nothing is asked
- CHECK: `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"`

#### Scenario: --no-guide
- GIVEN `openintend new --no-guide`
- WHEN it finishes
- THEN it writes today's template
- CHECK: `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"`

#### Scenario: A delta
- GIVEN a capability whose canonical intent is in the intent-driven format
- WHEN `new` is run in the dialogue for it
- THEN it writes the delta template and asks nothing
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"`
