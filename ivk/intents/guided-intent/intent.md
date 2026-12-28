# Guided intent

## Intent

What the person did not think through becomes the agent's guess. `ivk new` and the elicit guide record whatever comes back: a vague answer, an outcome nobody can check before the merge, or two answers that cannot both hold go in unchallenged. Nothing helps choose the capabilities a change touches: `ivk new <id>` without `--capability` writes only `change.yaml`, and `ivk validate` then fails with `change-empty`. The owner asked: "ivk needs to guide the user in which capabilities that are relevant. And also take the user through a grilling socratic elicitation process when defining the intent."

Success is that a person starting a change chooses its capabilities from the project's, has their answers probed until they have nothing more or cut it short, and ends with an intent in their own words.

## Domain Context

- **Guided dialogue:** the questions `ivk new` asks at a terminal, one at a time, in the order of the intent template.
- **Question:** a fixed text asking for one element of the intent or one item of it.
- **Follow-up:** a fixed question asked after every non-empty answer to its question, such as "How would we know this is met?".
- **Probe:** a question asked only where an answer leaves something open, and again while the person adds something. It asks the person to look further and never suggests an answer.
- **Answer:** the text a person gives in reply.
- **Interactive terminal:** standard input and standard output both connected to a terminal.
- **Elicit guide:** the text `ivk instructions elicit` prints for an agent.

## Outcomes

### Outcome: A person at a terminal is asked
When `ivk new` runs in an interactive terminal and writes a complete `intent.md`, it asks the guided dialogue's questions one at a time, each with its follow-ups and probes, and writes the file from the answers. Each question names its element and says when the change's risk requires it. Outcomes and constraints are asked one by one, by name and then text, until the person gives no further name.

### Outcome: Answers are written as given
The file holds each answer as the person typed it, under the element or item it
answers, with a follow-up's answer after the answer it follows. The tool adds only
headings, the outcome and constraint names the person gave, and the template's
comment for an element that got no answer. It does not reword, complete, summarise
or add content. *My call:* an answer can span several lines and ends at an empty
line; surrounding whitespace is trimmed.

### Outcome: An empty answer leaves the element to fill
An empty answer skips that question; it is not asked again. An element with no
answer is written as in today's template, so `openintend validate` reports it where
the change's risk requires it. When the dialogue ends, the tool names every element
the risk requires that is still empty.

### Outcome: Ctrl+C writes nothing
Interrupting the dialogue (Ctrl+C, or end of input) before the last question writes
no file and creates no change folder, says that nothing was written, and exits with a
non-zero code. *My call:* the exit code is `1`. Every check that can refuse the
command (the change ID, the options, an ID already used) runs before the first
question, so a person never answers questions for a change that is then refused.

### Outcome: Without a terminal nothing changes
Without a terminal on standard input and output, `ivk new` asks nothing and writes the same files as before; its output differs only for a change that names no capability.

### Outcome: The dialogue can be skipped
`openintend new --no-guide` behaves as without a terminal: it asks nothing and writes
today's template. A capability that takes a `delta.md` gets the delta template as
today and no questions.

### Outcome: An agent runs the same dialogue
`openintend instructions elicit` (and its `--json` form) prints a guide for an agent
whose user starts a change through it: ask the guided dialogue's questions and
follow-ups one at a time and wait for each answer, write `intent.md` only from the
user's answers, ask instead of filling a gap, and run `openintend new --no-guide`
so that the command itself asks nothing. The questions and follow-ups are the same
text the terminal dialogue uses. *My call:* a question the user's own words in the
request already answer is not asked again; the agent says which of their words it
used.

### Outcome: The README says how
The documentation of `ivk new`, which the README links to, describes choosing capabilities, the dialogue, its probes and their depth, `/done`, `--no-guide`, an empty answer, Ctrl+C and `ivk instructions elicit`.

### Outcome: The person chooses the capabilities first
At an interactive terminal without `--capability`, `ivk new <id>` lists the canonical capabilities by context, each with its line from `ivk/README.md`, and asks which ones the change touches, or whether it is new. For a new one it proposes a name the person accepts or replaces. Each existing capability chosen gets its template as with `--capability`; a new one gets the guided dialogue. *My call:* the proposed name is the change ID, or none when a capability already has it.

