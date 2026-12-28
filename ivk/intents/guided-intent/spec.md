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
Serves: The person chooses the capabilities first, A person at a terminal is asked
`new` in the dialogue without `--capability` SHALL list the canonical capabilities by context, each with its line from `ivk/README.md`, and ask which ones the change touches or whether it is a new one, proposing the change ID as a new name when no capability has it. An invalid name SHALL be explained and asked again. Choosing none SHALL mean no capability.

#### Scenario: The capabilities are listed
- GIVEN a project with capabilities in two contexts and in the flat layout
- WHEN `new` runs in the dialogue without `--capability`
- THEN each capability is listed under its context with its line from `ivk/README.md`
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: capabilities are listed with their README line"`

#### Scenario: Existing and new
- GIVEN `new reports` run in the dialogue without `--capability`
- WHEN the person chooses one existing capability and accepts the proposed new name
- THEN the existing one gets its delta template and `intents/reports/intent.md` is written from the answers
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: existing and new capabilities are chosen"`

#### Scenario: An invalid name
- GIVEN `new` run in the dialogue without `--capability`
- WHEN the person answers "bad name!" and then "reports"
- THEN the first answer is explained and the change is written for "reports"
- CHECK: `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"`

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
The dialogue SHALL run only when standard input and standard output are both a terminal and `--no-guide` is absent. Otherwise `new` SHALL write the same files as before, and the same output except for a change that names no capability. A capability that takes a delta SHALL get the delta template and no questions.

#### Scenario: When to guide
- GIVEN each combination of the two streams being a terminal and `--no-guide`
- WHEN it is decided whether to guide
- THEN only both terminals without `--no-guide` guide
- CHECK: `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"`

#### Scenario: A script runs new
- GIVEN `ivk new` run with input that is not a terminal and a capability
- WHEN it finishes
- THEN its files and output equal those of `new` before this change, and nothing is asked
- CHECK: `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"`
- BASELINE: with a capability, new without a terminal already writes the same files and output; this change only adds output for a change that names no capability

#### Scenario: --no-guide
- GIVEN `ivk new --no-guide`
- WHEN it finishes
- THEN it writes today's template
- CHECK: `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"`
- BASELINE: --no-guide already writes the template and asks nothing; the scenario only names the command ivk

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
The page of `ivk new` (`docs/commands/new.md`), linked from `README.md`, SHALL describe choosing capabilities, the guided dialogue, its probes and their depth by risk, `/done`, `--no-guide`, empty answers, Ctrl+C and `instructions elicit`.

#### Scenario: README
- GIVEN `docs/commands/new.md`
- WHEN it is read
- THEN it names choosing capabilities, probes, depth by risk, `/done`, `--no-guide`, Ctrl+C, empty answers and `instructions elicit`
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: the new page describes capabilities and probes"`

### Criterion: The agent proposes capabilities with reasons
Serves: An agent proposes the capabilities and says why, Nothing is decided for the person
`ivk instructions elicit` SHALL tell the agent, before the first question, to read the capabilities in `ivk/README.md`, to propose those the request touches with the words of the request that make each relevant, or a name for a new one, and to run `ivk new` only with the capabilities the person confirms.

#### Scenario: What the guide says about capabilities
- GIVEN `ivk instructions elicit`
- WHEN it is printed
- THEN it names `ivk/README.md`, says to give a reason from the request for each proposed capability, and to create the change only with what the person confirms
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit proposes capabilities with reasons"`

### Criterion: A change without a capability is named
Serves: A change without a capability is named as such
`ivk new` SHALL say, when the change it writes names no capability, that it names none, that `ivk validate` will report `change-empty`, and how to add one, with and without a terminal.

#### Scenario: A script starts a change without a capability
- GIVEN `ivk new demo` run with input that is not a terminal
- WHEN it finishes
- THEN its output names the missing capability, `change-empty` and how to add one, and it writes only `change.yaml`
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: no capability is named in the output"`

#### Scenario: The person names none
- GIVEN `ivk new demo` at a terminal
- WHEN the person chooses no capability
- THEN the output says the same
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: choosing none is named in the output"`

