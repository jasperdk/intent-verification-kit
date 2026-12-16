# Spec delta: guided-intent

## ADDED Criteria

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

## MODIFIED Criteria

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

### Criterion: The README describes it
Serves: The README says how
The page of `ivk new` (`docs/commands/new.md`), linked from `README.md`, SHALL describe choosing capabilities, the guided dialogue, its probes and their depth by risk, `/done`, `--no-guide`, empty answers, Ctrl+C and `instructions elicit`.

#### Scenario: README
- GIVEN `docs/commands/new.md`
- WHEN it is read
- THEN it names choosing capabilities, probes, depth by risk, `/done`, `--no-guide`, Ctrl+C, empty answers and `instructions elicit`
- CHECK: `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: the new page describes capabilities and probes"`
