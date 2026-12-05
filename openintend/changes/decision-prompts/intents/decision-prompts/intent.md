# decision-prompts

## Intent

OpenIntend asks a person for very little: to approve an intent, to review a
high-risk result, and later to say how well the intent was met. Those few moments
are the whole of the human control, so they have to be easy to do well. Today they
are not. `approve` lists the files an approval covers and leaves the person to open
them. `review` says to read `fidelity.md` and then asks for a decision typed as a
word and a reason written from scratch. `verdict` asks for a written note. The
person has to find the context themselves and compose text, and when that is too
much work the honest outcomes are to type filler or to give up.

This capability changes how the three commands ask. The person sees what they are
deciding on in the prompt itself, picks a decision from a short list, and picks a
reason from reasons the tool can state from the facts in front of them. It succeeds
when the owner can record a considered decision in under a minute without opening
another file or writing a sentence, and the record that is kept still says, in
words, what was decided and why.

## Domain Context

- **Decision prompt:** what `approve`, `review` or `verdict` prints and asks in the
  terminal before it records a person's decision on an intent-first change.
- **Intent-first change:** a change with `flow: 2` in `change.yaml`.
- **Context:** the facts a decision is about: the purpose, outcomes and constraints of
  the intent; for a review also the result of the checks, the agent's assumptions and
  what was left unchecked; for a verdict the outcomes of the archived change.
- **Choice:** one entry of a numbered list; the person answers with its number.
- **Offered reason:** a reason the tool states from the context, such as naming the
  rows that did not pass, which the person can pick instead of writing one.
- **Record:** what is kept of a decision: the approval or review entry in
  `change.yaml`, or the verdict line in the ledger.
- **Earlier workflow:** changes without `flow: 2`, with `fidelity --review` and its
  scores. It is due to be removed.

## Outcomes

### Outcome: The context is in the prompt
A person asked to approve, review or give a verdict reads what they are deciding on
in the terminal: a summary of the context, complete enough to decide on, with the
path to the full text for whoever wants it. They do not have to open a file first.

### Outcome: A decision is picked from a list
Every decision a prompt asks for is offered as a short numbered list of choices, each
with a line saying what it leads to. The person answers with a number; nothing has to
be typed as a word from memory.

### Outcome: A reason is picked, not composed
Where a reason or a note is kept with a decision, the prompt offers reasons drawn
from the context, and the person picks one or more. Writing their own stays possible
and is never the only way.

### Outcome: The record still reads in words
The record of a decision holds the decision and the text of the reasons picked or
written, so `change.yaml`, the ledger and `openintend ledger` read as they do today,
without a reader needing to know which number meant what.

### Outcome: No fine-grained ratings
No decision prompt of an intent-first change asks a person for a number on a scale.
If a later change adds a rating, it is on a scale of at most 0 to 10.

## Constraints

### Constraint: A person's act still needs a terminal
`approve`, `review` and `verdict` refuse to run without an interactive terminal and
write nothing when they refuse or when the person stops before the end, exactly as
now.

### Constraint: Nothing is chosen for the person
No choice is preselected. An empty answer, or an answer that is not one of the
choices, records nothing; it never counts as accepting.

### Constraint: The decision is tied to what was shown
A decision is recorded only if the files it was made on are unchanged since the
prompt was shown, as now. What the prompt summarises is taken from those same files.

### Constraint: Offered reasons come from the files, not from an agent
The reasons a prompt offers are stated by the tool from the intent, the spec and the
verify run. No file lets an agent supply the wording of a person's reason.

### Constraint: The formats of the records are unchanged
The entries in `change.yaml` and the ledger lines keep their keys and meaning.
Records written before this capability read as before.

### Constraint: The earlier workflow is unchanged
`fidelity --review` and the approvals of a change without `flow: 2` keep their
prompts, scores and records.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`. Choices are answered by typing a
number and pressing Enter; no library for menus or cursor keys is added.

## Out of Scope

- The scores of the earlier workflow's `fidelity --review` (0 to 100) and its two
  "Why" answers. That workflow is due to be removed, not reworked.
- A graphical or web interface, and choosing with arrow keys.
- Summaries, recommendations or reasons written by a model for the person to accept.
- Which decisions exist (`accept`, `accept-deviation`, `correct`, `reopen`; `met`,
  `partly`, `missed`) and what each one does to the gates.
- The `owner-step` label and what CI asks of the owner.
- How an agent that works with the owner hands a step over in conversation.

## Ethical Considerations

These prompts are where a person takes responsibility for what an agent will build
or has built. Making them quicker serves the person, and it also makes it quicker to
agree without reading; a list with "accept" at the top invites it. Three things are
meant to hold that in check. The prompt shows the substance, not a pointer to it, so
reading is the path of least effort. Nothing is preselected, so agreeing is always a
deliberate answer. And the reasons on offer are statements of fact from the files,
not words an agent wrote to be approved, so a person is never steered by the party
whose work is being judged.

The people affected are the owner, whose name is kept with each decision, and anyone
who later relies on an approved intent or an archived change. A record that reads
"accept-deviation: 2 rows not passed" must mean a person saw those two rows. If the
quicker prompt cannot guarantee that, it should not be built this way.
