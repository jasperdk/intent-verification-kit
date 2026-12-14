# decision-prompts

## Intent

OpenIntend asks a person for very little: to approve an intent, sometimes to review
a result, and later to say how well the intent was met. Those moments are the whole
of the human control, so each one has to be a decision the person can actually make.
Today two things get in the way.

First, a person is asked when there is nothing to decide. Every high-risk change is
sent to review after its checks pass, also when every check passed and nothing was
left unchecked. The person has no more to go on than the tool has, so the review is
filled in to get past it, and the record then claims a judgement nobody made.

Second, when there is something to decide, the prompt makes it hard. `approve` lists
the files an approval covers and leaves the person to open them. `review` says to
read `fidelity.md`, then wants a decision typed as a word and a reason written from
scratch. `verdict` wants a written note. The person finds the context themselves and
composes text.

This capability changes both. A person is asked only when there is a real choice,
and then gets a short summary and a few options to pick from. It succeeds when the
owner is never asked a question whose answer is already settled, can answer the
ones that remain in under a minute without opening a file or writing a sentence,
and every recorded decision is one a person made.

## Domain Context

- **Decision prompt:** what `approve`, `review` or `verdict` prints and asks in the
  terminal before it records a person's decision on an intent-first change.
- **Intent-first change:** a change with `flow: 2` in `change.yaml`.
- **Real choice:** a point where the files do not settle what should happen and a
  person's answer changes it. Approving an intent is one. Giving a verdict is one.
  After the checks have run, a row left `unchecked` (a constraint declared
  `CHECK: none`) is one: nothing shows it holds, so someone has to accept that.
- **Nothing to decide:** after a passing verify run, every row passed and none is
  unchecked.
- **Summary:** the few lines a prompt shows about what is being decided: the purpose,
  outcomes and constraints of the intent; for a review, what is unchecked and why,
  and the agent's assumptions; for a verdict, the outcomes of the archived change.
- **Choice:** one entry of a numbered list; the person answers with its number.
- **Offered reason:** a reason the tool states from the files, such as naming the
  unchecked rows, which the person can pick instead of writing one.
- **Record:** what is kept of a decision: the approval or review entry in
  `change.yaml`, or the verdict line in the ledger.
- **Earlier workflow:** changes without `flow: 2`, with `fidelity --review` and its
  scores. It is due to be removed.

## Outcomes

### Outcome: A person is asked only when there is a real choice
After a passing verify run with nothing to decide, an intent-first change is archived
without a review at every risk, high included. A review is asked only at high risk
when a row is unchecked. `status` and the approval prompt say which it will be.

### Outcome: The record shows whether a person decided
A change archived without a review is recorded as not reviewed, in the same way a
standard-risk change is today. Nothing in the ledger or the archived change suggests
a person looked at a result they were never asked about.

### Outcome: The summary is in the prompt
A person asked to approve, review or give a verdict reads a summary of what they are
deciding on in the terminal, complete enough to decide on, with the path to the full
text for whoever wants it. They do not have to open a file first.

### Outcome: A decision is picked from a few options
Every decision a prompt asks for is offered as a short numbered list, at most four
choices, each with a line saying what it leads to. The person answers with a number;
nothing has to be typed as a word from memory.

### Outcome: A reason is picked, not composed
Where a reason or a note is kept with a decision, the prompt offers reasons drawn
from the files, and the person picks one or more. Writing their own stays possible
and is never the only way.

### Outcome: The record still reads in words
The record of a decision holds the decision and the text of the reasons picked or
written, so `change.yaml`, the ledger and `openintend ledger` read as they do today,
without a reader needing to know which number meant what.

### Outcome: No ratings
No decision prompt of an intent-first change asks a person for a number on a scale.
If a later change adds a rating, it is on a scale of at most 0 to 10.

## Constraints

### Constraint: Failed checks are never a person's choice
A change whose checks do not all pass is not archived, whatever a person answers.
Asking less does not mean accepting more.

### Constraint: The intent is always approved by a person
Every intent-first change still needs a person's approval of its intent before any
work, at every risk. This capability removes no question from before the work.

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
Records written before this capability read as before, and a review already
recorded on an open change still counts.

### Constraint: The earlier workflow is unchanged
`fidelity --review` and the approvals of a change without `flow: 2` keep their
prompts, scores and records.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`. Choices are answered by typing a
number and pressing Enter; no library for menus or cursor keys is added.

## Out of Scope

- Asking a person about the agent's assumptions on their own. They are shown in the
  summary when a review is asked; an assumption alone does not cause one.
- A review at low or standard risk, which is not asked today either.
- The scores of the earlier workflow's `fidelity --review` (0 to 100) and its two
  "Why" answers. That workflow is due to be removed, not reworked.
- The intent of the open change `intent-first`, whose criterion "A high-risk change
  is reviewed" says archive requires a review at high risk. This capability replaces
  that rule; the sentence is an approved file of that change and is revised there.
- A graphical or web interface, and choosing with arrow keys.
- Summaries, recommendations or reasons written by a model for the person to accept.
- Which decisions exist (`accept`, `accept-deviation`, `correct`, `reopen`; `met`,
  `partly`, `missed`) and what each one does to the gates.
- The `owner-step` label and what CI asks of the owner.

## Ethical Considerations

This capability removes a human checkpoint on purpose. Until now a high-risk change
was always looked at by a person before it became the source of truth. After this, a
high-risk change whose checks all pass is archived with nobody looking, and the
agent that did the work also wrote the checks. A passing check proves only what its
command tests. So the harm to weigh is plain: work that is wrong in a way its own
checks do not see goes through unseen, on exactly the changes classed as most
sensitive.

The case for doing it anyway is that the checkpoint was not working. A person asked
to review a result with nothing in front of them but "every row passed" cannot add a
judgement, and a review entered to get past the prompt is worse than none, because
the record then says a person vouched for it. What a person can judge is kept and
strengthened: the intent before the work, shown in full in the prompt; whatever the
checks could not show; and the verdict afterwards, which is where the quality of
the agent's checks is found out and written into the ledger.

Three things limit the risk. Failed checks are never open to acceptance. Nothing is
preselected, so no answer is given by default. And the record says honestly that a
change was not reviewed, so anyone relying on an archived change can see what stood
behind it. If experience shows that unreviewed high-risk changes are judged `missed`
more often than reviewed ones were, this should be reversed.

The people affected are the owner, whose name is kept with each decision, and anyone
who later relies on an approved intent or an archived change.
