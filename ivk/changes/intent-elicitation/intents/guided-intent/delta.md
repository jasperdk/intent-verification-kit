# Delta: guided-intent

## REPLACED Intent

What the person did not think through becomes the agent's guess. `ivk new` and the elicit guide record whatever comes back: a vague answer, an outcome nobody can check before the merge, or two answers that cannot both hold go in unchallenged. Nothing helps choose the capabilities a change touches: `ivk new <id>` without `--capability` writes only `change.yaml`, and `ivk validate` then fails with `change-empty`. The owner asked: "ivk needs to guide the user in which capabilities that are relevant. And also take the user through a grilling socratic elicitation process when defining the intent."

Success is that a person starting a change chooses its capabilities from the project's, has their answers probed until they have nothing more or cut it short, and ends with an intent in their own words.

## REPLACED Domain Context

- **Guided dialogue:** the questions `ivk new` asks at a terminal, one at a time, in the order of the intent template.
- **Question:** a fixed text asking for one element of the intent or one item of it.
- **Follow-up:** a fixed question asked after every non-empty answer to its question, such as "How would we know this is met?".
- **Probe:** a question asked only where an answer leaves something open, and again while the person adds something. It asks the person to look further and never suggests an answer.
- **Answer:** the text a person gives in reply.
- **Interactive terminal:** standard input and standard output both connected to a terminal.
- **Elicit guide:** the text `ivk instructions elicit` prints for an agent.

## ADDED Outcomes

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

## MODIFIED Outcomes

### Outcome: A person at a terminal is asked
When `ivk new` runs in an interactive terminal and writes a complete `intent.md`, it asks the guided dialogue's questions one at a time, each with its follow-ups and probes, and writes the file from the answers. Each question names its element and says when the change's risk requires it. Outcomes and constraints are asked one by one, by name and then text, until the person gives no further name.

### Outcome: Without a terminal nothing changes
Without a terminal on standard input and output, `ivk new` asks nothing and writes the same files as before; its output differs only for a change that names no capability.

### Outcome: The README says how
The documentation of `ivk new`, which the README links to, describes choosing capabilities, the dialogue, its probes and their depth, `/done`, `--no-guide`, an empty answer, Ctrl+C and `ivk instructions elicit`.

## MODIFIED Constraints

### Constraint: Nothing is decided for the person
The dialogue records no approval and changes no gate. Every question and probe can be left unanswered, and nothing is preselected. The only proposals are a capability's relevance and a new capability's name, each with its reason, used only once the person confirms it.

## REPLACED Out of Scope

- Asking about a delta at the terminal: an existing capability gets its delta template, as today. *My call:* the agent probes every item it writes, in a delta too.
- Guiding the spec, design or task list; creating or moving contexts.
- Resuming an interrupted dialogue, editing an existing intent through it, or running it without a terminal.
- A model choosing or wording the terminal's probes.
- *My call:* measuring the effect with an eval. The adoption evals have no simulated person to answer probes; a later change can add one.
