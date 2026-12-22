# Spec delta: guided-intent

## ADDED Criteria

### Criterion: The dialogue writes both lists from the answers
Serves: A high-risk dialogue asks what is protected
At `high`, `new` at a terminal SHALL ask after the constraints for what the change protects and then what it does not, one item at a time, and SHALL write each answer as given as a list line; an empty first answer SHALL write neither element.

#### Scenario: Answered and declined
- GIVEN a terminal dialogue at `high`
- WHEN the person names two protected files and one limit, and in a second run gives an empty first answer
- THEN the first intent holds both lists with those lines, and the second neither heading
- CHECK: `npx vitest run tests/commands/new.test.ts -t "security-promise-lists: the dialogue asks for both lists"`

### Criterion: The elicit guide asks the same
Serves: The elicit guide asks for both lists
`instructions elicit` SHALL hold the dialogue's questions for both lists at `high`, for a complete intent and for a delta, tell the agent to write them only from the person's words, and to ask where to place what the outcomes protect that neither list names.

#### Scenario: The guide's text
- GIVEN the elicit guide
- WHEN it is printed, also as `--json`
- THEN it holds the dialogue's own questions for both lists, says they apply to a delta too, and holds the placement question
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "security-promise-lists: the elicit guide asks for both lists"`