### Criterion: Answers are probed
Serves: Answers are probed, Nothing is decided for the person, No model and no new dependency
The dialogue SHALL ask a probe after an answer that holds a word from the tool's list of vague words, and after an outcome whose answers name only a result from its list of after-the-merge results, SHALL keep probing an item while the person adds something, and SHALL write each probe's answer as given after the answer it probes. No probe SHALL offer an answer.

#### Scenario: A vague word is probed
- GIVEN the dialogue and an outcome answered "the page loads fast"
- WHEN the answer is given
- THEN the person is asked what would be measured or seen, and the reply is written after "the page loads fast"
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: a vague word is probed"`

#### Scenario: An outcome seen only after the merge is challenged
- GIVEN the dialogue and an outcome answered "fewer support tickets"
- WHEN the answer is given
- THEN the person is asked what a check or a person could see in the closing pull request
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: an after-merge outcome is challenged"`

#### Scenario: Probing goes on while the person adds something
- GIVEN a probe answered with another vague word
- WHEN the answer is given
- THEN that answer is probed in turn, and an empty answer moves to the next question
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: probing continues until nothing is added"`

#### Scenario: No probe offers an answer
- GIVEN every probe text of the dialogue
- WHEN they are read
- THEN none holds a proposed answer or a default
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: no probe offers an answer"`

### Criterion: The agent probes further
Serves: The agent also probes what a list cannot, Answers are probed
`ivk instructions elicit` SHALL carry the dialogue's probes and tell the agent to raise two answers that cannot both hold and ask which stands, to put an assumption back to the person as a question, to ask the counter-case and what the person would refuse, and to stop when the person has nothing more.

#### Scenario: What the guide says about probing
- GIVEN `ivk instructions elicit`
- WHEN it is printed
- THEN it holds every probe of the dialogue and names contradictions, assumptions, the counter-case, what the person would refuse, and stopping when the person has nothing more
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit probes contradictions and assumptions"`

### Criterion: The dialogue can be cut short
Serves: The person can cut it short
An empty answer to a probe SHALL end the probing of that item, an answer of only `/done` SHALL end the dialogue and write the file from the answers given so far, and any other answer, a plain "done" included, SHALL be an answer.

#### Scenario: /done
- GIVEN the dialogue after the Intent has been answered
- WHEN the person answers `/done`
- THEN `intent.md` holds the Intent answer and every other element as in the template, and nothing more is asked
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: /done writes what was answered"`

#### Scenario: A plain done is an answer
- GIVEN the dialogue at the question for Out of Scope
- WHEN the person answers "done"
- THEN "done" is written under Out of Scope and the dialogue goes on
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: a plain done is an answer"`
- BASELINE: the dialogue already writes any answer as given, "done" included; this change adds /done beside it and must keep this

### Criterion: Depth follows the risk
Serves: Depth follows the risk
The dialogue SHALL ask the counter-case and the refusal question at `standard` once per outcome and once per change, at `high` for every outcome and constraint, and at `low` neither.

#### Scenario: Three risks
- GIVEN the same answers at `low`, `standard` and `high`
- WHEN the dialogue runs at each
- THEN the counter-case and refusal questions are asked as the criterion says, and the vague-word probe at all three
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: depth by risk"`

### Criterion: The length is shown before writing
Serves: Probing keeps the intent short
The dialogue SHALL, when the answers pass 800 words, say so before it writes and name the longest elements, and SHALL write the answers unchanged. `ivk instructions elicit` SHALL tell the agent, past the limit, to say so, to point to answers that repeat each other, to let the person replace an answer with a shorter one of their own, and to write no wording the person did not give.

#### Scenario: Too long
- GIVEN answers of more than 800 words
- WHEN the dialogue ends
- THEN it names the limit and the longest elements, and the file holds the answers as given
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: the word limit is named"`

#### Scenario: The agent shortens only with the person's words
- GIVEN `ivk instructions elicit`
- WHEN it is printed
- THEN it says that past 800 words the agent says so, may point to answers that repeat each other, lets the person replace an answer with a shorter one of their own, and writes no wording the person did not give
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit shortens only with the person's words"`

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