### Outcome: An agent proposes the capabilities and says why
The elicit guide tells the agent, before the first question, to read the capabilities in `ivk/README.md`, propose those the request touches, each with the words of the request that make it relevant, or a name for a new one, and to create the change only with those the person confirms.

### Outcome: A change without a capability is named as such
When `ivk new` writes a change that names no capability, its output says so, that `ivk validate` will report `change-empty`, and how to add one.

### Outcome: Answers are probed
The dialogue probes a vague or unmeasurable answer for what would be measured or seen, challenges an outcome nobody can see hold before the merge, and, as the risk requires, asks for the counter-case and what the person would refuse. A probe's answer is written, as given, after the answer it probes. *My call:* the terminal finds vague words and after-the-merge results from fixed word lists in the tool.

### Outcome: The agent also probes what a list cannot
The elicit guide tells the agent to probe as the terminal does, also to raise two answers that cannot both hold and ask which stands, to put an assumption the person seems to make back to them as a question, and to stop when they have nothing more.

### Outcome: The person can cut it short
An empty answer to a probe ends that item's probing. `--no-guide` asks nothing. *My call:* at the terminal an answer of only `/done` ends the dialogue and writes the file from the answers so far, so a plain "done" stays an answer; through an agent the person says so in their own words.

### Outcome: Depth follows the risk
*My call:* at `low` only an answer that triggers a probe is probed; at `standard` each outcome is also asked its counter-case, and the change once what the person would refuse; at `high` every outcome and constraint is asked both.

### Outcome: Probing keeps the intent short
Past the 800-word limit the dialogue says so before writing and names the longest elements; the terminal does no more. *My call:* through an agent the person may replace an answer with a shorter one of their own; the agent may point to repeated answers but writes no wording the person did not give.

### Outcome: A high-risk dialogue asks what is protected
At `high`, after the constraints, the dialogue asks what the change promises to protect, then for each asset or file one by one, and then for each thing it does not protect, until the person gives no further one. Each answer is written as given, as a list line under its element. *My call:* an empty first answer writes neither element; when the person names what is protected and no limit, the dialogue says `validate` will report it and fills nothing in. A delta still gets no terminal questions, as Out of Scope says: its template asks instead.

### Outcome: The elicit guide asks for both lists
At `high`, for a complete intent and for a delta, the elicit guide tells the agent to ask the same questions, write both lists only from the person's words, and ask the person where to place anything the outcomes or constraints protect that neither list names.

## Constraints

### Constraint: No model and no new dependency
The questions and follow-ups are fixed text in Intent Verification Kit. Nothing calls a model or
the network. Runtime dependencies stay `commander` and `yaml`; the dialogue uses
Node's own modules.

### Constraint: Nothing is decided for the person
The dialogue records no approval and changes no gate. Every question and probe can be left unanswered, and nothing is preselected. The only proposals are a capability's relevance and a new capability's name, each with its reason, used only once the person confirms it.

### Constraint: The template and the dialogue do not drift
The elements the dialogue asks about, and their order, are those of the intent
template that `new` writes, and the elicit guide uses the dialogue's own questions.

## Out of Scope

- Asking about a delta at the terminal: an existing capability gets its delta template, as today. *My call:* the agent probes every item it writes, in a delta too.
- Guiding the spec, design or task list; creating or moving contexts.
- Resuming an interrupted dialogue, editing an existing intent through it, or running it without a terminal.
- A model choosing or wording the terminal's probes.
- *My call:* measuring the effect with an eval. The adoption evals have no simulated person to answer probes; a later change can add one.

## Ethical Considerations

The intent is what a person approves and what an agent then builds, so the risk is
words in it that the person never said. A tool or an agent that fills in a plausible
outcome or constraint would have the person approve its guess as their own. That is
why answers are written as given, an empty answer stays empty, and the elicit guide
tells the agent to ask rather than fill a gap.

Questions can also steer. A question that suggests its answer leads a person to agree
rather than think, so the follow-ups only ask the person to look further. The
dialogue costs the person time; it can be skipped with `--no-guide`, and agents and
scripts never see it. The people affected are those who start changes and those who
later rely on what an approved intent says.
