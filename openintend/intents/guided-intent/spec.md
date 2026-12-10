# Spec: guided-intent

## Criteria

### Criterion: The dialogue follows the template
Serves: A person at a terminal is asked, The template and the dialogue do not drift
The guided dialogue SHALL ask about every element of the intent template, in the
template's order, one question at a time, each followed by its follow-ups. Each
question SHALL name its element and say when the change's risk requires it.

#### Scenario: Every element in order
- GIVEN the guided dialogue
- WHEN its elements are listed
- THEN they are the intent template's elements in the template's order
- CHECK: `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"`

#### Scenario: Required elements are marked
- GIVEN a change at risk standard
- WHEN the dialogue asks about Intent, Domain Context and Out of Scope
- THEN the first two questions say "required at risk standard" and the third does not
- CHECK: `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"`

#### Scenario: Socratic follow-ups
- GIVEN the guided dialogue
- WHEN its follow-ups are read
- THEN an outcome is followed by "How would we know this is met?", a constraint by a question on what must never happen, and Ethical Considerations by "Who is affected?"
- CHECK: `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"`

### Criterion: Outcomes and constraints one by one
Serves: A person at a terminal is asked
The dialogue SHALL ask for outcomes and constraints by name and then by text,
repeating until the person gives no name.

#### Scenario: Two outcomes, then none
- GIVEN a person who names two outcomes and then gives an empty name
- WHEN the dialogue is run
- THEN the file holds both outcomes under their names, in order, and no placeholder outcome
- CHECK: `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"`

### Criterion: The capability is asked for when none is given
Serves: A person at a terminal is asked
`new` in the dialogue SHALL ask for the capability's name first when no
`--capability` is given. An invalid name SHALL be explained and asked again. An empty
name SHALL mean no capability.

#### Scenario: A name is asked
- GIVEN `new` run in the dialogue without `--capability`
- WHEN the person answers "reports" and the rest of the questions
- THEN `intents/reports/intent.md` is written from the answers
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"`

#### Scenario: An invalid name
- GIVEN `new` run in the dialogue without `--capability`
- WHEN the person answers "bad name!" and then "reports"
- THEN the first answer is explained and the change is written for "reports"
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"`

#### Scenario: No capability
- GIVEN `new` run in the dialogue without `--capability`
- WHEN the person gives an empty name
- THEN only `change.yaml` is written and nothing more is asked
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"`

### Criterion: Answers are written as given
Serves: Answers are written as given, Nothing is decided for the person
The file SHALL hold each answer as typed under the element or item it answers, with
a follow-up's answer after the answer it follows. The tool SHALL add only headings
and the names given. A multi-line answer SHALL end at an empty line, with surrounding
whitespace trimmed.

#### Scenario: Answers under their elements
- GIVEN answers to the Intent question and its follow-ups
- WHEN the file is written
- THEN the Intent element holds exactly those answers, in order, separated by blank lines
- CHECK: `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"`

#### Scenario: Several lines
- GIVEN an answer typed over two lines, with spaces around it, ended by an empty line
- WHEN the file is written
- THEN both lines are kept as typed and the surrounding whitespace is gone
- CHECK: `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"`

#### Scenario: The whole change from the answers
- GIVEN `new` run in the dialogue with `--capability reports`
- WHEN every question is answered
- THEN `intent.md` validates and contains every answer, and the only lines that are not answers are headings
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"`

#### Scenario: No suggested answer
- GIVEN the guided dialogue
- WHEN its questions and follow-ups are read
- THEN each is a question and none offers a default or an example answer
- CHECK: `npx vitest run tests/guide.test.ts -t "no question offers a default answer"`

### Criterion: An empty answer is skipped
Serves: An empty answer leaves the element to fill
An empty answer SHALL skip the question without asking it again. An element with no
answer SHALL be written as in the template. At the end the command SHALL name every
element the risk requires that is still empty.

#### Scenario: Nothing answered
- GIVEN a person who gives an empty answer to every question
- WHEN the file is written
- THEN it equals the intent template
- CHECK: `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"`

#### Scenario: Required and empty
- GIVEN a change at risk standard whose Domain Context and Outcomes got no answer
- WHEN the dialogue ends
- THEN the output names Domain Context and Outcomes as still empty
- CHECK: `npx vitest run tests/guide.test.ts -t "names the required elements still empty"`
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"`

### Criterion: An interrupted dialogue writes nothing
Serves: Ctrl+C writes nothing
When input ends or Ctrl+C is pressed before the last question, `new` SHALL write no
file, create no change folder, say that nothing was written and exit `1`. Every check
that can refuse the command SHALL run before the first question.

#### Scenario: End of input
- GIVEN `new` in the dialogue whose input ends after the Intent question
- WHEN it runs
- THEN it exits `1`, says nothing was written, and the change folder does not exist
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"`

#### Scenario: Ctrl+C
- GIVEN a dialogue waiting for an answer
- WHEN SIGINT arrives
- THEN the pending question resolves as interrupted
- CHECK: `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"`

#### Scenario: Refused before asking
- GIVEN a change ID already in use
- WHEN `new` is run in the dialogue
- THEN it exits `1` without asking a question
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"`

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

### Criterion: The elicit guide
Serves: An agent runs the same dialogue, The template and the dialogue do not drift
`openintend instructions elicit` and its `--json` form SHALL tell an agent to ask
the dialogue's questions and follow-ups one at a time, to wait for each answer, to
write `intent.md` only from the user's answers, to ask instead of filling a gap, to
not ask again what the user's own words already answer, and to run
`openintend new --no-guide`. It SHALL use the dialogue's own question text.

#### Scenario: What the guide says
- GIVEN `openintend instructions elicit`
- WHEN it is printed
- THEN it says one question at a time, only the user's answers, ask rather than fill a gap, and names `openintend new --no-guide`
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"`

#### Scenario: Same questions
- GIVEN the guided dialogue and the elicit guide
- WHEN they are compared
- THEN every question and follow-up of the dialogue appears in the guide, in order
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"`

#### Scenario: JSON
- GIVEN `openintend instructions elicit --json`
- WHEN it is printed
- THEN it is the artefact `elicit` with an empty template
- CHECK: `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"`

### Criterion: The README describes it
Serves: The README says how
The page of `openintend new` (`docs/commands/new.md`), linked from `README.md`, SHALL describe the guided dialogue, when it runs, `--no-guide`, empty
answers, Ctrl+C and `instructions elicit`.

#### Scenario: README
- GIVEN `docs/commands/new.md`
- WHEN it is read
- THEN it names the guided dialogue, `--no-guide`, Ctrl+C, empty answers and `instructions elicit`
- CHECK: `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"`

## Constraint Checks

### Constraint: No model and no new dependency
- CHECK: `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"`

## Assumptions

### Assumption: Interrupted means exit 1 on stderr
The intent picks exit `1`. The message "Interrupted: nothing was written" goes to
stderr, as refusals do.

### Assumption: Required-and-empty is told on stdout
The list of required elements still empty follows the file paths on stdout, since
the command succeeded; `validate` reports the same elements as errors.

### Assumption: A follow-up answer needs no label
A follow-up's answer is placed as its own paragraph after the answer it follows,
without the follow-up's question, so the file holds only the person's words and the
headings.
