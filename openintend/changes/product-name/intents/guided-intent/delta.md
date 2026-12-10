# Delta: guided-intent

## REPLACED Intent

`ivk new` writes an intent template full of comments and leaves the person to
fill it in alone. The intent is the one file a person approves, and the agent builds
everything else from it, so what the person did not think of turns into a guess by
the agent later. A blank template does not prompt that thinking; questions do.

Success is that a person who starts a change, at a terminal or through an agent, is
led through the intent one question at a time, with follow-up questions that make
them say how an outcome would be recognised, what must never happen and who is
affected, and ends with an intent file that holds their own answers and nothing the
tool or the agent made up. Agents and scripts that run `new` today see no difference.

## REPLACED Domain Context

- **Guided dialogue:** the fixed sequence of questions that leads a person through
  the elements of an intent, one at a time, in the order of the intent template.
- **Question:** a fixed text asking for one element of the intent (Intent, Domain
  Context, Outcomes, Constraints, Out of Scope, Ethical Considerations) or for one
  item of it (an outcome, a constraint).
- **Follow-up:** a fixed Socratic question asked after an answer, such as "How would
  we know this is met?", "What must never happen?" or "Who is affected?". It asks the
  person to look further; it never suggests an answer.
- **Answer:** the text a person types in reply to a question or a follow-up.
- **Interactive terminal:** standard input and standard output both connected to a
  terminal (a TTY).
- **Elicit guide:** the text `ivk instructions elicit` prints, telling an
  agent how to run the guided dialogue with a person.

## MODIFIED Outcomes

### Outcome: A person at a terminal is asked
When `ivk new` runs in an interactive terminal and writes a complete
`intent.md` for a capability, it asks the guided dialogue's questions one at a time,
each followed by its follow-ups, and writes the `intent.md` from the answers. Each
question names the element it fills and says when that element is required at the
change's risk. Outcomes and constraints are asked for one by one, by name and then
text, until the person gives no further name. *My call:* when no `--capability` is
given, the first question asks for the capability's name; no answer means no
capability, as today.

### Outcome: An empty answer leaves the element to fill
An empty answer skips that question; it is not asked again. An element with no
answer is written as in today's template, so `ivk validate` reports it where
the change's risk requires it. When the dialogue ends, the tool names every element
the risk requires that is still empty.

### Outcome: Without a terminal nothing changes
When standard input or standard output is not a terminal, `ivk new` writes the
same files with the same content and the same output as before this change, and
asks nothing. So do agents, scripts and CI.

### Outcome: The dialogue can be skipped
`ivk new --no-guide` behaves as without a terminal: it asks nothing and writes
today's template. A capability that takes a `delta.md` gets the delta template as
today and no questions.

### Outcome: An agent runs the same dialogue
`ivk instructions elicit` (and its `--json` form) prints a guide for an agent
whose user starts a change through it: ask the guided dialogue's questions and
follow-ups one at a time and wait for each answer, write `intent.md` only from the
user's answers, ask instead of filling a gap, and run `ivk new --no-guide`
so that the command itself asks nothing. The questions and follow-ups are the same
text the terminal dialogue uses. *My call:* a question the user's own words in the
request already answer is not asked again; the agent says which of their words it
used.

### Outcome: The README says how
The documentation of `ivk new`, which the README links to, describes the guided
dialogue, when it runs and when it does not, `--no-guide`, what happens on an empty
answer and on Ctrl+C, and the topic `elicit` of `ivk instructions`.

## MODIFIED Constraints

### Constraint: No model and no new dependency
The questions and follow-ups are fixed text in Intent Verification Kit. Nothing calls a model or
the network. Runtime dependencies stay `commander` and `yaml`; the dialogue uses
Node's own modules.
